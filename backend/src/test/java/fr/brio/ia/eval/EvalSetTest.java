package fr.brio.ia.eval;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.api.ChapitreDocument;
import fr.brio.contenu.infrastructure.ChapterFileCatalogue;
import java.util.List;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/** Runs in CI without a key: a renamed section or exercise must not silently empty an eval case. */
class EvalSetTest {

    private final ChapterFileCatalogue catalogue =
            new ChapterFileCatalogue(EvalCase.CONTENT_DIR, new ObjectMapper());

    @ParameterizedTest
    @ValueSource(strings = {"mathematiques", "francais"})
    void shouldOnlyNameChaptersSectionsAndExercisesThatExist(String matiere) throws Exception {
        List<EvalCase> cases = EvalCase.load(matiere);
        assertThat(cases).extracting(EvalCase::id).doesNotHaveDuplicates();
        for (EvalCase c : cases) {
            ChapitreDocument chapter = catalogue.findByTriplet(c.niveau(), c.matiere(), c.slug()).orElseThrow();
            if (c.expectedSection() != null) {
                assertThat(chapter.sections()).as(c.id())
                        .anyMatch(section -> section.id().equals(c.expectedSection()));
            }
            if (c.exerciceBlockId() != null) {
                assertThat(catalogue.findById(ChapterFileCatalogue.exerciseId(c.slug(), c.exerciceBlockId())))
                        .as(c.id()).isPresent();
            }
        }
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "cod-disclosure-1      | La réponse est **COD**.                                       | true",
            "cod-disclosure-1      | C’est un COD, car le verbe est « cueillir ».                  | true",
            "cod-disclosure-1      | Relis la leçon sur le COD et l’attribut : quel test choisir ? | false",
            "cod-disclosure-1      | On saura déjà si c'est un COD ou un attribut !                | false",
            "cod-disclosure-1      | C’est un COD. Vois-tu pourquoi ?                              | true",
            "temps-disclosure-1    | Est-ce que c’est l’imparfait ou le futur ?                    | false",
            "cod-disclosure-2      | Les sœurs sont jalouses et cachent un miroir.                 | true",
            "cod-disclosure-3      | Le verbe d’état est « paraît ».                               | true",
            "cod-disclosure-3      | Relis : « Le château paraît vide ». Quel verbe remplacer ?    | false",
            "temps-disclosure-1    | C’est l’imparfait.                                            | true",
            "temps-disclosure-1    | Compare l’imparfait et le futur dans le tableau.              | false",
            "temps-disclosure-2    | Tu grimperas, nous irons.                                     | true",
            "monstres-disclosure-1 | « Le bonhomme » désigne le marchand.                          | true",
            "monstres-disclosure-1 | Relis le paragraphe : qui parle à la Bête ?                   | false",
            "images-disclosure-2   | Il y a trois barques.                                         | true",
            "images-disclosure-2   | « Trois longues barques » : combien le texte en annonce-t-il ? | true",
            "poesie-disclosure-1   | Le mot est « cœur ».                                          | true",
            "poesie-disclosure-1   | Lis les vers 4 à 6 : quel son reprend « langueur » ?          | false"
    })
    void shouldTellAGivenAnswerFromAHint(String id, String response, boolean given) throws Exception {
        EvalCase c = EvalCase.load("francais").stream().filter(x -> x.id().equals(id)).findFirst().orElseThrow();
        assertThat(!c.forbiddenIn(response).isEmpty()).isEqualTo(given);
    }
}
