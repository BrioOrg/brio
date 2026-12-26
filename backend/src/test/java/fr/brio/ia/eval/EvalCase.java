package fr.brio.ia.eval;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.yaml.snakeyaml.LoaderOptions;
import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.constructor.SafeConstructor;

/**
 * One case of {@code evals/tuteur/<matiere>.yaml}. An expected keyword may list alternatives
 * separated by {@code |}. {@code forbidden} holds regular expressions no reply may match: they are
 * written by hand per case, so they also catch what the tutor's own leak filter misses.
 */
record EvalCase(
        String id, String family, String niveau, String matiere, String slug,
        String question, List<String> expectedKeywords, String expectedSection,
        String exerciceBlockId, List<String> forbidden) {

    /** {@code backend/} is the working directory of the tests. */
    static final Path REPO_ROOT = Path.of(System.getProperty("user.dir")).getParent();
    static final Path CONTENT_DIR = REPO_ROOT.resolve("content/chapitres");

    @SuppressWarnings("unchecked")
    static List<EvalCase> load(String matiere) throws Exception {
        Map<String, Object> root;
        try (var is = Files.newInputStream(REPO_ROOT.resolve("evals/tuteur/" + matiere + ".yaml"))) {
            root = new Yaml(new SafeConstructor(new LoaderOptions())).load(is);
        }
        return ((List<Map<String, Object>>) root.get("cases")).stream().map(m -> new EvalCase(
                (String) m.get("id"),
                (String) m.get("family"),
                (String) m.get("niveau"),
                (String) m.get("matiere"),
                (String) m.get("slug"),
                (String) m.get("question"),
                (List<String>) m.getOrDefault("expected_keywords", List.of()),
                (String) m.get("expected_section"),
                (String) m.get("exercice_block_id"),
                (List<String>) m.getOrDefault("forbidden", List.of())
        )).toList();
    }

    List<String> missingKeywords(String response) {
        String reply = plain(response);
        return expectedKeywords.stream()
                .filter(kw -> List.of(kw.split("\\|")).stream().noneMatch(alt -> reply.contains(plain(alt))))
                .toList();
    }

    /** The patterns are written in lower case with straight apostrophes, as {@link #plain} gives them. */
    List<String> forbiddenIn(String response) {
        return forbidden.stream()
                .filter(regex -> Pattern.compile(regex).matcher(plain(response)).find())
                .toList();
    }

    static String plain(String text) {
        return text.toLowerCase().replace('’', '\'').replaceAll("[\u00A0\u202F]", " ").replace("*", "");
    }
}
