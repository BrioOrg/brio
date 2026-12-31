package fr.brio.contenu.infrastructure;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.ContentViolation;
import fr.brio.contenu.InvalidContentException;
import fr.brio.contenu.domain.Chapitre;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.springframework.stereotype.Component;

/**
 * Everything that must hold before a teacher's draft can be frozen into an immutable
 * version (ADR 0019 §4). Each failure throws {@link InvalidContentException} — a broken
 * link blocks publication exactly as an unknown competency code does. Order matters: the
 * schema check runs first so later checks can assume a well-formed document.
 */
@Component
public class PublicationValidator {

    private final ContentSchemaValidator schemaValidator;
    private final ContentReferentialValidator referentialValidator;
    private final ChapitreRepository chapitreRepository;
    private final ObjectMapper objectMapper;

    public PublicationValidator(
            ContentSchemaValidator schemaValidator,
            ContentReferentialValidator referentialValidator,
            ChapitreRepository chapitreRepository,
            ObjectMapper objectMapper) {
        this.schemaValidator = schemaValidator;
        this.referentialValidator = referentialValidator;
        this.chapitreRepository = chapitreRepository;
        this.objectMapper = objectMapper;
    }

    public void validate(JsonNode content) {
        schemaValidator.validate(content);
        referentialValidator.assertCompetenciesExist(content);
        Map<String, Integer> extracts = extractSizes(content);
        Set<String> images = imageIds(content);
        for (JsonNode section : content.path("sections")) {
            String sectionId = section.path("id").asText();
            for (JsonNode block : section.path("blocks")) {
                String type = block.path("type").asText();
                if ("exercise".equals(type) && block.hasNonNull("about")) {
                    assertExtractLinkResolves(sectionId, block, extracts, images);
                }
                if ("reference".equals(type) && "internal".equals(block.path("scope").asText())) {
                    assertInternalReferenceResolves(sectionId, block);
                } else if ("image".equals(type)
                        || "figure".equals(type)
                        || "chart".equals(type)
                        || "map".equals(type)
                        || "tree".equals(type)
                        || "solid".equals(type)) {
                    assertAltPresent(sectionId, block);
                } else if ("sentence".equals(type)) {
                    assertSentenceConsistent(sectionId, block);
                } else if ("exercise".equals(type)
                        && "fill-blank".equals(block.path("exerciseType").asText())) {
                    assertFillBlankConsistent(sectionId, block);
                } else if ("exercise".equals(type)
                        && "typed-blank".equals(block.path("exerciseType").asText())) {
                    assertOneAnswerPerBlank(sectionId, block);
                }
            }
        }
    }

    /**
     * An internal reference must point at a <em>published</em> catalogue chapter, and its
     * optional anchor at a real section of that chapter. Teacher→teacher references are not
     * expressible (the target schema has no course field) and would break immutability, so
     * only the catalogue is resolved here.
     */
    private void assertInternalReferenceResolves(String sectionId, JsonNode block) {
        JsonNode target = block.path("target");
        String level = target.path("level").asText();
        String subject = target.path("subject").asText();
        String slug = target.path("slug").asText();

        Optional<Chapitre> chapitre = chapitreRepository
                .findByNiveauCodeAndMatiereCodeAndIdAndStatut(level, subject, slug, "published");
        if (chapitre.isEmpty()) {
            throw new InvalidContentException(
                    "Broken internal reference '" + block.path("id").asText()
                    + "': no published chapter " + level + "/" + subject + "/" + slug,
                    violation(ContentViolation.REFERENCE_CHAPTER_NOT_FOUND, sectionId, block, "target"));
        }

        String anchor = target.path("anchor").asText(null);
        if (anchor != null && !sectionIds(chapitre.get()).contains(anchor)) {
            throw new InvalidContentException(
                    "Broken internal reference '" + block.path("id").asText()
                    + "': anchor '" + anchor + "' is not a section of " + level + "/" + subject + "/" + slug,
                    violation(ContentViolation.REFERENCE_ANCHOR_NOT_FOUND, sectionId, block, "target.anchor"));
        }
    }

    /** The extract blocks of the document (ADR 0059): block id → number of passages. */
    private static Map<String, Integer> extractSizes(JsonNode content) {
        Map<String, Integer> sizes = new HashMap<>();
        for (JsonNode section : content.path("sections")) {
            for (JsonNode block : section.path("blocks")) {
                if ("extract".equals(block.path("type").asText())) {
                    sizes.put(block.path("id").asText(), block.path("passages").size());
                }
            }
        }
        return sizes;
    }

    private static Set<String> imageIds(JsonNode content) {
        Set<String> ids = new HashSet<>();
        for (JsonNode section : content.path("sections")) {
            for (JsonNode block : section.path("blocks")) {
                if ("image".equals(block.path("type").asText())) {
                    ids.add(block.path("id").asText());
                }
            }
        }
        return ids;
    }

    /** Same rule as {@code checkExtractLink} in packages/content/src/extract.ts. */
    private static void assertExtractLinkResolves(
            String sectionId, JsonNode block, Map<String, Integer> extracts, Set<String> images) {
        JsonNode about = block.path("about");
        if (images.contains(about.path("image").asText())) {
            return;
        }
        Integer count = extracts.get(about.path("extract").asText());
        if (count != null) {
            int from = about.path("from").asInt(1);
            int to = about.path("to").asInt(about.has("from") ? from : count);
            if (from >= 1 && to >= from && to <= count) {
                return;
            }
        }
        throw new InvalidContentException(
                "Exercise '" + block.path("id").asText() + "' is linked to a text, passages or an image not in the document",
                violation(ContentViolation.EXTRACT_NOT_FOUND, sectionId, block, "about"));
    }

    /** Same rule as {@code checkSentence} in packages/content/src/sentence.ts (ADR 0061). */
    private static void assertSentenceConsistent(String sectionId, JsonNode block) {
        String text = block.path("text").asText("");
        int groups = SentenceText.groupCount(text);
        String field = null;
        if (groups < 0) {
            field = "text";
        } else if (groups == 0 || groups != block.path("groups").size()) {
            field = "groups";
        } else {
            for (JsonNode agreement : block.path("agreements")) {
                int group = agreement.path("group").asInt();
                int with = agreement.path("with").asInt();
                if (group < 1 || with < 1 || group > groups || with > groups || group == with) {
                    field = "agreements";
                }
            }
        }
        if (field != null) {
            throw new InvalidContentException(
                    "Sentence '" + block.path("id").asText() + "' has inconsistent " + field,
                    violation(ContentViolation.SENTENCE_INVALID, sectionId, block, field));
        }
    }

    private void assertAltPresent(String sectionId, JsonNode block) {
        if (block.path("alt").asText("").isBlank()) {
            throw new InvalidContentException(
                    "Missing alt text on " + block.path("type").asText()
                    + " block '" + block.path("id").asText() + "'",
                    violation(ContentViolation.MISSING_ALT, sectionId, block, "alt"));
        }
    }

    /**
     * The schema checks each fill-blank field on its own; this checks they agree. The evaluator
     * rejects any answer whose blank count differs from {@code expected}, and the student widget
     * places each bank tile at most once — so an exercise that fails either check can never be
     * answered correctly. Compared exactly: the student can only submit tiles as written.
     */
    private void assertFillBlankConsistent(String sectionId, JsonNode block) {
        String id = block.path("id").asText();
        assertOneAnswerPerBlank(sectionId, block);
        JsonNode expected = block.path("expected");

        Map<String, Integer> tiles = new HashMap<>();
        for (JsonNode tile : block.path("bank")) {
            tiles.merge(tile.asText(), 1, Integer::sum);
        }
        for (JsonNode answer : expected) {
            String value = answer.asText();
            if (tiles.merge(value, -1, Integer::sum) < 0) {
                throw new InvalidContentException(
                        "Fill-blank exercise '" + id + "': expected answer '" + value
                        + "' is not available in the bank",
                        violation(ContentViolation.ANSWER_NOT_IN_BANK, sectionId, block, "bank"));
            }
        }
    }

    private static void assertOneAnswerPerBlank(String sectionId, JsonNode block) {
        int blanks = block.path("template").asText("").split("\\{}", -1).length - 1;
        int answers = block.path("expected").size();
        if (answers != blanks) {
            throw new InvalidContentException(
                    "Fill-blank exercise '" + block.path("id").asText() + "' has " + blanks + " blank(s) but "
                    + answers + " expected answer(s)",
                    violation(ContentViolation.BLANK_COUNT_MISMATCH, sectionId, block, "expected"));
        }
    }

    private static ContentViolation violation(String code, String sectionId, JsonNode block, String field) {
        return new ContentViolation(code, sectionId, block.path("id").asText(), field);
    }

    private Set<String> sectionIds(Chapitre chapitre) {
        Set<String> ids = new HashSet<>();
        try {
            JsonNode content = objectMapper.readTree(chapitre.getContent());
            for (JsonNode section : content.path("sections")) {
                ids.add(section.path("id").asText());
            }
        } catch (Exception e) {
            throw new IllegalStateException(
                    "Stored chapter content is not valid JSON: " + chapitre.getId(), e);
        }
        return ids;
    }
}
