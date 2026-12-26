package fr.brio.contenu.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class SentenceTextTest {

    @ParameterizedTest
    @CsvSource({
            "'[Il] [court].', 2", "'Il court.', 0", "'[Il court.', -1", "'Il] court.', -1",
            "'[] court.', -1", "'[ ] court.', -1", "'[Il [court]].', -1"
    })
    void shouldCountTheGroupsOfAWellFormedSentence(String text, int expected) {
        assertThat(SentenceText.groupCount(text)).isEqualTo(expected);
    }

    @Test
    void shouldGiveTheTutorTheNameOfEachGroupThenTheAgreements() throws Exception {
        var block = new ObjectMapper().readTree("""
                { "id": "p", "type": "sentence", "text": "[Léa] [semble] [fatiguée] ce soir.",
                  "groups": ["subject", "verb", "attribute"],
                  "agreements": [ { "group": 3, "with": 1 }, { "group": 9, "with": 1 } ],
                  "caption": "Verbe d'état" }
                """);
        assertThat(SentenceText.forTutor(block)).isEqualTo(
                "Phrase analysée : Léa (sujet) semble (verbe) fatiguée (attribut du sujet) ce soir."
                + "\nAccord : « fatiguée » s'accorde avec « Léa »\nVerbe d'état");
    }
}
