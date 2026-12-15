# 0054 — Mes ressources et les exercices réutilisables

- **Status** — Accepted
- **Date** — 2026-12-13
- **Deciders** — équipe Brio, [#490](https://github.com/BrioOrg/brio/issues/490)

## Contexte

Les exercices courts sont des blocs de cours (ADR 0019). L’ADR 0051 rattache chaque exercice rédigé à une leçon. Un enseignant souhaite préparer une activité une fois, la donner à plusieurs classes et la faire évoluer sans modifier les copies déjà remises.

## Décision

Le profil conserve un ensemble facultatif de codes matière. Le catalogue enseignant comprend aussi les matières sans chapitre public. Une matière unique présélectionne les formulaires. Plusieurs matières rendent le filtre visible. Ces préférences ne participent à aucun contrôle d’accès.

Dans le module contenu, chaque ressource appartient à un enseignant. Une occurrence dans un brouillon conserve son propre identifiant et la référence libraryId. À la lecture et à la publication, le serveur résout cette référence pour l’auteur. Il recharge aussi les ressources archivées pour les cours qui les utilisaient. Une duplication dans Mes ressources crée une ressource indépendante.

À la publication, les blocs courts suivent l’extraction habituelle des corrigés. Pour les réponses rédigées, le module exercices implémente le port PublicationRedigee et crée des définitions figées. La liste de la leçon affiche la nouvelle génération. Les anciennes définitions et soumissions restent stockées. Le mode de correction est un attribut de la réponse rédigée.

Un devoir direct reçoit une publication dédiée, réservée à sa classe, sans cours à gérer dans Mes ressources. Chaque devoir possède ses propres identifiants pour éviter qu’une remise ne valide deux devoirs. Les réponses sur feuille permettent de signaler la fin sans inventer de note.

## Conséquences

La migration copie les blocs des brouillons actifs sans changer le contenu d’origine. Les anciennes activités rédigées restent accessibles avec leurs copies et peuvent être dupliquées dans Mes ressources. Les publications et devoirs déjà diffusés ne sont pas réécrits.

Chaque attribution consomme de l’espace pour son instantané. Le moteur de correction, les droits de lecture des cours et la conservation des copies restent communs aux deux parcours.

## Complément du 15 décembre 2026

L’[ADR 0055](0055-navigation-exercices-par-matiere.md) définit la bibliothèque d’exercices côté
élève : matière obligatoire et regroupement par cours visible dans la classe. Les devoirs directs
conservent leur entrée « À faire » et ne rendent pas leur cours technique visible dans cette
bibliothèque. Cette navigation ne fusionne aucune publication ni aucune copie.
