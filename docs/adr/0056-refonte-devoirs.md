# 0056 — Refonte des devoirs : une tâche par devoir, coche privée, sans XP ni contrôle

- **Status**: Accepted
- **Date**: 2026-12-15
- **Deciders**: Pierce (produit, décisions prises dans le chat du 2026-12-15)

> **Amende** : ADR 0020 (devoirs et rendus) §2, §3, §5 ; ADR 0050 §5 (XP des cours d'enseignant).
> **Remplace** : ADR 0025 (mode contrôle). L'ADR 0027 (mode examen) garde sa propre coupure du
> tuteur, sans la branche « contrôle ».
>
> **Numérotation.** `develop` @ `c6ff559` porte les ADR jusqu'à **0055** et les migrations jusqu'à
> **V51**. Seule PR ouverte : #452, qui ne touche ni ADR ni migration.
> `node scripts/mesh/check-numerotation.mjs --base origin/develop` → OK. Numéros réservés dans
> l'issue #501 : ADR **0056**, migrations **V52** (retrait du contrôle) et **V53** (modèle des devoirs).

## Context

Un devoir, aujourd'hui (ADR 0020, 0051, 0054) :

- pointe vers **une** source : `cours` (cours d'enseignant), `chapitre` (**chapitre du catalogue
  Brio**), `exercice`, `papier` ou `redige` (`V51__devoir_exercice.sql`) ;
- pour un cours, l'enseignant **coche des exercices** (`devoirs.devoir_exercices`). Le formulaire
  (`web/components/prof/creer-devoir.tsx`) part obligatoirement d'un cours publié ;
- a un `type` : `devoir_maison` ou `controle`. Un contrôle coupe le tuteur (ADR 0025,
  `devoirs.api.ControleQuery`, `ia.web.TuteurController`) ;
- n'est « fait » que par dérivation des soumissions d'exercices (`DerivationRendu`). L'élève ne
  peut rien cocher ;
- s'affiche à l'enseignant dans un tableau de bord avec le **statut et le score de chaque élève**
  et la réussite par compétence (`TableauDeBordDevoir`) ;
- rapporte de l'**XP** : toute soumission passe par `SoumissionXpListener`, et les exercices et
  sections d'un cours d'enseignant sont crédités par `ProgressionCoursService` (ADR 0050 §5).
  Un devoir de bibliothèque est publié comme cours caché (`PublicationDevoir` →
  `CoursEditionService.publierDevoir`), donc crédité de la même façon.

La vision produit (chat du 2026-12-15) diffère sur plusieurs points :

1. Un devoir est **ce que l'enseignant donne à sa classe** d'un cours à l'autre. Le catalogue Brio
   n'est pas un devoir.
2. **Un devoir = une tâche.** Les devoirs d'un même enseignant ou d'une même échéance sont
   regroupés à l'écran, mais restent des devoirs distincts.
3. Les tâches sont de nature variée : faire un exercice, lire une partie de cours, rendre un
   travail, ou une consigne libre (« Manuel p. 112 ex. 4 »). Brio dérive l'avancement quand il le
   peut ; sinon, **l'élève coche lui-même**, pour s'organiser.
4. **L'enseignant vérifie en classe, pas sur Brio.** Il voit et corrige les travaux rendus, mais pas
   qui a fait quoi.
5. **Pas d'XP dans « Ma classe ».** L'XP appartient au côté « général » de l'application.
6. **Pas de contrôle** : aucun plan pour l'instant.
7. Les devoirs vivent sous **Ma classe → À faire**, **regroupés par échéance**, avec **une barre
   d'avancement par groupe** (pas par devoir).

## Decision

### 1. Nature d'un devoir

Une colonne `nature` remplace la combinaison `type`/`source_type` pour tout nouveau devoir :

| `nature`   | Cible                                      | « Fait » quand…                                  |
|------------|--------------------------------------------|--------------------------------------------------|
| `exercice` | un ou plusieurs exercices d'**un** cours d'enseignant ou de la bibliothèque | tous soumis (dérivé, comme aujourd'hui) |
| `lecture`  | un cours d'enseignant, une section ou tout le cours | toutes les sections visées lues (`SectionCoursLue`) |
| `rendu`    | un exercice `redige` ou `papier`           | travail déposé (dérivé, comme aujourd'hui)       |
| `consigne` | rien, texte libre seulement                | jamais dérivé : coche de l'élève seulement       |

- Un devoir `exercice` peut viser plusieurs exercices du même cours : pour l'enseignant, c'est une
  seule tâche (« les exercices 2 à 4 »). La table `devoir_exercices` reste.
- Un devoir `lecture` fige les clés de section visées à la création (`section_cles TEXT[]`), lues
  dans la version publiée (`CoursPublie.sectionIds`). Le module `devoirs` écoute `SectionCoursLue`
  (déjà publié par `contenu.api`) comme `progression` le fait. Aucune nouvelle dépendance.
- **Plus de nouveau devoir sur un chapitre du catalogue.** L'API refuse `chapitre`. Les devoirs
  existants de ce type restent lisibles et dérivés comme avant, jusqu'à leur échéance.
- Pas de nature « vidéo » : l'éditeur de cours n'a pas de bloc vidéo. Une vidéo externe se donne
  en `consigne` avec un lien.

### 2. Coche privée de l'élève

Nouvelle table `devoirs.coches (devoir_id, eleve_id, coche_at)`, clé `(devoir_id, eleve_id)`.

- Elle est **séparée** de `devoirs.rendus` : une coche ne modifie jamais le statut dérivé.
- Elle est **visible de l'élève seul**. Aucun endpoint enseignant ne la lit (test d'accès dédié).
- Elle est possible sur **toutes** les natures. Exemple : l'exercice fait sur papier plutôt que
  dans l'app.
- L'élève peut la retirer (`DELETE`). Rien n'est archivé.

Vue élève : `fait = derive_fait OR coche`, avec `faitPar ∈ {auto, coche, null}`, pour que l'écran
distingue les deux sans rien inventer.

### 3. Ce que voit l'enseignant

- **Retirés** : le statut et le score par élève, et la réussite par compétence (`TableauDeBord`,
  `TableauDeBordDevoir.LigneEleve`).
- **Gardés** : la liste des travaux **déposés** (`rendu` : copies papier, exercices rédigés),
  leur correction (note et appréciation, `ProfCorrectionController`) et la correction différée
  (`correction_visible_at`).

Les rendus dérivés (`devoirs.rendus`) restent calculés, mais ne servent plus qu'à la vue de l'élève.

### 4. Création : plusieurs classes, un seul formulaire

- `POST /api/prof/devoirs` accepte `classeIds[]` (au moins une) et crée **un devoir par classe**
  dans une seule transaction. Pour `rendu` et les exercices de la bibliothèque,
  `PublicationDevoir` publie le cours caché une fois par classe, comme aujourd'hui.
- Un seul formulaire, ordonné par nature. La boîte de dialogue « Donner à la classe » de la
  bibliothèque (`assign-exercise.tsx`) devient un lien vers ce formulaire, avec l'exercice
  présélectionné.
- `ouvre_at` vaut maintenant par défaut. L'échéance est obligatoire, par défaut à 23 h 59
  (Europe/Paris) le jour choisi.

### 5. Plus d'XP dans « Ma classe »

Le module `progression` n'attribue plus d'XP pour une source de cours d'enseignant :

- les branches `attribuerXpReussite` (exercice de cours) et l'attribution `cours_section` (+2) de
  `ProgressionCoursService` sont retirées. Cela couvre tous les exercices de devoir, puisqu'un
  devoir ne vise plus que des cours d'enseignant (§1) ;
- les fils d'entraide de classe (ADR 0023) se passent dans « Ma classe » : une réponse marquée
  utile n'y rapporte plus d'XP (Q2). La Communauté (ADR 0035) est un autre espace et garde son XP.
  Les deux publient aujourd'hui le même `social.api.ReponseUtileValidee`
  (`EntraideService`, `CommunauteService`) : la PR 1 doit les distinguer avant de couper l'XP ;
- les chapitres du catalogue, la Communauté et les séries ne changent pas ;
- la jauge de cours, « Reprendre », la série (activité) et la maîtrise restent alimentées par les
  cours d'enseignant. Ce ne sont pas de l'XP (Q1) ;
- l'**XP déjà acquise n'est pas reprise** : le journal reste tel quel. Retirer des points à des
  mineurs sans action de leur part serait plus déroutant qu'utile.

### 6. Retrait du mode contrôle

- Le formulaire et l'API n'acceptent plus de `type`. `ControleQuery`, `ControleActif`,
  `/api/devoirs/controle-actif` et `controleActif()` (api-client) sont supprimés, avec la branche
  « contrôle » de la garde du tuteur (`TuteurController`, `tutor-panel.tsx`). La garde
  « examen » (ADR 0027) reste.
- **V52** : les devoirs `controle` existants deviennent `devoir_maison` (le tuteur n'est plus
  coupé ; la correction différée est conservée), puis la colonne `type` est supprimée.

### 7. « À faire » côté élève

- Groupes par échéance, calculés côté client en Europe/Paris : **En retard** (jamais présenté comme
  une sanction, ADR 0020), **Pour demain**, **Cette semaine**, **Plus tard**, puis **Terminés**
  (repliés).
- Chaque groupe a une **barre** : `devoirs faits / devoirs du groupe`, calculée à partir des seuls
  champs `fait` renvoyés par le serveur. Il n'y a **pas** de barre par devoir.
- Chaque carte : enseignant, matière, titre, échéance, bouton **Y aller** (sauf `consigne`) et case
  **Fait**. Un fait dérivé s'affiche comme tel ; l'élève ne peut pas le décocher.
- Le bandeau de devoir (`bandeau-devoir.tsx`) reste sur la page ciblée.

### 8. Schéma

```sql
-- V52__devoirs_retrait_controle.sql
UPDATE devoirs.devoirs SET type = 'devoir_maison' WHERE type = 'controle';
ALTER TABLE devoirs.devoirs DROP COLUMN type;

-- V53__devoirs_nature_coches.sql
ALTER TABLE devoirs.devoirs
    ADD COLUMN nature VARCHAR(10)
        CHECK (nature IN ('exercice', 'lecture', 'rendu', 'consigne')),
    ADD COLUMN section_cles TEXT[];
UPDATE devoirs.devoirs SET nature = CASE
    WHEN source_type IN ('papier', 'redige') THEN 'rendu'
    WHEN source_type IN ('cours', 'exercice') THEN 'exercice'
    ELSE NULL END;                              -- 'chapitre' : ancien, nature nulle
ALTER TABLE devoirs.devoirs DROP CONSTRAINT devoirs_source_type_check;
ALTER TABLE devoirs.devoirs ADD CONSTRAINT devoirs_source_type_check
    CHECK (source_type IN ('cours', 'chapitre', 'exercice', 'papier', 'redige', 'aucune'));
ALTER TABLE devoirs.devoirs ADD CONSTRAINT devoirs_nature_requise
    CHECK (nature IS NOT NULL OR source_type = 'chapitre');
ALTER TABLE devoirs.devoirs ALTER COLUMN source_ref DROP NOT NULL;  -- 'consigne'
CREATE INDEX idx_devoirs_lecture_cours ON devoirs.devoirs (source_ref) WHERE nature = 'lecture';

CREATE TABLE devoirs.rendu_sections (           -- sections lues d'un devoir 'lecture'
    rendu_id     UUID NOT NULL REFERENCES devoirs.rendus (id) ON DELETE CASCADE,
    section_cle  TEXT NOT NULL,
    lu_at        TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (rendu_id, section_cle)
);

CREATE TABLE devoirs.coches (
    devoir_id UUID NOT NULL REFERENCES devoirs.devoirs (id) ON DELETE CASCADE,
    eleve_id  UUID NOT NULL,                     -- identite.comptes (élève), par id
    coche_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (devoir_id, eleve_id)
);
CREATE INDEX idx_coches_eleve_id ON devoirs.coches (eleve_id);
```

`chapitre` reste dans la contrainte pour les lignes existantes. Le service refuse d'en créer.

`rendu_sections` a été ajoutée à l'écriture de V53 (PR 3) : elle tient, pour un devoir `lecture`,
les sections visées que l'élève a lues **après** la création du devoir, comme `rendu_exercices`
le fait pour un devoir `exercice`. Le rendu passe à `rendu` quand toutes y sont. Deux dernières
sections lues en même temps sont sérialisées par un `SELECT … FOR UPDATE` sur la ligne du rendu
(`LectureConcurrenceIntegrationTest`).

## Données de mineurs (ADR 0018)

- **Nouvelle donnée** : la coche (élève, devoir, instant). Elle est lue par l'élève seul. C'est
  moins que ce que l'enseignant voyait avant (statut et score par élève), donc l'exposition
  **diminue**.
- Durée de conservation : celle du devoir (`ON DELETE CASCADE`), alignée sur ADR 0023 §6.

## Consequences

### Positive
- Le modèle colle à l'usage réel : une tâche, une échéance, et l'enseignant qui vérifie en classe.
- Les tâches non vérifiables (manuel, vidéo externe) deviennent possibles sans faux signal.
- Moins de données de mineurs exposées à l'enseignant.
- Un seul formulaire au lieu de deux, et une affectation à plusieurs classes à la fois.
- Le contrôle, sans plan produit, ne pèse plus sur `ia`.

### Negative / trade-offs
- Un même exercice d'un cours d'enseignant ne rapporte plus d'XP, même hors devoir (cohérent avec
  « pas d'XP dans Ma classe », mais visible pour les élèves habitués).
- Les devoirs `chapitre` existants restent un cas ancien à afficher jusqu'à leur échéance.
- L'enseignant perd la réussite par compétence. Si elle manque, elle reviendra comme vue de cours,
  pas comme vue de devoir.
- `devoirs` écoute un événement de plus (`SectionCoursLue`).

### Follow-ups (étape 2, une PR chacune, dans cet ordre)
1. **XP** : retrait de l'XP des cours d'enseignant et de l'entraide de classe (`progression`,
   `social`) + tests (§5).
2. **Contrôle** : V52, retrait de `ControleQuery` et de la branche du tuteur, api-client, tests (§6).
3. **Modèle** : V53, `nature`, `lecture` (écoute de `SectionCoursLue`), coches, création
   multi-classes, tableau de bord réduit, OpenAPI + api-client (§1 à §4).
4. **Web élève** : « À faire » regroupé par échéance, barres de groupe, coche (§7).
5. **Web enseignant** : nouveau formulaire, bibliothèque reliée au formulaire, tableau de bord
   réduit (§4), comparé au styleguide `/design`.

Les PR 2 et 3 portent chacune une migration : 2 (V52) est mergée **avant** 3 (V53).

## Questions tranchées (2026-12-15)

- **Q1** — La série et la maîtrise doivent-elles aussi ignorer les cours d'enseignant ?
  **Non.** La maîtrise par compétence profite du travail de classe, et la série mesure
  l'activité, pas une récompense.
- **Q2** — Les fils d'entraide de classe (ADR 0023) se passent-ils dans « Ma classe » ? **Oui.**
  Leur XP tombe sous §5 ; celle de la Communauté (ADR 0035) reste.

## Alternatives considered

- **Un devoir à plusieurs étapes (« quête »)** — rejeté en chat : un devoir reste une tâche, et le
  regroupement se fait à l'écran.
- **Coche visible de l'enseignant, marquée « déclaré »** — rejetée : l'enseignant vérifie en
  classe. Un signal déclaratif ne lui apporte rien et expose davantage l'élève.
- **Supprimer l'XP seulement dans le contexte d'un devoir** — rejeté : le même exercice
  rapporterait de l'XP selon le chemin pris pour y arriver, ce qui pousse à le contourner.
- **Supprimer les devoirs `chapitre` existants** — rejeté : ils disparaîtraient sous les yeux des
  élèves avant leur échéance.
