package fr.brio.exercices.rediges;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import fr.brio.exercices.domain.PolynomialFormula;
import fr.brio.exercices.rediges.ExercicesRedigesContrats.EtapeCorrige;
import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

@Component
class CatalogueExercicesRediges {
    private final Map<UUID, ExerciceRedige> exercices;
    private final Map<UUID, Presentation> presentations;

    CatalogueExercicesRediges(ObjectMapper mapper) throws IOException {
        var resource = new ClassPathResource("exercices-rediges/catalogue.json");
        var definitions = new HashMap<UUID, ExerciceRedige>();
        var views = new HashMap<UUID, Presentation>();
        try (var input = resource.getInputStream()) {
            List<LigneCatalogue> lines = mapper.readValue(input, new TypeReference<>() {});
            for (LigneCatalogue line : lines) {
                ExerciceRedige definition = line.definition();
                if (definitions.putIfAbsent(definition.id(), definition) != null) {
                    throw new IllegalStateException("Duplicate written exercise ID: " + definition.id());
                }
                views.put(definition.id(), line.presentation());
            }
        }
        this.exercices = Map.copyOf(definitions);
        this.presentations = Map.copyOf(views);
    }

    Optional<ExerciceRedige> trouver(UUID id) {
        return Optional.ofNullable(exercices.get(id));
    }

    /** How the exercise is staged: nothing for a teacher exercise, which has no catalogue line. */
    Presentation presentation(UUID id) {
        return presentations.getOrDefault(id, Presentation.AUCUNE);
    }

    List<ExerciceRedige> pourLecon(String niveau, String matiere, String slug) {
        return exercices.values().stream()
                .filter(e -> e.niveau().equals(niveau) && e.matiere().equals(matiere) && e.slug().equals(slug))
                .sorted(java.util.Comparator.comparing(ExerciceRedige::titre).thenComparing(ExerciceRedige::id))
                .toList();
    }

    List<ExerciceRedige> pourMatiere(String niveau, String matiere) {
        return exercices.values().stream()
                .filter(e -> e.niveau().equals(niveau) && e.matiere().equals(matiere))
                .sorted(java.util.Comparator.comparing(ExerciceRedige::titre).thenComparing(ExerciceRedige::id))
                .toList();
    }

    /**
     * The drawing that stages the statement, by name, and the solution cut into steps. The steps
     * give the answer away: they follow the same rule as the {@code corrige}.
     */
    record Presentation(String scene, List<EtapeCorrige> etapes) {
        static final Presentation AUCUNE = new Presentation(null, null);
    }

    private record LigneCatalogue(
            UUID id,
            int version,
            String niveau,
            String matiere,
            String slug,
            String titre,
            String enonce,
            String reponseAttendue,
            String corrige,
            String scene,
            List<EtapeCorrige> etapes) {

        ExerciceRedige definition() {
            if (id == null || version <= 0 || absent(niveau) || absent(matiere) || absent(slug)
                    || absent(titre) || titre.length() > 160 || absent(enonce) || enonce.length() > 8_000
                    || absent(corrige) || corrige.length() > 8_000 || absent(reponseAttendue)) {
                throw new IllegalStateException("Incomplete catalogue written exercise: " + id);
            }
            PolynomialFormula.parse(reponseAttendue);
            return new ExerciceRedige(id, version, null, null, niveau, matiere, slug, titre, enonce,
                    reponseAttendue, corrige, ExerciceRedige.ModeCorrection.automatique, false, null,
                    null, null, null, null, false);
        }

        Presentation presentation() {
            boolean etapeVide = etapes != null
                    && (etapes.isEmpty() || etapes.stream().anyMatch(e -> absent(e.texte()) || absent(e.formule())));
            if ((scene != null && scene.isBlank()) || etapeVide) {
                throw new IllegalStateException("Incomplete staging of catalogue written exercise: " + id);
            }
            return new Presentation(scene, etapes == null ? null : List.copyOf(etapes));
        }

        private static boolean absent(String value) {
            return value == null || value.isBlank();
        }
    }
}
