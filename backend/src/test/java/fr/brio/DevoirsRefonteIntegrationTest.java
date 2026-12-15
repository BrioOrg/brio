package fr.brio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.setup.MockMvcBuilders.webAppContextSetup;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import fr.brio.identite.ClasseService;
import fr.brio.identite.CompteService;
import fr.brio.identite.api.ClasseInfo;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.web.context.WebApplicationContext;

/**
 * Refonte des devoirs sur un vrai Postgres (ADR 0056 §1 à §4) : création dans plusieurs classes,
 * lecture dérivée des sections lues, coche privée de l'élève, et suivi enseignant réduit aux travaux
 * déposés. The race of two last sections is in {@code LectureConcurrenceIntegrationTest}.
 */
@SpringBootTest
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class DevoirsRefonteIntegrationTest {

    @Autowired WebApplicationContext webApplicationContext;
    @Autowired ClasseService classeService;
    @Autowired CompteService compteService;
    @Autowired ObjectMapper objectMapper;
    @Autowired JdbcTemplate jdbc;

    MockMvc mockMvc;

    private RequestPostProcessor teacher;
    private RequestPostProcessor alice; // 3e A
    private RequestPostProcessor bob;   // 3e B
    private UUID aliceId;
    private ClasseInfo classeA;
    private ClasseInfo classeB;

    @BeforeEach
    void setup() {
        mockMvc = webAppContextSetup(webApplicationContext).apply(springSecurity()).build();

        var etab = classeService.creerEtablissement(
                "Collège Test", null, "college", LocalDate.now().minusYears(1), "CONV-2025");
        classeA = classeService.creerClasse(etab.id(), "3e", "3e A", "2025-2026", null);
        classeB = classeService.creerClasse(etab.id(), "3e", "3e B", "2025-2026", null);

        String suffix = UUID.randomUUID().toString().substring(0, 8);
        UUID teacherId = compteService.creerEnseignant(
                "motdepasse123", "Prof " + suffix, "prof-" + suffix + "@example.fr", etab.id()).id();
        classeService.assignerEnseignantPrincipal(classeA.id(), teacherId);
        classeService.assignerEnseignantPrincipal(classeB.id(), teacherId);
        teacher = user(teacherId.toString()).roles("ENSEIGNANT");

        aliceId = classeService.rejoindreParCode(
                classeService.genererCode(classeA.id(), teacherId, 14, 40).code(), "motdepasse123", "Alice").id();
        UUID bobId = classeService.rejoindreParCode(
                classeService.genererCode(classeB.id(), teacherId, 14, 40).code(), "motdepasse123", "Bob").id();
        alice = user(aliceId.toString());
        bob = user(bobId.toString());
    }

    // ── §4 : plusieurs classes, un seul formulaire ────────────────────────────

    @Test
    void givenTwoClassesWhenAReadingIsGivenThenEachClassGetsItsOwnHomework() throws Exception {
        UUID coursId = creerEtPublier(classeA.id(), classeB.id());

        List<String> ids = creer(lecture(coursId, List.of(), classeA.id(), classeB.id()));

        assertThat(ids).hasSize(2);
        mockMvc.perform(get("/api/devoirs").with(alice))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].nature").value("lecture"))
                .andExpect(jsonPath("$[0].sectionCles.length()").value(3))
                .andExpect(jsonPath("$[0].fait").value(false))
                .andExpect(jsonPath("$[0].faitPar").doesNotExist());
        mockMvc.perform(get("/api/devoirs").with(bob))
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void givenACourseScopedToOneClassOnlyThenAHomeworkForBothIsRefusedAndNoneIsCreated() throws Exception {
        UUID coursId = creerEtPublier(classeA.id());

        poster(lecture(coursId, List.of(), classeA.id(), classeB.id()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Ce cours n'est pas publié pour toutes les classes choisies."));
        mockMvc.perform(get("/api/devoirs").with(alice)).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void givenTheOldChapterSourceThenTheRequestIsRefused() throws Exception {
        ObjectNode corps = consigne(classeA.id());
        corps.put("nature", "chapitre");
        poster(corps).andExpect(status().isBadRequest());
    }

    // ── §1 : une lecture est faite quand toutes ses sections sont lues ─────────

    @Test
    void givenAReadingWhenTheStudentReadsEveryTargetedSectionThenBrioMarksItDone() throws Exception {
        UUID coursId = creerEtPublier(classeA.id());
        creer(lecture(coursId, List.of("s2"), classeA.id()));

        lu(coursId, "s1", alice); // not targeted: nothing moves
        lu(coursId, "s2", alice);

        await().atMost(Duration.ofSeconds(10)).untilAsserted(() ->
                mockMvc.perform(get("/api/devoirs").with(alice))
                        .andExpect(jsonPath("$[0].statutRendu").value("rendu"))
                        .andExpect(jsonPath("$[0].fait").value(true))
                        .andExpect(jsonPath("$[0].faitPar").value("auto")));
    }

    // ── §2 : la coche privée ──────────────────────────────────────────────────

    @Test
    void givenAFreeInstructionWhenTheStudentTicksAndUnticksItThenOnlyHerViewChanges() throws Exception {
        String id = creer(consigne(classeA.id())).get(0);

        mockMvc.perform(put("/api/devoirs/{id}/coche", id).with(alice).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(put("/api/devoirs/{id}/coche", id).with(alice).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/devoirs").with(alice))
                .andExpect(jsonPath("$[0].nature").value("consigne"))
                .andExpect(jsonPath("$[0].sourceRef").doesNotExist())
                .andExpect(jsonPath("$[0].fait").value(true))
                .andExpect(jsonPath("$[0].faitPar").value("coche"));

        // The teacher's follow-up says nothing about it.
        mockMvc.perform(get("/api/prof/devoirs/{id}/tableau-de-bord", id).with(teacher))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.travaux.length()").value(0));

        mockMvc.perform(delete("/api/devoirs/{id}/coche", id).with(alice).with(csrf())).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/devoirs").with(alice)).andExpect(jsonPath("$[0].fait").value(false));
    }

    @Test
    void givenAHomeworkOfAnotherClassThenTheStudentCannotTickIt() throws Exception {
        String id = creer(consigne(classeA.id())).get(0);

        mockMvc.perform(put("/api/devoirs/{id}/coche", id).with(bob).with(csrf())).andExpect(status().isNotFound());
        mockMvc.perform(put("/api/devoirs/{id}/coche", id).with(teacher).with(csrf())).andExpect(status().isNotFound());
        mockMvc.perform(put("/api/devoirs/{id}/coche", UUID.randomUUID()).with(alice).with(csrf()))
                .andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM devoirs.coches WHERE devoir_id = ?::uuid",
                Integer.class, id)).isZero();
    }

    // ── §3 : l'enseignant ne voit que les travaux déposés ─────────────────────

    @Test
    void givenADoneReadingThenTheTeacherFollowUpShowsNoStatusNoScoreAndNoStudent() throws Exception {
        UUID coursId = creerEtPublier(classeA.id());
        String id = creer(lecture(coursId, List.of("s1"), classeA.id())).get(0);
        lu(coursId, "s1", alice);
        await().atMost(Duration.ofSeconds(10)).until(() -> "rendu".equals(jdbc.queryForObject(
                "SELECT statut FROM devoirs.rendus WHERE devoir_id = ?::uuid", String.class, id)));

        JsonNode suivi = objectMapper.readTree(mockMvc.perform(
                        get("/api/prof/devoirs/{id}/tableau-de-bord", id).with(teacher))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());

        assertThat(suivi.path("travaux")).isEmpty();
        assertThat(suivi.has("eleves")).isFalse();
        assertThat(suivi.has("parCompetence")).isFalse();
        assertThat(suivi.has("moyenne")).isFalse();
        assertThat(suivi.path("nature").asText()).isEqualTo("lecture");
    }

    // ── helpers ───────────────────────────────────────────────────────────────

    private ObjectNode lecture(UUID coursId, List<String> sections, UUID... classes) {
        ObjectNode corps = base("lecture", classes);
        corps.put("coursId", coursId.toString());
        var cles = corps.putArray("sectionCles");
        sections.forEach(cles::add);
        return corps;
    }

    private ObjectNode consigne(UUID... classes) {
        return base("consigne", classes);
    }

    private ObjectNode base(String nature, UUID... classes) {
        ObjectNode corps = objectMapper.createObjectNode()
                .put("titre", "Pour lundi")
                .put("nature", nature)
                .put("echeanceAt", Instant.now().plus(2, ChronoUnit.DAYS).toString());
        var ids = corps.putArray("classeIds");
        for (UUID c : classes) {
            ids.add(c.toString());
        }
        return corps;
    }

    private ResultActions poster(ObjectNode corps) throws Exception {
        return mockMvc.perform(post("/api/prof/devoirs").with(teacher).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(corps)));
    }

    private List<String> creer(ObjectNode corps) throws Exception {
        JsonNode reponse = objectMapper.readTree(poster(corps)
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        List<String> ids = new ArrayList<>();
        reponse.path("ids").forEach(n -> ids.add(n.asText()));
        return ids;
    }

    private void lu(UUID coursId, String section, RequestPostProcessor qui) throws Exception {
        mockMvc.perform(post("/api/cours/{c}/sections/{s}/lu", coursId, section).with(qui).with(csrf()))
                .andExpect(status().isNoContent());
    }

    private UUID creerEtPublier(UUID... classes) throws Exception {
        String body = mockMvc.perform(post("/api/prof/cours").with(teacher).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"titre\":\"Pythagore\",\"niveauCode\":\"3e\",\"matiereCode\":\"mathematiques\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID coursId = UUID.fromString(objectMapper.readTree(body).path("coursId").asText());

        ObjectNode contenu = objectMapper.createObjectNode().put("titre", "Pythagore");
        contenu.set("content", objectMapper.readTree("""
                { "schemaVersion": 1, "id": "cours-enseignant", "title": "Pythagore", "sections": [
                    { "id": "s1", "title": "Leçon", "kind": "lesson", "blocks": [
                      { "id": "p1", "type": "prose", "text": "Dans un triangle rectangle…" } ] },
                    { "id": "s2", "title": "Suite", "kind": "lesson", "blocks": [
                      { "id": "p2", "type": "prose", "text": "La réciproque…" } ] },
                    { "id": "s3", "title": "Fin", "kind": "lesson", "blocks": [
                      { "id": "p3", "type": "prose", "text": "Pour finir…" } ] } ] }
                """));
        mockMvc.perform(put("/api/prof/cours/{id}", coursId).with(teacher).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(contenu)))
                .andExpect(status().isNoContent());
        StringBuilder ids = new StringBuilder();
        for (UUID c : classes) {
            ids.append(ids.isEmpty() ? "" : ",").append('"').append(c).append('"');
        }
        mockMvc.perform(put("/api/prof/cours/{id}/portees", coursId).with(teacher).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classeIds\":[" + ids + "]}"))
                .andExpect(status().isNoContent());
        mockMvc.perform(post("/api/prof/cours/{id}/publier", coursId).with(teacher).with(csrf()))
                .andExpect(status().isOk());
        return coursId;
    }
}
