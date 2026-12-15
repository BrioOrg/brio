package fr.brio.devoirs.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Corps de la création d'un devoir, pour une ou plusieurs classes (ADR 0056 §1, §4). L'auteur vient
 * de la session. La cible dépend de {@code nature} : voir {@code NouveauDevoir}. {@code ouvreAt}
 * absent vaut maintenant ; l'échéance est obligatoire.
 */
record CreerDevoirRequest(
        @NotEmpty @Size(max = 30) List<@NotNull UUID> classeIds,
        @NotBlank @Size(max = 300) String titre,
        @Size(max = 4000) String consigne,
        @NotBlank @Pattern(regexp = "exercice|lecture|rendu|consigne") String nature,
        UUID coursId,
        @Size(max = 100) List<@NotNull UUID> exerciceIds,
        @Size(max = 100) List<@NotBlank @Size(max = 128) String> sectionCles,
        UUID exerciceBibliothequeId,
        Instant ouvreAt,
        @NotNull Instant echeanceAt) {}
