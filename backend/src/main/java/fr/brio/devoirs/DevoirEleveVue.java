package fr.brio.devoirs;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Un devoir tel que l'élève le voit dans « mes devoirs » (ADR 0056 §2, §7). {@code enseignant} est
 * absent quand identite n'a pas de nom pour l'auteur ; {@code sourceRef} est l'id du cours, le slug
 * du chapitre ou l'instance rédigée selon {@code sourceType}, et nul pour une consigne.
 * {@code nature} est nulle pour un ancien devoir sur un chapitre. {@code fait} vaut vrai si Brio l'a
 * dérivé ({@code faitPar = auto}) ou si l'élève l'a coché ({@code faitPar = coche}) ; la coche n'est
 * visible que de l'élève.
 */
public record DevoirEleveVue(
        UUID id,
        UUID classeId,
        String titre,
        String consigne,
        String enseignant,
        String nature,
        List<String> sectionCles,
        String sourceType,
        String sourceRef,
        Instant echeanceAt,
        int nombreExercices,
        String statutRendu,
        boolean fait,
        String faitPar,
        boolean corrige,
        BigDecimal note,
        String appreciation) {

    public static final String FAIT_AUTO = "auto";
    public static final String FAIT_COCHE = "coche";
}
