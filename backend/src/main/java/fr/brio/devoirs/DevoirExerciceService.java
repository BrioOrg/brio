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
        var instance = exercices.publier(auteurId, classeId, exerciceId);
        String source = instance.redige() ? "redige" : instance.papier() ? "papier" : "exercice";
        UUID ref = instance.redige() ? instance.exerciceId() : instance.coursId();
        Devoir devoir = new Devoir(
                classeId, auteurId, titre, consigne, Devoir.DEVOIR_MAISON, source, ref.toString(),
                1, List.of(instance.exerciceId()), Instant.now(), echeanceAt);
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
