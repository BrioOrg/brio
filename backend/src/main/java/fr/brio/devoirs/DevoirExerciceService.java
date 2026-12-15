package fr.brio.devoirs;

import fr.brio.contenu.api.ExerciceDevoirApi;
import fr.brio.devoirs.domain.DerivationRendu;
import fr.brio.devoirs.domain.Devoir;
import fr.brio.devoirs.domain.Rendu;
import fr.brio.devoirs.infrastructure.DevoirRepository;
import fr.brio.devoirs.infrastructure.RenduRepository;
import fr.brio.identite.api.EnseignantContexteQuery;
import fr.brio.identite.api.InscriptionsQuery;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DevoirExerciceService {

    private final ExerciceDevoirApi exercices;
    private final EnseignantContexteQuery enseignants;
    private final InscriptionsQuery inscriptions;
    private final DevoirRepository devoirs;
    private final RenduRepository rendus;

    DevoirExerciceService(
            ExerciceDevoirApi exercices,
            EnseignantContexteQuery enseignants,
            InscriptionsQuery inscriptions,
            DevoirRepository devoirs,
            RenduRepository rendus) {
        this.exercices = exercices;
        this.enseignants = enseignants;
        this.inscriptions = inscriptions;
        this.devoirs = devoirs;
        this.rendus = rendus;
    }

    /** Freeze a fresh instance per class assignment, in the same transaction as the homework. */
    @Transactional
    public UUID assigner(
            UUID auteurId,
            UUID classeId,
            UUID exerciceId,
            String titre,
            String consigne,
            Instant echeanceAt) {
        if (!enseignants.classesEnseignees(auteurId).contains(classeId)) {
            throw new PasEnseignantDeLaClasseException(classeId);
        }
        return assignerDansClasse(auteurId, classeId, exerciceId, titre, consigne, null, Instant.now(), echeanceAt);
    }

    /**
     * Publishes a fresh instance of a library exercise for one class and creates its homework. The
     * nature follows the exercise: written or on paper is a {@code rendu}, anything else an {@code
     * exercice} (ADR 0056 §1). {@code natureAttendue}, when given, must match. The caller has checked
     * that the author teaches the class.
     */
    @Transactional
    UUID assignerDansClasse(
            UUID auteurId,
            UUID classeId,
            UUID exerciceId,
            String titre,
            String consigne,
            String natureAttendue,
            Instant ouvreAt,
            Instant echeanceAt) {
        var instance = exercices.publier(auteurId, classeId, exerciceId);
        String source = instance.redige() ? "redige" : instance.papier() ? "papier" : "exercice";
        String nature = instance.redige() || instance.papier() ? Devoir.RENDU : Devoir.EXERCICE;
        if (natureAttendue != null && !natureAttendue.equals(nature)) {
            throw new DevoirInvalideException(Devoir.RENDU.equals(nature)
                    ? "Cet exercice est un travail à rendre, pas un exercice à faire dans Brio."
                    : "Cet exercice se fait dans Brio : ce n'est pas un travail à rendre.");
        }
        UUID ref = instance.redige() ? instance.exerciceId() : instance.coursId();
        Devoir devoir = new Devoir(
                classeId, auteurId, titre, consigne, nature, null, source, ref.toString(),
                1, List.of(instance.exerciceId()), ouvreAt, echeanceAt);
        if (instance.revueEnseignant()) {
            devoir.activerRevue();
        }
        return devoirs.save(devoir).getId();
    }

    /** Paper self-assessment reports completion only. The student's judgment stays local. */
    @Transactional
    public void terminerSurPapier(UUID eleveId, UUID devoirId) {
        Devoir devoir = devoirs.findById(devoirId)
                .filter(d -> "papier".equals(d.getSourceType()) && "publie".equals(d.getStatut()))
                .filter(d -> inscriptions.classesDeLEleve(eleveId).contains(d.getClasseId()))
                .orElseThrow(() -> new DevoirNotFoundException(devoirId));
        Rendu rendu = rendus.findByDevoirIdAndEleveId(devoir.getId(), eleveId)
                .orElseGet(() -> new Rendu(devoir.getId(), eleveId));
        if (rendu.getRenduAt() == null) {
            rendu.appliquer(DerivationRendu.RENDU, null, Instant.now());
            rendus.save(rendu);
        }
    }
}
