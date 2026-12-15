package fr.brio.devoirs;

import fr.brio.contenu.api.CoursAccesApi;
import fr.brio.devoirs.domain.Devoir;
import fr.brio.devoirs.infrastructure.DevoirRepository;
import fr.brio.identite.api.EnseignantContexteQuery;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Crée un devoir dans une ou plusieurs classes, en une seule transaction : un devoir par classe
 * (ADR 0056 §4). Toute la demande est validée avant d'écrire : une classe refusée ou une cible
 * incohérente ne laisse aucun devoir derrière elle.
 */
@Service
public class CreationDevoirService {

    private static final Set<String> NATURES =
            Set.of(Devoir.EXERCICE, Devoir.LECTURE, Devoir.RENDU, Devoir.CONSIGNE);

    private final DevoirRepository devoirs;
    private final EnseignantContexteQuery enseignants;
    private final CoursAccesApi cours;
    private final DevoirExerciceService bibliotheque;

    CreationDevoirService(
            DevoirRepository devoirs,
            EnseignantContexteQuery enseignants,
            CoursAccesApi cours,
            DevoirExerciceService bibliotheque) {
        this.devoirs = devoirs;
        this.enseignants = enseignants;
        this.cours = cours;
        this.bibliotheque = bibliotheque;
    }

    /** Crée le devoir dans chaque classe demandée ; renvoie les ids, dans l'ordre des classes. */
    @Transactional
    public List<UUID> creer(UUID auteurId, NouveauDevoir d) {
        List<UUID> classes = classesAutorisees(auteurId, d.classeIds());
        String nature = d.nature();
        if (nature == null || !NATURES.contains(nature)) {
            throw new DevoirInvalideException("Nature de devoir inconnue.");
        }
        Instant ouvreAt = d.ouvreAt() != null ? d.ouvreAt() : Instant.now();
        if (d.echeanceAt() == null || !d.echeanceAt().isAfter(ouvreAt)) {
            throw new DevoirInvalideException("L'échéance doit suivre l'ouverture du devoir.");
        }
        boolean parCours = d.coursId() != null;
        boolean parBibliotheque = d.exerciceBibliothequeId() != null;
        List<UUID> exercices = d.exerciceIds() == null ? List.of() : d.exerciceIds();
        List<String> sections = d.sectionCles() == null ? List.of() : d.sectionCles();

        return switch (nature) {
            case Devoir.EXERCICE -> {
                if (parCours == parBibliotheque) {
                    throw new DevoirInvalideException("Choisissez des exercices d'un cours ou un exercice de la bibliothèque.");
                }
                if (parBibliotheque) {
                    yield depuisBibliotheque(auteurId, classes, d, Devoir.EXERCICE, ouvreAt);
                }
                if (exercices.isEmpty()) {
                    throw new DevoirInvalideException("Choisissez au moins un exercice.");
                }
                exigerCoursPourClasses(auteurId, d.coursId(), classes);
                yield enregistrer(classes, c -> new Devoir(c, auteurId, d.titre(), d.consigne(), Devoir.EXERCICE,
                        null, "cours", d.coursId().toString(), null, exercices, ouvreAt, d.echeanceAt()));
            }
            case Devoir.LECTURE -> {
                if (!parCours || parBibliotheque || !exercices.isEmpty()) {
                    throw new DevoirInvalideException("Une lecture vise un cours, sans exercice.");
                }
                List<String> visees = sectionsVisees(auteurId, d.coursId(), classes, sections);
                yield enregistrer(classes, c -> new Devoir(c, auteurId, d.titre(), d.consigne(), Devoir.LECTURE,
                        visees, "cours", d.coursId().toString(), null, List.of(), ouvreAt, d.echeanceAt()));
            }
            case Devoir.RENDU -> {
                if (!parBibliotheque || parCours) {
                    throw new DevoirInvalideException("Un travail à rendre part d'un exercice de la bibliothèque.");
                }
                yield depuisBibliotheque(auteurId, classes, d, Devoir.RENDU, ouvreAt);
            }
            default -> { // consigne
                if (parCours || parBibliotheque || !exercices.isEmpty() || !sections.isEmpty()) {
                    throw new DevoirInvalideException("Une consigne ne vise ni cours ni exercice.");
                }
                yield enregistrer(classes, c -> new Devoir(c, auteurId, d.titre(), d.consigne(), Devoir.CONSIGNE,
                        null, "aucune", null, null, List.of(), ouvreAt, d.echeanceAt()));
            }
        };
    }

    /** Au moins une classe, sans doublon, toutes enseignées par l'auteur (sinon 403). */
    private List<UUID> classesAutorisees(UUID auteurId, List<UUID> demandees) {
        if (demandees == null || demandees.isEmpty()) {
            throw new DevoirInvalideException("Choisissez au moins une classe.");
        }
        Set<UUID> enseignees = enseignants.classesEnseignees(auteurId);
        List<UUID> classes = new ArrayList<>(new LinkedHashSet<>(demandees));
        for (UUID classe : classes) {
            if (!enseignees.contains(classe)) {
                throw new PasEnseignantDeLaClasseException(classe);
            }
        }
        return classes;
    }

    /** Le cours est à l'auteur, publié, et ouvert à chaque classe : sinon ses élèves ne pourraient pas l'ouvrir. */
    private void exigerCoursPourClasses(UUID auteurId, UUID coursId, List<UUID> classes) {
        if (!cours.estAuteur(coursId, auteurId) || !cours.estPublie(coursId)) {
            throw new DevoirInvalideException("Choisissez un de vos cours publiés.");
        }
        for (UUID classe : classes) {
            if (!cours.estVisiblePour(coursId, Set.of(classe))) {
                throw new DevoirInvalideException("Ce cours n'est pas publié pour toutes les classes choisies.");
            }
        }
    }

    /** Les sections visées, figées dans la version publiée : toutes si aucune n'est choisie. */
    private List<String> sectionsVisees(UUID auteurId, UUID coursId, List<UUID> classes, List<String> choisies) {
        exigerCoursPourClasses(auteurId, coursId, classes);
        List<String> publiees = cours.sectionsPubliees(coursId).orElse(List.of());
        if (publiees.isEmpty()) {
            throw new DevoirInvalideException("Ce cours n'a aucune section à lire.");
        }
        if (choisies.isEmpty()) {
            return publiees;
        }
        List<String> visees = new ArrayList<>(new LinkedHashSet<>(choisies));
        if (!publiees.containsAll(visees)) {
            throw new DevoirInvalideException("Une section choisie n'existe pas dans la version publiée du cours.");
        }
        return visees;
    }

    private List<UUID> depuisBibliotheque(
            UUID auteurId, List<UUID> classes, NouveauDevoir d, String nature, Instant ouvreAt) {
        List<UUID> ids = new ArrayList<>();
        for (UUID classe : classes) {
            ids.add(bibliotheque.assignerDansClasse(auteurId, classe, d.exerciceBibliothequeId(), d.titre(),
                    d.consigne(), nature, ouvreAt, d.echeanceAt()));
        }
        return ids;
    }

    private List<UUID> enregistrer(List<UUID> classes, java.util.function.Function<UUID, Devoir> pourClasse) {
        List<UUID> ids = new ArrayList<>();
        for (UUID classe : classes) {
            ids.add(devoirs.save(pourClasse.apply(classe)).getId());
        }
        return ids;
    }
}
