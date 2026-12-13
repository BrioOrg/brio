package fr.brio;

import fr.brio.identite.ClasseService;
import fr.brio.identite.domain.Compte;
import fr.brio.identite.infrastructure.CompteRepository;
import fr.brio.identite.infrastructure.RattachementRepository;
import fr.brio.identite.domain.StatutCompte;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@Transactional
class InscriptionIntegrationTest {

    @Autowired MockMvc mockMvc;
    @Autowired CompteRepository compteRepository;
    @Autowired RattachementRepository rattachementRepository;
    @Autowired ClasseService classeService;

    private UUID etablissementId;

    @BeforeEach
    void setup() {
        etablissementId = classeService.creerEtablissement(
                "Collège Test", null, "college", null, null).id();
    }

    @Test
    void authoringCatalogueIncludesSubjectsBeforePublication() throws Exception {
        mockMvc.perform(get("/api/catalogue").param("enseignant", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].matieres[?(@.matiereCode == 'svt')]").isNotEmpty())
                .andExpect(jsonPath("$[0].matieres[0].chapitres").isEmpty());
    }

    @Test
    void teacherPreferencesAreOptionalValidatedAndReplaceable() throws Exception {
        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motDePasse":"motdepasse123", "nom":"Martin", "email":"prof@ecole.fr",
                                 "matieres":["svt","mathematiques","svt"], "etablissementId":"%s"}
                                """.formatted(etablissementId)))
                .andExpect(status().isCreated());
        var teacher = compteRepository.findByIdentifiantConnexion("prof@ecole.fr").orElseThrow();
        var auth = user(teacher.getId().toString()).roles("ENSEIGNANT");
        String path = "/api/prof/matieres";
        mockMvc.perform(get(path).with(auth))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0]").value("mathematiques"))
                .andExpect(jsonPath("$[1]").value("svt"));
        mockMvc.perform(put(path).with(auth).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"matieres\":[\"anglais\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(put(path).with(auth).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"matieres\":[\"unknown\"]}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get(path).with(auth)).andExpect(jsonPath("$[0]").value("anglais"));
        mockMvc.perform(put(path).with(auth).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON).content("{\"matieres\":[]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
        mockMvc.perform(get(path).with(user(teacher.getId().toString()).roles("ELEVE")))
                .andExpect(status().isForbidden());
    }

    @Test
    void shouldCreateEnseignantAndReturnActif() throws Exception {
        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motDePasse":"motdepasse123",
                                 "nom":"Martin",
                                 "email":"Prof.Martin@ecole.fr",
                                 "etablissementId":"%s"}
                                """.formatted(etablissementId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("enseignant"))
                .andExpect(jsonPath("$.statut").value("actif"))
                .andExpect(jsonPath("$.nom").value("Martin"))
                .andExpect(jsonPath("$.email").value("prof.martin@ecole.fr"))
                .andExpect(jsonPath("$.identifiantConnexion").doesNotExist());

        // No identifiant to choose: the normalised e-mail is the login.
        var compte = compteRepository.findByIdentifiantConnexion("prof.martin@ecole.fr");
        assertThat(compte).isPresent();
        assertThat(compte.get().getStatut()).isEqualTo(StatutCompte.actif);
        assertThat(rattachementRepository.findByIdCompteId(compte.get().getId()))
                .extracting(r -> r.getId().etablissementId())
                .containsExactly(etablissementId);
    }

    @Test
    void shouldReturn422WhenEtablissementUnknown() throws Exception {
        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motDePasse":"motdepasse123",
                                 "nom":"Martin",
                                 "email":"martin@ecole.fr",
                                 "etablissementId":"%s"}
                                """.formatted(UUID.randomUUID())))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void shouldReturn400WhenEtablissementMissing() throws Exception {
        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motDePasse":"motdepasse123",
                                 "nom":"Martin",
                                 "email":"martin@ecole.fr"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldLetANewEnseignantLogInWithTheirEmail() throws Exception {
        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motDePasse":"motdepasse123",
                                 "nom":"Leroy",
                                 "email":"leroy@ecole.fr",
                                 "etablissementId":"%s"}
                                """.formatted(etablissementId)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/sessions")
                        .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                        .param("identifiant", "leroy@ecole.fr")
                        .param("mot_de_passe", "motdepasse123")
                        .with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("enseignant"));
    }

    @Test
    void shouldReturn409OnDuplicateEmail() throws Exception {
        String body = """
                {"motDePasse":"motdepasse123",
                 "nom":"Dupont",
                 "email":"dupont@ecole.fr",
                 "etablissementId":"%s"}
                """.formatted(etablissementId);

        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isConflict());
    }

    @Test
    void shouldReturn409WhenEmailDiffersOnlyByCase() throws Exception {
        // An account created before e-mail became the login: its identifiant is not its e-mail.
        compteRepository.save(
                Compte.creerEnseignant("prof.ancien", "{noop}motdepasse", "Ancien", "Ancien@ecole.fr"));

        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motDePasse":"motdepasse123",
                                 "nom":"Autre",
                                 "email":"ancien@ECOLE.fr",
                                 "etablissementId":"%s"}
                                """.formatted(etablissementId)))
                .andExpect(status().isConflict());
    }

    @Test
    void shouldReturn400WhenPasswordTooShort() throws Exception {
        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motDePasse":"court",
                                 "nom":"X",
                                 "email":"x@ecole.fr",
                                 "etablissementId":"%s"}
                                """.formatted(etablissementId)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void shouldReturn400WhenEmailInvalid() throws Exception {
        mockMvc.perform(post("/api/comptes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"motDePasse":"motdepasse123",
                                 "nom":"Y",
                                 "email":"pas-un-email",
                                 "etablissementId":"%s"}
                                """.formatted(etablissementId)))
                .andExpect(status().isBadRequest());
    }
}
