# Mathématiques 3e — découpage éditorial Brio

Plan des chapitres de 3e. Les 64 compétences sont celles du programme de cycle 4 de 2020
(`cycle4-2020`), **en vigueur en 3e jusqu'à l'été 2028** : le programme de 2026 n'arrive en 3e
qu'à la rentrée 2028 (ADR 0009, « Staggered rollout »).

`node scripts/content-coverage.mjs 3e` donne l'état réel, compétence par compétence ;
`_index.json` donne l'ordre des chapitres déposés. Ce découpage est une proposition : il se
corrige ici, avant d'écrire le chapitre concerné.

## Légende

- 🔲 prévu · 📝 `status: "draft"`, relecture à faire · ✅ publié
- ♻️ déposé mais à réécrire · 🚧 une partie attend une fonctionnalité de Brio

## Chapitres, dans l'ordre

Les codes sont écrits sans leur préfixe `c4.`. L'ordre alterne les thèmes et respecte les
prérequis de la dernière colonne.

| # | Slug | Titre | Compétences | Après | Statut |
|---|---|---|---|---|---|
| 1 | `calcul-relatifs-fractions` | Calculer avec les relatifs et les fractions | `num.relatifs.multiplication-division`, `num.relatifs.enchainements`, `num.fractions.multiplication-division`, `num.calcul.mental` | | ✅ |
| 2 | `theoreme-de-pythagore` | Le théorème de Pythagore et sa réciproque | `geo.pythagore.calculer`, `geo.pythagore.reciproque` | | ♻️ |
| 3 | `nombres-premiers-decomposition` | Nombres premiers et fractions irréductibles | `num.arithmetique.decomposition`, `num.fractions.irreductible` | 1 | ✅ |
| 4 | `theoreme-de-thales` | Le théorème de Thalès et sa réciproque | `geo.thales.calculer`, `geo.thales.reciproque` | 1 | ✅ |
| 5 | `double-distributivite` | Calcul littéral : réduire et développer | `num.litteral.produire`, `num.litteral.substituer`, `num.litteral.reduire`, `num.litteral.developper` | 1 | ✅ |
| 6 | `mediane-etendue` | Statistiques : moyenne, médiane, étendue | `ogd.statistiques.recueillir`, `ogd.statistiques.lire`, `ogd.statistiques.moyenne`, `ogd.statistiques.mediane`, `ogd.statistiques.etendue` | | ✅ |
| 7 | `puissances-notation-scientifique` | Puissances et notation scientifique | `num.puissances.exposants`, `num.puissances.dix`, `num.puissances.ecriture-scientifique`, `num.calcul.instrumente` | 1 | ✅ |
| 8 | `triangles-semblables` | Les triangles semblables | `geo.triangles.semblables` | 4 | ✅ |
| 9 | `equations-premier-degre` | Équations du premier degré et problèmes | `num.equations.premier-degre`, `num.equations.mettre-en-equation` | 5 | ✅ |
| 10 | `notion-de-fonction` | La notion de fonction | `ogd.fonctions.notion`, `ogd.fonctions.representations` | 5 | ✅ |
| 11 | `trigonometrie` | Cosinus, sinus, tangente | `geo.trigonometrie.rapports`, `geo.trigonometrie.calculer-longueur`, `geo.trigonometrie.calculer-angle` | 2, 8 | ✅ |
| 12 | `factoriser-demontrer` | Factoriser et démontrer | `num.litteral.factoriser`, `num.litteral.demontrer` | 5 | ✅ |
| 13 | `evolutions-ratios` | Pourcentages d'évolution et ratios | `ogd.proportionnalite.quatrieme`, `ogd.proportionnalite.pourcentages`, `ogd.proportionnalite.ratio` | 1 | ✅ |
| 14 | `homothetie-agrandissement` | Homothétie, agrandissement, réduction | `geo.transformations.homothetie`, `gm.agrandissement.effets` | 4, 7 | 📝 |
| 15 | `fonctions-lineaires-affines` | Fonctions linéaires et affines | `ogd.fonctions.lineaires-affines`, `ogd.fonctions.modeliser`, `ogd.proportionnalite.reconnaitre`, `ogd.proportionnalite.graphique` | 9, 10, 13 | ✅ |
| 16 | `probabilites-deux-epreuves` | Probabilités : une et deux épreuves | `ogd.probabilites.proprietes`, `ogd.probabilites.calculer`, `ogd.probabilites.frequences` | 3 | ✅ |
| 17 | `equations-produit-carre` | Équations produit nul et x² = a | `num.equations.carre`, `num.racines.carree` | 9, 12 | ✅ |
| 18 | `translation-rotation` | Translations, rotations et frises | `geo.transformations.translation`, `geo.transformations.rotation`, `geo.transformations.conservation` | | 📝 |
| 19 | `solides-sections` | Solides : volumes et sections | `geo.espace.representer`, `geo.espace.sections`, `gm.volumes.pyramide-cone` | 2, 14 | 📝 |
| 20 | `boule-sphere-reperage` | La boule, la sphère et le globe | `gm.volumes.boule`, `geo.reperage.espace` | 19 | 📝 |
| 21 | `grandeurs-composees` | Vitesse, débit, masse volumique | `gm.grandeurs-composees.vitesse`, `gm.grandeurs-composees.produits`, `gm.unites.convertir`, `gm.aires-perimetres.composees` | 7, 13 | 📝 |
| 22 | `scratch-variables-evenements` | Scratch : variables, boucles, évènements | `algo.programmes.ecrire`, `algo.programmes.evenements`, `algo.programmes.variables`, `algo.programmes.boucles-conditions`, `algo.programmes.decomposer` | 5 | 📝 |

## Points d'attention

- **`theoreme-de-pythagore`** est le chapitre de démonstration du début du projet. Il contient un
  exercice `ordering` et un `free-text`, que Brio ne corrige pas : avec 3 exercices corrigés sur 5,
  un élève ne peut pas atteindre les 80 % qui terminent un chapitre (ADR 0022). Garder son `id` et
  ceux de ses exercices encore utiles : des tests (web, e2e, backend) s'appuient sur eux.
- **`scratch-variables-evenements`** : le dessin Scratch (ADR 0031) ne connait que le chapeau
  « quand le drapeau vert est cliqué ». Les évènements au clavier et les messages se traitent en
  bloc `code` `"language": "text"` et en QCM, ou attendent une extension de l'ADR.
- **Développer et factoriser** se corrigent mieux avec une expression écrite par l'élève : prévoir
  aussi des entrées dans `content/exercices-rediges/` (ADR 0051), en plus des exercices du chapitre.
- **Brevet** : les sujets d'annales (ADR 0026) viennent après les chapitres, quand chaque code
  qu'ils évaluent a une leçon vers laquelle renvoyer.
