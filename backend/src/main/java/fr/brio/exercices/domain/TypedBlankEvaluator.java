package fr.brio.exercices.domain;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * "Mots à écrire" — the student types a word into each blank of a sentence (ADR 0062).
 *
 * Answer shape:      {"blanks": ["finissons", ...]}   (one entry per blank, in order)
 * Evaluation shape:  {"expected": [["finissons"], ["clé", "clef"]], "caseSensitive": false}
 *
 * Accents always count: spelling is what is assessed. The feedback says, blank by blank, whether
 * what the student wrote is right, never what was expected.
 */
@Component
class TypedBlankEvaluator implements Evaluator {

    private final ObjectMapper objectMapper;

    TypedBlankEvaluator(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public String exerciseType() {
        return "typed-blank";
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
        JsonNode blanks = answer.path("blanks");
        if (!blanks.isArray() || blanks.size() != expected.size()) {
            throw new InvalidAnswerException("Answer must fill exactly " + expected.size() + " blank(s)");
        }

        boolean caseSensitive = eval.path("caseSensitive").asBoolean(false);
        int right = 0;
        List<ChoiceFeedback> feedback = new ArrayList<>();
        for (int i = 0; i < expected.size(); i++) {
            JsonNode blank = blanks.get(i);
            if (!blank.isTextual() || blank.asText().isBlank()) {
                throw new InvalidAnswerException("Blank " + (i + 1) + " must be a non-empty string");
            }
            String typed = ShortAnswerEvaluator.normalise(blank.asText(), caseSensitive, true);
            boolean correct = false;
            for (JsonNode accepted : expected.get(i)) {
                correct |= typed.equals(ShortAnswerEvaluator.normalise(accepted.asText(), caseSensitive, true));
            }
            if (correct) {
                right++;
            }
            feedback.add(new ChoiceFeedback(String.valueOf(i), correct));
        }
        String explanation = eval.hasNonNull("explanation") ? eval.get("explanation").asText() : null;
        return new EvaluationResult(
                right == expected.size(), (double) right / expected.size(), feedback, null, explanation);
    }
}
