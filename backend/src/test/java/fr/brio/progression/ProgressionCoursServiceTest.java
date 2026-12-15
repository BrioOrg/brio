package fr.brio.progression;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import fr.brio.contenu.api.SectionCoursLue;
import fr.brio.exercices.api.SoumissionEnregistree;
import fr.brio.progression.infrastructure.CoursProgressionRepository;
import fr.brio.progression.infrastructure.CoursProgressionRepository.Faits;
import fr.brio.progression.infrastructure.CoursProgressionRepository.Structure;
import fr.brio.progression.infrastructure.EvenementXpRepository;
import fr.brio.progression.infrastructure.SerieRepository;
import fr.brio.progression.infrastructure.SoldeRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Rules of course progression without a database (ADR 0050 §5); races are in the integration tests. */
class ProgressionCoursServiceTest {

    private final UUID eleve = UUID.randomUUID();
    private final UUID coursId = UUID.randomUUID();

    private CoursProgressionRepository cours;
    private EvenementXpRepository evenements;
    private SoldeRepository soldes;
    private ProgressionCoursService service;

    @BeforeEach
    void setup() {
        cours = mock(CoursProgressionRepository.class);
        evenements = mock(EvenementXpRepository.class);
        soldes = mock(SoldeRepository.class);
        service = new ProgressionCoursService(cours, evenements, soldes, mock(SerieRepository.class));
    }

    // ── completion and percentage ─────────────────────────────────────────────

    @Test
    void givenAllSectionsReadThenDoneExactlyFromEightyPercentOfExercises() {
        Structure s = new Structure(2, 5);
        assertThat(ProgressionCoursService.conditionTerminee(s, new Faits(2, 3, false))).isFalse();
        assertThat(ProgressionCoursService.conditionTerminee(s, new Faits(2, 4, false))).isTrue();
        assertThat(ProgressionCoursService.conditionTerminee(s, new Faits(1, 5, false))).as("a section left").isFalse();
    }

    @Test
    void givenNoExerciseThenAllSectionsAreEnoughAndNoSectionIsNeverDone() {
        assertThat(ProgressionCoursService.conditionTerminee(new Structure(2, 0), new Faits(2, 0, false))).isTrue();
        assertThat(ProgressionCoursService.conditionTerminee(new Structure(0, 0), new Faits(0, 0, false))).isFalse();
    }

    @Test
    void percentageCountsSectionsAndExercisesAndReadsHundredOnceDone() {
        assertThat(ProgressionCoursService.pourcentage(new Structure(4, 0), new Faits(2, 0, false), false)).isEqualTo(50);
        assertThat(ProgressionCoursService.pourcentage(new Structure(2, 1), new Faits(1, 0, false), false)).isEqualTo(33);
        assertThat(ProgressionCoursService.pourcentage(new Structure(2, 2), new Faits(1, 0, false), true)).isEqualTo(100);
        assertThat(ProgressionCoursService.pourcentage(new Structure(0, 0), new Faits(0, 0, false), false)).isZero();
        assertThat(ProgressionCoursService.pourcentage(new Structure(2, 0), new Faits(5, 0, false), false))
                .as("never above 100").isEqualTo(100);
    }

    // ── gauge ─────────────────────────────────────────────────────────────────

    @Test
    void givenNoRowOfTheStudentThenNoGaugeEvenForAProjectedCourse() {
        when(cours.structure(coursId)).thenReturn(Optional.of(new Structure(3, 0)));
        when(cours.aDesLignes(eleve, coursId)).thenReturn(false);

        assertThat(service.jauge(eleve, coursId)).isEmpty();
        verify(cours, never()).faits(any(), any());
    }

    @Test
    void givenAnUnprojectedCourseThenNoGauge() {
        when(cours.structure(coursId)).thenReturn(Optional.empty());
        assertThat(service.jauge(eleve, coursId)).isEmpty();
    }

    @Test
    void givenRowsThenTheGaugeIsTheStudentsFactsAgainstTheCurrentVersion() {
        when(cours.structure(coursId)).thenReturn(Optional.of(new Structure(4, 0)));
        when(cours.aDesLignes(eleve, coursId)).thenReturn(true);
        when(cours.faits(eleve, coursId)).thenReturn(new Faits(1, 0, false));

        assertThat(service.jauge(eleve, coursId)).get()
                .satisfies(j -> {
                    assertThat(j.pourcentage()).isEqualTo(25);
                    assertThat(j.sectionsLues()).isEqualTo(1);
                    assertThat(j.sectionsTotal()).isEqualTo(4);
                    assertThat(j.termine()).isFalse();
                });
    }

    // ── submissions ───────────────────────────────────────────────────────────

    @Test
    void givenAMissOrAChapterSubmissionThenNothingIsRecordedForACourse() {
        service.enregistrerReussite(soumission(false, coursId, "e1"));
        service.enregistrerReussite(soumission(true, null, null));
        service.enregistrerReussite(soumission(true, coursId, null));
        verifyNoInteractions(cours);
    }

    @Test
    void givenACourseSolveOrSectionReadThenNoXpIsEverAwarded() {
        // « Ma classe » earns no XP (ADR 0056 §5): neither fact touches the XP journal.
        when(cours.structure(coursId)).thenReturn(Optional.of(new Structure(2, 1)));
        when(cours.faits(eleve, coursId)).thenReturn(new Faits(1, 1, false));

        service.enregistrerReussite(soumission(true, coursId, "e1"));
        service.onSectionCoursLue(new SectionCoursLue(eleve, coursId, "s1", Instant.now()));

        verify(cours).enregistrerExerciceReussi(eq(eleve), eq(coursId), eq("e1"), any());
        verify(cours).enregistrerSectionLue(eq(eleve), eq(coursId), eq("s1"), any());
        verifyNoInteractions(evenements, soldes); // no cap read, no balance lock, no award
    }

    private SoumissionEnregistree soumission(boolean correct, UUID cours, String cle) {
        return new SoumissionEnregistree(eleve, UUID.randomUUID(), UUID.randomUUID(), null, correct, correct ? 1 : 0,
                true, List.of(), null, Instant.now(), cours, cle);
    }
}
