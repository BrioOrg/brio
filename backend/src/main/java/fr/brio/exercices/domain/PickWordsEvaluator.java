package fr.brio.exercices.domain;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.stereotype.Component;

/**
 * "Repérer dans un texte" — the student picks words of a passage (ADR 0060).
 *
 * Answer shape:      {"words": [1, 4]}       (ranks of the picked words, from 0)
 * Evaluation shape:  {"expected": [1, 4], "explanation": "..."}
 *
 * The feedback covers the picked words only, so a wrong answer never tells which words were missed.
 * `score` is the share of expected words found, less one share per extra word, never below 0.
 */
@Component
class PickWordsEvaluator implements Evaluator {

    private final ObjectMapper objectMapper;

    PickWordsEvaluator(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public String exerciseType() {
        return "pick-words";
    }

    @Override
    public EvaluationResult evaluate(String evaluationJson, JsonNode answer) {
        JsonNode eval;
        try {
            eval = objectMapper.readTree(evaluationJson);
        } catch (Exception e) {
            throw new IllegalStateException("Invalid evaluation JSON", e);
        }
        Set<Integer> expected = ranks(eval.path("expected"));
        if (expected == null || expected.isEmpty()) {
            throw new IllegalStateException("Evaluation JSON missing 'expected' word ranks");
        }
        Set<Integer> picked = ranks(answer.path("words"));
        if (picked == null || picked.isEmpty()) {
            throw new InvalidAnswerException("Answer must contain a non-empty 'words' array of word ranks");
        }

        int found = 0;
        List<ChoiceFeedback> feedback = new ArrayList<>();
        for (int word : picked) {
            boolean right = expected.contains(word);
            if (right) {
                found++;
            }
            feedback.add(new ChoiceFeedback(String.valueOf(word), right));
        }
        int extra = picked.size() - found;
        double score = Math.max(0.0, (double) (found - extra) / expected.size());
        String explanation = eval.hasNonNull("explanation") ? eval.get("explanation").asText() : null;
        return new EvaluationResult(picked.equals(expected), score, feedback, null, explanation);
    }

    /** The distinct ranks of an array, or null when it is not an array of whole numbers. */
    private static Set<Integer> ranks(JsonNode node) {
        if (!node.isArray()) {
            return null;
        }
        Set<Integer> ranks = new TreeSet<>();
        for (JsonNode rank : node) {
            if (!rank.canConvertToInt() || !rank.isIntegralNumber()) {
                return null;
            }
            ranks.add(rank.asInt());
        }
        return ranks;
    }
}
