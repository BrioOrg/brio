package fr.brio.devoirs.infrastructure;

import jakarta.persistence.EntityManager;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Collection;
import java.util.UUID;
import org.springframework.stereotype.Repository;

/**
 * Les sections lues d'un devoir « lecture » (ADR 0056 §1), et la création verrouillée de son rendu.
 * Deux sections lues en même temps se sérialisent sur la ligne du rendu : la dernière voit toujours
 * l'autre et marque le devoir rendu.
 */
@Repository
public class RenduSectionRepository {

    private final EntityManager em;

    RenduSectionRepository(EntityManager em) {
        this.em = em;
    }

    /** Crée le rendu s'il manque, puis le verrouille ; renvoie son id. */
    public UUID creerEtVerrouillerRendu(UUID devoirId, UUID eleveId) {
        em.createNativeQuery("""
                INSERT INTO devoirs.rendus (devoir_id, eleve_id) VALUES (:devoir, :eleve)
                ON CONFLICT (devoir_id, eleve_id) DO NOTHING""")
                .setParameter("devoir", devoirId)
                .setParameter("eleve", eleveId)
                .executeUpdate();
        return (UUID) em.createNativeQuery(
                        "SELECT id FROM devoirs.rendus WHERE devoir_id = :devoir AND eleve_id = :eleve FOR UPDATE")
                .setParameter("devoir", devoirId)
                .setParameter("eleve", eleveId)
                .getSingleResult();
    }

    /** Enregistre une section lue ; une seconde lecture ne change rien. */
    public void enregistrer(UUID renduId, String sectionCle, Instant luAt) {
        em.createNativeQuery("""
                INSERT INTO devoirs.rendu_sections (rendu_id, section_cle, lu_at) VALUES (:rendu, :cle, :lu)
                ON CONFLICT (rendu_id, section_cle) DO NOTHING""")
                .setParameter("rendu", renduId)
                .setParameter("cle", sectionCle)
                .setParameter("lu", Timestamp.from(luAt))
                .executeUpdate();
    }

    /** Combien de ces sections le rendu a déjà lues. */
    public int compterLues(UUID renduId, Collection<String> sectionCles) {
        return ((Number) em.createNativeQuery(
                        "SELECT count(*) FROM devoirs.rendu_sections WHERE rendu_id = :rendu AND section_cle IN (:cles)")
                .setParameter("rendu", renduId)
                .setParameter("cles", sectionCles)
                .getSingleResult()).intValue();
    }

    /** Met à jour le statut dérivé d'un rendu de lecture ; {@code renduAt} nul tant que rien n'est fini. */
    public void appliquer(UUID renduId, String statut, Instant renduAt) {
        var requete = renduAt == null
                ? em.createNativeQuery("UPDATE devoirs.rendus SET statut = :statut, rendu_at = NULL WHERE id = :rendu")
                : em.createNativeQuery("UPDATE devoirs.rendus SET statut = :statut, rendu_at = COALESCE(rendu_at, :at) WHERE id = :rendu")
                        .setParameter("at", Timestamp.from(renduAt));
        requete.setParameter("statut", statut).setParameter("rendu", renduId).executeUpdate();
    }
}
