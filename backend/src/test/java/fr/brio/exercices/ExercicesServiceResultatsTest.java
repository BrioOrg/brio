package fr.brio.exercices;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.api.CoursAccesApi;
import fr.brio.contenu.api.ExerciceContentApi;
import fr.brio.exercices.infrastructure.EvaluatorDispatcher;
import fr.brio.exercices.infrastructure.SoumissionRepository;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

class ExercicesServiceResultatsTest {
    private final SoumissionRepository soumissions = mock(SoumissionRepository.class);
    private final ExercicesService service = new ExercicesService(mock(ExerciceContentApi.class),
            mock(EvaluatorDispatcher.class), soumissions, new ObjectMapper(),
            mock(ApplicationEventPublisher.class), mock(CoursAccesApi.class));

    @AfterEach
    void logOut() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void shouldTellSolvedFromAttemptedAndLeaveOutTheRest() {
        logIn("eleve");
        UUID solved = UUID.randomUUID();
        UUID attempted = UUID.randomUUID();
        UUID untouched = UUID.randomUUID();
        var ids = Set.of(solved, attempted, untouched);
        when(soumissions.findTentes("eleve", ids)).thenReturn(List.of(solved, attempted));
        when(soumissions.findReussis("eleve", ids)).thenReturn(List.of(solved));

        assertThat(service.resultats(ids)).containsExactly(
                new ResultatExercice(solved, true), new ResultatExercice(attempted, false));
    }

    @Test
    void shouldNotQueryWithoutExercises() {
        logIn("eleve");
        assertThat(service.resultats(Set.of())).isEmpty();
        verifyNoInteractions(soumissions);
    }

    @Test
    void shouldRefuseAnAnonymousReader() {
        assertThatThrownBy(() -> service.resultats(Set.of(UUID.randomUUID())))
                .isInstanceOf(NotAuthenticatedException.class);
    }

    private static void logIn(String ref) {
        SecurityContextHolder.getContext()
                .setAuthentication(new UsernamePasswordAuthenticationToken(ref, null, List.of()));
    }
}
