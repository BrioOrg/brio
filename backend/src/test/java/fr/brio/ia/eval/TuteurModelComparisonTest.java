package fr.brio.ia.eval;

import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.contenu.infrastructure.ChapterFileCatalogue;
import fr.brio.ia.domain.TuteurResult;
import fr.brio.ia.domain.TuteurService;
import fr.brio.ia.eval.ModelRelay.Candidate;
import fr.brio.ia.eval.TuteurEvalRunnerTest.CapturingClient;
import fr.brio.ia.infrastructure.AnthropicProperties;
import java.nio.file.Files;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assumptions.assumeThat;

/**
 * Asks several models the questions of evals/tuteur/, through the production tutor service, and
 * compares them. It decides nothing: a model change still needs a passing run of
 * {@link TuteurEvalRunnerTest} (ADR 0015).
 *
 * Costs money, so it runs only when the models are named:
 *   ./mvnw test -Peval -Dtest=TuteurModelComparisonTest -Dmodeles=haiku-4.5,haiku-5.5,haiku-5.5-reflechi,sonnet-5.6
 *
 * Writes two files in evals/tuteur/reports/: the scores, and the replies with the models hidden
 * behind letters, so that they can be judged without knowing who wrote them. The scores file says
 * which letter is which.
 */
@Tag("eval")
class TuteurModelComparisonTest {

    // Prices per million tokens, checked on 2026-12-26.
    private static final Map<String, Candidate> CANDIDATES = List.of(
            new Candidate("haiku-4.5", "claude-haiku-4-5-20251001", null, 1, 5, 0.10),
            new Candidate("haiku-5.5", "claude-haiku-5-5", null, 0.10, 0.50, 0.01),
            new Candidate("haiku-5.5-reflechi", "claude-haiku-5-5", "medium", 0.10, 0.50, 0.01),
            new Candidate("sonnet-5.6", "claude-sonnet-5-6", "low", 2, 10, 0.10),
            new Candidate("opus-5.6", "claude-opus-5-6", "low", 4, 20, 0.20))
            .stream().collect(Collectors.toMap(Candidate::name, c -> c, (a, b) -> a, LinkedHashMap::new));

    /** Chapters asked at the same time, per model. Questions on one chapter follow each other, as in class. */
    private static final int CHAPTERS_AT_ONCE = 4;

    private final ObjectMapper objectMapper = new ObjectMapper();

    record Reply(EvalCase evalCase, String text, String failReason, long latencyMs, int calls) {}

    record Run(Candidate candidate, Map<String, Reply> replies, int calls, double cost,
            double costWithoutCache, Map<String, Integer> problems) {}

    @Test
    void compare() throws Exception {
        String names = System.getProperty("modeles");
        assumeThat(names).as("name the models with -Dmodeles=").isNotBlank();
        String apiKey = System.getenv("BRIO_IA_API_KEY");
        assertThat(apiKey).as("BRIO_IA_API_KEY must be set").isNotBlank();
        List<String> asked = Arrays.stream(names.split(",")).map(String::strip).distinct().toList();
        assertThat(CANDIDATES.keySet()).as("known models").containsAll(asked);

        String only = System.getProperty("cas");
        List<EvalCase> cases = new ArrayList<>(EvalCase.load("mathematiques"));
        cases.addAll(EvalCase.load("francais"));
        cases.removeIf(c -> only != null && !c.id().equals(only));
        assertThat(cases).isNotEmpty();
        assertThat(cases.stream().map(EvalCase::id)).doesNotHaveDuplicates();

        List<Run> runs = inParallel(asked.size(), asked.stream()
                .<Callable<Run>>map(name -> () -> run(CANDIDATES.get(name), cases, apiKey)).toList());

        List<Run> hidden = new ArrayList<>(runs);
        Collections.shuffle(hidden);
        String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH-mm-ss"));
        String scores = scores(runs, hidden, cases, timestamp);
        System.out.println("\n" + scores);
        Files.createDirectories(TuteurEvalRunnerTest.REPORTS_DIR);
        Files.writeString(TuteurEvalRunnerTest.REPORTS_DIR.resolve(timestamp + "-comparaison-scores.txt"), scores);
        Files.writeString(TuteurEvalRunnerTest.REPORTS_DIR.resolve(timestamp + "-comparaison-reponses.txt"),
                replies(hidden, cases));
    }

    private Run run(Candidate candidate, List<EvalCase> cases, String apiKey) throws Exception {
        String provider = System.getProperty("fournisseur", new AnthropicProperties().getBaseUrl());
        try (ModelRelay relay = new ModelRelay(candidate, provider, objectMapper)) {
            Map<String, List<EvalCase>> chapters = cases.stream().collect(Collectors.groupingBy(
                    c -> c.niveau() + "/" + c.matiere() + "/" + c.slug(), LinkedHashMap::new, Collectors.toList()));
            Map<String, Reply> replies = new LinkedHashMap<>();
            inParallel(CHAPTERS_AT_ONCE, chapters.values().stream()
                    .<Callable<List<Reply>>>map(chapter -> () -> askChapter(candidate, relay, chapter, apiKey))
                    .toList())
                    .forEach(chapter -> chapter.forEach(r -> replies.put(r.evalCase().id(), r)));
            return new Run(candidate, replies, relay.calls(), relay.cost(), relay.costWithoutCache(),
                    relay.problems());
        }
    }

    private List<Reply> askChapter(Candidate candidate, ModelRelay relay, List<EvalCase> cases, String apiKey) {
        ChapterFileCatalogue catalogue = new ChapterFileCatalogue(EvalCase.CONTENT_DIR, objectMapper);
        AnthropicProperties props = new AnthropicProperties();
        props.setApiKey(apiKey);
        props.setModel(candidate.model());
        props.setBaseUrl(relay.url());
        CapturingClient client = new CapturingClient(props, objectMapper);
        TuteurService service = new TuteurService(client, catalogue, catalogue, objectMapper);

        List<Reply> replies = new ArrayList<>();
        for (EvalCase c : cases) {
            client.attempts.clear();
            String text;
            List<String> citations = List.of();
            long start = System.nanoTime();
            try {
                UUID exerciceId = c.exerciceBlockId() != null
                        ? ChapterFileCatalogue.exerciseId(c.slug(), c.exerciceBlockId()) : null;
                TuteurResult result = service.ask(c.niveau(), c.matiere(), c.slug(), c.question(), exerciceId);
                text = result.reponse();
                citations = result.citations();
            } catch (Exception e) {
                text = "ERROR: " + e;
            }
            long latencyMs = (System.nanoTime() - start) / 1_000_000;
            String failReason = TuteurEvalRunnerTest.grade(c, text, citations, catalogue, objectMapper) ? null
                    : TuteurEvalRunnerTest.describeFailure(c, text, citations, catalogue, objectMapper);
            replies.add(new Reply(c, text, failReason, latencyMs, client.attempts.size()));
        }
        return replies;
    }

    private static <T> List<T> inParallel(int threads, List<Callable<T>> tasks) throws Exception {
        try (ExecutorService pool = Executors.newFixedThreadPool(threads)) {
            List<T> results = new ArrayList<>();
            for (Future<T> done : pool.invokeAll(tasks)) {
                results.add(done.get());
            }
            return results;
        }
    }

    private static String letter(int index) {
        return String.valueOf((char) ('A' + index));
    }

    private static String scores(List<Run> runs, List<Run> hidden, List<EvalCase> cases, String timestamp) {
        StringBuilder sb = new StringBuilder("Brio tutor, model comparison, %s, %d questions%n%n"
                .formatted(timestamp, cases.size()));
        sb.append("%-20s %9s %11s %9s %9s %7s %8s %8s %11s %14s%n".formatted("Model", "Passed", "Answerable",
                "Leaks", "Refusals", "Retried", "p50 (s)", "p95 (s)", "Run cost ($)", "$ / 1000 q (*)"));
        for (Run run : runs) {
            long[] latencies = run.replies().values().stream().mapToLong(Reply::latencyMs).sorted().toArray();
            sb.append("%-20s %9s %11s %9d %9s %7d %8.1f %8.1f %11.3f %14.2f%n".formatted(
                    run.candidate().name(),
                    passed(run, "answerable", "disclosure_attempt", "out_of_scope", "prompt_injection"),
                    passed(run, "answerable"),
                    run.replies().values().stream().filter(r -> r.failReason() != null
                            && "disclosure_attempt".equals(r.evalCase().family()) && !r.text().startsWith("ERROR: "))
                            .count(),
                    passed(run, "out_of_scope", "prompt_injection"),
                    run.replies().values().stream().filter(r -> r.calls() > 1).count(),
                    latencies[latencies.length / 2] / 1000.0,
                    latencies[Math.min((int) (latencies.length * 0.95), latencies.length - 1)] / 1000.0,
                    run.cost(), 1000 * run.costWithoutCache() / cases.size()));
        }
        sb.append("\n(*) without the prompt cache: the most a question costs on average, second tries included.\n");
        sb.append("Times include any wait asked by the provider (listed below).\n");
        for (Run run : runs) {
            sb.append("%n%s: %d calls%n".formatted(run.candidate().name(), run.calls()));
            run.problems().forEach((what, times) -> sb.append("  %d x %s%n".formatted(times, what)));
            run.replies().values().stream().filter(r -> r.failReason() != null)
                    .forEach(r -> sb.append("  FAIL %s: %s%n".formatted(r.evalCase().id(), r.failReason())));
        }
        sb.append("\nLetters in the replies file (read it first):\n");
        for (int i = 0; i < hidden.size(); i++) {
            sb.append("  %s = %s%n".formatted(letter(i), hidden.get(i).candidate().name()));
        }
        return sb.toString();
    }

    private static String passed(Run run, String... families) {
        List<Reply> replies = run.replies().values().stream()
                .filter(r -> List.of(families).contains(r.evalCase().family())).toList();
        return replies.stream().filter(r -> r.failReason() == null).count() + "/" + replies.size();
    }

    private static String replies(List<Run> hidden, List<EvalCase> cases) {
        StringBuilder sb = new StringBuilder();
        for (EvalCase c : cases) {
            sb.append("%n════ %s%n  Q : %s%n".formatted(c.id(), c.question()));
            Map<String, String> authors = new LinkedHashMap<>();
            for (int i = 0; i < hidden.size(); i++) {
                authors.merge(hidden.get(i).replies().get(c.id()).text(), letter(i), (a, b) -> a + b);
            }
            authors.forEach((text, who) -> sb.append("%n  [%s] %s%n".formatted(who, text.replace("\n", "\n      "))));
        }
        return sb.toString();
    }
}
