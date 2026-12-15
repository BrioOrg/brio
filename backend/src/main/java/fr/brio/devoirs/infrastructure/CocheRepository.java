package fr.brio.devoirs.infrastructure;

import jakarta.persistence.EntityManager;
import java.util.Collection;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Repository;

/**
 * La coche privée de l'élève (ADR 0056 §2). Lue pour l'élève seul : aucune méthode ne liste les
 * coches d'un devoir, donc aucun écran enseignant ne peut les afficher.
 */
@Repository
public class CocheRepository {

    private final EntityManager em;

    CocheRepository(EntityManager em) {
        this.em = em;
    }

    /** Coche le devoir ; une seconde coche ne change rien. */
    public void cocher(UUID devoirId, UUID eleveId) {
        em.createNativeQuery("""
                INSERT INTO devoirs.coches (devoir_id, eleve_id) VALUES (:devoir, :eleve)
                ON CONFLICT (devoir_id, eleve_id) DO NOTHING""")
                .setParameter("devoir", devoirId)
                .setParameter("eleve", eleveId)
                .executeUpdate();
    }

    /** Retire la coche, sans rien archiver. */
    public void decocher(UUID devoirId, UUID eleveId) {
        em.createNativeQuery("DELETE FROM devoirs.coches WHERE devoir_id = :devoir AND eleve_id = :eleve")
                .setParameter("devoir", devoirId)
                .setParameter("eleve", eleveId)
                .executeUpdate();
    }

    /** Parmi ces devoirs, ceux que l'élève a cochés. */
    public Set<UUID> cochesDe(UUID eleveId, Collection<UUID> devoirIds) {
        if (devoirIds.isEmpty()) {
            return Set.of();
        }
        @SuppressWarnings("unchecked")
        List<Object> lignes = em.createNativeQuery(
                        "SELECT devoir_id FROM devoirs.coches WHERE eleve_id = :eleve AND devoir_id IN (:devoirs)")
                .setParameter("eleve", eleveId)
                .setParameter("devoirs", devoirIds)
                .getResultList();
        return lignes.stream().map(o -> (UUID) o).collect(Collectors.toUnmodifiableSet());
    }
}
