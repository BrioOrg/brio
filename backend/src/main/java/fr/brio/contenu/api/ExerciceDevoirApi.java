package fr.brio.contenu.api;

import java.util.UUID;

/** A private, immutable course publication serving a single homework assignment. */
public interface ExerciceDevoirApi {
    record Instance(UUID coursId, UUID exerciceId, boolean redige, boolean papier, boolean revueEnseignant) {}

    Instance publier(UUID enseignantId, UUID classeId, UUID exerciceId);
}
