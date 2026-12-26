package fr.brio.contenu.infrastructure;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.api.ChapitreContentApi;
import fr.brio.contenu.api.ChapitreDocument;
import fr.brio.contenu.api.ExerciceContentApi;
import fr.brio.contenu.api.ExerciceDefinition;
import fr.brio.contenu.domain.Exercice;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * The catalogue read straight from {@code content/chapitres/} (ADR 0008), drafts included: no
 * database, no Spring context. It goes through the production extraction and the production text of
 * each block, so the tutor evaluation sends the model exactly what the deployed tutor sends.
 */
public class ChapterFileCatalogue implements ChapitreContentApi, ExerciceContentApi {

    private final Path contentDir;
    private final ObjectMapper objectMapper;
    private final ExerciceExtractor extractor;
    private final ChapitreContentApiImpl reader;
    private final Map<String, ChapitreDocument> chapters = new HashMap<>();
    private final Map<UUID, ExerciceDefinition> exercises = new HashMap<>();

    public ChapterFileCatalogue(Path contentDir, ObjectMapper objectMapper) {
        this.contentDir = contentDir;
        this.objectMapper = objectMapper;
        this.extractor = new ExerciceExtractor(objectMapper);
        this.reader = new ChapitreContentApiImpl(null, null, null, objectMapper);
    }

    /** Stable across runs, so an evaluation case can name an exercise by its block id. */
    public static UUID exerciseId(String slug, String blockId) {
        return UUID.nameUUIDFromBytes(("eval:" + slug + "/" + blockId).getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public Optional<ChapitreDocument> findByTriplet(String niveau, String matiere, String slug) {
        Path file = contentDir.resolve(niveau).resolve(matiere).resolve(slug + ".json");
        if (!Files.exists(file)) {
            return Optional.empty();
        }
        return Optional.of(chapters.computeIfAbsent(file.toString(), key -> load(file, slug)));
    }

    private ChapitreDocument load(Path file, String slug) {
        try {
            JsonNode raw = objectMapper.readTree(file.toFile());
            Map<String, UUID> ids = new HashMap<>();
            for (JsonNode section : raw.path("sections")) {
                for (JsonNode block : section.path("blocks")) {
                    String id = block.path("id").asText();
                    ids.put(id, exerciseId(slug, id));
                }
            }
            List<Exercice> extracted = new ArrayList<>();
            JsonNode served = extractor.extract(raw, new ExtractionOwner.CatalogueOwner(slug, ids), extracted);
            for (Exercice e : extracted) {
                exercises.put(e.getId(), new ExerciceDefinition(e.getId(), slug, e.getType(),
                        e.getCompetencies(), e.getDifficulte(), e.getEvaluation()));
            }
            return reader.parseDocument(served.toString(), "chapter " + slug);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to load chapter: " + file, e);
        }
    }

    @Override
    public boolean estPublie(String niveau, String matiere, String slug) {
        return findByTriplet(niveau, matiere, slug).isPresent();
    }

    @Override
    public Optional<ChapitreDocument> findCoursVersionPubliee(UUID coursId) {
        return Optional.empty();
    }

    @Override
    public Optional<ExerciceDefinition> findById(UUID id) {
        return Optional.ofNullable(exercises.get(id));
    }
}
