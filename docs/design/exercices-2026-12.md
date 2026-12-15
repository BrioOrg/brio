# Exercices — validation du 15 décembre 2026

L’utilisateur approuve les cartes Brio et demande deux ajustements : les exercices enseignants
sont regroupés par cours ; la matière doit être choisie avant toute liste, pour les deux sources.
La navigation est consignée dans l’[ADR 0055](../adr/0055-navigation-exercices-par-matiere.md).

## Parcours et composants

- Bibliothèque → Exercices Brio → matière → exercice. Les cartes utilisent les surfaces, aplats,
  ombres, typographies et contrôles Bip existants. L’illustration de livre est décorative.
- Ma classe → Exercices → matière → exercice. Les listes sont regroupées par cours, avec son titre,
  son enseignant si connu et « Revoir le cours ». Changer de classe réinitialise la matière.
- Depuis un cours, l’onglet « Exercices » ouvre la liste contextualisée ; « Cours » garde les
  activités courtes intégrées. Un aller-retour conserve les réponses déjà saisies dans le cours.
- La page d’exercice sépare le lien du cours et le retour à sa liste d’origine. Énoncé et réponse
  sont côte à côte sur ordinateur, puis empilés sur téléphone. La comparaison après remise garde
  ses règles existantes. Le corrigé reste protégé côté serveur.

Depuis Accueil, une première ouverture via chaque bibliothèque demande quatre sélections :
espace, bibliothèque d’exercices, matière, exercice. Une URL conservée restaure le choix de matière.
Les parcours depuis un devoir n’ajoutent aucun écran. Les deux nouvelles entrées sont mesurées
dans `mesh/routes/tasks.json` ; les query strings de matière sont vérifiées par Playwright.

## Source des informations visibles

| Information                                 | Source de vérité                                           |
| ------------------------------------------- | ---------------------------------------------------------- |
| Matières et niveaux Brio, titre du chapitre | `getCatalogue`, `web/lib/api.ts`                           |
| Titre et rattachement d’un exercice Brio    | `ExerciceCatalogueResume`, `ExercicesRedigesContrats.java` |
| Classe sélectionnée                         | `mesClasses`, `EspaceClasse`                               |
| Cours visibles, matière, enseignant         | `CoursVisible`, `web/lib/api.ts`                           |
| Exercices publiés d’un cours autorisé       | `ExercicesRedigesService.listerEleve`                      |
| Copie, photo, échéance, retour et corrigé   | `getWrittenExercise`, `web/lib/exercices-rediges.ts`       |
| Disponibilité du corrigé                    | `ExercicesRedigesService.vueEleve`, règles ADR 0051        |

Une erreur produit un message et une action de nouvelle tentative ; elle ne se transforme pas en
absence d’exercices. Les états de chargement utilisent les Skeleton existants. Aucune matière
n’est déduite d’un titre et aucun indicateur de progression n’est inventé.

## Validation

Validation locale : build de production réussi, 803 tests backend, 108 tests ciblés web,
puis 10 tests de bibliothèques après le cas des matières futures. Les parcours comptent
35 réussites et un cas mobile préexistant ignoré, dont six contrôles à 360/768/1280 px dans
les deux thèmes. Les jetons, contrastes, contrats réels et budgets de clics passent.
Les résultats détaillés et les limites sont consignés dans la PR #499. Les originaux
`docs/design/visuels/` et les jetons ne sont pas modifiés.
