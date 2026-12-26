package fr.brio.exercices.domain;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * "Phrase à transformer" — the student rewrites a sentence (ADR 0062).
 *
 * Answer shape:      {"text": "Les chevaux galopent."}
 * Evaluation shape:  {"expected": ["Les chevaux galopent."], "caseSensitive": false}
 *
 * The sentence is compared word by word with the closest accepted one. The feedback covers the words
 * the student wrote, by rank among the pieces between spaces; a missing word is never mentioned.
 * Accents count, punctuation around words does not.
 */
@Component
class RewriteEvaluator implements Evaluator {

    /** Far above any school sentence: the comparison grows with the square of the length. */
    private static final int MAX_LENGTH = 1000;

    private final ObjectMapper objectMapper;

    RewriteEvaluator(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public String exerciseType() {
        return "rewrite";
    }

    @Override
    public EvaluationResult evaluate(String evaluationJson, JsonNode answer) {
        JsonNode eval;
        try {
            eval = objectMapper.readTree(evaluationJson);
        } catch (Exception e) {
            throw new IllegalStateException("Invalid evaluation JSON", e);
        }
        JsonNode expected = eval.path("expected");
        if (!expected.isArray() || expected.isEmpty()) {
            throw new IllegalStateException("Evaluation JSON missing 'expected' array");
        }
        String text = answer.path("text").isTextual() ? answer.path("text").asText() : "";
        if (text.isBlank() || text.length() > MAX_LENGTH) {
            throw new InvalidAnswerException("Answer must contain a non-empty 'text' of a sentence");
        }

        boolean caseSensitive = eval.path("caseSensitive").asBoolean(false);
        List<Word> written = words(text, caseSensitive);
        if (written.isEmpty()) {
            throw new InvalidAnswerException("Answer text must contain at least one word");
        }
        List<Word> closest = List.of();
        boolean[] kept = new boolean[written.size()];
        int common = -1;
        for (JsonNode accepted : expected) {
            List<Word> target = words(accepted.asText(), caseSensitive);
            boolean[] candidate = commonWords(written, target);
            int count = count(candidate);
            if (count > common || (count == common && target.size() < closest.size())) {
                common = count;
                closest = target;
                kept = candidate;
            }
        }

        List<ChoiceFeedback> feedback = new ArrayList<>();
        for (int i = 0; i < written.size(); i++) {
            feedback.add(new ChoiceFeedback(String.valueOf(written.get(i).rank()), kept[i]));
        }
        int longest = Math.max(written.size(), closest.size());
        String explanation = eval.hasNonNull("explanation") ? eval.get("explanation").asText() : null;
        return new EvaluationResult(
                common == longest, (double) common / longest, feedback, null, explanation);
    }

    private record Word(int rank, String text) {
    }

    private static List<Word> words(String text, boolean caseSensitive) {
        List<Word> words = new ArrayList<>();
        String[] pieces = text.replaceAll("[\\s\u00A0\u202F\u2009]+", " ").strip().split(" ");
        for (int rank = 0; rank < pieces.length; rank++) {
            String word = ShortAnswerEvaluator.normalise(pieces[rank], caseSensitive, true)
                    .replaceAll("^[^\\p{L}\\p{N}]+|[^\\p{L}\\p{N}]+$", "");
            if (!word.isEmpty()) {
                words.add(new Word(rank, word));
            }
        }
        return words;
    }

    /** Which written words belong to the longest common subsequence with the target. */
    private static boolean[] commonWords(List<Word> written, List<Word> target) {
        int[][] length = new int[written.size() + 1][target.size() + 1];
        for (int i = written.size() - 1; i >= 0; i--) {
            for (int j = target.size() - 1; j >= 0; j--) {
                length[i][j] = written.get(i).text().equals(target.get(j).text())
                        ? length[i + 1][j + 1] + 1
                        : Math.max(length[i + 1][j], length[i][j + 1]);
            }
        }
        boolean[] kept = new boolean[written.size()];
        int i = 0;
        int j = 0;
        while (i < written.size() && j < target.size()) {
            if (written.get(i).text().equals(target.get(j).text())) {
                kept[i] = true;
                i++;
                j++;
            } else if (length[i + 1][j] >= length[i][j + 1]) {
                i++;
            } else {
                j++;
            }
        }
        return kept;
    }

    private static int count(boolean[] values) {
        int count = 0;
        for (boolean value : values) {
            if (value) {
                count++;
            }
        }
        return count;
    }
}
