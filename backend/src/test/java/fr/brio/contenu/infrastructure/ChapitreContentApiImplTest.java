package fr.brio.contenu.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.api.TextBlock;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** What the tutor reads of a worked calculation (ADR 0042) and of a course calculator (ADR 0049). */
class ChapitreContentApiImplTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void shouldReadAChainOfEqualitiesWithTheEqualsSignsItImplies() throws Exception {
        var block = objectMapper.readTree(
                """
                { "id": "k", "type": "calcul", "mode": "egalites", "title": "Réduire",
                  "lines": [ { "latex": "A = 2x + 3 + 4x - 1" },
                             { "latex": "2x + 4x + 3 - 1", "note": "on regroupe" },
                             { "latex": "\\\\approx 6x" } ],
                  "conclusion": "Fini." }
                """);
        assertThat(ChapitreContentApiImpl.calculText(block))
                .isEqualTo("Réduire ; A = 2x + 3 + 4x - 1 ; = 2x + 4x + 3 - 1 (on regroupe) ; \\approx 6x ; Fini.");
    }

    @Test
    void shouldReadAnEquationLineByLine() throws Exception {
        var block = objectMapper.readTree(
                """
                { "id": "k", "type": "calcul", "mode": "equation",
                  "lines": [ { "latex": "4x = 28" }, { "latex": "x = \\\\frac{28}{4}", "op": "\\\\div 4" } ] }
                """);
        assertThat(ChapitreContentApiImpl.calculText(block)).isEqualTo("4x = 28 ; x = \\frac{28}{4}");
    }

    @Test
    void shouldGiveTheTutorThePictureDescriptionCaptionAndCredit() throws Exception {
        var block = objectMapper.readTree(
                """
                { "id": "i", "type": "image", "asset": "images/a.webp", "alt": "Une vague.",
                  "caption": "La mer", "credit": "Musée" }
                """);
        assertThat(ChapitreContentApiImpl.imageText(block)).isEqualTo("Image : Une vague.\nLa mer\nMusée");
    }

    @Test
    void shouldGiveTheTutorAnExtractWithItsSourceAndPassageNumbers() throws Exception {
        var block = objectMapper.readTree(
                """
                { "id": "t", "type": "extract", "layout": "theatre", "author": "A", "work": "O", "date": "1700",
                  "passages": [ { "speaker": "UN", "text": "Oui." }, { "text": "Il sort." } ],
                  "glossary": [ { "term": "sort", "definition": "part" } ] }
                """);
        assertThat(ChapitreContentApiImpl.extractText(block))
                .isEqualTo("Texte : A, O, 1700\n[1] UN : Oui.\n[2] Il sort.\nLexique — sort : part");
    }

    @Test
    void shouldGiveTheTutorTheLinesAndStanzasOfAPoem() throws Exception {
        var block = objectMapper.readTree(
                """
                { "id": "t", "type": "extract", "layout": "verse", "author": "A", "work": "O",
                  "passages": [ { "text": "Un vers" }, { "text": "Puis un autre", "stanza": true } ] }
                """);
        assertThat(ChapitreContentApiImpl.extractText(block))
                .isEqualTo("Texte : A, O\n[vers 1] Un vers\n(nouvelle strophe)\n[vers 2] Puis un autre");
    }

    @Test
    void shouldGiveTheTutorTheRowsOfATable() throws Exception {
        var block = objectMapper.readTree(
                """
                { "id": "t", "type": "table", "caption": "L'imparfait",
                  "headers": ["Personne", "Fin"], "rows": [["je", "-ais"], ["nous", "-ions"]] }
                """);
        assertThat(ChapitreContentApiImpl.tableText(block))
                .isEqualTo("L'imparfait\nPersonne | Fin\nje | -ais\nnous | -ions");
    }

    @Test
    void shouldGiveTheTutorTheItemsOfAListAndTheStepsOfAMethod() throws Exception {
        var list = objectMapper.readTree(
                "{ \"id\": \"l\", \"type\": \"list\", \"items\": [\"Un.\", \"Deux.\"] }");
        var steps = objectMapper.readTree(
                "{ \"id\": \"s\", \"type\": \"steps\", \"title\": \"Mesurer\", \"steps\": [{ \"text\": \"Pose.\" }] }");
        assertThat(ChapitreContentApiImpl.itemsText(list)).isEqualTo("- Un.\n- Deux.");
        assertThat(ChapitreContentApiImpl.itemsText(steps)).isEqualTo("Mesurer\n- Pose.");
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "pick-words | passage | Il court. | Fais-le.\\n« Il court. »",
            "typed-blank | template | Nous {} tard. | Fais-le.\\n« Nous ___ tard. »",
            "rewrite | source | Il court. | Fais-le.\\n« Il court. »",
            "fill-blank | template | Nous {} tard. | Fais-le."
    })
    void shouldGiveTheTutorTheSentenceOfAFrenchExercise(
            String type, String field, String sentence, String expected) {
        var exercise = objectMapper.createObjectNode()
                .put("exerciseType", type).put("prompt", "Fais-le.").put(field, sentence);
        assertThat(ChapitreContentApiImpl.promptWithSentence(exercise))
                .isEqualTo(expected.replace("\\n", "\n"));
    }

    @Test
    void shouldGiveTheTutorTheInstructionAndTheExpressionsOfACalculator() throws Exception {
        var block = objectMapper.readTree(
                """
                { "id": "explorer-a", "type": "calculatrice",
                  "consigne": "Déplace le curseur $a$. Que se passe-t-il quand $a$ est négatif ?",
                  "expressions": ["f(x) = ax + 1", "a = 1"],
                  "fenetre": { "x": [-5, 5], "y": [-5, 5] } }
                """);
        assertThat(ChapitreContentApiImpl.calculatriceText(block))
                .isEqualTo("Déplace le curseur $a$. Que se passe-t-il quand $a$ est négatif ? ; f(x) = ax + 1 ; a = 1");
    }

    @Test
    void shouldGiveTheTutorTheExpressionsAloneWhenACalculatorHasNoInstruction() throws Exception {
        var block = objectMapper.readTree(
                """
                { "id": "c", "type": "calculatrice", "expressions": ["y = x^2"] }
                """);
        assertThat(ChapitreContentApiImpl.calculatriceText(block)).isEqualTo("y = x^2");
    }

    @Test
    void shouldTellTheTutorWhatAFrenchToolIsOpenedOn() throws Exception {
        var machine = objectMapper.readTree(
                """
                { "id": "m", "type": "conjugaison", "verb": "venir", "tense": "futur",
                  "compare": "conditionnel-present", "consigne": "Compare les **radicaux**." }
                """);
        assertThat(ChapitreContentApiImpl.frenchToolText(machine))
                .isEqualTo("Machine à conjuguer : venir, futur et conditionnel present\nCompare les **radicaux**.");
        var workshop = objectMapper.readTree(
                """
                { "id": "a", "type": "atelier-phrases", "sentence": "potier-four" }
                """);
        assertThat(ChapitreContentApiImpl.frenchToolText(workshop)).startsWith("Atelier de phrases : ");
    }

    @Test
    void shouldPutTheFrenchToolsOfAChapterInTheDocumentTheTutorReads() {
        var api = new ChapitreContentApiImpl(null, null, null, objectMapper);
        var document = api.parseDocument(
                """
                { "id": "c", "sections": [ { "id": "s", "blocks": [
                  { "id": "m", "type": "conjugaison", "verb": "venir", "tense": "imparfait" },
                  { "id": "a", "type": "atelier-phrases", "sentence": "potier-four", "consigne": "Teste." },
                  { "id": "p", "type": "prose", "text": "Un texte." } ] } ] }
                """, "test");
        assertThat(document.sections().getFirst().blocks()).containsExactly(
                new TextBlock("m", "conjugaison", "Machine à conjuguer : venir, imparfait"),
                new TextBlock("a", "atelier-phrases",
                        "Atelier de phrases : supprimer, déplacer, remplacer et nommer les groupes d'une phrase\nTeste."),
                new TextBlock("p", "prose", "Un texte."));
    }

    @Test
    void shouldGiveTheTutorAMapWithItsNames() throws Exception {
        assertThat(ChapitreContentApiImpl.mapText(objectMapper.readTree(MAP.formatted(""))))
                .isEqualTo("Carte : La Grèce\n- Athènes\n- l’Attique\n- une route");
    }

    @Test
    void shouldKeepTheHiddenNamesOfAMapToReadFromTheTutor() throws Exception {
        assertThat(ChapitreContentApiImpl.mapText(objectMapper.readTree(MAP.formatted("\"legend\": false,"))))
                .isEqualTo("Carte : La Grèce\n- Athènes");
    }

    private static final String MAP = """
            { "id": "m", "type": "map", "base": "grece", "alt": "La Grèce", %s
              "places": [ { "name": "Athènes", "at": [23.7, 38] } ],
              "areas": [ { "name": "l’Attique", "tone": 1, "ring": [[23, 38], [24, 38], [24, 39]] } ],
              "routes": [ { "name": "une route", "tone": 2, "path": [[23, 38], [25, 37]] } ] }
            """;

    @Test
    void shouldGiveTheTutorATimelineWithItsDates() throws Exception {
        var block = objectMapper.readTree(
                """
                { "id": "f", "type": "timeline", "title": "La Grèce", "from": -1000, "to": 500, "step": 500,
                  "periods": [ { "name": "Antiquité", "from": -1000, "to": 476, "tone": 1 } ],
                  "events": [ { "name": "l’Iliade", "year": -800, "about": true } ] }
                """);
        assertThat(ChapitreContentApiImpl.timelineText(block)).isEqualTo(
                "Frise chronologique : La Grèce\n- Antiquité : de 1000 av. J.-C. à 476\n- vers 800 av. J.-C. : l’Iliade");
    }
}
