package fr.brio.exercices;

import java.util.UUID;

/** What a student has done on an exercise they answered: solved at least once, or not yet. */
public record ResultatExercice(UUID exerciceId, boolean reussi) {}
