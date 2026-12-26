package fr.brio.ia.infrastructure;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.ia.domain.TuteurIndisponibleException;
import fr.brio.ia.domain.TuteurModelResponse;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

/**
 * Thin HTTP wrapper around the Anthropic Messages API.
 * Asks for the repondre tool on every call; callers receive a parsed
 * TuteurModelResponse directly. The model refuses a forced tool, so the
 * instruction asks for it and a reply without it is asked again once.
 */
@Component
public class AnthropicClient {

    private static final Logger LOGGER = LoggerFactory.getLogger(AnthropicClient.class);
    private static final String MESSAGES_PATH = "/v1/messages";
    /** Room for the model's thinking, which counts as output. */
    private static final int MAX_TOKENS = 8000;
    private static final String EFFORT = "low";
    private static final int MAX_TRIES = 2;
    private static final String TOOL_INSTRUCTION =
            "Tu réponds toujours en appelant l'outil repondre, une seule fois, sans autre texte.";

    private final RestClient restClient;
    private final AnthropicProperties properties;
    private final ObjectMapper objectMapper;

    public AnthropicClient(AnthropicProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.builder()
                .baseUrl(properties.getBaseUrl())
                .defaultHeader("x-api-key", properties.getApiKey())
                .defaultHeader("anthropic-version", "2023-06-01")
                .defaultHeader("anthropic-beta", "prompt-caching-2024-07-31")
                .build();
    }

    public TuteurModelResponse ask(String systemPrompt, String chapterContext, String userContent) {
        MessagesRequest request = buildRequest(systemPrompt, chapterContext, userContent);
        try {
            for (int attempt = 1; attempt <= MAX_TRIES; attempt++) {
                String responseBody = restClient.post()
                        .uri(MESSAGES_PATH)
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .body(request)
                        .retrieve()
                        .body(String.class);
                Optional<TuteurModelResponse> response = parseResponse(responseBody);
                if (response.isPresent()) {
                    return response.get();
                }
            }
            throw new TuteurIndisponibleException();
        } catch (RestClientResponseException ex) {
            LOGGER.warn("Tutor provider returned HTTP {}", ex.getStatusCode().value());
            throw new TuteurIndisponibleException();
        } catch (RestClientException ex) {
            LOGGER.warn("Tutor provider request failed ({})", ex.getClass().getSimpleName());
            throw new TuteurIndisponibleException();
        }
    }

    private MessagesRequest buildRequest(String systemPrompt, String chapterContext, String userContent) {
        List<SystemBlock> system = List.of(
                new SystemBlock("text", systemPrompt, new CacheControl("ephemeral")),
                new SystemBlock("text", TOOL_INSTRUCTION, null));

        List<ContentBlock> userBlocks = List.of(
                new ContentBlock("text", chapterContext, new CacheControl("ephemeral")),
                new ContentBlock("text", userContent, null));

        return new MessagesRequest(
                properties.getModel(),
                MAX_TOKENS,
                system,
                List.of(buildRepondreTool()),
                new ToolChoice("auto"),
                new OutputConfig(EFFORT),
                List.of(new MessageBlock("user", userBlocks)));
    }

    /** Empty when the reply has no complete tool call: asking again can succeed. */
    private Optional<TuteurModelResponse> parseResponse(String responseBody) {
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            String stop = root.path("stop_reason").asText();
            if ("refusal".equals(stop)) {
                LOGGER.warn("Tutor provider declined the question");
                return Optional.of(new TuteurModelResponse(false, "", List.of()));
            }
            // Any other stop can leave a tool call cut short.
            if (!"tool_use".equals(stop)) {
                LOGGER.warn("Tutor provider stopped without the answer tool ({})", stop);
                return Optional.empty();
            }
            for (JsonNode part : root.path("content")) {
                if ("tool_use".equals(part.path("type").asText())
                        && "repondre".equals(part.path("name").asText())
                        && part.path("input").isObject()) {
                    return Optional.of(objectMapper.treeToValue(part.path("input"), TuteurModelResponse.class));
                }
            }
        } catch (JsonProcessingException | IllegalArgumentException ex) {
            LOGGER.warn("Tutor provider returned an unreadable response");
            throw new TuteurIndisponibleException();
        }
        LOGGER.warn("Tutor provider response omitted the answer tool");
        return Optional.empty();
    }

    private ToolDefinition buildRepondreTool() {
        Map<String, Object> repondableSchema = Map.of(
                "type", "boolean",
                "description", "true si la question est répondable à partir du contenu du chapitre, false sinon");
        Map<String, Object> reponseSchema = Map.of(
                "type", "string",
                "description", "Réponse pédagogique à la question de l'étudiant");
        Map<String, Object> citationsSchema = Map.of(
                "type", "array",
                "items", Map.of("type", "string"),
                "description", "Liste des blocs cités, chacun au format sectionId/blockId");

        InputSchema inputSchema = new InputSchema(
                "object",
                Map.of("repondable", repondableSchema, "reponse", reponseSchema, "citations", citationsSchema),
                List.of("repondable", "reponse", "citations"),
                false);

        return new ToolDefinition(
                "repondre",
                "Fournit une réponse structurée à la question de l'étudiant à partir du contenu du chapitre.",
                true,
                inputSchema);
    }

    // ── Request record types ────────────────────────────────────────────────

    record MessagesRequest(
            String model,
            @JsonProperty("max_tokens") int maxTokens,
            List<SystemBlock> system,
            List<ToolDefinition> tools,
            @JsonProperty("tool_choice") ToolChoice toolChoice,
            @JsonProperty("output_config") OutputConfig outputConfig,
            List<MessageBlock> messages) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record SystemBlock(
            String type,
            String text,
            @JsonProperty("cache_control") CacheControl cacheControl) {}

    record CacheControl(String type) {}

    record ToolDefinition(
            String name,
            String description,
            boolean strict,
            @JsonProperty("input_schema") InputSchema inputSchema) {}

    record InputSchema(
            String type,
            Map<String, Object> properties,
            List<String> required,
            boolean additionalProperties) {}

    record ToolChoice(String type) {}

    record OutputConfig(String effort) {}

    record MessageBlock(String role, List<ContentBlock> content) {}

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record ContentBlock(
            String type,
            String text,
            @JsonProperty("cache_control") CacheControl cacheControl) {}
}
