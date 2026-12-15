package fr.brio.devoirs;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anySet;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import fr.brio.contenu.api.CoursAccesApi;
import fr.brio.contenu.api.ExerciceDevoirApi;
import fr.brio.devoirs.domain.Devoir;
import fr.brio.devoirs.infrastructure.DevoirRepository;
import fr.brio.devoirs.infrastructure.RenduRepository;
import fr.brio.identite.api.EnseignantContexteQuery;
import fr.brio.identite.api.InscriptionsQuery;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

/** Création d'un devoir par nature, dans une ou plusieurs classes (ADR 0056 §1, §4). */
class CreationDevoirServiceTest {

    private final UUID prof = UUID.randomUUID();
    private final UUID classeA = UUID.randomUUID();
    private final UUID classeB = UUID.randomUUID();
    private final UUID coursId = UUID.randomUUID();
    private final Instant echeance = Instant.now().plusSeconds(86_400);

    private DevoirRepository devoirs;
    private EnseignantContexteQuery enseignants;
    private CoursAccesApi cours;
    private ExerciceDevoirApi bibliotheque;
    private CreationDevoirService service;

    @BeforeEach
    void setup() {
        devoirs = mock(DevoirRepository.class);
        enseignants = mock(EnseignantContexteQuery.class);
        cours = mock(CoursAccesApi.class);
        bibliotheque = mock(ExerciceDevoirApi.class);
        DevoirExerciceService exercices = new DevoirExerciceService(bibliotheque, enseignants,
                mock(InscriptionsQuery.class), devoirs, mock(RenduRepository.class));
        service = new CreationDevoirService(devoirs, enseignants, cours, exercices);
        when(enseignants.classesEnseignees(prof)).thenReturn(Set.of(classeA, classeB));
        when(devoirs.save(any())).thenAnswer(call -> call.getArgument(0));
        when(cours.estAuteur(coursId, prof)).thenReturn(true);
        when(cours.estPublie(coursId)).thenReturn(true);
        when(cours.estVisiblePour(any(), anySet())).thenReturn(true);
        when(cours.sectionsPubliees(coursId)).thenReturn(Optional.of(List.of("s1", "s2", "s3")));
    }

    private NouveauDevoir devoir(String nature, UUID cours, List<UUID> exercices, List<String> sections,
                                 UUID bibliothequeId, List<UUID> classes) {
        return new NouveauDevoir(classes, "Titre", "Consigne", nature, cours, exercices, sections,
                bibliothequeId, null, echeance);
    }

    private List<Devoir> enregistres(int fois) {
        ArgumentCaptor<Devoir> capture = ArgumentCaptor.forClass(Devoir.class);
        verify(devoirs, times(fois)).save(capture.capture());
        return capture.getAllValues();
    }

    @Test
    void givenTwoClassesWhenAnExerciseIsGivenThenOneHomeworkPerClass() {
        UUID e1 = UUID.randomUUID();
        List<UUID> ids = service.creer(prof, devoir("exercice", coursId, List.of(e1), null, null,
                List.of(classeA, classeB, classeA)));

        assertThat(ids).hasSize(2);
        assertThat(enregistres(2)).extracting(Devoir::getClasseId).containsExactly(classeA, classeB);
        assertThat(enregistres(2)).allSatisfy(d -> {
            assertThat(d.getNature()).isEqualTo("exercice");
            assertThat(d.getExerciceIds()).containsExactly(e1);
            assertThat(d.getOuvreAt()).as("ouvert maintenant par défaut").isBeforeOrEqualTo(Instant.now());
        });
    }

    @Test
    void givenOneClassNotTaughtThenNothingIsCreated() {
        UUID autre = UUID.randomUUID();
        assertThatThrownBy(() -> service.creer(prof, devoir("consigne", null, null, null, null,
                List.of(classeA, autre))))
                .isInstanceOf(PasEnseignantDeLaClasseException.class);
        verify(devoirs, never()).save(any());
    }

    @Test
    void givenAReadingOfTheWholeCourseThenEveryPublishedSectionIsFrozen() {
        service.creer(prof, devoir("lecture", coursId, null, null, null, List.of(classeA)));

        Devoir lecture = enregistres(1).get(0);
        assertThat(lecture.getNature()).isEqualTo("lecture");
        assertThat(lecture.getSectionCles()).containsExactly("s1", "s2", "s3");
        assertThat(lecture.getSourceRef()).isEqualTo(coursId.toString());
        assertThat(lecture.nombreExercices()).isZero();
    }

    @Test
    void givenAReadingOfSomeSectionsThenOnlyThoseAreFrozenAndAnUnknownOneIsRefused() {
        service.creer(prof, devoir("lecture", coursId, null, List.of("s2", "s2"), null, List.of(classeA)));
        assertThat(enregistres(1).get(0).getSectionCles()).containsExactly("s2");

        assertThatThrownBy(() -> service.creer(prof, devoir("lecture", coursId, null, List.of("inconnue"),
                null, List.of(classeA))))
                .isInstanceOf(DevoirInvalideException.class);
    }

    @Test
    void givenACourseNotPublishedForOneOfTheClassesThenTheHomeworkIsRefused() {
        when(cours.estVisiblePour(coursId, Set.of(classeB))).thenReturn(false);

        assertThatThrownBy(() -> service.creer(prof, devoir("lecture", coursId, null, null, null,
                List.of(classeA, classeB))))
                .isInstanceOf(DevoirInvalideException.class)
                .hasMessageContaining("pas publié pour toutes les classes");
        verify(devoirs, never()).save(any());
    }

    @Test
    void givenSomeoneElsesCourseThenTheHomeworkIsRefused() {
        when(cours.estAuteur(coursId, prof)).thenReturn(false);

        assertThatThrownBy(() -> service.creer(prof, devoir("exercice", coursId, List.of(UUID.randomUUID()),
                null, null, List.of(classeA))))
                .isInstanceOf(DevoirInvalideException.class);
    }

    @Test
    void givenAFreeInstructionThenItTargetsNothingAndRefusesATarget() {
        service.creer(prof, devoir("consigne", null, null, null, null, List.of(classeA)));
        Devoir consigne = enregistres(1).get(0);
        assertThat(consigne.getNature()).isEqualTo("consigne");
        assertThat(consigne.getSourceType()).isEqualTo("aucune");
        assertThat(consigne.getSourceRef()).isNull();

        assertThatThrownBy(() -> service.creer(prof, devoir("consigne", coursId, null, null, null,
                List.of(classeA))))
                .isInstanceOf(DevoirInvalideException.class);
    }

    @Test
    void givenALibraryWrittenExerciseThenEachClassGetsItsOwnInstanceAsARendu() {
        UUID modele = UUID.randomUUID();
        when(bibliotheque.publier(any(), any(), any())).thenAnswer(call ->
                new ExerciceDevoirApi.Instance(UUID.randomUUID(), UUID.randomUUID(), true, false, false));

        List<UUID> ids = service.creer(prof, devoir("rendu", null, null, null, modele, List.of(classeA, classeB)));

        assertThat(ids).hasSize(2);
        verify(bibliotheque).publier(prof, classeA, modele);
        verify(bibliotheque).publier(prof, classeB, modele);
        assertThat(enregistres(2)).allSatisfy(d -> assertThat(d.getNature()).isEqualTo("rendu"));
    }

    @Test
    void givenALibraryExerciseOfTheWrongNatureThenTheHomeworkIsRefused() {
        when(bibliotheque.publier(any(), any(), any())).thenReturn(
                new ExerciceDevoirApi.Instance(UUID.randomUUID(), UUID.randomUUID(), false, false, false));

        assertThatThrownBy(() -> service.creer(prof, devoir("rendu", null, null, null, UUID.randomUUID(),
                List.of(classeA))))
                .isInstanceOf(DevoirInvalideException.class);
        verify(devoirs, never()).save(any());
    }

    @Test
    void givenADeadlineBeforeTheOpeningThenTheHomeworkIsRefused() {
        NouveauDevoir passe = new NouveauDevoir(List.of(classeA), "Titre", null, "consigne", null, null, null,
                null, Instant.now(), Instant.now().minusSeconds(60));

        assertThatThrownBy(() -> service.creer(prof, passe)).isInstanceOf(DevoirInvalideException.class);
    }

    @Test
    void givenAnUnknownNatureOrAChapterThenTheHomeworkIsRefused() {
        assertThatThrownBy(() -> service.creer(prof, devoir("chapitre", null, null, null, null, List.of(classeA))))
                .isInstanceOf(DevoirInvalideException.class);
    }
}
