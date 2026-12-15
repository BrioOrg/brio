package fr.brio.devoirs;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Le suivi d'un devoir pour son enseignant (ADR 0056 §3) : les travaux déposés et leur correction,
 * rien d'autre. Ni le statut ni le score de chaque élève, ni la réussite par compétence :
 * l'enseignant vérifie en classe. Un élève n'y figure que s'il a déposé une copie, rendu un exercice
 * rédigé, ou si l'enseignant l'a déjà corrigé.
 */
public record TableauDeBordDevoir(
        UUID devoirId,
        UUID exerciceRevueId,
        String titre,
        String nature,
        Instant echeanceAt,
        List<TravailDepose> travaux) {

    /** Un travail déposé par un élève, et sa correction s'il y en a une. */
    public record TravailDepose(
            UUID eleveId,
            String nomAffiche,
            int nombreCopies,
            Instant deposeAt,
            boolean corrige,
            BigDecimal note,
            String appreciation) {}
}
