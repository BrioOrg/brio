package fr.brio.devoirs;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import fr.brio.contenu.api.ExerciceDevoirApi;
import fr.brio.devoirs.domain.Devoir;
import fr.brio.devoirs.domain.Rendu;
import fr.brio.devoirs.infrastructure.DevoirRepository;
import fr.brio.devoirs.infrastructure.RenduRepository;
import fr.brio.identite.api.EnseignantContexteQuery;
import fr.brio.identite.api.InscriptionsQuery;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;

class DevoirExerciceServiceTest {

    private final ExerciceDevoirApi bank = mock(ExerciceDevoirApi.class);
    private final EnseignantContexteQuery teachers = mock(EnseignantContexteQuery.class);
    private final InscriptionsQuery members = mock(InscriptionsQuery.class);
    private final DevoirRepository homework = mock(DevoirRepository.class);
    private final RenduRepository submissions = mock(RenduRepository.class);
    private final DevoirExerciceService service =
            new DevoirExerciceService(bank, teachers, members, homework, submissions);
    private final UUID teacher = UUID.randomUUID();
    private final UUID student = UUID.randomUUID();
    private final UUID group = UUID.randomUUID();
    private final UUID resource = UUID.randomUUID();
    private final UUID instance = UUID.randomUUID();
    private final UUID course = UUID.randomUUID();
    private final Instant due = Instant.now().plusSeconds(3600);

    @Test
    void rejectsOtherTeachersBeforeCreatingAnInstance() {
        assertThatThrownBy(() -> service.assigner(teacher, group, resource, "DM", null, due))
                .isInstanceOf(PasEnseignantDeLaClasseException.class);
        verifyNoInteractions(bank, homework);
    }

    @ParameterizedTest
    @ValueSource(strings = {"exercice", "papier", "redige"})
    void storesOnlyTheFrozenInstance(String source) {
        boolean written = source.equals("redige");
        when(teachers.classesEnseignees(teacher)).thenReturn(Set.of(group));
        when(bank.publier(teacher, group, resource)).thenReturn(
                new ExerciceDevoirApi.Instance(course, instance, written, source.equals("papier"), written));
        when(homework.save(any())).thenAnswer(call -> call.getArgument(0));
        service.assigner(teacher, group, resource, "DM", "Consigne", due);
        var saved = ArgumentCaptor.forClass(Devoir.class);
        verify(homework).save(saved.capture());
        var assignment = saved.getValue();
        assertThat(assignment.getSourceType()).isEqualTo(source);
        assertThat(assignment.getNature()).isEqualTo(source.equals("exercice") ? "exercice" : "rendu");
        assertThat(assignment.getSourceRef()).isEqualTo((written ? instance : course).toString());
        assertThat(assignment.getExerciceIds()).containsExactly(instance);
        assertThat(assignment.getExerciceRevueId()).isEqualTo(written ? instance : null);
        assertThat(assignment.getEcheanceAt()).isEqualTo(due);
    }

    @Test
    void paperCompletionRequiresMembershipAndDoesNotInventAGrade() {
        var paper = new Devoir(group, teacher, "DM", null, "rendu", null, "papier", course.toString(),
                1, List.of(instance), Instant.now(), due);
        when(homework.findById(resource)).thenReturn(Optional.of(paper));
        assertThatThrownBy(() -> service.terminerSurPapier(student, resource))
                .isInstanceOf(DevoirNotFoundException.class);
        verifyNoInteractions(submissions);
        when(members.classesDeLEleve(student)).thenReturn(Set.of(group));
        service.terminerSurPapier(student, resource);
        var saved = ArgumentCaptor.forClass(Rendu.class);
        verify(submissions).save(saved.capture());
        assertThat(saved.getValue().getStatut()).isEqualTo("rendu");
        assertThat(saved.getValue().getScore()).isNull();
    }

    @Test
    void paperEndpointCannotCompleteAGradedExercise() {
        var graded = new Devoir(group, teacher, "DM", null, "exercice", null, "exercice", course.toString(),
                1, List.of(instance), Instant.now(), due);
        when(homework.findById(resource)).thenReturn(Optional.of(graded));
        when(members.classesDeLEleve(student)).thenReturn(Set.of(group));
        assertThatThrownBy(() -> service.terminerSurPapier(student, resource))
                .isInstanceOf(DevoirNotFoundException.class);
        verifyNoInteractions(submissions);
    }
}
