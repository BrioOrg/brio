# Mathématiques 4e — découpage éditorial Brio

Plan des chapitres de 4e. Les 58 compétences sont celles du programme de 2026 (`cycle4-2026`,
arrêté du 18 février 2026, BO n°10 du 5 mars 2026), section « Quatrième ».

**Attention à la date** : ce programme n'est en vigueur en 4e qu'à la **rentrée 2027**
(ADR 0009, « Staggered rollout »). Les chapitres sont écrits en avance pour ne pas être à refaire.
Jusque-là, un élève de 4e suit en classe le programme de 2020.

`node scripts/content-coverage.mjs 4e` donne l'état réel, compétence par compétence ;
`_index.json` donne l'ordre des chapitres déposés.

## Légende

- 🔲 prévu · 📝 `status: "draft"`, relecture à faire · ✅ publié

## Chapitres, dans l'ordre

Les codes sont écrits sans leur préfixe `c4.`.

| # | Slug | Titre | Compétences | Après | Statut |
|---|---|---|---|---|---|
| 1 | `multiplier-diviser-relatifs` | Multiplier et diviser des nombres relatifs | `num.relatifs.multiplier-nombres`, `num.relatifs.diviser-nombres`, `num.relatifs.enchainer-operations`, `num.relatifs.nommer-enchainement` |  | ✅ |
| 2 | `produit-fractions` | Nombres rationnels et produit de fractions | `num.fractions.simplifier-ecriture`, `num.fractions.definir-rationnel`, `num.fractions.multiplier-rationnels`, `num.fractions.prendre-fraction` | 1 | ✅ |
| 3 | `division-fractions` | Inverse et division de fractions | `num.fractions.determiner-inverse`, `num.fractions.diviser-rationnels`, `num.fractions.resoudre-quatre-operations`, `num.fractions.enchainer-operations` | 2 | ✅ |
| 4 | `puissances-exposant-positif` | Les puissances d'exposant positif | `num.puissances.definir-exposant-positif`, `num.puissances.multiplier-puissances`, `num.puissances.resoudre-problemes` | 1, 2 | ✅ |
| 5 | `pythagore-racine-carree` | Racine carrée et théorème de Pythagore | `num.racines.definir-racine`, `num.racines.encadrer-racine`, `geo.pythagore.calculer-longueur` | 4 | ✅ |
| 6 | `reciproque-contraposee` | Réciproque et contraposée de Pythagore | `geo.pythagore.distinguer-reciproque`, `geo.pythagore.tester-rectangle` | 5 | ✅ |
| 7 | `droite-des-milieux` | La droite des milieux | `geo.triangles.utiliser-droite-milieux` | 6 | ✅ |
| 8 | `triangle-rectangle-cercle` | Triangle rectangle et cercle | `geo.triangles.utiliser-cercle-circonscrit`, `geo.triangles.construire-rectangle` | 6, 7 | ✅ |
| 9 | `calcul-litteral-demontrer` | Calcul littéral : développer, factoriser, démontrer | `num.litteral.produire-formule`, `num.litteral.developper-factoriser`, `num.litteral.demontrer-propriete` | 1 | ✅ |
| 10 | `equations-ax-b` | Équations du premier degré | `num.equations.resoudre-premier-degre`, `num.equations.modeliser-premier-degre`, `num.equations.approcher-solution` | 9 | ✅ |
| 11 | `translations-parallelogrammes` | Translations et parallélogrammes | `geo.transformations.construire-translation`, `geo.transformations.utiliser-proprietes-translation` |  | ✅ |
| 12 | `pyramides-cones` | Pyramides et cônes de révolution | `geo.espace.reconnaitre-pyramide-cone`, `geo.espace.relier-representations`, `gm.volumes.calculer-pyramide-cone` | 5 | ✅ |
| 13 | `moyenne-ponderee-mediane` | Moyenne pondérée, médiane, étendue | `ogd.statistiques.calculer-moyenne-ponderee`, `ogd.statistiques.determiner-mediane`, `ogd.statistiques.calculer-etendue`, `ogd.statistiques.interpreter-indicateurs`, `ogd.statistiques.comparer-series`, `ogd.statistiques.utiliser-tableur` |  | ✅ |
| 14 | `evenements-probabilites` | Évènements et probabilités | `ogd.probabilites.decrire-evenements`, `ogd.probabilites.calculer-evenement-contraire`, `ogd.probabilites.etudier-deux-epreuves`, `ogd.probabilites.comparer-distributions` | 2 | ✅ |
| 15 | `proportionnalite-ratios` | Proportionnalité, rapports et ratios | `ogd.proportionnalite.utiliser-grandeurs-quotients`, `ogd.proportionnalite.comparer-rapports`, `ogd.proportionnalite.determiner-quatrieme`, `ogd.proportionnalite.partager-quantite` | 3 | ✅ |
| 16 | `pourcentages-multiplicateur` | Pourcentages et coefficient multiplicateur | `ogd.proportionnalite.appliquer-pourcentages`, `ogd.proportionnalite.utiliser-multiplicateur` | 15 | ✅ |
| 17 | `programmes-calcul-dependance` | Programmes de calcul et dépendance | `ogd.fonctions.appliquer-programme`, `ogd.fonctions.remonter-programme`, `ogd.fonctions.produire-formule`, `ogd.fonctions.representer-dependance` | 9, 10 | ✅ |
| 18 | `scratch-conditions-variables` | Scratch : variables et conditions | `algo.programmes.manipuler-variable`, `algo.programmes.modifier-programme`, `algo.programmes.ecrire-condition`, `algo.programmes.construire-programme` | 13 | ✅ |
