package fr.brio.contenu.api;

/** {@code rubrique} is the heading the chapter is listed under (ADR 0064), null when it has none. */
public record CatalogueChapitreDto(
        String slug, String titre, int dureeEstimeeMinutes, int ordre, String rubrique) {}
