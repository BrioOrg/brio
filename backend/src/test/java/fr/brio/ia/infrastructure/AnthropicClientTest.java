package fr.brio.ia.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import fr.brio.ia.domain.TuteurIndisponibleException;
import fr.brio.ia.domain.TuteurModelResponse;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.params.ParameterizedTest;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

class AnthropicClientTest {
    static Stream<Arguments> providerFailures() {
        return Stream.of(
                Arguments.of(401, """
                        {"error":{"message":"provider-private-detail"}}
                        """),
                Arguments.of(200, """
                        {"stop_reason":"tool_use","content":[{"type":"tool_use","name":"repondre","input":null}]}
                        """),
                Arguments.of(200, """
                        {"stop_reason":"max_tokens","content":[{"type":"tool_use","name":"repondre",
                         "input":{"repondable":true,"reponse":"Cut sh","citations":["a/b"]}}]}
                        """));
    }

    @ParameterizedTest
    @MethodSource("providerFailures")
    void unavailableProviderKeepsItsResponseOutOfTheError(int status, String body) throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        byte[] response = body.getBytes(StandardCharsets.UTF_8);
        server.createContext("/v1/messages", request -> {
            try (request) {
                request.getRequestBody().readAllBytes();
                request.getResponseHeaders().set("Content-Type", "application/json");
                request.sendResponseHeaders(status, response.length);
                request.getResponseBody().write(response);
            }
        });
        server.start();
        try {
            var properties = new AnthropicProperties();
            properties.setBaseUrl("http://127.0.0.1:" + server.getAddress().getPort());
            var client = new AnthropicClient(properties, new ObjectMapper());
            assertThatThrownBy(() -> client.ask("Synthetic instruction", "Example lesson", "Example question"))
                    .isInstanceOf(TuteurIndisponibleException.class)
                    .hasNoCause()
                    .hasMessageNotContaining("provider-private-detail");
        } finally {
            server.stop(0);
        }
    }

    private static final String ANSWER = """
            {"stop_reason":"tool_use","content":[{"type":"thinking","thinking":""},
             {"type":"tool_use","name":"repondre",
              "input":{"repondable":true,"reponse":"Example reply","citations":["a/b"]}}]}
            """;

    @Test
    void asksForTheToolWithoutForcingIt() throws Exception {
        List<JsonNode> requests = new ArrayList<>();
        var reply = askAgainst(requests, ANSWER);

        assertThat(reply.reponse()).isEqualTo("Example reply");
        assertThat(requests).hasSize(1);
        JsonNode request = requests.getFirst();
        assertThat(request.path("tool_choice")).hasToString("{\"type\":\"auto\"}");
        assertThat(request.path("output_config").path("effort").asText()).isEqualTo("low");
        assertThat(request.path("tools").get(0).path("strict").asBoolean()).isTrue();
        assertThat(request.path("tools").get(0).path("input_schema").path("additionalProperties").isBoolean()).isTrue();
        assertThat(request.path("system").get(1).path("text").asText()).contains("repondre");
        assertThat(request.path("system").get(1).has("cache_control")).isFalse();
    }

    @Test
    void asksAgainOnceWhenTheReplyHasNoToolCall() throws Exception {
        List<JsonNode> requests = new ArrayList<>();
        var reply = askAgainst(requests, """
                {"stop_reason":"end_turn","content":[{"type":"text","text":"Plain text"}]}
                """, ANSWER);

        assertThat(reply.reponse()).isEqualTo("Example reply");
        assertThat(requests).hasSize(2);
    }

    @Test
    void aDeclinedQuestionIsNotAnswerable() throws Exception {
        List<JsonNode> requests = new ArrayList<>();
        var reply = askAgainst(requests, """
                {"stop_reason":"refusal","content":[]}
                """);

        assertThat(reply.repondable()).isFalse();
        assertThat(requests).hasSize(1);
    }

    private static TuteurModelResponse askAgainst(List<JsonNode> requests, String... replies) throws Exception {
        var json = new ObjectMapper();
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1/messages", request -> {
            try (request) {
                requests.add(json.readTree(request.getRequestBody().readAllBytes()));
                byte[] response = replies[requests.size() - 1].getBytes(StandardCharsets.UTF_8);
                request.getResponseHeaders().set("Content-Type", "application/json");
                request.sendResponseHeaders(200, response.length);
                request.getResponseBody().write(response);
            }
        });
        server.start();
        try {
            var properties = new AnthropicProperties();
            properties.setBaseUrl("http://127.0.0.1:" + server.getAddress().getPort());
            return new AnthropicClient(properties, json).ask("Synthetic instruction", "Example lesson", "Example question");
        } finally {
            server.stop(0);
        }
    }
}
