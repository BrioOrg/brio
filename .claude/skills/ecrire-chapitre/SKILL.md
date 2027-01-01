---
name: ecrire-chapitre
description: >-
  Écrit ou réécrit un chapitre de mathématiques, de français ou d'histoire-géographie de collège pour Brio (cours, figures,
  exercices corrigés automatiquement), du choix des compétences à la vérification à l'aveugle.
  Use when the user asks to write, complete or fix a chapter ("écris le chapitre sur les
  fonctions", "le prochain chapitre de 3e", "continue le programme de maths", "le prochain chapitre de français", "un chapitre d'histoire"), asks what is
  missing from the collège programme, or wants to add a school level (4e).
---

# /ecrire-chapitre — un chapitre prêt à relire

```
/ecrire-chapitre 3e trigonometrie     un chapitre précis
/ecrire-chapitre 3e                   le prochain chapitre 🔲 du plan
/ecrire-chapitre 6e francais          le prochain chapitre de français
/ecrire-chapitre 5e histoire-geographie   le prochain chapitre d'histoire-géographie
```

Écrit pour les maths. En français, lire aussi « Le français », en bas ; en histoire-géographie, « L’histoire-géographie ». Ces sections
remplacent ce qui diffère.

**Un chapitre à la fois, une PR par chapitre** (trois au plus si l'utilisateur demande un lot).
Les réponses et les définitions sont lues par des élèves mineurs : une erreur coute plus cher
qu'un chapitre en retard.

Ce skill donne la méthode. Les règles sont ailleurs, et font foi : `content/AUTHORING.md`
(blocs, figures, exercices), `.claude/rules/content.md` (nombres), le README du niveau dans
`content/chapitres/<niveau>/mathematiques/` (plan des chapitres).

## 1. Situer

1. `node scripts/content-coverage.mjs <niveau>` : ce qui manque vraiment.
2. Dans le README du niveau : la ligne du chapitre (slug, codes, prérequis). Pas de README ou pas
   de ligne → « Ouvrir un niveau », plus bas.
3. Lire en entier **un chapitre voisin par le sujet**, et parcourir ceux qui traitent la même
   notion l'année d'avant : on rappelle en deux exercices, on ne réenseigne pas.
4. Copier les `intitule` exacts des codes depuis `content/referentiel/mathematiques-college.json`.
   Ils bornent le chapitre : rien au-delà du programme du niveau.
5. Une issue doit exister (le hook de commit exige son numéro). Sinon, la demander.

## 2. Concevoir, avant d'écrire du JSON

Écrire dans le brouillon (scratchpad), pas dans le dépôt :

- **Ce que l'élève sait faire à la fin**, en trois phrases au plus (ce seront les objectifs).
- **Trois à six erreurs réelles** sur la notion, avec le raisonnement qui y mène (« il divise par
  le morceau restant »). Chacune devient un distracteur **et** un callout `warning` : après une
  mauvaise réponse, l'élève ne voit pas l'explication, seulement un renvoi au cours.
- **Le fil** : 3 ou 4 sections de cours, une idée par section. Partir d'une question ou d'une
  figure, énoncer, montrer un exemple complet, faire pratiquer aussitôt.
- **Ce qui est démontré** et ce qui est admis. En 4e et 3e, on démontre dès que c'est accessible,
  et on le dit quand c'est admis.
- **Le bloc qui porte l'idée** : `figure` ou transformation, `calcul` pour un calcul en ligne,
  `solid`, `tree`, `chart`, `calculatrice` à curseurs, simulateur, `scratch`. Une notion qui bouge
  mérite un bloc qui bouge ; un bloc décoratif, jamais.
- **Le tableau des exercices** : id, type, code, difficulté, données, réponse **et calcul**.

## 3. Forme attendue

| Section | Contenu |
|---|---|
| `automatismes` | bloc `objectives` en premier, puis 2 ou 3 rappels avec `competencies: []` |
| 2 à 4 × cours (`lesson`) | définition ou propriété, figure, exemple, piège, puis 2 à 5 exercices |
| `exercices` (`exercises`) | problèmes concrets, dont un ou deux `approfondissement` |

- 12 à 22 exercices ; **au moins 3 exercices corrigés par code**, dont 2 dans la section finale.
- Types corrigés : `multiple-choice`, `numeric`, `short-answer`, `fill-blank`. **Jamais**
  `ordering` ni `free-text`. Au plus 2 `paper` : ils comptent dans le total mais jamais comme
  réussis, et il faut 80 % pour terminer un chapitre.
- **Varier la position de la bonne réponse** : les choix s'affichent dans l'ordre du fichier.
- `numeric` : données qui tombent juste, sinon l'arrondi demandé est écrit dans l'énoncé et
  `tolerance` l'accepte. Une fraction exacte se demande en QCM ou en `fill-blank`.
- Une figure suivie d'un exercice s'affiche **avec lui** en mode interactif : ses lettres et ses
  valeurs doivent être celles de l'énoncé, et elle ne doit pas donner la réponse.
- Les énoncés varient les lettres et l'orientation, pour que l'élève reconnaisse la notion et non
  le dessin. Contextes réalistes, ordres de grandeur vraisemblables, prénoms variés.
- `explanation` : le calcul, puis pourquoi chaque mauvais choix est faux.
- Tutoiement, phrases courtes, un mot nouveau défini avant d'être utilisé.
- Sources : programmes officiels seulement. Aucun énoncé repris d'un manuel ou d'un site.
- `status: "draft"` et le slug ajouté à `_index.json`, à sa place dans l'ordre du plan.

## 4. Vérifier

```bash
pnpm exec prettier --write content/chapitres/<niveau>/mathematiques/<slug>.json
pnpm check:content && pnpm check:competencies
node scripts/content-coverage.mjs --chapitre <slug>
pnpm deck:report | grep <slug>
npx ajv-cli@5 validate --spec=draft2020 --strict=false -s docs/schema/course-content.schema.json -d content/chapitres/<niveau>/mathematiques/<slug>.json
```

Puis `pnpm --filter @brio/content test` : `deck.test.ts` fige le nombre de chapitres et de diapos
du catalogue. Après avoir relu le découpage, y reporter les nouveaux totaux (ils bougent à chaque
chapitre ajouté) ; tout autre échec est un vrai défaut.

Ces commandes valident la **forme**. La **justesse** se vérifie à part :

1. **Résolution à l'aveugle.** `node scripts/content-coverage.mjs --aveugle <slug>` donne les
   exercices sans réponses. Les confier à l'agent `v4-correcteur-pedagogique` avec cette seule
   sortie : il résout tout, avec ses calculs, et signale tout énoncé ambigu ou impossible.
2. **Comparer** ses réponses au fichier. Chaque écart est une erreur du chapitre ou un énoncé
   ambigu : corriger, puis refaire résoudre l'exercice corrigé. Ne jamais trancher « à l'œil ».
3. Le même agent relit ensuite le fichier complet : énoncés des théorèmes (hypothèses comprises),
   distracteurs en réalité justes, niveau, typographie.
4. **Recalculer par script** (fractions exactes) toutes les réponses `numeric`, et vérifier que les
   figures décrites existent (inégalité triangulaire, angles, points alignés).

## 5. Regarder

Ouvrir la page avec le faux backend (`web/e2e/fake-backend.mjs`, voir
`web/playwright.config.ts`) et faire une capture en 390 px et en 1280 px : figures lisibles,
étiquettes qui ne se chevauchent pas, formules rendues, aucune formule coupée sur téléphone.
Parcourir aussi le mode interactif quand le rapport de diapos montre une figure déplacée.

## 6. Rendre

- Mettre à jour la ligne du README du niveau (📝, puis ✅ une fois publié).
- `draft → published` : décision humaine (`content/AUTHORING.md`, règle 3 et son exception).
- PR : tableau des réponses avec leur calcul, résultat de la résolution à l'aveugle (écarts
  compris), captures, codes partagés avec un autre chapitre.
- Si le chapitre a révélé une limite de Brio, la noter dans le README du niveau. Une règle utile à
  tous les chapitres va dans `content/AUTHORING.md`, dans la même PR.

## Ouvrir un niveau

Avant le premier chapitre d'un niveau, deux décisions humaines, chacune dans sa PR :

1. **Le référentiel.** Quel programme s'applique, et jusqu'à quand ? ADR 0009 (« Staggered
   rollout ») et `content/referentiel/README.md`. Les codes se rédigent **depuis le texte
   officiel ouvert sous les yeux** (annexe de l'arrêté au BO). S'il est inaccessible, s'arrêter et
   le demander : ne jamais reconstituer un programme de mémoire ou depuis un blog.
2. **Le découpage.** Un README sur le modèle de celui de 3e : chaque code actif du niveau dans
   exactement un chapitre, ordre et prérequis. Les slugs sont uniques sur **tout** le catalogue.

**Le cas de la 4e** : le programme de 2026 n'y entre en vigueur qu'à la rentrée 2027, mais le
référentiel et les chapitres de 4e y sont déjà (#358). Un chapitre de 4e utilise des codes
`cycle4-2026` ; les codes `cycle4-2020` ne servent plus qu'en 3e.

## Le français

Même méthode, avec ces différences. Les règles d’écriture sont dans `content/AUTHORING.md`,
« Écrire un chapitre de français », « Textes à étudier », « Phrase analysée », « Texte à écrire ».

- **Situer** : `node scripts/content-coverage.mjs <niveau> --matiere francais`, le README de
  `content/chapitres/<niveau>/francais/`, le référentiel `content/referentiel/francais-college.json`.
  Voisin à lire en entier : `monstres` (Lire), `cod-ou-attribut` (Langue), `raconter` (Écrire).
- **Concevoir** : la forme de la rubrique remplace le tableau de sections, et `sentence`, `extract` ou
  `writing` portent l’idée. Types corrigés en plus : `pick-words`, `typed-blank`, `rewrite`.
- **Un texte cité ne s’écrit jamais de mémoire.** Le copier d’une édition ouverte sous les yeux, noter
  auteur, œuvre, date, édition ou traduction, puis comparer mot à mot. Source inaccessible → choisir
  un autre texte, ou l’écrire pour Brio et le dire.
- **Vérifier** : pas de calcul à refaire. À la place, recompter par script chaque rang de
  `pick-words`, et relire chaque phrase en cherchant une deuxième analyse juste.
- **Rendre** : dans la PR, le tableau des réponses avec leur justification, et la source de chaque
  texte. Le chapitre reste en `draft` : un seul chapitre publié ouvre le français à tout le niveau
  (ADR 0058). La relecture par un professeur de français précède la publication.

## L’histoire-géographie

Même méthode, avec ces différences. Les règles d’écriture sont dans `content/AUTHORING.md`, « Écrire un
chapitre d’histoire-géographie », « Cartes », « Frises chronologiques », « Images à étudier ».

- **Situer** : `node scripts/content-coverage.mjs <niveau> --matiere histoire-geographie`, le README de
  `content/chapitres/<niveau>/histoire-geographie/`, le référentiel
  `content/referentiel/histoire-geographie-college.json`. Voisins à lire en entier : `les-mondes-celtes`
  (Histoire), `des-littoraux-menaces` (Géographie).
- **Concevoir** : choisir d’abord les documents (carte, frise, image, texte), puis les questions qu’ils
  permettent. Images et textes : licence vérifiée sur la page de l’original, jamais de mémoire.
- **Vérifier** : résolution à l’aveugle avec
  `node scripts/content-coverage.mjs --aveugle <slug> --matiere histoire-geographie`. À la relecture,
  chercher les affirmations absolues, les dates sans « vers » et les distracteurs vrais à une autre époque.
  Comparer chaque coordonnée au lieu, et chaque chiffre à sa source.
- **Regarder** chaque carte et chaque image à 390 px, en grand, avec son `alt` sous les yeux.
- **Rendre** : dans la PR, les sources des chiffres, des textes et des images. La relecture par un
  professeur d’histoire-géographie précède l’ouverture à de vrais élèves.
- La 5e et la 4e suivent le programme de 2020, en vigueur (ADR 0067, décision 5) ; les comparer au nouveau
  programme du cycle 4 dès qu’il est publié. La 3e n’est pas commencée.
