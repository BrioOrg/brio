package fr.brio;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.ContenuService;
import fr.brio.contenu.infrastructure.ChapitreIngestor;
import fr.brio.exercices.infrastructure.SoumissionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.anonymous;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.webAppContextSetup;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
@WithMockUser(username = "testuser")
@Import(TestcontainersConfiguration.class)
class SoumissionIntegrationTest {

    @Autowired WebApplicationContext webApplicationContext;
    @Autowired ContenuService contenuService;
    @Autowired ChapitreIngestor chapitreIngestor;
    @Autowired SoumissionRepository soumissionRepository;
    @Autowired ObjectMapper objectMapper;

    // Rebuild with springSecurity() + default CSRF so existing tests need no per-call changes
    MockMvc mockMvc;

    @BeforeEach
    void setup() throws Exception {
        mockMvc = webAppContextSetup(webApplicationContext)
                .apply(springSecurity())
                .defaultRequest(MockMvcRequestBuilders.post("/**").with(csrf()))
                .build();

        try (var is = getClass().getResourceAsStream(
                "/contenu/chapitres/3e/mathematiques/theoreme-de-pythagore.json")) {
            JsonNode doc = objectMapper.readTree(is);
            chapitreIngestor.ingestDocument(doc, "3e", "mathematiques", 0);
        }
    }

    // ---------- multiple-choice ----------

    @Test
    void shouldEvaluateCorrectMultipleChoiceAnswer() throws Exception {
        UUID id = exerciceId("ex-reconnaitre-hypotenuse");

        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"choiceIds": ["choice-rt"]}}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true))
                .andExpect(jsonPath("$.score").value(1.0))
                .andExpect(jsonPath("$.soumissionId").exists())
                .andExpect(jsonPath("$.choiceFeedback").isArray());
    }

    @Test
    void shouldEvaluateIncorrectMultipleChoiceAnswer() throws Exception {
        UUID id = exerciceId("ex-reconnaitre-hypotenuse");

        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"choiceIds": ["choice-rs"]}}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.score").value(0.0));
    }

    @Test
    void shouldRecordEveryAttemptSeparately() throws Exception {
        UUID id = exerciceId("ex-reconnaitre-hypotenuse");
        long before = soumissionRepository.count();

        for (int i = 0; i < 3; i++) {
            mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"answer": {"choiceIds": ["choice-rt"]}}
                                    """))
                    .andExpect(status().isOk());
        }

        assertThat(soumissionRepository.count()).isEqualTo(before + 3);
    }

    // ---------- numeric ----------

    @Test
    void shouldEvaluateCorrectNumericAnswer() throws Exception {
        UUID id = exerciceId("ex-calcul-hypotenuse");

        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"value": 10.0}}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true))
                .andExpect(jsonPath("$.score").value(1.0))
                .andExpect(jsonPath("$.expectedValue").value(10.0));
    }

    @Test
    void shouldEvaluateIncorrectNumericAnswer() throws Exception {
        UUID id = exerciceId("ex-calcul-hypotenuse");

        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"value": 9.0}}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false));
    }

    // ---------- short-answer ----------

    @Test
    void shouldEvaluateCorrectShortAnswer() throws Exception {
        UUID id = exerciceId("ex-longueur-cotes");

        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"text": "les côtés de l'angle droit"}}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true))
                .andExpect(jsonPath("$.score").value(1.0))
                .andExpect(jsonPath("$.soumissionId").exists());
    }

    @Test
    void shouldEvaluateCorrectShortAnswerAfterNormalisation() throws Exception {
        UUID id = exerciceId("ex-longueur-cotes");

        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"text": "Les Cotes De L'Angle Droit."}}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true));
    }

    @Test
    void shouldEvaluateIncorrectShortAnswer() throws Exception {
        UUID id = exerciceId("ex-longueur-cotes");

        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"text": "l'hypoténuse"}}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.score").value(0.0));
    }

    @Test
    void shouldReturn422ForBlankShortAnswer() throws Exception {
        UUID id = exerciceId("ex-longueur-cotes");

        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"text": "   "}}
                                """))
                .andExpect(status().isUnprocessableEntity());
    }

    // ---------- error cases ----------

    @Test
    void shouldReturn404ForUnknownExerciceId() throws Exception {
        mockMvc.perform(post("/api/exercices/{id}/soumissions", UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"choiceIds": ["choice-rt"]}}
                                """))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldReturn422ForMalformedAnswer() throws Exception {
        UUID id = exerciceId("ex-reconnaitre-hypotenuse");

        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"wrong_field": "bad"}}
                                """))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void shouldPersistStudentRefFromSecurityPrincipal() throws Exception {
        UUID id = exerciceId("ex-reconnaitre-hypotenuse");

        MvcResult result = mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"answer": {"choiceIds": ["choice-rt"]}}
                                """))
                .andExpect(status().isOk())
                .andReturn();

        UUID soumissionId = UUID.fromString(
                objectMapper.readTree(result.getResponse().getContentAsString())
                        .get("soumissionId").asText());

        assertThat(soumissionRepository.findById(soumissionId))
                .isPresent()
                .hasValueSatisfying(s -> assertThat(s.getStudentRef()).isEqualTo("testuser"));
    }

    // ---------- results ----------

    @Test
    @WithMockUser(username = "eleve-resultats", roles = "ELEVE")
    void shouldListOnlyTheReadersOwnResultsAndKeepASolvedExerciseSolved() throws Exception {
        UUID solved = exerciceId("ex-reconnaitre-hypotenuse");
        UUID attempted = exerciceId("ex-calcul-hypotenuse");
        UUID untouched = exerciceId("ex-longueur-cotes");
        // Solved, then answered wrong again: it stays solved.
        answer(solved, "{\"choiceIds\": [\"choice-rt\"]}");
        answer(solved, "{\"choiceIds\": [\"choice-rs\"]}");
        answer(attempted, "{\"value\": 1}");
        String ids = solved + "," + attempted + "," + untouched;

        mockMvc.perform(get("/api/exercices/resultats").param("ids", ids))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[?(@.exerciceId == '" + solved + "')].reussi").value(true))
                .andExpect(jsonPath("$[?(@.exerciceId == '" + attempted + "')].reussi").value(false));
        mockMvc.perform(get("/api/exercices/resultats").param("ids", ids)
                        .with(user("un-autre-eleve").roles("ELEVE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get("/api/exercices/resultats").param("ids", ids).with(anonymous()))
                .andExpect(status().isUnauthorized());
    }

    private void answer(UUID id, String answer) throws Exception {
        mockMvc.perform(post("/api/exercices/{id}/soumissions", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"answer\": " + answer + "}"))
                .andExpect(status().isOk());
    }

    // ---------- helper ----------

    private UUID exerciceId(String slug) {
        return contenuService.findExerciceIdByChapitreAndSlug("theoreme-de-pythagore", slug)
                .orElseThrow(() -> new IllegalStateException("Exercise not seeded: " + slug));
    }
}
