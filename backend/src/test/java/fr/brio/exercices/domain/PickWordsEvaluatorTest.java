package fr.brio.exercices.domain;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PickWordsEvaluatorTest {

    private static final String EVAL = "{\"expected\": [1, 4], \"explanation\": \"Deux verbes.\"}";
    private final ObjectMapper mapper = new ObjectMapper();
    private final PickWordsEvaluator evaluator = new PickWordsEvaluator(mapper);

    private EvaluationResult evaluate(String words) throws Exception {
        return evaluator.evaluate(EVAL, mapper.readTree("{\"words\": " + words + "}"));
    }

    @Test
    void shouldAcceptTheExpectedWordsInAnyOrder() throws Exception {
        EvaluationResult result = evaluate("[4, 1]");
        assertThat(result.correct()).isTrue();
        assertThat(result.score()).isEqualTo(1.0);
        assertThat(result.explanation()).isEqualTo("Deux verbes.");
    }

    @Test
    void shouldNotTellWhichWordWasMissed() throws Exception {
        EvaluationResult result = evaluate("[1]");
        assertThat(result.correct()).isFalse();
        assertThat(result.score()).isEqualTo(0.5);
        assertThat(result.choiceFeedback()).containsExactly(new ChoiceFeedback("1", true));
    }

    @Test
    void shouldMarkAnExtraWordAndNeverScoreBelowZero() throws Exception {
        EvaluationResult extra = evaluate("[1, 4, 5]");
        assertThat(extra.correct()).isFalse();
        assertThat(extra.score()).isEqualTo(0.5);
        assertThat(extra.choiceFeedback()).contains(new ChoiceFeedback("5", false));
        assertThat(evaluate("[0, 2, 3]").score()).isZero();
    }

    @ParameterizedTest
    @ValueSource(strings = {"[]", "[\"1\"]", "[1.5]", "\"1\"", "null"})
    void shouldRejectAMalformedAnswer(String words) {
        assertThatThrownBy(() -> evaluate(words)).isInstanceOf(InvalidAnswerException.class);
    }
}
