package fr.brio;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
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
import fr.brio.contenu.CoursEditionService;
import fr.brio.contenu.CoursIntrouvableException;
import fr.brio.contenu.CoursLectureService;
import fr.brio.contenu.api.CreerBrouillonCommand;
import fr.brio.contenu.api.ExerciceDevoirApi;
import fr.brio.identite.ClasseService;
import fr.brio.identite.CompteService;
import fr.brio.identite.api.ClasseInfo;
import java.time.LocalDate;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.WebApplicationContext;

/**
 * HTTP wiring of the teacher authoring endpoints (ADR 0019 §4): a teacher creates, saves, scopes
 * and publishes a course; ownership and role are enforced. The teacher↔class link
 * ({@code enseignant_principal_id}) is set through {@link ClasseService#assignerEnseignantPrincipal}.
 */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ProfCoursControllerIntegrationTest {

    @Autowired WebApplicationContext webApplicationContext;
    @Autowired ClasseService classeService;
    @Autowired CompteService compteService;
    @Autowired CoursEditionService coursEditionService;
    @Autowired ObjectMapper objectMapper;
    @Autowired CoursLectureService lecture;
    @Autowired ExerciceDevoirApi devoirs;

    MockMvc mockMvc;

    private UUID etablissementId;
    private UUID teacher;
    private ClasseInfo classeA;

    @BeforeEach
    void setup() {
        mockMvc = webAppContextSetup(webApplicationContext).apply(springSecurity()).build();

        var etab = classeService.creerEtablissement(
                "Collège Test", null, "college", LocalDate.now().minusYears(1), "CONV-2025");
        etablissementId = etab.id();
        classeA = classeService.creerClasse(etab.id(), "3e", "3e A", "2025-2026", null);

        // A real, active teacher account — StatutCheckFilter re-checks statut on every request.
        teacher = creerEnseignant();
        classeService.assignerEnseignantPrincipal(classeA.id(), teacher);
    }

    private UUID creerEnseignant() {
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        return compteService.creerEnseignant(
                "motdepasse123", "Prof " + suffix, "prof-" + suffix + "@example.fr", etablissementId).id();
    }

    @Test
    void shouldCreateSaveScopeAndPublishACourse() throws Exception {
        UUID coursId = creerCours();

        mockMvc.perform(put("/api/prof/cours/{id}", coursId).with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                objectMapper.createObjectNode().put("titre", "Pythagore")
                                        .set("content", draftContent()))))
                .andExpect(status().isNoContent());

        mockMvc.perform(put("/api/prof/cours/{id}/portees", coursId).with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classeIds\":[\"" + classeA.id() + "\"]}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(post("/api/prof/cours/{id}/publier", coursId).with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(1));
    }

    @Test
    void shouldListTheTeachersOwnCourses() throws Exception {
        UUID coursId = creerCours();

        mockMvc.perform(get("/api/prof/cours").with(user(teacher.toString()).roles("ENSEIGNANT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(coursId.toString()))
                .andExpect(jsonPath("$[0].statut").value("brouillon"))
                .andExpect(jsonPath("$[0].niveauCode").value("3e"));
    }

    @Test
    void shouldLoadACourseForEditingWithContentAndScopes() throws Exception {
        UUID coursId = creerCours();

        mockMvc.perform(put("/api/prof/cours/{id}", coursId).with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                objectMapper.createObjectNode().put("titre", "Pythagore")
                                        .set("content", draftContent()))))
                .andExpect(status().isNoContent());
        mockMvc.perform(put("/api/prof/cours/{id}/portees", coursId).with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classeIds\":[\"" + classeA.id() + "\"]}"))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/prof/cours/{id}", coursId).with(user(teacher.toString()).roles("ENSEIGNANT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(coursId.toString()))
                .andExpect(jsonPath("$.content.title").value("Pythagore"))
                .andExpect(jsonPath("$.classeIds[0]").value(classeA.id().toString()));
    }

    @Test
    void shouldNotLoadSomeoneElsesCourse() throws Exception {
        UUID foreignCours = coursEditionService.creerBrouillon(new CreerBrouillonCommand(
                UUID.randomUUID(), UUID.randomUUID(), "Pas à moi", "3e", "mathematiques", draftContent()));

        mockMvc.perform(get("/api/prof/cours/{id}", foreignCours)
                        .with(user(teacher.toString()).roles("ENSEIGNANT")))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldListTheTeachersClasses() throws Exception {
        mockMvc.perform(get("/api/prof/classes").with(user(teacher.toString()).roles("ENSEIGNANT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(classeA.id().toString()))
                .andExpect(jsonPath("$[0].libelle").value("3e A"));
    }

    @Test
    void shouldRefuseScopingToAClassTheTeacherDoesNotRun() throws Exception {
        UUID coursId = creerCours();

        mockMvc.perform(put("/api/prof/cours/{id}/portees", coursId).with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"classeIds\":[\"" + UUID.randomUUID() + "\"]}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldRejectPublishingSomeoneElsesCourse() throws Exception {
        UUID foreignCours = coursEditionService.creerBrouillon(new CreerBrouillonCommand(
                UUID.randomUUID(), UUID.randomUUID(), "Pas à moi", "3e", "mathematiques", draftContent()));

        mockMvc.perform(post("/api/prof/cours/{id}/publier", foreignCours)
                        .with(user(teacher.toString()).roles("ENSEIGNANT")).with(csrf()))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldLetATeacherWithoutAClassStartACourseInTheirEtablissement() throws Exception {
        UUID teacherWithoutClass = creerEnseignant();
        mockMvc.perform(post("/api/prof/cours").with(user(teacherWithoutClass.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(creerBody()))
                .andExpect(status().isCreated());
    }

    @Test
    void shouldAskWhichEtablissementWhenTheTeacherHasSeveral() throws Exception {
        UUID second = classeService.creerEtablissement("Lycée Voisin", null, "lycee", null, null).id();
        classeService.rattacher(teacher, second);

        mockMvc.perform(post("/api/prof/cours").with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(creerBody()))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(post("/api/prof/cours").with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(creerBody(second)))
                .andExpect(status().isCreated());
    }

    @Test
    void shouldRefuseACourseInAnEtablissementTheTeacherDoesNotBelongTo() throws Exception {
        UUID etranger = classeService.creerEtablissement("Collège Ailleurs", null, "college", null, null).id();

        mockMvc.perform(post("/api/prof/cours").with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(creerBody(etranger)))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldRejectANonTeacher() throws Exception {
        var code = classeService.genererCode(classeA.id(), teacher, 14, 40);
        UUID eleve = classeService.rejoindreParCode(code.code(), "motdepasse123", "Alice").id();

        mockMvc.perform(get(BANK).with(user(eleve.toString()).roles("ELEVE")))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/prof/cours").with(user(eleve.toString()).roles("ELEVE"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON).content(creerBody()))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldRequireAuthentication() throws Exception {
        mockMvc.perform(post("/api/prof/cours").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(creerBody()))
                .andExpect(status().isUnauthorized());
    }

    private UUID creerCours() throws Exception {
        String body = mockMvc.perform(post("/api/prof/cours").with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON).content(creerBody()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.coursId").exists())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(objectMapper.readTree(body).path("coursId").asText());
    }

    private String creerBody() {
        return "{\"titre\":\"Pythagore\",\"niveauCode\":\"3e\",\"matiereCode\":\"mathematiques\"}";
    }

    private String creerBody(UUID etablissementId) {
        return "{\"titre\":\"Pythagore\",\"niveauCode\":\"3e\",\"matiereCode\":\"mathematiques\","
                + "\"etablissementId\":\"" + etablissementId + "\"}";
    }

    private JsonNode draftContent() throws Exception {
        return objectMapper.readTree("""
                {
                  "schemaVersion": 1,
                  "id": "cours-enseignant",
                  "title": "Pythagore",
                  "sections": [
                    { "id": "s1", "title": "Leçon", "kind": "lesson", "blocks": [
                      { "id": "p1", "type": "prose", "text": "Bonjour" },
                      { "id": "ex-num", "type": "exercise", "exerciseType": "numeric",
                        "prompt": "Hypoténuse de 3 et 4 ?",
                        "competencies": ["c4.geo.pythagore.calculer"],
                        "answer": 5, "tolerance": 0.01 }
                    ] }
                  ]
                }
                """);
    }

    private static final String BANK = "/api/prof/bibliotheque";
    private static final String NUMERIC = """
            {"titre":"Somme","niveauCode":"3e","matiereCode":"mathematiques",
             "block":{"type":"exercise","exerciseType":"numeric","prompt":"2 + 3 ?","answer":5,"tolerance":0}}
            """;

    private UUID enregistrerExercice(String body) throws Exception {
        var result = mockMvc.perform(post(BANK).with(user(teacher.toString()).roles("ENSEIGNANT")).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.createdAt").isString())
                .andReturn();
        return UUID.fromString(objectMapper.readTree(result.getResponse().getContentAsByteArray()).get("id").asText());
    }

    @Test
    void shouldResolveOnlyOwnResourcesAndFreezePublishedAnswersEvenAfterArchive() throws Exception {
        UUID id = enregistrerExercice(NUMERIC);
        UUID other = creerEnseignant();
        mockMvc.perform(get(BANK).with(user(other.toString()).roles("ENSEIGNANT")))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mockMvc.perform(put(BANK + "/{id}", id).with(user(other.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON).content(NUMERIC))
                .andExpect(status().isNotFound());
        var doc = objectMapper.readTree("""
                {"schemaVersion":1,"id":"calcul","title":"Calcul","sections":[
                    {"id":"sommes","title":"Sommes","kind":"exercises","blocks":[
                        {"type":"exercise","id":"a","libraryId":"%s"}]}]}
                """.formatted(id));
        UUID tentative = coursEditionService.creerBrouillon(new CreerBrouillonCommand(
                other, etablissementId, "Calcul", "3e", "mathematiques", doc));
        mockMvc.perform(get("/api/prof/cours/{id}", tentative).with(user(other.toString()).roles("ENSEIGNANT")))
                .andExpect(status().isNotFound());
        UUID cours = coursEditionService.creerBrouillon(new CreerBrouillonCommand(
                teacher, etablissementId, "Calcul", "3e", "mathematiques", doc));
        coursEditionService.publier(cours, teacher);
        mockMvc.perform(put(BANK + "/{id}", id).with(user(teacher.toString()).roles("ENSEIGNANT"))
                        .with(csrf()).contentType(MediaType.APPLICATION_JSON)
                        .content(NUMERIC.replace("2 + 3", "3 + 2")))
                .andExpect(status().isOk());
        mockMvc.perform(delete(BANK + "/{id}", id).with(user(teacher.toString()).roles("ENSEIGNANT")).with(csrf()))
                .andExpect(status().isNoContent());
        mockMvc.perform(get(BANK).with(user(teacher.toString()).roles("ENSEIGNANT")))
                .andExpect(jsonPath("$").isEmpty());
        mockMvc.perform(get("/api/prof/cours/{id}", cours).with(user(teacher.toString()).roles("ENSEIGNANT")))
                .andExpect(jsonPath("$.content.sections[0].blocks[0].prompt").value("3 + 2 ?"));
        assertThat(lecture.contenuPublie(cours).orElseThrow().toString())
                .contains("2 + 3 ?").doesNotContain("answer", "libraryId");
        coursEditionService.publier(cours, teacher);
        assertThat(lecture.contenuPublie(cours).orElseThrow().toString()).contains("3 + 2 ?");
    }

    @Test
    void shouldCreatePrivateImmutableAssignmentsWithDistinctExerciseIds() throws Exception {
        UUID id = enregistrerExercice(NUMERIC);
        var first = devoirs.publier(teacher, classeA.id(), id);
        var second = devoirs.publier(teacher, classeA.id(), id);
        assertThat(first.exerciceId()).isNotEqualTo(second.exerciceId());
        assertThat(lecture.estVisiblePour(first.coursId(), Set.of(classeA.id()))).isTrue();
        assertThat(lecture.estVisiblePour(first.coursId(), Set.of(UUID.randomUUID()))).isFalse();
        assertThat(lecture.coursVisiblesPour(Set.of(classeA.id()))).isEmpty();
        assertThat(coursEditionService.listerCoursDe(teacher)).isEmpty();
        assertThatThrownBy(() -> coursEditionService.publier(first.coursId(), teacher))
                .isInstanceOf(CoursIntrouvableException.class);
    }

    @Test
    void shouldKeepWrittenCorrectionOutsideTheHomeworkDocument() throws Exception {
        UUID id = enregistrerExercice("""
                {"titre":"Somme","niveauCode":"3e","matiereCode":"mathematiques",
                 "block":{"type":"written","modeCorrection":"enseignant","enonce":"Expliquez 2 + 3.",
                          "corrige":"La somme vaut cinq."}}
                """);
        var snapshot = devoirs.publier(teacher, classeA.id(), id);
        assertThat(snapshot.redige()).isTrue();
        assertThat(snapshot.revueEnseignant()).isTrue();
        mockMvc.perform(get("/api/prof/exercices-rediges").with(user(teacher.toString()).roles("ENSEIGNANT")))
                .andExpect(jsonPath("$[0].bibliotheque").value(true));
        assertThat(lecture.contenuPublie(snapshot.coursId()).orElseThrow().toString())
                .contains("Somme").doesNotContain("cinq", "corrige");
    }
}
