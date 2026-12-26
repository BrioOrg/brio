package fr.brio.ia.eval;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Stands between the production client and the provider, on this machine only. It sends the
 * production request on, adapted to the model asked, and counts what each call
 * uses. Production code stays as deployed.
 */
class ModelRelay implements AutoCloseable {

    /** Prices in dollars per million tokens. {@code effort} null: no thinking and a forced tool, as older models want. */
    record Candidate(String name, String model, String effort, double input, double output, double cacheRead) {}

    private static final int MAX_TRIES = 6;
    private static final int FORCED_TOOL_MAX_TOKENS = 1024;

    private final Candidate candidate;
    private final URI upstream;
    private final ObjectMapper objectMapper;
    private final HttpClient http = HttpClient.newHttpClient();
    private final ExecutorService threads = Executors.newCachedThreadPool();
    private final HttpServer server;
    private final Map<String, Integer> problems = new TreeMap<>();
    private int calls;
    private double cost;
    private double costWithoutCache;

    ModelRelay(Candidate candidate, String upstream, ObjectMapper objectMapper) throws IOException {
        this.candidate = candidate;
        this.upstream = URI.create(upstream + "/v1/messages");
        this.objectMapper = objectMapper;
        this.server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.setExecutor(threads);
        server.createContext("/v1/messages", this::relay);
        server.start();
    }

    String url() {
        return "http://127.0.0.1:" + server.getAddress().getPort();
    }

    synchronized int calls() {
        return calls;
    }

    synchronized double cost() {
        return cost;
    }

    synchronized double costWithoutCache() {
        return costWithoutCache;
    }

    synchronized Map<String, Integer> problems() {
        return Map.copyOf(problems);
    }

    private void relay(HttpExchange exchange) throws IOException {
        try (exchange) {
            ObjectNode body = (ObjectNode) objectMapper.readTree(exchange.getRequestBody().readAllBytes());
            adapt(body);
            HttpRequest.Builder request = HttpRequest.newBuilder(upstream)
                    .timeout(Duration.ofMinutes(3))
                    .POST(HttpRequest.BodyPublishers.ofByteArray(objectMapper.writeValueAsBytes(body)));
            for (String header : new String[] {"x-api-key", "anthropic-version", "anthropic-beta", "content-type"}) {
                String value = exchange.getRequestHeaders().getFirst(header);
                if (value != null) {
                    request.header(header, value);
                }
            }
            HttpResponse<byte[]> response = send(request.build());
            count(response);
            exchange.getResponseHeaders().set("content-type", "application/json");
            exchange.sendResponseHeaders(response.statusCode(), response.body().length);
            exchange.getResponseBody().write(response.body());
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (IOException | RuntimeException e) {
            problem("relay: " + e);
        }
    }

    private void adapt(ObjectNode body) {
        if (candidate.effort() != null) {
            ((ObjectNode) body.path("output_config")).put("effort", candidate.effort());
            return;
        }
        body.put("max_tokens", FORCED_TOOL_MAX_TOKENS);
        body.remove("output_config");
        body.putObject("tool_choice").put("type", "tool").put("name", "repondre");
        ((ObjectNode) body.path("tools").get(0)).remove("strict");
        body.withArray("system").remove(1);
    }

    /** Waits when the provider asks to: many questions go out at once here, unlike in class. */
    private HttpResponse<byte[]> send(HttpRequest request) throws IOException, InterruptedException {
        for (int attempt = 1; ; attempt++) {
            HttpResponse<byte[]> response = http.send(request, HttpResponse.BodyHandlers.ofByteArray());
            boolean busy = response.statusCode() == 429 || response.statusCode() >= 500;
            if (!busy || attempt == MAX_TRIES) {
                return response;
            }
            problem("waited after HTTP " + response.statusCode());
            long seconds = response.headers().firstValue("retry-after")
                    .filter(v -> v.matches("\\d{1,3}")).map(Long::parseLong).orElse(1L << attempt);
            Thread.sleep(Duration.ofSeconds(Math.min(seconds, 60)));
        }
    }

    private synchronized void count(HttpResponse<byte[]> response) throws IOException {
        calls++;
        JsonNode root = objectMapper.readTree(response.body());
        if (response.statusCode() != 200) {
            problem("HTTP " + response.statusCode() + " " + root.path("error").path("message").asText());
            return;
        }
        String stop = root.path("stop_reason").asText();
        if (!"tool_use".equals(stop)) {
            problem("stopped with " + stop);
        }
        JsonNode usage = root.path("usage");
        double fresh = usage.path("input_tokens").asDouble();
        double written = usage.path("cache_creation_input_tokens").asDouble();
        double read = usage.path("cache_read_input_tokens").asDouble();
        double output = usage.path("output_tokens").asDouble() * candidate.output();
        cost += ((fresh + 1.25 * written) * candidate.input() + read * candidate.cacheRead() + output) / 1e6;
        costWithoutCache += ((fresh + written + read) * candidate.input() + output) / 1e6;
    }

    private synchronized void problem(String what) {
        problems.merge(what, 1, Integer::sum);
    }

    @Override
    public void close() {
        server.stop(0);
        threads.shutdownNow();
        http.close();
    }
}
