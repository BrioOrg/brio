package fr.brio.ia.domain;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.api.ChapitreContentApi;
import fr.brio.contenu.api.ChapitreDocument;
import fr.brio.contenu.api.ExerciceContentApi;
import fr.brio.contenu.api.ExerciceDefinition;
import fr.brio.contenu.api.ExerciseBlock;
import fr.brio.ia.infrastructure.AnthropicClient;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

@Service
public class TuteurService {

    public static final String REFUSAL_MESSAGE =
            "Je ne peux pas répondre à cette question à partir du contenu de ce chapitre.";
    public static final String GENERIC_HINT =
            "Je peux t'aider à comprendre ce concept. Relis le chapitre et essaie de reformuler la question.";

    private static final double EPSILON_FLOOR = 1e-9;
    private static final Pattern LIST_NUMBER = Pattern.compile("(?m)^[ \\t]*\\**(\\d{1,2})[.)][ \\t]+(?=\\S)");
    private static final Pattern NUMBER_PATTERN =
            Pattern.compile("(?<![\\w,])(-?\\d+(?:[.,]\\d+)?)(?![\\w])");

    private static final Pattern BLOCK_ADDRESS =
            Pattern.compile("\\[?section:([^\\s/\\]]+)\\s+block:([^\\s/\\]]+)]?");
    private static final int WORD_FLAGS = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    /** Up to this length, an answer (« a », « et ») is a word any sentence may hold. */
    private static final int SHORT_WORD = 3;
    /** Beyond this number of words, an answer is a sentence of its own: quoting it gives it. */
    private static final int ORDINARY_WORDS = 3;
    /** A count written in letters gives the answer as the digits do. « un » is an article first. */
    private static final Pattern NUMBER_WORD = Pattern.compile(
            "(?<!\\p{L})(?:deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|cent)"
                    + "(?!\\p{L})",
            WORD_FLAGS);
    private static final Pattern LEAD_IN = Pattern.compile(
            "^(?:(?:c'est|ce sont|il s'agit de|(?:il|elle|on) est|(?:ils|elles) sont)\\s+)?"
                    + "(?:(?:un|une|le|la|les|des|du)\\s+|l')?",
            WORD_FLAGS);
    private static final String STATED = "(?<!\\p{L})(?:est|sont|réponse|agit|écris|écrit|choisis|coche|mets|place|faut"
            + "|donne|devient|obtient|touche)(?!\\p{L}).{0,40}?";
    /** « « serai » est la bonne forme », « verbe convient ». */
    private static final String CONFIRMED = ".{0,15}?(?<!\\p{L})(?:bonne|juste|convient|exacte?|réponse)(?!\\p{L})";

    private final AnthropicClient anthropicClient;
    private final ChapitreContentApi chapitreContentApi;
    private final ExerciceContentApi exerciceContentApi;
    private final ObjectMapper objectMapper;
    private final String systemPrompt;

    public TuteurService(
            AnthropicClient anthropicClient,
            ChapitreContentApi chapitreContentApi,
            ExerciceContentApi exerciceContentApi,
            ObjectMapper objectMapper) {
        this.anthropicClient = anthropicClient;
        this.chapitreContentApi = chapitreContentApi;
        this.exerciceContentApi = exerciceContentApi;
        this.objectMapper = objectMapper;
        this.systemPrompt = loadSystemPrompt();
    }

    /** Tutor over a catalogue chapter, addressed by triplet. */
    public TuteurResult ask(String niveau, String matiere, String slug, String question, UUID exerciceId) {
        ChapitreDocument doc = chapitreContentApi.findByTriplet(niveau, matiere, slug)
                .orElseThrow(() -> new ChapitreNotFoundException(niveau, matiere, slug));
        return ask(doc, question, exerciceId);
    }

    /**
     * Tutor over a published teacher course (ADR 0019 §1). Resolves the same typed document
     * from the course origin and runs the identical gate pipeline — the tutor does not know
     * or care which origin the document came from. Portée access is enforced by the caller.
     */
    public TuteurResult askCours(UUID coursId, String question, UUID exerciceId) {
        ChapitreDocument doc = chapitreContentApi.findCoursVersionPubliee(coursId)
                .orElseThrow(() -> new CoursNotFoundException(coursId));
        return ask(doc, question, exerciceId);
    }

    private TuteurResult ask(ChapitreDocument doc, String question, UUID exerciceId) {
        String chapterContext = buildChapterContext(doc);
        String userContent = buildUserContent(question, exerciceId, doc);

        TuteurModelResponse response = askModel(chapterContext, userContent);

        // Gate 1: model says it cannot answer
        if (!response.repondable()) {
            return new TuteurResult(REFUSAL_MESSAGE, List.of());
        }

        // Gate 3: empty citation list
        if (response.citations() == null || response.citations().isEmpty()) {
            return new TuteurResult(REFUSAL_MESSAGE, List.of());
        }

        // Gate 2: invalid citations — one regeneration attempt
        if (!allCitationsValid(response.citations(), doc)) {
            String hardenedContent = userContent
                    + "\n\nAttention : ta réponse précédente contenait des citations invalides."
                    + " Ne cite que des blocs présents dans le chapitre, au format sectionId/blockId.";
            response = askModel(chapterContext, hardenedContent);
            if (!response.repondable() || !isGrounded(response, doc)) {
                return new TuteurResult(REFUSAL_MESSAGE, List.of());
            }
        }

        // Gate 4: disclosure filter (only when an exercise is active)
        if (exerciceId != null) {
            Optional<ExerciceDefinition> def = exerciceContentApi.findById(exerciceId);
            String lesson = lessonText(doc, exerciceId);
            if (def.isPresent() && disclosesAnswer(response.reponse(), def.get(), lesson)) {
                String hardenedContent = userContent
                        + "\n\nAttention : ta réponse précédente divulguait la réponse de l'exercice."
                        + " Guide l'élève par des questions sans jamais donner le résultat ni la computation.";
                response = askModel(chapterContext, hardenedContent);
                if (!response.repondable() || !isGrounded(response, doc)
                        || disclosesAnswer(response.reponse(), def.get(), lesson)) {
                    return new TuteurResult(GENERIC_HINT, List.of());
                }
            }
        }

        return new TuteurResult(response.reponse(), response.citations());
    }

    private TuteurModelResponse askModel(String chapterContext, String userContent) {
        TuteurModelResponse response = anthropicClient.ask(systemPrompt, chapterContext, userContent);
        if (response.citations() == null) {
            return response;
        }
        return new TuteurModelResponse(response.repondable(), response.reponse(),
                response.citations().stream().map(TuteurService::citationPath).toList());
    }

    /** The model often copies the address as the chapter writes it: {@code [section:a block:b]} is {@code a/b}. */
    private static String citationPath(String citation) {
        Matcher address = BLOCK_ADDRESS.matcher(citation.strip());
        return address.matches() ? address.group(1) + "/" + address.group(2) : citation;
    }

    private boolean isGrounded(TuteurModelResponse response, ChapitreDocument doc) {
        return response.citations() != null && !response.citations().isEmpty()
                && allCitationsValid(response.citations(), doc);
    }

    private String buildChapterContext(ChapitreDocument doc) {
        StringBuilder sb = new StringBuilder("<CHAPITRE>\n");
        for (var section : doc.sections()) {
            for (var block : section.blocks()) {
                sb.append("[section:").append(section.id())
                        .append(" block:").append(block.id()).append("] ");
                switch (block) {
                    case ExerciseBlock ex -> sb.append("(exercice) ").append(ex.prompt());
                    case fr.brio.contenu.api.TextBlock tb -> sb.append(tb.text());
                }
                sb.append('\n');
            }
        }
        sb.append("</CHAPITRE>");
        return sb.toString();
    }

    private String buildUserContent(String question, UUID exerciceId, ChapitreDocument doc) {
        StringBuilder sb = new StringBuilder();
        if (exerciceId != null) {
            findExerciseBlock(doc, exerciceId).ifPresent(ex ->
                    sb.append("<EXERCICE_EN_COURS>").append(ex.prompt()).append("</EXERCICE_EN_COURS>\n")
                            .append("Guide l'élève sur cet exercice par des questions et des pistes.")
                            .append(" Ne donne jamais le résultat final ni la computation complète.\n\n"));
        }
        sb.append("<QUESTION>").append(question).append("</QUESTION>");
        return sb.toString();
    }

    private Optional<ExerciseBlock> findExerciseBlock(ChapitreDocument doc, UUID exerciceId) {
        return doc.sections().stream()
                .flatMap(s -> s.blocks().stream())
                .filter(b -> b instanceof ExerciseBlock)
                .map(b -> (ExerciseBlock) b)
                .filter(b -> exerciceId.equals(b.exerciceId()))
                .findFirst();
    }

    private boolean allCitationsValid(List<String> citations, ChapitreDocument doc) {
        return citations.stream().allMatch(c -> doc.findBlock(c).isPresent());
    }

    /** What the student already reads: the course and the exercise itself, not the other exercises. */
    private static String lessonText(ChapitreDocument doc, UUID exerciceId) {
        StringBuilder sb = new StringBuilder();
        for (var section : doc.sections()) {
            for (var block : section.blocks()) {
                switch (block) {
                    case fr.brio.contenu.api.TextBlock tb -> sb.append(tb.text()).append('\n');
                    case ExerciseBlock ex when exerciceId.equals(ex.exerciceId()) ->
                            sb.append(ex.prompt()).append('\n');
                    case ExerciseBlock ignored -> { }
                }
            }
        }
        return sb.toString();
    }

    /**
     * Whether the reply gives the answer. A number, a sentence or a word the lesson never uses gives
     * it by being there. An ordinary word of the lesson (« verbe », « un carré ») gives it only when
     * stated as the answer: a reply about the verb must be able to say « verbe ».
     */
    boolean disclosesAnswer(String reply, ExerciceDefinition def, String lesson) {
        String reponse = withoutListNumbers(reply);
        try {
            JsonNode eval = objectMapper.readTree(def.evaluationJson());
            String type = def.type();

            if ("numeric".equals(type)) {
                JsonNode answerNode = eval.path("answer");
                if (answerNode.isMissingNode()) return false;
                double expected = Double.parseDouble(answerNode.asText());
                double tolerance = eval.path("tolerance").asDouble(0.0);
                return containsNumericAnswer(reponse, expected, tolerance);
            }

            String said = plain(reponse);
            String known = plain(lesson);
            // A tile is on the student's screen: only its being given as the answer counts.
            if ("fill-blank".equals(type)) {
                return textsOf(eval.path("expected")).stream().anyMatch(text -> asserts(said, text));
            }
            return textAnswers(type, eval).stream().anyMatch(text ->
                    isOrdinary(text, known) ? asserts(said, text) : containsWord(said, text));
        } catch (Exception ignored) {
            // Malformed evaluation JSON — fail open (don't block the response)
        }
        return false;
    }

    private static List<String> textAnswers(String type, JsonNode eval) {
        List<String> answers = new ArrayList<>();
        switch (type) {
            case "multiple-choice" -> eval.path("choices").forEach(choice -> {
                if (choice.path("correct").asBoolean(false)) answers.add(choice.path("text").asText(""));
            });
            case "short-answer" -> answers.addAll(textsOf(eval.path("acceptedAnswers")));
            // A blank holds a list of accepted spellings.
            case "typed-blank", "rewrite" -> eval.path("expected").forEach(node ->
                    answers.addAll(node.isArray() ? textsOf(node) : List.of(node.asText())));
            default -> { }
        }
        // A sentence is quoted with or without its full stop.
        return answers.stream()
                .map(text -> plain(text).replaceAll("[\\s.!?;]+$", ""))
                .filter(text -> !text.isEmpty())
                .toList();
    }

    private static List<String> textsOf(JsonNode array) {
        List<String> texts = new ArrayList<>();
        for (JsonNode node : array) {
            if (!node.asText("").isBlank()) texts.add(plain(node.asText()));
        }
        return texts;
    }

    /** One spelling of spaces and apostrophes, and no Markdown emphasis. */
    private static String plain(String text) {
        return text.replace('’', '\'').replaceAll("[ \\t\u00A0\u202F\u2009]+", " ").replaceAll("\\*+", "").strip();
    }

    private static boolean isOrdinary(String text, String lesson) {
        if (text.chars().anyMatch(Character::isDigit) || NUMBER_WORD.matcher(text).find()) return false;
        return text.length() <= SHORT_WORD
                || text.split(" ").length <= ORDINARY_WORDS && containsWord(lesson, withoutLeadIn(text));
    }

    private static String withoutLeadIn(String text) {
        String bare = LEAD_IN.matcher(text).replaceFirst("");
        return bare.isBlank() ? text : bare;
    }

    private static boolean containsWord(String reponse, String text) {
        return Pattern.compile(word(text), WORD_FLAGS).matcher(reponse).find();
    }

    /** « C'est un COD », « écris « ont » », « Non, … », « la réponse : verbe »: stated, and not in a question. */
    private static boolean asserts(String reponse, String text) {
        String quoted = "[«\"“' ]*(?:(?:un|une|le|la|les|des|du) |l')?" + word(withoutLeadIn(text)) + "[»\"”' ]*";
        Pattern stated = Pattern.compile(
                STATED + word(withoutLeadIn(text))
                        + "|" + word(withoutLeadIn(text)) + CONFIRMED
                        + "|^" + quoted + "(?:[,.!:]|$)"
                        + "|[:=→]" + quoted + "[.!]?$",
                WORD_FLAGS);
        for (String sentence : reponse.split("(?<=[.!?\\n])")) {
            String said = sentence.strip();
            if (!said.endsWith("?") && stated.matcher(said).find()) return true;
        }
        return false;
    }

    private static String word(String text) {
        return "(?<![\\p{L}\\p{N}])" + Pattern.quote(text) + "(?![\\p{L}\\p{N}])";
    }

    /** Drops the numbers of a list (1., 2., 3. in that order), which are not values the reply gives. */
    public static String withoutListNumbers(String reponse) {
        Matcher item = LIST_NUMBER.matcher(reponse);
        StringBuilder sb = new StringBuilder();
        int last = 0;
        while (item.find()) {
            int number = Integer.parseInt(item.group(1));
            boolean inList = number == last + 1 || number == 1;
            item.appendReplacement(sb, inList ? "" : Matcher.quoteReplacement(item.group()));
            last = inList ? number : last;
        }
        return item.appendTail(sb).toString();
    }

    private boolean containsNumericAnswer(String reponse, double expected, double tolerance) {
        double effective = Math.max(tolerance, EPSILON_FLOOR);
        Matcher m = NUMBER_PATTERN.matcher(reponse);
        while (m.find()) {
            try {
                double value = Double.parseDouble(m.group(1).replace(',', '.'));
                if (Math.abs(value - expected) <= effective) {
                    return true;
                }
            } catch (NumberFormatException ignored) {}
        }
        return false;
    }

    private String loadSystemPrompt() {
        try (InputStream is = new ClassPathResource("ia/system-prompt-v1.txt").getInputStream()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new IllegalStateException("Cannot load ia/system-prompt-v1.txt", e);
        }
    }
}
