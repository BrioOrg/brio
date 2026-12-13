package fr.brio.exercices.api;

import java.util.UUID;

/** A written response was submitted. No grade or student content crosses this boundary. */
public record CopieRedigeeRemise(UUID eleveId, UUID exerciceId) {}
