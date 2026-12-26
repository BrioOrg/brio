package fr.brio.contenu.infrastructure;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Reads the analysed sentence block (ADR 0061), whose groups are bracketed in the text:
 * {@code [Les enfants] [mangent] une pomme.} Mirrors packages/content/src/sentence.ts.
 */
final class SentenceText {

    private static final Pattern GROUP = Pattern.compile("\\[([^\\[\\]]*)]");

    private static final Map<String, String> ROLES = Map.ofEntries(
            Map.entry("subject", "sujet"),
            Map.entry("verb", "verbe"),
            Map.entry("direct-object", "COD"),
            Map.entry("indirect-object", "COI"),
            Map.entry("attribute", "attribut du sujet"),
            Map.entry("adverbial", "complément circonstanciel"),
            Map.entry("noun", "nom"),
            Map.entry("determiner", "déterminant"),
            Map.entry("adjective", "adjectif"),
            Map.entry("pronoun", "pronom"),
            Map.entry("adverb", "adverbe"),
            Map.entry("preposition", "préposition"),
            Map.entry("conjunction", "conjonction"));

    private SentenceText() {
    }

    /** The number of bracketed groups, or -1 when a bracket is empty, nested or left open. */
    static int groupCount(String text) {
        for (String group : groups(text)) {
            if (group.isBlank()) {
                return -1;
            }
        }
        String rest = GROUP.matcher(text).replaceAll("");
        return rest.contains("[") || rest.contains("]") ? -1 : groups(text).size();
    }

    /** The sentence as the tutor reads it: the name of each group after its words, then the agreements. */
    static String forTutor(JsonNode block) {
        String text = block.path("text").asText("");
        List<String> groups = groups(text);
        StringBuilder out = new StringBuilder("Phrase analysée : ");
        Matcher matcher = GROUP.matcher(text);
        int index = 0;
        while (matcher.find()) {
            String role = ROLES.get(block.path("groups").path(index++).asText());
            matcher.appendReplacement(out, Matcher.quoteReplacement(
                    role == null ? matcher.group(1) : matcher.group(1) + " (" + role + ")"));
        }
        matcher.appendTail(out);
        for (JsonNode agreement : block.path("agreements")) {
            int group = agreement.path("group").asInt();
            int with = agreement.path("with").asInt();
            if (group >= 1 && with >= 1 && group <= groups.size() && with <= groups.size()) {
                out.append("\nAccord : « ").append(groups.get(group - 1))
                        .append(" » s'accorde avec « ").append(groups.get(with - 1)).append(" »");
            }
        }
        if (block.hasNonNull("caption")) {
            out.append("\n").append(block.path("caption").asText());
        }
        return out.toString();
    }

    private static List<String> groups(String text) {
        List<String> groups = new ArrayList<>();
        Matcher matcher = GROUP.matcher(text);
        while (matcher.find()) {
            groups.add(matcher.group(1));
        }
        return groups;
    }
}
