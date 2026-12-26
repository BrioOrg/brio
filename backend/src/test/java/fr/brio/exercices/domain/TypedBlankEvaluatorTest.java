package fr.brio.exercices.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class TypedBlankEvaluatorTest {

    private static final String EVAL =
            "{\"expected\": [[\"clé\", \"clef\"], [\"là\"]], \"explanation\": \"Là-bas.\"}";
    private final ObjectMapper mapper = new ObjectMapper();
    private final TypedBlankEvaluator evaluator = new TypedBlankEvaluator(mapper);

    private EvaluationResult evaluate(String eval, String blanks) throws Exception {
        return evaluator.evaluate(eval, mapper.readTree("{\"blanks\": " + blanks + "}"));
    }

    @Test
    void shouldAcceptAnyAcceptedSpellingOfEachBlank() throws Exception {
        EvaluationResult result = evaluate(EVAL, "[\"Clef\", \" là \"]");
        assertThat(result.correct()).isTrue();
        assertThat(result.score()).isEqualTo(1.0);
        assertThat(result.explanation()).isEqualTo("Là-bas.");
    }

    @Test
    void shouldSayWhichBlankIsWrongBecauseAccentsCount() throws Exception {
        EvaluationResult result = evaluate(EVAL, "[\"clé\", \"la\"]");
        assertThat(result.correct()).isFalse();
        assertThat(result.score()).isEqualTo(0.5);
        assertThat(result.choiceFeedback())
                .containsExactly(new ChoiceFeedback("0", true), new ChoiceFeedback("1", false));
    }

    @Test
    void shouldCheckCapitalsOnlyWhenAsked() throws Exception {
        assertThat(evaluate("{\"expected\": [[\"Paul\"]]}", "[\"paul\"]").correct()).isTrue();
        assertThat(evaluate("{\"expected\": [[\"Paul\"]], \"caseSensitive\": true}", "[\"paul\"]").correct())
                .isFalse();
    }

    @ParameterizedTest
    @ValueSource(strings = {"[]", "[\"clé\"]", "[\"clé\", \" \"]", "[\"clé\", 2]", "\"clé\"", "null"})
    void shouldRejectAMalformedAnswer(String blanks) {
        assertThatThrownBy(() -> evaluate(EVAL, blanks)).isInstanceOf(InvalidAnswerException.class);
    }

    @Test
    void shouldFailLoudlyWithoutAnExpectedAnswer() {
        assertThatThrownBy(() -> evaluate("{}", "[\"a\"]")).isInstanceOf(IllegalStateException.class);
    }
}
