package fr.brio.exercices.rediges;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import fr.brio.contenu.api.ChapitreContentApi;
import fr.brio.contenu.api.CoursAccesApi;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.ApplicationEventPublisher;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

class ExercicesRedigesServiceTest {
    private static final UUID STUDENT = UUID.randomUUID();

    @Test
    void shouldListOnlyPublishedCatalogueExercisesInTheSelectedSubjectAndLevel() throws Exception {
        var catalogue = new CatalogueExercicesRediges(new ObjectMapper());
        var chapters = mock(ChapitreContentApi.class);
        var repository = mock(ExercicesRedigesRepository.class);
        var service = new ExercicesRedigesService(mock(CoursAccesApi.class), chapters, catalogue,
                repository, Clock.systemUTC(), mock(RetourExerciceApi.class),
                mock(ApplicationEventPublisher.class));

        assertThat(service.listerCatalogue(STUDENT, "5e", "mathematiques")).isEmpty();
        when(chapters.estPublie("5e", "mathematiques", "developper-reduire")).thenReturn(true);

        var exercises = service.listerCatalogue(STUDENT, "5e", "mathematiques");
        assertThat(exercises).hasSize(1);
        assertThat(exercises.getFirst().titre()).isEqualTo("Le périmètre du jardin");
        assertThat(exercises.getFirst().niveau()).isEqualTo("5e");
        assertThat(exercises.getFirst().matiere()).isEqualTo("mathematiques");
        assertThat(exercises.getFirst().slug()).isEqualTo("developper-reduire");
        assertThat(service.listerCatalogue(STUDENT, "5e", "francais")).isEmpty();
        assertThat(service.listerCatalogue(STUDENT, "3e", "mathematiques")).isEmpty();

        var serialized = new ObjectMapper().valueToTree(exercises.getFirst());
        assertThat(serialized.size()).isEqualTo(6);
        assertThat(exercises.getFirst().remis()).isFalse();
        when(repository.remis(eq(STUDENT), any())).thenReturn(java.util.Set.of(exercises.getFirst().id()));
        assertThat(service.listerCatalogue(STUDENT, "5e", "mathematiques").getFirst().remis()).isTrue();
        assertThat(serialized.has("enonce")).isFalse();
        assertThat(serialized.has("corrige")).isFalse();
        assertThat(serialized.has("reponseAttendue")).isFalse();
    }

    @Test
    void shouldGiveTheSolutionStepsOnlyWithTheStudentCopyOfTheSameVersion() throws Exception {
        var id = UUID.fromString("c04b7811-a470-464e-876d-b1b44d78d002");
        var student = UUID.randomUUID();
        var chapters = mock(ChapitreContentApi.class);
        var repository = mock(ExercicesRedigesRepository.class);
        when(chapters.estPublie("5e", "mathematiques", "developper-reduire")).thenReturn(true);
        when(repository.copie(id, student)).thenReturn(Optional.empty());
        var service = new ExercicesRedigesService(mock(CoursAccesApi.class), chapters,
                new CatalogueExercicesRediges(new ObjectMapper()), repository, Clock.systemUTC(),
                mock(RetourExerciceApi.class), mock(ApplicationEventPublisher.class));

        var before = service.lire(id, student);
        assertThat(before.scene()).isEqualTo("jardin");
        assertThat(before.etapesCorrige()).isNull();
        assertThat(before.corrige()).isNull();

        when(repository.copie(id, student)).thenReturn(Optional.of(copie(before.version(), student)));
        assertThat(service.lire(id, student).etapesCorrige()).hasSize(3);

        when(repository.copie(id, student)).thenReturn(Optional.of(copie(before.version() + 1, student)));
        var otherVersion = service.lire(id, student);
        assertThat(otherVersion.etapesCorrige()).isNull();
        assertThat(otherVersion.corrige()).isEqualTo("Corrigé conservé");
    }

    private static ExercicesRedigesRepository.Copie copie(int version, UUID student) {
        return new ExercicesRedigesRepository.Copie(version, student, "Titre", "Énoncé", "Corrigé conservé", null,
                "4x+6", true, Instant.now(), false, null, null);
    }

    @Test
    void shouldRejectMissingOrBlankCatalogueScope() {
        var service = new ExercicesRedigesService(mock(CoursAccesApi.class), mock(ChapitreContentApi.class),
                mock(CatalogueExercicesRediges.class), mock(ExercicesRedigesRepository.class), Clock.systemUTC(),
                mock(RetourExerciceApi.class), mock(ApplicationEventPublisher.class));

        for (String invalid : new String[] { null, "", "  ", "x".repeat(129) }) {
            assertThatThrownBy(() -> service.listerCatalogue(STUDENT, "5e", invalid))
                    .isInstanceOf(ExerciceRedigeException.class)
                    .hasMessage("Choisis un niveau et une matière.");
            assertThatThrownBy(() -> service.listerCatalogue(STUDENT, invalid, "mathematiques"))
                    .isInstanceOf(ExerciceRedigeException.class);
        }
    }

    @Test
    void shouldAccept128CharacterScopeValuesAndReject129CharactersForEitherParameter() throws Exception {
        var service = new ExercicesRedigesService(mock(CoursAccesApi.class), mock(ChapitreContentApi.class),
                new CatalogueExercicesRediges(new ObjectMapper()), mock(ExercicesRedigesRepository.class),
                Clock.systemUTC(), mock(RetourExerciceApi.class), mock(ApplicationEventPublisher.class));

        assertThat(service.listerCatalogue(STUDENT, "5e", "x".repeat(128))).isEmpty();
        assertThat(service.listerCatalogue(STUDENT, "x".repeat(128), "mathematiques")).isEmpty();
        assertThatThrownBy(() -> service.listerCatalogue(STUDENT, "5e", "x".repeat(129)))
                .isInstanceOf(ExerciceRedigeException.class)
                .hasMessage("Choisis un niveau et une matière.");
        assertThatThrownBy(() -> service.listerCatalogue(STUDENT, "x".repeat(129), "mathematiques"))
                .isInstanceOf(ExerciceRedigeException.class)
                .hasMessage("Choisis un niveau et une matière.");
    }

    @Test
    void earlyClosureRemainsImmediateWhenPostgresRoundsTimestamps() {
        var now = Instant.parse("2026-11-27T09:00:00.123456789Z");
        var id = UUID.randomUUID();
        var courseId = UUID.randomUUID();
        var authorId = UUID.randomUUID();
        var deadline = now.plusSeconds(3_600);
        var courses = mock(CoursAccesApi.class);
        var repository = mock(ExercicesRedigesRepository.class);
        var persistedClosure = new AtomicReference<Instant>();

        when(courses.estAuteur(courseId, authorId)).thenReturn(true);
        when(repository.verrouiller(id)).thenReturn(Optional.of(new ExerciceRedige(id, 1, courseId, authorId,
                null, null, null, "Dérivée", "Calcule la dérivée.", "2x", "La dérivée vaut $2x$.",
                ExerciceRedige.ModeCorrection.automatique, false, null, deadline, now.minusSeconds(60), null, null, false)));
        doAnswer(invocation -> {
            Instant written = invocation.getArgument(1);
            persistedClosure.set(written.plusNanos(500).truncatedTo(ChronoUnit.MICROS));
            return null;
        }).when(repository).cloturer(eq(id), any(Instant.class));
        when(repository.trouver(id)).thenAnswer(invocation -> Optional.of(new ExerciceRedige(id, 1, courseId, authorId,
                null, null, null, "Dérivée", "Calcule la dérivée.", "2x", "La dérivée vaut $2x$.",
                ExerciceRedige.ModeCorrection.automatique, false, null, deadline, now.minusSeconds(60),
                persistedClosure.get(), null, false)));
        var service = new ExercicesRedigesService(courses, mock(ChapitreContentApi.class),
                mock(CatalogueExercicesRediges.class), repository, Clock.fixed(now, ZoneOffset.UTC),
                mock(RetourExerciceApi.class), mock(ApplicationEventPublisher.class));

        var result = service.cloturer(id, authorId);

        assertThat(result.cloture()).isTrue();
        assertThat(result.echeance()).isEqualTo(now.truncatedTo(ChronoUnit.MICROS));
    }
}
