package fr.brio.contenu.infrastructure;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.api.Block;
import fr.brio.contenu.api.ChapitreContentApi;
import fr.brio.contenu.api.ChapitreDocument;
import fr.brio.contenu.api.ExerciseBlock;
import fr.brio.contenu.api.Section;
import fr.brio.contenu.api.TextBlock;
import fr.brio.contenu.domain.Cours;
import fr.brio.contenu.domain.CoursVersionId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
class ChapitreContentApiImpl implements ChapitreContentApi {

    private final ChapitreRepository chapitreRepository;
    private final CoursRepository coursRepository;
    private final CoursVersionRepository coursVersionRepository;
    private final ObjectMapper objectMapper;

    ChapitreContentApiImpl(
            ChapitreRepository chapitreRepository,
            CoursRepository coursRepository,
            CoursVersionRepository coursVersionRepository,
            ObjectMapper objectMapper) {
        this.chapitreRepository = chapitreRepository;
        this.coursRepository = coursRepository;
        this.coursVersionRepository = coursVersionRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public Optional<ChapitreDocument> findByTriplet(String niveau, String matiere, String slug) {
        return chapitreRepository
                .findByNiveauCodeAndMatiereCodeAndId(niveau, matiere, slug)
                .map(ch -> parseDocument(ch.getContent(), "chapter " + slug));
    }

    @Override
    public boolean estPublie(String niveau, String matiere, String slug) {
        return chapitreRepository.existsByNiveauCodeAndMatiereCodeAndIdAndStatut(niveau, matiere, slug, "published");
    }

    @Override
    public Optional<ChapitreDocument> findCoursVersionPubliee(UUID coursId) {
        return coursRepository.findById(coursId)
                .filter(c -> Cours.STATUT_PUBLIE.equals(c.getStatut()) && c.getVersionPubliee() != null)
                .flatMap(c -> coursVersionRepository.findById(new CoursVersionId(coursId, c.getVersionPubliee())))
                .map(v -> parseDocument(v.getContent(), "course version " + coursId));
    }

    ChapitreDocument parseDocument(String content, String label) {
        try {
            return toDocument(objectMapper.readTree(content));
        } catch (Exception e) {
            throw new IllegalStateException("Stored content is not valid JSON: " + label, e);
        }
    }

    private ChapitreDocument toDocument(JsonNode doc) {
        String id = doc.path("id").asText();
        List<Section> sections = new ArrayList<>();
        for (JsonNode s : doc.path("sections")) {
            sections.add(toSection(s));
        }
        return new ChapitreDocument(id, sections);
    }

    private Section toSection(JsonNode s) {
        String id = s.path("id").asText();
        List<Block> blocks = new ArrayList<>();
        for (JsonNode b : s.path("blocks")) {
            blocks.add(toBlock(b));
        }
        return new Section(id, blocks);
    }

    private Block toBlock(JsonNode b) {
        String id = b.path("id").asText();
        String type = b.path("type").asText();

        if ("exercise".equals(type)) {
            String prompt = promptWithSentence(b);
            UUID exerciceId = UUID.fromString(b.path("exerciceId").asText());
            return new ExerciseBlock(id, type, prompt, exerciceId);
        }

        if ("calcul".equals(type)) {
            return new TextBlock(id, type, calculText(b));
        }

        if ("calculatrice".equals(type)) {
            return new TextBlock(id, type, calculatriceText(b));
        }

        if ("conjugaison".equals(type) || "atelier-phrases".equals(type)) {
            return new TextBlock(id, type, frenchToolText(b));
        }

        if ("extract".equals(type)) {
            return new TextBlock(id, type, extractText(b));
        }

        if ("image".equals(type)) {
            return new TextBlock(id, type, imageText(b));
        }

        if ("sentence".equals(type)) {
            return new TextBlock(id, type, SentenceText.forTutor(b));
        }

        if ("map".equals(type)) {
            return new TextBlock(id, type, mapText(b));
        }

        if ("timeline".equals(type)) {
            return new TextBlock(id, type, timelineText(b));
        }

        if ("table".equals(type)) {
            return new TextBlock(id, type, tableText(b));
        }

        if ("list".equals(type) || "objectives".equals(type) || "steps".equals(type)) {
            return new TextBlock(id, type, itemsText(b));
        }

        if ("callout".equals(type) && b.hasNonNull("title")) {
            return new TextBlock(id, type, b.path("title").asText() + " : " + b.path("text").asText(""));
        }

        // prose: "text"; formula: "latex"; chart, reference: "title"
        String text = b.has("text") ? b.path("text").asText("")
                : b.has("latex") ? b.path("latex").asText("")
                : b.has("title") ? b.path("title").asText("")
                : b.path("alt").asText("");
        return new TextBlock(id, type, text);
    }

    /**
     * A French tool as the tutor reads it (ADR 0066): what it is, what it is opened on, then its
     * instruction. What the student does with it is not saved. The sentence of a workshop is known by
     * its key only: the bank lives in the web content package.
     */
    static String frenchToolText(JsonNode b) {
        String consigne = b.path("consigne").asText("").strip();
        StringBuilder text = new StringBuilder();
        if ("conjugaison".equals(b.path("type").asText())) {
            text.append("Machine à conjuguer : ").append(b.path("verb").asText(""))
                    .append(", ").append(b.path("tense").asText("").replace('-', ' '));
            if (b.hasNonNull("compare")) {
                text.append(" et ").append(b.path("compare").asText("").replace('-', ' '));
            }
        } else {
            text.append("Atelier de phrases : supprimer, déplacer, remplacer et nommer les groupes d'une phrase");
        }
        return consigne.isEmpty() ? text.toString() : text.append("\n").append(consigne).toString();
    }

    /**
     * A map as the tutor reads it (ADR 0068): its description, then what is written on it. On a map a
     * question asks to read ({@code legend: false}), the hidden names are the answer: they stay out.
     */
    static String mapText(JsonNode b) {
        List<String> lines = new ArrayList<>();
        lines.add("Carte : " + b.path("alt").asText(""));
        if (b.hasNonNull("caption")) {
            lines.add(b.path("caption").asText());
        }
        b.path("places").forEach(place -> lines.add("- " + place.path("name").asText("")));
        if (b.path("legend").asBoolean(true)) {
            b.path("areas").forEach(area -> lines.add("- " + area.path("name").asText("")));
            b.path("routes").forEach(route -> lines.add("- " + route.path("name").asText("")));
        }
        return String.join("\n", lines);
    }

    /** A timeline as the tutor reads it (ADR 0068): one line per period, then per event. */
    static String timelineText(JsonNode b) {
        List<String> lines = new ArrayList<>();
        lines.add("Frise chronologique : " + b.path("title").asText("").strip());
        b.path("periods").forEach(p -> lines.add("- " + p.path("name").asText("") + " : de "
                + year(p.path("from").asInt()) + " à " + year(p.path("to").asInt())));
        b.path("events").forEach(e -> lines.add("- " + (e.path("about").asBoolean() ? "vers " : "")
                + year(e.path("year").asInt()) + " : " + e.path("name").asText("")));
        if (b.hasNonNull("caption")) {
            lines.add(b.path("caption").asText());
        }
        return String.join("\n", lines);
    }

    private static String year(int year) {
        return year < 0 ? -year + " av. J.-C." : String.valueOf(year);
    }

    /** A table as the tutor reads it: its caption, its headers, then one line per row. */
    static String tableText(JsonNode b) {
        List<String> lines = new ArrayList<>();
        if (b.hasNonNull("caption")) {
            lines.add(b.path("caption").asText());
        }
        if (!b.path("headers").isEmpty()) {
            lines.add(cells(b.path("headers")));
        }
        b.path("rows").forEach(row -> lines.add(cells(row)));
        return String.join("\n", lines);
    }

    private static String cells(JsonNode row) {
        List<String> cells = new ArrayList<>();
        row.forEach(cell -> cells.add(cell.asText("")));
        return String.join(" | ", cells);
    }

    /** A list, the objectives or the steps of a method: the title, then one line per item. */
    static String itemsText(JsonNode b) {
        List<String> lines = new ArrayList<>();
        if (b.hasNonNull("title")) {
            lines.add(b.path("title").asText());
        }
        for (JsonNode item : b.path("steps".equals(b.path("type").asText()) ? "steps" : "items")) {
            lines.add("- " + (item.isObject() ? item.path("text").asText("") : item.asText("")));
        }
        return String.join("\n", lines);
    }

    /** The French exercises are about a sentence that is not in their prompt: the tutor reads both. */
    static String promptWithSentence(JsonNode exercise) {
        String prompt = exercise.path("prompt").asText("");
        String sentence = switch (exercise.path("exerciseType").asText()) {
            case "pick-words" -> exercise.path("passage").asText("");
            case "typed-blank" -> exercise.path("template").asText("").replace("{}", "___");
            case "rewrite" -> exercise.path("source").asText("");
            default -> "";
        };
        return sentence.isBlank() ? prompt : prompt + "\n« " + sentence.strip() + " »";
    }

    /**
     * A worked calculation as the tutor reads it (ADR 0042): its title, each line with its note
     * in brackets, then its conclusion, joined by " ; ". A continuation line of a chain of
     * equalities keeps the "= " it implies, so the chain reads as written.
     */
    private static final Pattern STARTS_WITH_RELATION = Pattern.compile(
            "[=<>≈≤≥≠]|\\\\(approx|neq|ne|leqslant|leq|le|geqslant|geq|ge|lt|gt)(?![a-zA-Z])");

    static String calculText(JsonNode b) {
        List<String> parts = new ArrayList<>();
        if (b.hasNonNull("title")) {
            parts.add(b.path("title").asText());
        }
        boolean egalites = "egalites".equals(b.path("mode").asText());
        int index = 0;
        for (JsonNode line : b.path("lines")) {
            String latex = line.path("latex").asText("").strip();
            if (egalites && index > 0 && !STARTS_WITH_RELATION.matcher(latex).lookingAt()) {
                latex = "= " + latex;
            }
            String note = line.path("note").asText("");
            parts.add(note.isBlank() ? latex : latex + " (" + note + ")");
            index++;
        }
        if (b.hasNonNull("conclusion")) {
            parts.add(b.path("conclusion").asText());
        }
        return String.join(" ; ", parts);
    }

    /** A picture as the tutor reads it (ADR 0065): it does not see it, it reads its description. */
    static String imageText(JsonNode b) {
        StringBuilder text = new StringBuilder("Image : ").append(b.path("alt").asText(""));
        for (String field : List.of("caption", "credit")) {
            if (b.hasNonNull(field)) {
                text.append('\n').append(b.path(field).asText());
            }
        }
        return text.toString();
    }

    /**
     * A text extract as the tutor reads it (ADR 0059): its source, its passages under the numbers
     * the student sees, then the explained words.
     */
    static String extractText(JsonNode b) {
        StringBuilder text = new StringBuilder("Texte : ")
                .append(b.path("author").asText("")).append(", ").append(b.path("work").asText(""));
        if (b.hasNonNull("date")) {
            text.append(", ").append(b.path("date").asText());
        }
        boolean verse = "verse".equals(b.path("layout").asText());
        int number = 1;
        for (JsonNode passage : b.path("passages")) {
            if (verse && number > 1 && passage.path("stanza").asBoolean(false)) {
                text.append("\n(nouvelle strophe)");
            }
            text.append(verse ? "\n[vers " : "\n[").append(number++).append("] ");
            String speaker = passage.path("speaker").asText("");
            if (!speaker.isBlank()) {
                text.append(speaker).append(" : ");
            }
            text.append(passage.path("text").asText("").strip());
        }
        for (JsonNode entry : b.path("glossary")) {
            text.append("\nLexique — ").append(entry.path("term").asText(""))
                    .append(" : ").append(entry.path("definition").asText(""));
        }
        return text.toString();
    }

    /**
     * A course calculator as the tutor reads it (ADR 0049 §6): its instruction, then its starting
     * expressions as the author wrote them, joined by " ; ", as for a worked calculation. What the
     * student changes in it is not saved, so the tutor knows only the starting lines.
     */
    static String calculatriceText(JsonNode b) {
        List<String> parts = new ArrayList<>();
        String consigne = b.path("consigne").asText("").strip();
        if (!consigne.isEmpty()) {
            parts.add(consigne);
        }
        for (JsonNode expression : b.path("expressions")) {
            String texte = expression.asText("").strip();
            if (!texte.isEmpty()) {
                parts.add(texte);
            }
        }
        return String.join(" ; ", parts);
    }
}
