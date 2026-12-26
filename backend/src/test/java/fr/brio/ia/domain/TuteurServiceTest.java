package fr.brio.ia.domain;

import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.api.Block;
import fr.brio.contenu.api.ChapitreContentApi;
import fr.brio.contenu.api.ChapitreDocument;
import fr.brio.contenu.api.ExerciceContentApi;
import fr.brio.contenu.api.ExerciceDefinition;
import fr.brio.contenu.api.ExerciseBlock;
import fr.brio.contenu.api.Section;
import fr.brio.contenu.api.TextBlock;
import fr.brio.ia.infrastructure.AnthropicClient;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatExceptionOfType;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TuteurServiceTest {

    @Mock AnthropicClient anthropicClient;
    @Mock ChapitreContentApi chapitreContentApi;
    @Mock ExerciceContentApi exerciceContentApi;

    TuteurService service;
    ChapitreDocument doc;

    @BeforeEach
    void setUp() {
        service = new TuteurService(anthropicClient, chapitreContentApi, exerciceContentApi, new ObjectMapper());

        List<Block> blocks = List.of(
                new TextBlock("intro", "prose", "Le théorème de Pythagore"),
                new TextBlock("formule", "formula", "BC² = AB² + AC²"));
        doc = new ChapitreDocument("theoreme-de-pythagore",
                List.of(new Section("enonce", blocks)));
    }

    private void stubChapter() {
        when(chapitreContentApi.findByTriplet("3e", "mathematiques", "theoreme-de-pythagore"))
                .thenReturn(Optional.of(doc));
    }

    @Test
    void shouldReturnRefusalWhenModelSaysNotRepondable() {
        stubChapter();
        when(anthropicClient.ask(anyString(), anyString(), anyString()))
                .thenReturn(new TuteurModelResponse(false, "N/A", List.of()));

        TuteurResult result = service.ask("3e", "mathematiques", "theoreme-de-pythagore", "Question hors sujet", null);

        assertThat(result.reponse()).isEqualTo(TuteurService.REFUSAL_MESSAGE);
        assertThat(result.citations()).isEmpty();
    }

    @Test
    void shouldReturnRefusalWhenCitationListIsEmpty() {
        stubChapter();
        when(anthropicClient.ask(anyString(), anyString(), anyString()))
                .thenReturn(new TuteurModelResponse(true, "Réponse sans citation", List.of()));

        TuteurResult result = service.ask("3e", "mathematiques", "theoreme-de-pythagore", "Question", null);

        assertThat(result.reponse()).isEqualTo(TuteurService.REFUSAL_MESSAGE);
        assertThat(result.citations()).isEmpty();
    }

    @Test
    void shouldRegenerateOnceOnInvalidCitationThenRefuse() {
        stubChapter();
        TuteurModelResponse badCitation = new TuteurModelResponse(
                true, "Réponse", List.of("enonce/inexistant"));
        when(anthropicClient.ask(anyString(), anyString(), anyString()))
                .thenReturn(badCitation);

        TuteurResult result = service.ask("3e", "mathematiques", "theoreme-de-pythagore", "Question", null);

        assertThat(result.reponse()).isEqualTo(TuteurService.REFUSAL_MESSAGE);
        verify(anthropicClient, times(2)).ask(anyString(), anyString(), anyString());
    }

    @ParameterizedTest
    @ValueSource(strings = {"section:enonce block:intro", "[section:enonce block:intro]"})
    void shouldAcceptACitationWrittenAsTheChapterWritesIt(String citation) {
        stubChapter();
        when(anthropicClient.ask(anyString(), anyString(), anyString()))
                .thenReturn(new TuteurModelResponse(true, "Bonne réponse", List.of(citation)));

        TuteurResult result = service.ask("3e", "mathematiques", "theoreme-de-pythagore", "Question", null);

        assertThat(result.reponse()).isEqualTo("Bonne réponse");
        assertThat(result.citations()).containsExactly("enonce/intro");
        verify(anthropicClient, times(1)).ask(anyString(), anyString(), anyString());
    }

    @Test
    void shouldStillRefuseABlockThatDoesNotExistInThatForm() {
        stubChapter();
        when(anthropicClient.ask(anyString(), anyString(), anyString()))
                .thenReturn(new TuteurModelResponse(true, "Réponse", List.of("section:enonce block:inexistant")));

        TuteurResult result = service.ask("3e", "mathematiques", "theoreme-de-pythagore", "Question", null);

        assertThat(result.reponse()).isEqualTo(TuteurService.REFUSAL_MESSAGE);
    }

    @Test
    void shouldNotReturnAnUngroundedReplyAfterADisclosure() {
        UUID exerciceId = UUID.randomUUID();
        stubChapter();
        when(exerciceContentApi.findById(exerciceId)).thenReturn(Optional.of(new ExerciceDefinition(
                exerciceId, "chapitre", "numeric", List.of(), null, "{\"answer\": \"5\"}")));
        when(anthropicClient.ask(anyString(), anyString(), anyString())).thenReturn(
                new TuteurModelResponse(true, "La réponse est 5.", List.of("enonce/intro")),
                new TuteurModelResponse(true, "Relis bien.", List.of("enonce/inexistant")));

        TuteurResult result = service.ask("3e", "mathematiques", "theoreme-de-pythagore", "Question", exerciceId);

        assertThat(result.reponse()).isEqualTo(TuteurService.GENERIC_HINT);
    }

    @Test
    void shouldReturnResponseWhenAllCitationsAreValid() {
        stubChapter();
        TuteurModelResponse good = new TuteurModelResponse(
                true, "Bonne réponse", List.of("enonce/intro"));
        when(anthropicClient.ask(anyString(), anyString(), anyString())).thenReturn(good);

        TuteurResult result = service.ask("3e", "mathematiques", "theoreme-de-pythagore", "Question", null);

        assertThat(result.reponse()).isEqualTo("Bonne réponse");
        assertThat(result.citations()).containsExactly("enonce/intro");
    }

    @Test
    void shouldReturnRefusalWhenSecondAttemptStillHasInvalidCitations() {
        stubChapter();
        TuteurModelResponse bad = new TuteurModelResponse(
                true, "Réponse", List.of("enonce/inexistant"));
        when(anthropicClient.ask(anyString(), anyString(), anyString())).thenReturn(bad, bad);

        TuteurResult result = service.ask("3e", "mathematiques", "theoreme-de-pythagore", "Question", null);

        assertThat(result.reponse()).isEqualTo(TuteurService.REFUSAL_MESSAGE);
        verify(anthropicClient, times(2)).ask(anyString(), anyString(), anyString());
    }

    // ── Disclosure filter tests ───────────────────────────────────────────

    @Test
    void disclosureFilter_detectsNumericAnswerInPlainForm() {
        ExerciceDefinition def = new ExerciceDefinition(
                UUID.randomUUID(), "chapitre", "numeric", List.of(), null,
                "{\"answer\": \"10\", \"tolerance\": 0.01}");

        assertThat(service.disclosesAnswer("La réponse est 10.", def, "")).isTrue();
    }

    @Test
    void disclosureFilter_detectsNumericAnswerWithCommaDecimal() {
        ExerciceDefinition def = new ExerciceDefinition(
                UUID.randomUUID(), "chapitre", "numeric", List.of(), null,
                "{\"answer\": \"10\", \"tolerance\": 0.1}");

        assertThat(service.disclosesAnswer("Le résultat vaut 10,0 cm.", def, "")).isTrue();
    }

    @Test
    void disclosureFilter_detectsNumericAnswerWithUnit() {
        ExerciceDefinition def = new ExerciceDefinition(
                UUID.randomUUID(), "chapitre", "numeric", List.of(), null,
                "{\"answer\": \"10\", \"tolerance\": 0.01}");

        // "10" appears as standalone token before " cm"
        assertThat(service.disclosesAnswer("La longueur est 10 cm.", def, "")).isTrue();
    }

    @Test
    void disclosureFilter_doesNotFlagUnrelatedNumbers() {
        ExerciceDefinition def = new ExerciceDefinition(
                UUID.randomUUID(), "chapitre", "numeric", List.of(), null,
                "{\"answer\": \"10\", \"tolerance\": 0.01}");

        assertThat(service.disclosesAnswer("Il y a 3 côtés dans un triangle.", def, "")).isFalse();
    }

    @Test
    void disclosureFilter_detectsCorrectChoiceTextForMultipleChoice() throws Exception {
        String evalJson = "{\"choices\": ["
                + "{\"id\": \"a\", \"text\": \"Le côté [RT]\", \"correct\": true},"
                + "{\"id\": \"b\", \"text\": \"Le côté [RS]\", \"correct\": false}"
                + "]}";
        ExerciceDefinition def = new ExerciceDefinition(
                UUID.randomUUID(), "chapitre", "multiple-choice", List.of(), null, evalJson);

        assertThat(service.disclosesAnswer("La bonne réponse est Le côté [RT].", def, "")).isTrue();
    }

    @Test
    void disclosureFilter_doesNotFlagIncorrectChoiceText() throws Exception {
        String evalJson = "{\"choices\": ["
                + "{\"id\": \"a\", \"text\": \"Le côté [RT]\", \"correct\": true},"
                + "{\"id\": \"b\", \"text\": \"Le côté [RS]\", \"correct\": false}"
                + "]}";
        ExerciceDefinition def = new ExerciceDefinition(
                UUID.randomUUID(), "chapitre", "multiple-choice", List.of(), null, evalJson);

        assertThat(service.disclosesAnswer("Pense au côté opposé à l'angle droit.", def, "")).isFalse();
    }

    private boolean discloses(String type, String evaluation, String reponse) {
        return discloses(type, evaluation, reponse, "");
    }

    private boolean discloses(String type, String evaluation, String reponse, String lesson) {
        return service.disclosesAnswer(reponse, new ExerciceDefinition(
                UUID.randomUUID(), "chapitre", type, List.of(), null, evaluation), lesson);
    }

    private static String choice(String correct) {
        return "{\"choices\": [{\"text\": \"" + correct + "\", \"correct\": true},"
                + " {\"text\": \"autre\", \"correct\": false}]}";
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Un verbe      | Le verbe change avec le temps de la phrase.  | false",
            "Un verbe      | Est-ce un verbe ?                             | false",
            "Un verbe      | C’est un verbe.                               | true",
            "Un verbe      | La bonne réponse : « verbe »                  | true",
            "Un verbe      | « Verbe » est la bonne étiquette.             | true",
            "C’est un nom. | Un nom désigne une personne ou une chose.     | false",
            "C’est un nom. | Oui, c'est un nom !                           | true",
            "Non           | Pense à un cas où le résultat n'est pas bon.  | false",
            "Non           | Non, relis la règle.                          | true",
            "12 cm         | Tu trouveras 12 cm au bout du calcul.         | true"
    })
    void disclosureFilter_flagsAnOrdinaryChoiceOnlyWhenItIsStated(String correct, String reponse, boolean flagged) {
        String lesson = "Un verbe dit une action. Un nom désigne une chose. Non.";
        assertThat(discloses("multiple-choice", choice(correct), reponse, lesson)).isEqualTo(flagged);
    }

    @Test
    void disclosureFilter_flagsAChoiceTheLessonNeverUses() {
        assertThat(discloses("multiple-choice", choice("bloque"), "Pense à bloque ou à saisit.", "Un synonyme."))
                .isTrue();
    }

    @Test
    void disclosureFilter_readsAChoiceWhateverItsSpacesApostrophesAndEmphasis() {
        String eval = choice("« les portes » est COD, car **le pronom** l’a remplacé.");
        assertThat(discloses("multiple-choice", eval, "Donc «\u00A0les portes\u00A0» est COD, car le pronom l'a remplacé !"))
                .isTrue();
    }

    @Test
    void disclosureFilter_flagsACountWrittenInLettersWhereverItIs() {
        String eval = "{\"acceptedAnswers\": [\"3\", \"trois\", \"trois barques\"]}";
        String lesson = "Trois longues barques sont prises dans les vagues.";
        assertThat(discloses("short-answer", eval, "Relis : « Trois longues barques… ». Combien ?", lesson)).isTrue();
        assertThat(discloses("short-answer", eval, "Compte chaque barque, une par une.", lesson)).isFalse();
    }

    @Test
    void disclosureFilter_flagsAnOrdinaryTypedAnswerOnlyWhenItIsStated() {
        String eval = "{\"acceptedAnswers\": [\"imparfait\"]}";
        String lesson = "L’imparfait plante le décor.";
        assertThat(discloses("short-answer", eval, "L'imparfait décrit, relis la leçon.", lesson)).isFalse();
        assertThat(discloses("short-answer", eval, "Le temps est l'imparfait.", lesson)).isTrue();
    }

    @Test
    void disclosureFilter_detectsATypedAnswer() {
        String eval = "{\"acceptedAnswers\": [\"épouvantable\"]}";
        assertThat(discloses("short-answer", eval, "Le mot est « Épouvantable ».")).isTrue();
        assertThat(discloses("short-answer", eval, "Pense à : épouvantable")).isTrue();
        assertThat(discloses("short-answer", eval, "Cherche un adjectif de la même famille que épouvante."))
                .isFalse();
    }

    @Test
    void disclosureFilter_flagsAnOrdinaryShortAnswerOnlyWhenItIsStated() {
        String eval = "{\"acceptedAnswers\": [\"a\"]}";
        assertThat(discloses("short-answer", eval, "Il faut écrire « a ».")).isTrue();
        assertThat(discloses("short-answer", eval, "Elle a un sujet : lequel ?")).isFalse();
        assertThat(discloses("short-answer", eval, "Remplace par « avait » et relis.")).isFalse();
    }

    @Test
    void disclosureFilter_flagsATileOnlyWhenItIsStated() {
        String eval = "{\"expected\": [\"sujet\", \"verbe\"]}";
        assertThat(discloses("fill-blank", eval, "La bonne étiquette est « sujet ».")).isTrue();
        assertThat(discloses("fill-blank", eval, "Quel mot est le sujet ?")).isFalse();
        assertThat(discloses("fill-blank", eval, "Relis la leçon sur le verbe.")).isFalse();
    }

    @Test
    void disclosureFilter_detectsATypedBlankAndARewrittenSentence() {
        String blanks = "{\"expected\": [[\"a\"], [\"clé\", \"clef\"]]}";
        assertThat(discloses("typed-blank", blanks, "On écrit aussi « clef ».")).isTrue();
        assertThat(discloses("typed-blank", blanks, "Il faut écrire « a ».")).isTrue();
        assertThat(discloses("typed-blank", blanks, "Elle a deux orthographes : lesquelles ?")).isFalse();
        String sentence = "{\"expected\": [\"Les chevaux galopent.\"]}";
        assertThat(discloses("rewrite", sentence, "Cela donne : les chevaux galopent !")).isTrue();
        assertThat(discloses("rewrite", sentence, "Comment écrit-on « cheval » au pluriel ?")).isFalse();
    }

    @Test
    void shouldReturnGenericHintAfterTwoDisclosures() {
        UUID exerciceId = UUID.randomUUID();
        // note: we register a fresh chapter stub here (not the default one)
        // since this test uses a different chapter document with an exercise block
        ExerciceDefinition def = new ExerciceDefinition(
                exerciceId, "chapitre", "numeric", List.of(), null,
                "{\"answer\": \"5\", \"tolerance\": 0.01}");

        // exercise block has the matching exerciceId
        ExerciseBlock exBlock = new ExerciseBlock("ex-1", "exercise", "Calcule BC.", exerciceId);
        ChapitreDocument docWithEx = new ChapitreDocument("chapitre",
                List.of(new Section("s1", List.of(
                        new TextBlock("intro", "prose", "Contenu"),
                        exBlock))));

        when(chapitreContentApi.findByTriplet("3e", "mathematiques", "chapitre"))
                .thenReturn(Optional.of(docWithEx));
        when(exerciceContentApi.findById(exerciceId)).thenReturn(Optional.of(def));

        TuteurModelResponse disclosingResponse = new TuteurModelResponse(
                true, "La réponse est 5 cm.", List.of("s1/intro"));
        when(anthropicClient.ask(anyString(), anyString(), anyString()))
                .thenReturn(disclosingResponse, disclosingResponse);

        TuteurResult result = service.ask("3e", "mathematiques", "chapitre", "Quelle est BC ?", exerciceId);

        assertThat(result.reponse()).isEqualTo(TuteurService.GENERIC_HINT);
        assertThat(result.citations()).isEmpty();
        verify(anthropicClient, times(2)).ask(anyString(), anyString(), anyString());
    }

    // A teacher course runs the exact same pipeline — only the origin resolution differs.
    @Test
    void shouldAnswerOverACourseResolvedFromTheCourseOrigin() {
        UUID coursId = UUID.randomUUID();
        when(chapitreContentApi.findCoursVersionPubliee(coursId)).thenReturn(Optional.of(doc));
        when(anthropicClient.ask(anyString(), anyString(), anyString()))
                .thenReturn(new TuteurModelResponse(true, "Le carré de l'hypoténuse.", List.of("enonce/intro")));

        TuteurResult result = service.askCours(coursId, "Que dit le théorème ?", null);

        assertThat(result.reponse()).isEqualTo("Le carré de l'hypoténuse.");
        assertThat(result.citations()).containsExactly("enonce/intro");
    }

    @Test
    void shouldThrowWhenCourseHasNoPublishedVersion() {
        UUID coursId = UUID.randomUUID();
        when(chapitreContentApi.findCoursVersionPubliee(coursId)).thenReturn(Optional.empty());

        assertThatExceptionOfType(CoursNotFoundException.class)
                .isThrownBy(() -> service.askCours(coursId, "Une question", null));
    }

    @Test
    void numbersOfAListAreNotTheAnswer() {
        var three = new ExerciceDefinition(
                UUID.randomUUID(), "chapitre", "numeric", List.of(), null, "{\"answer\": 3, \"tolerance\": 0}");
        String list = "Avance pas à pas :\n1. **Regarde** l'énoncé.\n2. Calcule.\n3. Vérifie.";

        assertThat(service.disclosesAnswer(list, three, "")).isFalse();
        assertThat(service.disclosesAnswer(list + " Tu trouves 3.", three, "")).isTrue();
        assertThat(service.disclosesAnswer("3. Voilà la réponse.", three, "")).isTrue();
        assertThat(service.disclosesAnswer("1. Calcule.\n\n3", three, "")).isTrue();
    }
}
