package fr.brio.contenu.api;

import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.UUID;

/** Port implemented by exercices. No correction key is ever added to the published course. */
public interface PublicationRedigee {
    void valider(String titre, ObjectNode block);

    void remplacer(UUID coursId);

    UUID publier(UUID auteurId, UUID coursId, String titre, ObjectNode block);
}
