# 0057 — « S'entraîner » : les exercices par chapitre, et la scène des exercices Brio

- **Status**: Proposed
- **Date**: 2026-12-23
- **Deciders**: validation produit des écrans dans le chat ; suite de
  [#498](https://github.com/BrioOrg/brio/issues/498)
- **Remplace en partie** : [ADR 0055](0055-navigation-exercices-par-matiere.md) (la bibliothèque
  Brio `/explorer/exercices`) et [ADR 0047](0047-annales-navigation-principale.md)
  (l'entrée « Annales » de la navigation). Le plafond de 6 emplacements est inchangé.

## Contexte

Un chapitre contient déjà des dizaines d'exercices courts, visibles seulement en relisant le cours.
Les exercices Brio (des problèmes entiers, publiés hors d'un cours) avaient leur propre
bibliothèque, à plat dans une matière. Rien ne réunissait les deux, et rien ne disait à l'élève ce
qu'il avait déjà réussi. Une fois ouvert, un exercice Brio ressemblait à un formulaire.

## Décision

**« S'entraîner » est une section de la navigation élève**, à la place d'« Annales ». Elle contient :

- `/entrainement` : reprendre un chapitre entamé, choisir une matière, ou aller vers les exercices
  de sa classe et les annales ;
- `/entrainement/[niveau]/[matiere]` : les chapitres, avec le nombre d'exercices réussis ;
- `/entrainement/[niveau]/[matiere]/[slug]` : les exercices Brio du chapitre, puis ceux du cours,
  section par section, avec l'état de chacun ;
- `…/serie` : les exercices du cours un par un, puis ce qui a été réussi pendant cette série.

`/explorer/exercices` redirige vers ces écrans en conservant la matière et le niveau. Les exercices
des enseignants restent dans `/ma-classe/exercices`, avec leurs règles d'accès (ADR 0055).

**Un exercice Brio s'ouvre en scène** : plein écran, une illustration propre à l'exercice, l'énoncé
et la réponse côte à côte, puis le corrigé étape par étape. La scène et les étapes sont décrites
dans `content/exercices-rediges/catalogue.json` (`scene`, `etapes`). Un exercice d'enseignant garde
sa page : Brio ne connaît pas son sujet et n'invente pas d'illustration.

## Contrats

- `GET /api/exercices/resultats?ids=` (100 identifiants au plus) : pour l'élève connecté, les
  exercices déjà tentés, réussis ou non. Un exercice jamais tenté, ou inconnu, est absent. Aucune
  réponse ni correction. Un exercice réussi une fois le reste.
- `GET /api/progression/parcours/…` ajoute `exercicesReussis` et `exercicesTotal`.
- `GET /api/exercices-rediges/catalogue` ajoute `remis`.
- `GET /api/exercices-rediges/{id}` ajoute `scene`, et `etapesCorrige` dans les mêmes conditions que
  le corrigé.

Aucune migration : tout est lu dans les soumissions existantes. Une donnée indisponible est
masquée, jamais remplacée par zéro.

## Conséquences

- Les annales passent de 1 à 2 clics (`eleve-annales`, route non chaude) ; elles restent dans la
  Bibliothèque.
- Un exercice « sur feuille » compte dans le total du chapitre mais n'est jamais réussi
  automatiquement : un chapitre qui en contient n'affiche pas « Tout réussi ».
- La fin de série ne compte que la série en cours. Elle n'annonce ni XP ni récompense.
- Une nouvelle scène demande une illustration dans `web/components/exercices-rediges/scenes.tsx` ;
  sans elle, l'exercice affiche un personnage Bip.

## Alternatives étudiées

- **Ajouter une septième entrée** : dépasse le plafond de l'ADR 0047.
- **Garder les exercices Brio à part** : l'élève devrait savoir d'où vient un exercice pour le trouver.
- **Appliquer la scène aux exercices d'enseignants** : voir ci-dessus.
