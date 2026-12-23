package fr.brio.exercices;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.api.AccesCours;
import fr.brio.contenu.api.CoursAccesApi;
import fr.brio.contenu.api.ExerciceContentApi;
import fr.brio.contenu.api.ExerciceDefinition;
import fr.brio.exercices.api.SoumissionEnregistree;
import fr.brio.exercices.domain.EvaluationResult;
import fr.brio.exercices.domain.Soumission;
import fr.brio.exercices.infrastructure.EvaluatorDispatcher;
import fr.brio.exercices.infrastructure.SoumissionRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExercicesService {

    private final ExerciceContentApi exerciceContentApi;
    private final EvaluatorDispatcher dispatcher;
    private final SoumissionRepository soumissionRepository;
    private final ObjectMapper objectMapper;
    private final ApplicationEventPublisher events;
    private final CoursAccesApi coursAccesApi;

    ExercicesService(
            ExerciceContentApi exerciceContentApi,
            EvaluatorDispatcher dispatcher,
            SoumissionRepository soumissionRepository,
            ObjectMapper objectMapper,
            ApplicationEventPublisher events,
            CoursAccesApi coursAccesApi) {
        this.exerciceContentApi = exerciceContentApi;
        this.dispatcher = dispatcher;
        this.soumissionRepository = soumissionRepository;
        this.objectMapper = objectMapper;
        this.events = events;
        this.coursAccesApi = coursAccesApi;
    }

    @Transactional
    public SoumissionResult soumettre(UUID exerciceId, JsonNode answer) {
        String studentRef = resolveStudentRef();

        ExerciceDefinition definition = exerciceContentApi.findById(exerciceId)
                .orElseThrow(() -> new ExerciceNotFoundException(exerciceId));
        verifierAccesAuCours(studentRef, definition);

        // Computed before persisting the current submission, so it reflects prior attempts only — on
        // every version of a teacher-course exercise, so a republication is not a fresh first try.
        boolean premiereTentative = !(definition.coursId() == null
                ? soumissionRepository.existsByStudentRefAndExerciceId(studentRef, exerciceId)
                : soumissionRepository.existsByStudentRefAndExerciceIdIn(
                        studentRef, exerciceContentApi.versionsDuMemeExercice(exerciceId)));

        EvaluationResult result = dispatcher.dispatch(definition.type(), definition.evaluationJson(), answer);

        Soumission soumission = persist(exerciceId, studentRef, answer, result, definition);

        publierEvenement(studentRef, soumission, premiereTentative, definition);

        return new SoumissionResult(soumission.getId(), result);
    }

    /**
     * Announce the submission to the rest of the system (progression, …). The event
     * is only published for real accounts (studentRef is a compte UUID from the
     * session). Non-UUID refs (dev/basic-auth scaffolding) earn no XP — deliberately.
     */
    private void publierEvenement(
            String studentRef, Soumission soumission, boolean premiereTentative, ExerciceDefinition definition) {
        UUID eleveId;
        try {
            eleveId = UUID.fromString(studentRef);
        } catch (IllegalArgumentException notARealAccount) {
            return;
        }
        events.publishEvent(new SoumissionEnregistree(
                eleveId,
                soumission.getExerciceId(),
                soumission.getId(),
                definition.chapitreId(),
                soumission.isCorrect(),
                soumission.getScore(),
                premiereTentative,
                soumission.getCompetencies(),
                definition.difficulte(),
                soumission.getSubmittedAt(),
                definition.coursId(),
                definition.exerciceCle()));
    }

    /**
     * A teacher-course exercise is graded only for a student who may open the course right now
     * (ADR 0050 §3), by the same rule as {@code GET /api/cours/{id}}: no submission, no event, no
     * XP otherwise. An exercise of an older version of a still visible course stays answerable (a
     * homework can pin a version). A non-account ref has no classes, so it is out of scope.
     */
    private void verifierAccesAuCours(String studentRef, ExerciceDefinition definition) {
        if (definition.coursId() == null) {
            return; // catalogue exercise: public, as before
        }
        AccesCours acces;
        try {
            acces = coursAccesApi.accesPourEleve(UUID.fromString(studentRef), definition.coursId());
        } catch (IllegalArgumentException notARealAccount) {
            acces = AccesCours.HORS_PORTEE;
        }
        switch (acces) {
            case VISIBLE -> { }
            case INTROUVABLE -> throw new ExerciceNotFoundException(definition.id());
            case HORS_PORTEE -> throw new CoursHorsPorteeException(definition.id());
        }
    }

    /**
     * The signed-in student's own results on the given exercises, to resume a series. An exercise
     * they never answered is left out, whether it exists or not: nothing is learnt about it.
     */
    @Transactional(readOnly = true)
    public List<ResultatExercice> resultats(Set<UUID> exerciceIds) {
        String studentRef = resolveStudentRef();
        if (exerciceIds.isEmpty()) {
            return List.of();
        }
        Set<UUID> reussis = Set.copyOf(soumissionRepository.findReussis(studentRef, exerciceIds));
        return soumissionRepository.findTentes(studentRef, exerciceIds).stream()
                .map(id -> new ResultatExercice(id, reussis.contains(id)))
                .toList();
    }

    private String resolveStudentRef() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getPrincipal() == null) {
            throw new NotAuthenticatedException();
        }
        return auth.getName();
    }

    private Soumission persist(
            UUID exerciceId,
            String studentRef,
            JsonNode answer,
            EvaluationResult result,
            ExerciceDefinition definition) {
        try {
            String answerJson = objectMapper.writeValueAsString(answer);
            String feedbackJson = objectMapper.writeValueAsString(result);
            return soumissionRepository.save(new Soumission(
                    exerciceId,
                    studentRef,
                    answerJson,
                    result.correct(),
                    result.score(),
                    feedbackJson,
                    definition.competencies(),
                    Instant.now()));
        } catch (Exception e) {
            throw new IllegalStateException("Failed to persist submission for exercise " + exerciceId, e);
        }
    }

    public Optional<Soumission> findById(UUID id) {
        return soumissionRepository.findById(id);
    }
}
