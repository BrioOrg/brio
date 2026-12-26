package fr.brio.exercices.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class RewriteEvaluatorTest {

    private static final String EVAL = """
            {"expected": ["Les chevaux sont fatigués ce soir.", "Ce soir, les chevaux sont fatigués."],
             "explanation": "Tout le groupe passe au pluriel."}
            """;
    private final ObjectMapper mapper = new ObjectMapper();
    private final RewriteEvaluator evaluator = new RewriteEvaluator(mapper);

    private EvaluationResult evaluate(String eval, String text) {
        return evaluator.evaluate(eval, mapper.valueToTree(Map.of("text", text)));
    }

    private List<String> wrongWords(String text) {
        return evaluate(EVAL, text).choiceFeedback().stream()
                .filter(f -> !f.correct())
                .map(f -> text.strip().split("\\s+")[Integer.parseInt(f.choiceId())])
                .toList();
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "Les chevaux sont fatigués ce soir.", "les  chevaux sont fatigués ce soir",
            "Ce soir , les chevaux sont fatigués\u00a0!", "Ce soir les chevaux sont fatigués"})
    void shouldAcceptEveryAcceptedSentenceWhateverItsPunctuation(String text) {
        EvaluationResult result = evaluate(EVAL, text);
        assertThat(result.correct()).isTrue();
        assertThat(result.score()).isEqualTo(1.0);
        assertThat(result.explanation()).isEqualTo("Tout le groupe passe au pluriel.");
    }

    @Test
    void shouldPointAtTheWrongWordsOnly() {
        assertThat(wrongWords("Les chevals sont fatigué ce soir.")).containsExactly("chevals", "fatigué");
        assertThat(wrongWords("Les chevaux sont très fatigués ce soir.")).containsExactly("très");
        assertThat(evaluate(EVAL, "Les chevals sont fatigué ce soir.").score()).isEqualTo(4.0 / 6);
    }

    @Test
    void shouldCompareWithTheClosestAcceptedSentence() {
        assertThat(wrongWords("Ce soir, les chevaux sont fatigues.")).containsExactly("fatigues.");
    }

    @Test
    void shouldRefuseAMissingWordWithoutNamingIt() {
        EvaluationResult result = evaluate(EVAL, "Les chevaux sont fatigués.");
        assertThat(result.correct()).isFalse();
        assertThat(result.choiceFeedback()).hasSize(4).allMatch(ChoiceFeedback::correct);
    }

    @Test
    void shouldGiveNoVerdictToALonePunctuationMark() {
        EvaluationResult result = evaluate("{\"expected\": [\"Viens-tu ?\"]}", "- viens-tu ?");
        assertThat(result.correct()).isTrue();
        assertThat(result.choiceFeedback()).containsExactly(new ChoiceFeedback("1", true));
    }

    @Test
    void shouldCheckCapitalsOnlyWhenAsked() {
        String eval = "{\"expected\": [\"Paul dort.\"], \"caseSensitive\": true}";
        assertThat(evaluate(eval, "paul dort.").correct()).isFalse();
        assertThat(evaluate(eval, "Paul dort.").correct()).isTrue();
    }

    @Test
    void shouldRejectAMalformedAnswer() {
        for (String text : List.of("", "  ", "?!", "a ".repeat(501))) {
            assertThatThrownBy(() -> evaluate(EVAL, text)).isInstanceOf(InvalidAnswerException.class);
        }
        assertThatThrownBy(() -> evaluator.evaluate(EVAL, mapper.createObjectNode().put("text", 3)))
                .isInstanceOf(InvalidAnswerException.class);
        assertThatThrownBy(() -> evaluate("{}", "Oui.")).isInstanceOf(IllegalStateException.class);
    }
}
