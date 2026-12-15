package fr.brio.devoirs.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import fr.brio.TestcontainersConfiguration;
import fr.brio.contenu.api.SectionCoursLue;
import fr.brio.devoirs.domain.Devoir;
import fr.brio.identite.ClasseService;
import fr.brio.identite.CompteService;
import fr.brio.identite.api.ClasseInfo;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.AopTestUtils;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * The last two sections of a reading land together (ADR 0056 §1). One read has recorded its
 * section and counted, and stays open before writing the status, while the other runs: the second
 * must wait for the first and see its section, or both write « en cours » and the reading never
 * ends. Counter-proof, played locally and
 * recorded in the PR: drop {@code FOR UPDATE} from {@code creerEtVerrouillerRendu} → red.
 */
@SpringBootTest
@ActiveProfiles("test")
@Import(TestcontainersConfiguration.class)
class LectureConcurrenceIntegrationTest {

    @Autowired RenduProjection projection;
    @Autowired DevoirRepository devoirs;
    @Autowired RenduSectionRepository renduSections;
    @Autowired ClasseService classeService;
    @Autowired CompteService compteService;
    @Autowired JdbcTemplate jdbc;
    @Autowired TransactionTemplate tx;

    @Test
    void givenTheLastTwoSectionsAtOnceWhenOneTransactionIsStillOpenThenTheOtherSeesItAndTheReadingIsDone()
            throws Exception {
        var etab = classeService.creerEtablissement(
                "Collège Test", null, "college", LocalDate.now().minusYears(1), "CONV-2025");
        ClasseInfo classe = classeService.creerClasse(etab.id(), "3e", "3e A", "2025-2026", null);
        String suffix = UUID.randomUUID().toString().substring(0, 8);
        UUID prof = compteService.creerEnseignant(
                "motdepasse123", "Prof " + suffix, "prof-" + suffix + "@example.fr", etab.id()).id();
        classeService.assignerEnseignantPrincipal(classe.id(), prof);
        UUID eleve = classeService.rejoindreParCode(
                classeService.genererCode(classe.id(), prof, 14, 40).code(), "motdepasse123", "Alice").id();
        UUID coursId = UUID.randomUUID();
        UUID devoirId = devoirs.save(new Devoir(classe.id(), prof, "Lire", null, Devoir.LECTURE,
                List.of("s1", "s2", "s3"), "cours", coursId.toString(), null, List.of(),
                Instant.now(), Instant.now().plusSeconds(86_400))).getId();

        // The listener is @Async behind its proxy: call the target, inside a transaction the test owns.
        RenduProjection cible = AopTestUtils.getUltimateTargetObject(projection);
        tx.executeWithoutResult(s -> cible.onSectionCoursLue(lu(eleve, coursId, "s1")));
        assertThat(statut(devoirId, eleve)).isEqualTo("en_cours");

        // T1 replays the projection's steps for s2 and stops between counting and writing the status,
        // the one window where two reads can each miss the other. T2 is the real projection for s3.
        List<String> visees = List.of("s1", "s2", "s3");
        CountDownLatch premiereComptee = new CountDownLatch(1);
        CountDownLatch secondeTerminee = new CountDownLatch(1);
        CompletableFuture<Void> premiere = CompletableFuture.runAsync(() -> tx.executeWithoutResult(s -> {
            UUID renduId = renduSections.creerEtVerrouillerRendu(devoirId, eleve);
            renduSections.enregistrer(renduId, "s2", Instant.now());
            boolean toutLu = renduSections.compterLues(renduId, visees) >= visees.size();
            premiereComptee.countDown();
            try {
                secondeTerminee.await(2, TimeUnit.SECONDS); // without the lock, T2 finishes meanwhile
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            renduSections.appliquer(renduId, toutLu ? "rendu" : "en_cours", toutLu ? Instant.now() : null);
        }));
        assertThat(premiereComptee.await(10, TimeUnit.SECONDS)).isTrue();
        CompletableFuture<Void> seconde = CompletableFuture.runAsync(() -> {
            tx.executeWithoutResult(s -> cible.onSectionCoursLue(lu(eleve, coursId, "s3")));
            secondeTerminee.countDown();
        });
        premiere.get(20, TimeUnit.SECONDS);
        seconde.get(20, TimeUnit.SECONDS);

        assertThat(statut(devoirId, eleve)).as("the last read must see the other one").isEqualTo("rendu");
    }

    private static SectionCoursLue lu(UUID eleve, UUID coursId, String section) {
        return new SectionCoursLue(eleve, coursId, section, Instant.now());
    }

    private String statut(UUID devoirId, UUID eleve) {
        return jdbc.queryForObject("SELECT statut FROM devoirs.rendus WHERE devoir_id = ? AND eleve_id = ?",
                String.class, devoirId, eleve);
    }
}
