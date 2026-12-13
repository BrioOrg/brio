package fr.brio.contenu;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import fr.brio.contenu.api.PublicationRedigee;
import fr.brio.contenu.api.TypesCorrigeables;
import fr.brio.contenu.infrastructure.MatiereRepository;
import fr.brio.contenu.infrastructure.NiveauRepository;
import fr.brio.contenu.infrastructure.PublicationValidator;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class BibliothequeService {
    public record Entree(
            @NotBlank @Size(max = 160) String titre,
            @NotBlank @Size(max = 16) String niveauCode,
            @NotBlank @Size(max = 64) String matiereCode,
            @NotNull ObjectNode block) {}

    public record Ressource(UUID id, String titre, String niveauCode, String matiereCode,
                            Instant createdAt, Instant updatedAt, ObjectNode block) {
        boolean redige() {
            return "written".equals(block.path("type").asText());
        }
    }

    private final JdbcClient jdbc;
    private final ObjectMapper json;
    private final NiveauRepository niveaux;
    private final MatiereRepository matieres;
    private final PublicationValidator validator;
    private final PublicationRedigee rediges;

    BibliothequeService(JdbcClient jdbc, ObjectMapper json, NiveauRepository niveaux, MatiereRepository matieres,
                         PublicationValidator validator, PublicationRedigee rediges) {
        this.jdbc = jdbc;
        this.json = json;
        this.niveaux = niveaux;
        this.matieres = matieres;
        this.validator = validator;
        this.rediges = rediges;
    }

    private RowMapper<Ressource> mapper() {
        return (rs, row) -> {
            try {
                return new Ressource(rs.getObject("id", UUID.class), rs.getString("titre"),
                        rs.getString("niveau_code"), rs.getString("matiere_code"),
                        rs.getTimestamp("created_at").toInstant(), rs.getTimestamp("updated_at").toInstant(),
                        json.readValue(rs.getString("block"), ObjectNode.class));
            } catch (JsonProcessingException e) {
                throw new SQLException("Invalid library content", e);
            }
        };
    }

    @Transactional(readOnly = true)
    public List<Ressource> lister(UUID auteur) {
        return jdbc.sql("""
                SELECT * FROM contenu.bibliotheque
                WHERE auteur_id = ? AND NOT archive ORDER BY updated_at DESC, id
                """).param(auteur).query(mapper()).list();
    }

    Ressource charger(UUID auteur, UUID id, boolean inclureArchives) {
        return jdbc.sql("""
                SELECT * FROM contenu.bibliotheque
                WHERE auteur_id = ? AND id = ? AND (? OR NOT archive)
                """).params(auteur, id, inclureArchives).query(mapper()).optional()
                .orElseThrow(BibliothequeService::introuvable);
    }

    private static ResponseStatusException introuvable() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Exercice introuvable.");
    }

    public Ressource enregistrer(UUID auteur, UUID id, Entree entree) {
        if (!niveaux.existsById(entree.niveauCode()) || !matieres.existsById(entree.matiereCode())) {
            throw new InvalidContentException("Niveau ou matière inconnu.");
        }
        var block = entree.block().deepCopy();
        block.remove(List.of("libraryId", "exerciceId", "coursId"));
        String titre = entree.titre().strip();
        switch (block.path("type").asText()) {
            case "written" -> rediges.valider(titre, block);
            case "exercise" -> {
                String type = block.path("exerciseType").asText();
                if (!TypesCorrigeables.TYPES.contains(type) && !"paper".equals(type)) {
                    throw new InvalidContentException("Format inconnu.");
                }
                block.put("id", "exercice");
                validator.validate(document(titre, block));
            }
            default -> throw new InvalidContentException("Format inconnu.");
        }
        String sql = id == null ? """
                INSERT INTO contenu.bibliotheque (titre, niveau_code, matiere_code, block, auteur_id, id)
                VALUES (?, ?, ?, CAST(? AS jsonb), ?, ?) RETURNING *
                """ : """
                UPDATE contenu.bibliotheque
                SET titre = ?, niveau_code = ?, matiere_code = ?, block = CAST(? AS jsonb), updated_at = now()
                WHERE auteur_id = ? AND id = ? AND NOT archive RETURNING *
                """;
        return jdbc.sql(sql).params(titre, entree.niveauCode(), entree.matiereCode(), block.toString(),
                auteur, id == null ? UUID.randomUUID() : id).query(mapper()).optional()
                .orElseThrow(BibliothequeService::introuvable);
    }

    public void archiver(UUID auteur, UUID id) {
        if (jdbc.sql("UPDATE contenu.bibliotheque SET archive = true WHERE auteur_id = ? AND id = ?")
                .params(auteur, id).update() == 0) {
            throw introuvable();
        }
    }

    ObjectNode document(String titre, ObjectNode block) {
        var doc = json.createObjectNode().put("schemaVersion", 1).put("id", "devoir").put("title", titre);
        doc.putArray("sections").addObject().put("id", "activite").put("kind", "exercises")
                .put("title", titre).putArray("blocks").add(block);
        return doc;
    }

    /** Resolve each resource once per document. The occurrence id belongs to the course, not the bank. */
    List<Ressource> resoudre(UUID auteur, JsonNode content, boolean publication) {
        List<Ressource> ecrits = new ArrayList<>();
        var cache = new HashMap<UUID, Ressource>();
        for (var section : content.path("sections")) {
            if (!(section.path("blocks") instanceof ArrayNode blocks)) {
                continue;
            }
            for (int i = 0; i < blocks.size(); i++) {
                var ref = blocks.get(i);
                if (!ref.has("libraryId")) {
                    continue;
                }
                UUID id;
                try {
                    id = UUID.fromString(ref.path("libraryId").asText());
                } catch (IllegalArgumentException ex) {
                    throw introuvable();
                }
                Ressource item = cache.computeIfAbsent(id, key -> charger(auteur, key, true));
                ObjectNode block;
                if (item.redige()) {
                    ecrits.add(item);
                    block = publication
                            ? json.createObjectNode().put("type", "prose").put("text", item.titre())
                            : json.createObjectNode().put("type", "written").put("titre", item.titre());
                } else {
                    block = item.block().deepCopy();
                }
                if (!publication) {
                    block.put("libraryId", id.toString());
                }
                blocks.set(i, block.put("id", ref.path("id").asText()));
            }
        }
        return ecrits;
    }
}
