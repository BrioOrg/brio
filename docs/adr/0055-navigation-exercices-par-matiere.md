# 0055 — Exercices par matière, séparés par source

- **Status**: Accepted — bibliothèque Brio remplacée par [0057](0057-s-entrainer.md)
- **Date**: 2026-12-15
- **Deciders**: validation produit dans le chat, [#498](https://github.com/BrioOrg/brio/issues/498)

## Contexte

Les exercices autonomes sont accessibles depuis leur leçon, sous un ancien libellé « Exercices
rédigés ». Le renommage élève « Exercices » a été approuvé dans la revue du 27 novembre.
L’élève doit aussi pouvoir s’entraîner sans ouvrir un cours. Les publications Brio et les
publications de ses enseignants ont des règles d’accès différentes. Mélanger les matières dans
une même liste rendrait la bibliothèque difficile à parcourir quand le catalogue s’étendra.

## Décision

Les exercices Brio vivent dans `/explorer/exercices`. Ceux des enseignants vivent dans
`/ma-classe/exercices`, dans la classe sélectionnée. L’élève choisit explicitement une matière
avant de voir les exercices, même lorsqu’une seule matière est disponible. La matière choisie
figure dans l’URL. Un lien conservé vers une matière compte comme un choix explicite ; aucune
matière n’est sélectionnée automatiquement à l’entrée. Un changement de classe efface ce choix.
Le niveau Brio est sélectionnable après la matière, avec le niveau de la classe comme proposition.

Les exercices Brio utilisent des cartes illustrées Bip. Les exercices enseignants sont regroupés
sous leur cours, avec son titre et un lien pour le relire. Les illustrations de format sont
décoratives : elles ne prétendent pas représenter une figure mathématique absente de l’énoncé.
Les titres, matières et noms d’enseignants proviennent des réponses existantes du backend.
Aucun temps estimé, niveau de difficulté ou progrès n’est déduit.

Les deux lecteurs de cours proposent « Cours / Exercices ». Changer d’onglet conserve les blocs
et réponses du cours montés. Les activités courtes intégrées restent dans « Cours ». La liste
« Exercices » ouvre les publications autonomes et leurs copies existantes. L’URL
`?onglet=exercices` restaure cette liste, même si le mode de lecture préféré utilise les diapositives.

L’exercice sépare « Retour aux exercices » du lien nommé vers son cours associé. Le retour
conserve la matière, le niveau ou la classe de la liste d’origine. Ce contexte est validé contre
une liste de chemins et paramètres locaux autorisés pour sa source ; aucune redirection externe
ou vers une publication arbitraire n’est acceptée. Depuis un devoir, le retour reste celui des
devoirs et le lien vers le cours reste indépendant.

« IA » ne définit pas une catégorie de navigation. Les modes de correction et les informations
sur le traitement de la réponse restent ceux de l’ADR 0051 ; le renommage ne supprime pas
l’information sur un retour IA.

## Contrats et permissions

Un endpoint de lecture additionnel, `GET /api/exercices-rediges/catalogue`, exige `niveau` et
`matiere`. Il renvoie uniquement `id`, `titre`, `niveau`, `matiere` et `slug` pour les exercices
Brio associés à des chapitres publiés. Il exige un compte élève et ne renvoie aucun corrigé.
Les listes par cours continuent à contrôler les autorisations existantes.

Pour les enseignants, la bibliothèque réutilise la liste des cours visibles, filtrée par la
classe et la matière choisies, puis demande leurs exercices. Les requêtes en cours sont annulées
si la classe ou la matière change. Une erreur de liste n’est jamais présentée comme une liste vide.
Les devoirs directs utilisent leurs publications privées selon l’ADR 0054 et restent dans
« À faire » ; leurs cours techniques ne sont pas exposés comme des cours de bibliothèque.

## Conséquences

Cette livraison ne crée ni copie ni association par simple navigation. L’identité de publication,
les versions, les autorisations, les échéances et l’ouverture du corrigé restent inchangées.
Aucune migration, bibliothèque supplémentaire ou modification de jeton n’est nécessaire.

L’élève effectue un choix de matière supplémentaire dans les nouvelles bibliothèques, demandé
explicitement par le produit. Les entrées existantes depuis les devoirs restent directes.
Le graphe statique voit une page par bibliothèque ; les tests de parcours vérifient également
le choix de matière, porté par la query string, que ce graphe ne distingue pas.

Un exercice peut conceptuellement mobiliser plusieurs cours. Le modèle actuel conserve une
association explicite par publication. Ajouter plusieurs associations exige une évolution
ultérieure du stockage et de l’édition : aucune relation n’est inventée depuis un titre ou
l’égalité de deux ressources. La réutilisation enseignant conserve ses publications distinctes
et ses copies distinctes (ADR 0054).

## Alternatives étudiées

- Une liste de toutes les matières avec un filtre facultatif contredit le choix produit explicite.
- Une liste unique Brio/enseignants brouille la provenance et le périmètre d’accès.
- Une liste enseignante plate masque le cours à travailler ; les groupes par cours restent visibles.
- Créer de nouvelles copies d’exercices pour la bibliothèque compromettrait les versions et remises.
- Renommer les routes et identifiants techniques pour changer un libellé élève casserait des liens
  sans améliorer le parcours.
