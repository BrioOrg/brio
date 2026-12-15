package fr.brio.devoirs;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Les données pour créer un devoir dans une ou plusieurs classes (ADR 0056 §1, §4). L'auteur vient
 * de la session, à part. La cible dépend de la nature :
 * <ul>
 *   <li>{@code exercice} : {@code coursId} et {@code exerciceIds}, ou {@code exerciceBibliothequeId} ;
 *   <li>{@code lecture} : {@code coursId}, et {@code sectionCles} (vide : tout le cours) ;
 *   <li>{@code rendu} : {@code exerciceBibliothequeId} (exercice rédigé ou sur papier) ;
 *   <li>{@code consigne} : rien.
 * </ul>
 * {@code ouvreAt} nul vaut maintenant.
 */
public record NouveauDevoir(
        List<UUID> classeIds,
        String titre,
        String consigne,
        String nature,
        UUID coursId,
        List<UUID> exerciceIds,
        List<String> sectionCles,
        UUID exerciceBibliothequeId,
        Instant ouvreAt,
        Instant echeanceAt) {}
