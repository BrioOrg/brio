// Modèle d'édition d'un cours d'enseignant (piste 4 « le plan, puis le focus »).
//
// Un cours = un chapitre → des sections → des blocs, exactement la forme que <ChapterView/>
// sait déjà afficher (ADR 0019 §1). Ce module ne contient que de la logique pure (fabriques,
// déplacement, persistance locale) pour rester testable sans le DOM. L'écriture vers le serveur
// (créer / enregistrer / publier un brouillon) est une étape suivante — ici on persiste en local.

import {
  checkCalcul,
  checkCalculatrice,
  checkChart,
  checkConjugation,
  checkExtract,
  checkExtractLink,
  checkPickWords,
  checkRewrite,
  checkSentence,
  checkTypedBlank,
  checkSolid,
  checkTones,
  checkWorkshop,
  checkMap,
  checkTimeline,
  checkFunctionPlot,
  type FigureSpec,
  formatNumber,
  parseScratch,
  plainSentence,
  maxCategories,
  checkTree,
  findPath,
  CHART_AXIS_FIELDS,
  type CalculIssue,
  type ChartIssue,
  type ChartKind,
  type ChartSpec,
  type TreeIssue,
  type TreeNodeSpec,
  type TreeSpec,
  type SolidIssue,
  type SolidSpec,
} from '@brio/content'

import type { ChapitreResponse } from '@/components/chapter-view'
import { problemesGeometrieFigure } from '@/lib/figure-geometrie'
import { ProbabilityExperimentSchema } from '@/lib/probability-block'

// Les types de blocs que l'afficheur élève sait rendre AUJOURD'HUI (chapter-view.tsx). On s'y
// limite volontairement : inutile de laisser écrire des blocs qui n'apparaîtraient pas.
export type BlocType =
  | 'heading'
  | 'prose'
  | 'objectives'
  | 'formula'
  | 'callout'
  | 'steps'
  | 'calcul'
  | 'calculatrice'
  | 'simulateur-probabilites'
  | 'table'
  | 'extract'
  | 'sentence'
  | 'conjugaison'
  | 'atelier-phrases'
  | 'map'
  | 'timeline'
  | 'reference'
  | 'figure'
  | 'chart'
  | 'tree'
  | 'solid'
  | 'code'
  | 'exercise'
  | 'written'

/** Une ligne d'un bloc « calcul » (ADR 0042) : la ligne en LaTeX, et ses champs facultatifs. */
export type LigneCalcul = { latex: string; note?: string; focus?: string; op?: string }

/** Une étape d'un bloc « exemple en étapes » : un texte, et éventuellement une formule. */
export type Etape = { text: string; formula?: string }

/** Une proposition d'un QCM : un texte montré à l'élève et un drapeau « bonne réponse ». */
export type Choix = { id: string; text: string; correct: boolean }

export type Bloc = {
  id: string
  type: BlocType
  [champ: string]: unknown
}

export type SectionKind = 'lesson' | 'exercises'

export type Section = {
  id: string
  title: string
  kind: SectionKind
  blocks: Bloc[]
}

export type Brouillon = {
  schemaVersion: number
  id: string
  title: string
  subject?: string
  level?: string
  sections: Section[]
  /** Horodatage local du dernier enregistrement (pour trier « Mes cours » du plus récent). */
  misAJour?: number
}

// Les types d'exercice que l'afficheur élève sait rendre ET que le serveur sait corriger :
// QCM, réponse courte, numérique, texte à trous (schéma « $defs » + evaluators du module
// exercices). « paper » (sur feuille, `$defs/paperFields`) est auto-évalué côté élève. Les champs
// de correction sont retirés à la publication par l'ExerciceExtractor (ADR 0019 §4).
export type ExerciceType =
  | 'multiple-choice'
  | 'short-answer'
  | 'numeric'
  | 'fill-blank'
  | 'typed-blank'
  | 'rewrite'
  | 'pick-words'
  | 'writing'
  | 'paper'

// Un « préréglage » d'exercice : même `exerciseType` côté schéma, mais pré-rempli pour un usage
// courant. `true-false` = un QCM à deux propositions « Vrai » / « Faux » — aucun changement de
// schéma ni de correction côté serveur, c'est un QCM comme un autre.
export type ExercicePreset = 'true-false'

// Catalogue des blocs proposés dans la barre « Insérer », dans l'ordre du menu. Un bloc
// « exercise » porte en plus un `exerciseType` : chaque type a sa propre entrée (pas de
// sélecteur caché dans le bloc), pour qu'insérer un QCM ou une réponse courte soit un seul geste.
export const BLOCS: {
  type: BlocType
  exerciseType?: ExerciceType
  preset?: ExercicePreset
  label: string
  description: string
  icone: string
}[] = [
  { type: 'heading', label: 'Titre', description: 'Un intertitre dans la section', icone: 'T' },
  { type: 'objectives', label: 'Objectifs', description: 'Ce que l’élève saura faire', icone: '★' },
  { type: 'prose', label: 'Texte', description: 'Un paragraphe d’explication', icone: '¶' },
  {
    type: 'extract',
    label: 'Texte à étudier',
    description: 'Un extrait numéroté, avec sa source et ses mots expliqués',
    icone: '«',
  },
  {
    type: 'sentence',
    label: 'Phrase analysée',
    description: 'Une phrase dont les groupes sont nommés : sujet, verbe, COD…',
    icone: 'S',
  },
  {
    type: 'atelier-phrases',
    label: 'Atelier de phrases',
    description: 'Une phrase dont l’élève déplace, supprime et remplace les groupes',
    icone: '⇄',
  },
  {
    type: 'conjugaison',
    label: 'Machine à conjuguer',
    description: 'Un verbe démonté en radical, marque de temps et marque de personne',
    icone: '⚙',
  },
  {
    type: 'map',
    label: 'Carte',
    description: 'Des lieux, des zones et des trajets sur un fond de carte',
    icone: '⚑',
  },
  {
    type: 'timeline',
    label: 'Frise chronologique',
    description: 'Des périodes et des dates placées à l’échelle',
    icone: '⟷',
  },
  { type: 'formula', label: 'Formule', description: 'Une formule mathématique', icone: '∑' },
  { type: 'callout', label: 'Encadré', description: 'Définition, exemple, attention…', icone: '▣' },
  { type: 'steps', label: 'Étapes', description: 'Un exemple résolu, étape par étape', icone: '≣' },
  {
    type: 'calcul',
    label: 'Calcul',
    description: 'Un calcul en ligne ou une équation, aligné sur le signe =',
    icone: '=',
  },
  {
    type: 'calculatrice',
    label: 'Calculatrice',
    description: 'Une calculatrice graphique préréglée, que l’élève manipule',
    icone: '⌗',
  },
  {
    type: 'simulateur-probabilites',
    label: 'Simulateur de probabilités',
    description: 'Une expérience aléatoire à répéter pour observer les fréquences',
    icone: '⚄',
  },
  {
    type: 'table',
    label: 'Tableau',
    description: 'Un tableau de données ou de conversion',
    icone: '▦',
  },
  {
    type: 'reference',
    label: 'Référence',
    description: 'Un lien vers un autre chapitre ou une ressource externe',
    icone: '❝',
  },
  {
    type: 'figure',
    label: 'Figure',
    description: 'Une figure géométrique ou une droite graduée',
    icone: '△',
  },
  {
    type: 'chart',
    label: 'Diagramme',
    description: 'Un diagramme en barres, circulaire ou une courbe',
    icone: '◔',
  },
  {
    type: 'tree',
    label: 'Arbre',
    description: 'Un arbre des possibles ou un arbre de probabilités',
    icone: '⋲',
  },
  {
    type: 'solid',
    label: 'Solide',
    description: 'Un solide que l’élève fait tourner : pavé, cylindre, pyramide, cône, boule…',
    icone: '⬡',
  },
  {
    type: 'code',
    label: 'Programme',
    description: 'Un programme Scratch dessiné en blocs, ou du code en texte',
    icone: '⌘',
  },
  {
    type: 'exercise',
    exerciseType: 'multiple-choice',
    label: 'QCM',
    description: 'Une question à choix, corrigée automatiquement',
    icone: '◉',
  },
  {
    type: 'exercise',
    exerciseType: 'multiple-choice',
    preset: 'true-false',
    label: 'Vrai / Faux',
    description: 'Un QCM à deux choix : Vrai / Faux',
    icone: '✓✗',
  },
  {
    type: 'exercise',
    exerciseType: 'short-answer',
    label: 'Réponse courte',
    description: 'Un mot ou une expression à saisir, corrigé automatiquement',
    icone: '✍',
  },
  {
    type: 'exercise',
    exerciseType: 'numeric',
    label: 'Numérique',
    description: 'Une valeur numérique, corrigée automatiquement',
    icone: '#',
  },
  {
    type: 'exercise',
    exerciseType: 'fill-blank',
    label: 'Texte à trous',
    description: 'Une phrase à compléter avec des étiquettes, corrigée automatiquement',
    icone: '⎵',
  },
  {
    type: 'exercise',
    exerciseType: 'typed-blank',
    label: 'Mots à écrire',
    description: 'Une phrase à trous où l’élève écrit les mots, sans étiquettes',
    icone: '✏',
  },
  {
    type: 'exercise',
    exerciseType: 'rewrite',
    label: 'Phrase à transformer',
    description: 'Mettre au pluriel, changer de temps… corrigé mot par mot',
    icone: '⇄',
  },
  {
    type: 'exercise',
    exerciseType: 'pick-words',
    label: 'Repérer des mots',
    description: 'Des mots à toucher dans une phrase ou un texte, corrigé automatiquement',
    icone: '☝',
  },
  {
    type: 'exercise',
    exerciseType: 'writing',
    label: 'Texte à écrire',
    description: 'Un texte guidé pas à pas, que l’élève relit seul avec une liste et un exemple',
    icone: '¶',
  },
  {
    type: 'exercise',
    exerciseType: 'paper',
    label: 'Sur feuille',
    description: 'Un exercice résolu sur feuille, en auto-évaluation',
    icone: '✎',
  },
]

/** Les outils de mathématiques : dans un cours de français, ils passent sous « Autres blocs ». */
const BLOCS_MATHS = new Set<BlocType>([
  'formula',
  'calcul',
  'calculatrice',
  'simulateur-probabilites',
  'figure',
  'chart',
  'tree',
  'solid',
  'code',
])

/** Les outils qui ne servent qu'au français. */
const BLOCS_FRANCAIS = new Set<BlocType>(['sentence', 'atelier-phrases', 'conjugaison'])

/** Les blocs rangés sous « Autres blocs ». Une carte ou un diagramme sert l'histoire-géographie. */
const BLOCS_SECONDAIRES: Record<string, (type: BlocType) => boolean> = {
  francais: (type) => BLOCS_MATHS.has(type),
  'histoire-geographie': (type) =>
    type !== 'chart' && (BLOCS_MATHS.has(type) || BLOCS_FRANCAIS.has(type)),
}

/** Le menu de contenu d'une matière. Rien n'est retiré : le reste passe dans un second groupe. */
export function blocsDeMatiere(matiere?: string) {
  const contenu = BLOCS.filter((b) => b.type !== 'exercise')
  const secondaire = matiere && BLOCS_SECONDAIRES[matiere]
  if (!secondaire) return { contenu, autres: [] }
  return {
    contenu: contenu.filter((b) => !secondaire(b.type)),
    autres: contenu.filter((b) => secondaire(b.type)),
  }
}

const DOMAINES: Record<string, readonly string[]> = {
  mathematiques: ['num', 'geo', 'gm', 'ogd', 'algo'],
  francais: ['lec', 'cul', 'ecr', 'voc', 'gra'],
  'histoire-geographie': ['his', 'gph'],
}

/** Le code appartient-il au référentiel de la matière ? Matière inconnue ou sans référentiel : oui. */
export function competenceDeMatiere(code: string | undefined, matiere?: string): boolean {
  const domaines = matiere && DOMAINES[matiere]
  return !domaines || domaines.includes(code?.split('.')[1] ?? '')
}

export const BLOC_LABELS: Record<BlocType, string> = {
  heading: 'Titre',
  objectives: 'Objectifs',
  prose: 'Texte',
  formula: 'Formule',
  callout: 'Encadré',
  steps: 'Étapes',
  calcul: 'Calcul',
  calculatrice: 'Calculatrice',
  'simulateur-probabilites': 'Simulateur de probabilités',
  extract: 'Texte à étudier',
  sentence: 'Phrase analysée',
  conjugaison: 'Machine à conjuguer',
  'atelier-phrases': 'Atelier de phrases',
  map: 'Carte',
  timeline: 'Frise chronologique',
  table: 'Tableau',
  reference: 'Référence',
  figure: 'Figure',
  chart: 'Diagramme',
  tree: 'Arbre',
  solid: 'Solide',
  code: 'Programme',
  written: 'Réponse rédigée',
  exercise: 'Exercice',
}

// Les trois sortes de diagramme (ADR 0030 §1), dans l'ordre du sélecteur.
export const GRAPHIQUE_SORTES: { valeur: ChartKind; label: string }[] = [
  { valeur: 'bar', label: 'Barres' },
  { valeur: 'pie', label: 'Circulaire' },
  { valeur: 'line', label: 'Courbe' },
]

/** Une ligne catégorie / valeur d'un diagramme ; `value` absente tant qu'elle n'est pas saisie. */
export type Donnee = { label: string; value?: number }

// Les deux langages d'un bloc code, dans l'ordre du sélecteur (ADR 0031). « Texte » n'écrit
// aucun `language` : le code s'affiche en police fixe. « Scratch » écrit `language: "scratch"` :
// le programme est dessiné en blocs, et doit s'analyser pour être publié.
export type CodeLangage = 'texte' | 'scratch'

export const CODE_LANGAGES: { valeur: CodeLangage; label: string }[] = [
  { valeur: 'texte', label: 'Texte' },
  { valeur: 'scratch', label: 'Scratch' },
]

export function langageCode(b: Bloc): CodeLangage {
  return b.language === 'scratch' ? 'scratch' : 'texte'
}

// Variantes d'encadré reconnues par l'afficheur (CALLOUT dans chapter-view.tsx).
export const CALLOUT_VARIANTES: { valeur: string; label: string }[] = [
  { valeur: 'definition', label: 'Définition' },
  { valeur: 'example', label: 'Exemple' },
  { valeur: 'note', label: 'À noter' },
  { valeur: 'tip', label: 'Astuce' },
  { valeur: 'warning', label: 'Attention' },
]

export const SECTION_KIND_LABELS: Record<SectionKind, string> = {
  lesson: 'Leçon',
  exercises: 'Exercices',
}

/** Identifiant stable pour une section ou un bloc. */
export function genId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  // Repli si crypto.randomUUID n'est pas disponible (très vieux runtime).
  return 'id-' + Math.abs(hashCode(String(performance.now?.() ?? 0) + ':' + counter++)).toString(36)
}
let counter = 0
function hashCode(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0
  return h
}

/** Un bloc neuf du type demandé, avec des valeurs par défaut vides mais valides. */
export function nouveauBloc(
  type: BlocType,
  exerciseType?: ExerciceType,
  preset?: ExercicePreset
): Bloc {
  switch (type) {
    case 'heading':
      return { id: genId(), type, text: '', level: 1 }
    case 'prose':
      return { id: genId(), type, text: '' }
    case 'formula':
      return { id: genId(), type, latex: '', display: 'block' }
    case 'objectives':
      // Deux facettes indépendantes (schéma) : `items` en texte libre (ce que l'élève saura
      // faire) et `competencies`, des codes du référentiel (ADR 0009) choisis via le picker.
      return { id: genId(), type, title: '', items: [''], competencies: [] }
    case 'callout':
      return { id: genId(), type, variant: 'definition', title: '', text: '' }
    case 'steps':
      // Un exemple résolu : un titre optionnel et une première étape prête à remplir.
      return { id: genId(), type, title: '', steps: [{ text: '' }] as Etape[] }
    case 'calcul':
      // Une équation par défaut (le cas le plus fréquent au collège), deux lignes à remplir : le
      // schéma en exige au moins deux.
      return {
        id: genId(),
        type,
        mode: 'equation',
        title: '',
        lines: [{ latex: '' }, { latex: '' }] as LigneCalcul[],
      }
    case 'calculatrice':
      // Une calculatrice graphique (ADR 0049 §6) : une première expression à écrire, sans
      // consigne ni fenêtre (la vue par défaut de la calculatrice) tant que le prof n'en donne pas.
      return { id: genId(), type, consigne: '', expressions: [''] }
    case 'simulateur-probabilites':
      return { id: genId(), type, experiment: 'die' }
    case 'table':
      // Une grille 2×1 prête à remplir : une ligne d'en-têtes (facultative dans le schéma, mais
      // proposée par défaut) et une première ligne de corps. Le schéma exige au moins une ligne
      // d'au moins une cellule. Une ligne d'en-têtes laissée vide est retirée à l'enregistrement
      // (blocServi) ; une cellule de corps vide est signalée avant publication.
      return { id: genId(), type, headers: ['', ''], rows: [['', '']] }
    case 'extract':
      return { id: genId(), type, layout: 'prose', author: '', work: '', passages: [] }
    case 'sentence':
      return { id: genId(), type, text: '', groups: [] }
    case 'conjugaison':
      return { id: genId(), type, verb: '', tense: 'imparfait' }
    case 'atelier-phrases':
      return { id: genId(), type, sentence: '' }
    case 'map':
      return { id: genId(), type, base: 'monde', alt: '', places: [] }
    case 'timeline':
      return { id: genId(), type, title: '', from: -3500, to: 2000, step: 500, events: [] }
    case 'reference':
      // Externe par défaut (le cas le plus courant : renvoyer vers une ressource en ligne).
      // Passer en « interne » ajoute la cible level/subject/slug, validée à la publication.
      return { id: genId(), type, scope: 'external', title: '', url: '' }
    case 'figure':
      // Figure déclarative (ADR 0013) : `alt` obligatoire (rempli par l'enseignant, vérifié à la
      // publication) et une `spec` vide mais valide, que le constructeur remplit primitive à primitive.
      return { id: genId(), type, alt: '', spec: { points: [], segments: [] } }
    case 'chart':
      // Diagramme (ADR 0030) : des barres par défaut, deux catégories vides (le minimum) et une
      // seule série, dont le nom (« Effectif ») titre la colonne des valeurs. `alt` est
      // obligatoire, vérifié avant la publication comme pour une figure.
      return {
        id: genId(),
        type,
        kind: 'bar',
        title: '',
        xLabel: '',
        yLabel: '',
        series: [
          {
            label: 'Effectif',
            data: [{ label: '' }, { label: '' }] as Donnee[],
          },
        ],
        alt: '',
      }
    case 'tree':
      // Arbre (ADR 0040) : deux branches à nommer, sans probabilité (un arbre des possibles) ;
      // l'enseignant en ajoute une par branche pour en faire un arbre pondéré.
      return {
        id: genId(),
        type,
        outcomes: true,
        root: { children: [{ label: '' }, { label: '' }] as NoeudArbre[] },
        alt: '',
      }
    case 'solid':
      // Solide à faire tourner (ADR 0039) : un pavé par défaut, aux dimensions du manuel.
      // `alt` est obligatoire, vérifié avant la publication comme pour une figure.
      return { id: genId(), type, kind: 'pave', width: 4, height: 3, depth: 2, alt: '' }
    case 'code':
      // Scratch par défaut : c'est le seul langage de programmation du collège (cycle 4,
      // algorithmique). « Texte » reste à un clic pour du pseudo-code ou une sortie.
      return { id: genId(), type, language: 'scratch', code: '' }
    case 'written':
      return { id: genId(), type: 'written' }
    case 'exercise':
      return nouvelExercice(exerciseType ?? 'paper', preset)
  }
}

// Chaque type d'exercice démarre avec ses seuls champs du schéma, vides mais de la bonne forme.
// Les champs de correction (choices.correct, acceptedAnswers, answer/tolerance) sont saisis ici
// puis retirés à la publication : ils n'atteignent jamais un client élève (ADR 0019 §4).
function nouvelExercice(exerciseType: ExerciceType, preset?: ExercicePreset): Bloc {
  const base = { id: genId(), type: 'exercise' as const, exerciseType, prompt: '' }
  switch (exerciseType) {
    case 'multiple-choice': {
      // Préréglage « Vrai / Faux » : deux propositions déjà nommées, aucune cochée bonne (le prof
      // choisit). Sinon, deux propositions vides à remplir. Dans les deux cas, un vrai QCM.
      const choices: Choix[] =
        preset === 'true-false'
          ? [
              { id: genId(), text: 'Vrai', correct: false },
              { id: genId(), text: 'Faux', correct: false },
            ]
          : [
              { id: genId(), text: '', correct: false },
              { id: genId(), text: '', correct: false },
            ]
      return { ...base, multiple: false, choices }
    }
    case 'short-answer':
      return { ...base, acceptedAnswers: [''], caseSensitive: false }
    case 'numeric':
      // `answer` et `unit` sont ajoutés à la saisie : un `answer` absent (et non 0) distingue
      // « pas encore rempli » de « la réponse est zéro » ; une `unit` vide n'est pas dans le schéma.
      return { ...base, tolerance: 0 }
    case 'fill-blank':
      // Pas de trou au départ : `expected` et `bank` suivent la phrase (voir synchroniserTrous).
      return { ...base, template: '', bank: [], expected: [], caseSensitive: false }
    case 'typed-blank':
      return { ...base, template: '', expected: [] }
    case 'rewrite':
      return { ...base, source: '', expected: [] }
    case 'pick-words':
      return { ...base, passage: '', expected: [] }
    case 'writing':
      return { ...base, checklist: [], solution: '' }
    case 'paper':
      // `statement` (facultatif) n'est ajouté qu'à la saisie : une chaîne vide n'est pas du
      // richText valide. `solution` est montré à l'élève : ce n'est pas un champ de correction.
      return { ...base, solution: '' }
  }
}

// --- Texte à trous ------------------------------------------------------------
// Un trou est un marqueur `{}` dans la phrase ; `expected[i]` est la bonne étiquette du i-ème
// trou. La banque contient toujours les réponses attendues (l'élève ne peut glisser que des
// étiquettes de la banque, chacune une seule fois) plus les distracteurs de l'enseignant : elle
// n'est jamais saisie directement, on la recompose, ce qui rend l'incohérence impossible.

export const MARQUEUR_TROU = '{}'

export function compterTrous(template: string): number {
  return template.split(MARQUEUR_TROU).length - 1
}

/** Retire de `liste` une occurrence de chaque élément de `aRetirer` (différence de multiensembles). */
function sansOccurrences(liste: string[], aRetirer: string[]): string[] {
  const reste = [...liste]
  for (const x of aRetirer) {
    const i = reste.indexOf(x)
    if (i >= 0) reste.splice(i, 1)
  }
  return reste
}

function chaines(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

/** Les distracteurs : ce qui, dans la banque, n'est pas une réponse attendue. */
export function distracteursDe(bloc: Bloc): string[] {
  return sansOccurrences(
    chaines(bloc.bank),
    chaines(bloc.expected).filter((e) => e !== '')
  )
}

/**
 * Applique une modification à un texte à trous et renvoie le patch complet et cohérent :
 * `expected` a exactement une entrée par `{}` (les réponses déjà saisies gardent leur rang), et
 * `bank` = réponses attendues non vides + distracteurs, dans l'ordre de saisie. L'ordre montré à
 * l'élève est fixé plus tard, par contenuDepuisBrouillon.
 */
export function synchroniserTrous(
  bloc: Bloc,
  modif: { template?: string; expected?: string[]; distracteurs?: string[] }
): { template: string; expected: string[]; bank: string[] } {
  const template = modif.template ?? (typeof bloc.template === 'string' ? bloc.template : '')
  const distracteurs = modif.distracteurs ?? distracteursDe(bloc)
  const saisies = modif.expected ?? chaines(bloc.expected)
  const expected = Array.from({ length: compterTrous(template) }, (_, i) => saisies[i] ?? '')
  return { template, expected, bank: [...expected.filter((e) => e !== ''), ...distracteurs] }
}

/**
 * La banque telle que l'élève la verra : sans étiquette vide, et triée par ordre alphabétique —
 * l'ordre de saisie (réponses d'abord, dans l'ordre des trous) donnerait la solution.
 */
function banqueServie(bank: unknown): string[] {
  return chaines(bank)
    .filter((t) => t.trim() !== '')
    .sort((a, b) => a.localeCompare(b, 'fr'))
}

const vide = (v: unknown) => typeof v === 'string' && v.trim() === ''

// Champs facultatifs du schéma qui, présents, doivent être non vides (`minLength: 1`). Les
// formulaires les initialisent à '' : laissés vides, on les retire plutôt que d'envoyer un
// document que le validateur refuserait. Le `title` d'une référence est requis : il reste, et
// le validateur le signale s'il est vide.
const CHAMPS_FACULTATIFS = [
  'title',
  'caption',
  'source',
  'unit',
  'explanation',
  'statement',
  'xLabel',
  'yLabel',
]

function sansChampsVides(bloc: Bloc): Bloc {
  const propre: Bloc = { ...bloc }
  for (const champ of CHAMPS_FACULTATIFS) {
    if (champ === 'title' && bloc.type === 'reference') continue
    if (vide(propre[champ])) delete propre[champ]
  }
  return propre
}

/**
 * Le bloc tel qu'il est enregistré et servi : sans champ facultatif vide, sans ligne vide
 * (objectifs, en-têtes de tableau entièrement vides, formule d'étape vide), et avec la banque du
 * texte à trous triée. Appliqué à chaque enregistrement, il répare aussi un brouillon ancien.
 */
export function blocServi(bloc: Bloc): Bloc {
  const b = sansChampsVides(bloc)
  switch (b.type) {
    case 'objectives':
      if (Array.isArray(b.items)) b.items = (b.items as unknown[]).filter((i) => !vide(i))
      return b
    case 'steps':
      if (Array.isArray(b.steps)) {
        b.steps = (b.steps as Etape[]).map((e) => (vide(e.formula) ? { text: e.text } : e))
      }
      return b
    case 'calcul':
      // Note, partie en évidence et opération laissées vides ne partent pas ; une opération n'a
      // de sens qu'en mode équation (le schéma la refuse ailleurs).
      if (Array.isArray(b.lines)) {
        b.lines = (b.lines as LigneCalcul[]).map((l) => {
          const ligne: LigneCalcul = { latex: l.latex }
          if (!vide(l.note) && l.note !== undefined) ligne.note = l.note
          if (!vide(l.focus) && l.focus !== undefined) ligne.focus = l.focus
          if (!vide(l.op) && l.op !== undefined && b.mode === 'equation') ligne.op = l.op
          return ligne
        })
      }
      if (vide(b.conclusion)) delete b.conclusion
      return b
    case 'table':
      if (Array.isArray(b.headers) && (b.headers as unknown[]).every(vide)) delete b.headers
      return b
    case 'calculatrice':
      // Une consigne vide ne part pas ; sans fenêtre, la calculatrice prend sa vue par défaut.
      if (vide(b.consigne)) delete b.consigne
      if (b.fenetre === undefined) delete b.fenetre
      return b
    case 'simulateur-probabilites':
    case 'atelier-phrases':
      if (vide(b.consigne)) delete b.consigne
      return b
    case 'conjugaison':
      if (vide(b.consigne)) delete b.consigne
      if (vide(b.compare)) delete b.compare
      if (typeof b.verb === 'string') b.verb = b.verb.trim()
      return b
    case 'chart':
      // Un circulaire n'a pas d'axes : le schéma refuse leurs champs. Ils restent dans l'éditeur
      // (repasser en barres les retrouve) mais ne partent pas. `showValues: false` est la valeur
      // par défaut : inutile de l'écrire.
      if (b.kind === 'pie') for (const champ of CHART_AXIS_FIELDS) delete b[champ]
      if (b.showValues !== true) delete b.showValues
      return b
    case 'tree':
      return arbreServi(b)
    case 'solid':
      // Changer de sorte laisse les champs de l'ancienne à undefined : ils ne partent pas.
      for (const champ of Object.keys(b)) if (b[champ] === undefined) delete b[champ]
      return b
    case 'extract':
    case 'sentence':
    case 'map':
    case 'timeline':
      for (const champ of Object.keys(b)) if (b[champ] === undefined) delete b[champ]
      return b
    case 'exercise':
      if (b.exerciseType === 'writing') {
        const remplies = (v: unknown) =>
          chaines(v)
            .map((l) => l.trim())
            .filter((l) => l !== '')
        b.checklist = remplies(b.checklist)
        const etapes = remplies(b.steps)
        if (etapes.length > 0) b.steps = etapes
        else delete b.steps
      }
      return b.exerciseType === 'fill-blank' ? { ...b, bank: banqueServie(b.bank) } : b
    default:
      return b
  }
}

// --- Validation avant publication ------------------------------------------------
// Les règles que le serveur applique à la publication (schéma de contenu, PublicationValidator,
// ADR 0019 §4), rejouées ici sur le document tel qu'il serait envoyé (blocServi) pour prévenir
// l'enseignant sur le bloc concerné. Le serveur reste l'autorité : un problème qu'il trouverait
// encore revient sous la même forme (problemesDepuisViolations) et le même libellé.
//
// Les codes sont ceux de ContentViolation côté serveur, plus quelques règles que le serveur ne
// vérifie pas (QCM sans bonne réponse…). Un problème « bloquant » empêche l'envoi ; un
// « avertissement » est signalé sans bloquer, pour un contenu accepté mais sans doute fautif.

export type Gravite = 'bloquant' | 'avertissement'

export type Probleme = {
  code: string
  gravite: Gravite
  /** La partie concernée (absente pour un problème du cours entier). */
  sectionId?: string
  /** Le bloc concerné (absent pour un problème de partie ou de cours). */
  blocId?: string
  /** Le champ à corriger, relatif au bloc (ou à la partie, ou au cours) : `prompt`, `choices[1].text`… */
  champ?: string
  /** Libellé en français, prêt à afficher. */
  message: string
}

// Codes propres au web : règles que le serveur n'impose pas (encore).
const AUCUNE_BONNE_REPONSE = 'NO_CORRECT_CHOICE'
const TROP_DE_BONNES_REPONSES = 'TOO_MANY_CORRECT_CHOICES'
const OBJECTIFS_VIDES = 'EMPTY_OBJECTIVES'
const REPONSES_EN_DOUBLE = 'DUPLICATE_ANSWERS'
const REFERENCE_NON_VERIFIEE = 'REFERENCE_UNVERIFIED'
const MOTS_A_TROUVER = 'PICK_WORDS_EXPECTED'
const SCRATCH_INVALIDE = 'SCRATCH_INVALID'

const LIBELLES_CHAMPS: Record<string, string> = {
  experiment: 'l’expérience de départ',
  title: 'le titre',
  text: 'le texte',
  latex: 'la formule',
  prompt: 'l’énoncé',
  choices: 'les propositions',
  acceptedAnswers: 'les réponses acceptées',
  answer: 'la réponse attendue',
  template: 'la phrase à trous',
  expected: 'les réponses des trous',
  bank: 'les étiquettes',
  solution: 'la solution',
  checklist: 'les points à vérifier',
  url: 'l’adresse',
  target: 'la cible',
  alt: 'le texte alternatif',
  rows: 'les cases du tableau',
  headers: 'les en-têtes du tableau',
  steps: 'les étapes',
  items: 'les objectifs',
  competencies: 'les compétences',
  code: 'le programme',
  consigne: 'la consigne',
  expressions: 'les expressions',
}

/** Le premier segment d'un chemin de champ : `choices[1].text` → `choices`. */
function teteDeChamp(champ: string): string {
  return champ.split(/[.[]/)[0]
}

/** Le rang (à partir de 1) du premier index d'un chemin : `choices[1].text` → 2. */
function rangDansChamp(champ: string): number | null {
  const m = /\[(\d+)]/.exec(champ)
  return m ? Number(m[1]) + 1 : null
}

/**
 * Le libellé français d'un problème, à partir de son code et de son champ — le même pour une
 * règle vérifiée ici et pour une violation renvoyée par le serveur.
 */
export function libelleProbleme(code: string, champ?: string, niveau?: 'cours' | 'partie'): string {
  const tete = champ ? teteDeChamp(champ) : ''
  const rang = champ ? rangDansChamp(champ) : null
  switch (code) {
    case 'REQUIRED':
    case 'EMPTY':
      if (niveau === 'cours')
        return tete === 'sections' ? 'Ajoute au moins une partie.' : 'Donne un titre au cours.'
      if (niveau === 'partie') {
        return tete === 'blocks'
          ? 'Ajoute au moins un bloc à cette partie.'
          : 'Donne un titre à cette partie.'
      }
      if (tete === 'choices') {
        return rang ? `Remplis la proposition ${rang}.` : 'Ajoute au moins deux propositions.'
      }
      if (tete === 'steps') return rang ? `Remplis l’étape ${rang}.` : 'Ajoute au moins une étape.'
      if (tete === 'rows' || tete === 'headers') return 'Remplis chaque case du tableau.'
      if (tete === 'acceptedAnswers') {
        return rang
          ? `Remplis la réponse acceptée ${rang}.`
          : 'Donne au moins une réponse acceptée.'
      }
      if (tete === 'expected') {
        return rang
          ? `Donne la réponse du trou ${rang}.`
          : 'Ajoute au moins un trou {} dans la phrase.'
      }
      if (tete === 'template') return 'Ajoute au moins un trou {} dans la phrase.'
      if (tete === 'bank') return 'Il faut au moins deux étiquettes : ajoute un distracteur.'
      if (tete === 'answer') return 'Donne la réponse attendue.'
      if (tete === 'target') return 'Précise le niveau, la matière et le chapitre cités.'
      if (tete === 'alt') return 'Décris la figure dans le texte alternatif.'
      return `Remplis ${LIBELLES_CHAMPS[tete] ?? 'ce champ'}.`
    case 'INVALID_FORMAT':
      if (tete === 'url') return 'L’adresse doit commencer par https://.'
      if (tete === 'target') {
        return 'Le chapitre et la partie cités s’écrivent en minuscules, chiffres et tirets.'
      }
      return `${capitaliser(LIBELLES_CHAMPS[tete] ?? 'ce champ')} n’est pas valide.`
    case 'MISSING_ALT':
      return 'Décris la figure dans le texte alternatif.'
    case 'BLANK_COUNT_MISMATCH':
      return 'Donne une réponse pour chaque trou.'
    case 'ANSWER_NOT_IN_BANK':
      return 'Chaque réponse attendue doit figurer parmi les étiquettes.'
    case 'REFERENCE_CHAPTER_NOT_FOUND':
      return 'Aucun chapitre publié ne correspond à cette référence.'
    case 'REFERENCE_ANCHOR_NOT_FOUND':
      return 'Cette partie n’existe pas dans le chapitre cité.'
    case REFERENCE_NON_VERIFIEE:
      return 'Impossible de vérifier cette référence pour l’instant.'
    case 'SENTENCE_INVALID':
      return 'Un groupe ou un accord de la phrase est à revoir.'
    case 'EXTRACT_NOT_FOUND':
      return 'Cette question est liée à un texte ou à un passage qui n’existe plus.'
    case 'UNKNOWN_COMPETENCY':
    case 'DEPRECATED_COMPETENCY':
      return 'Une compétence citée n’existe pas ou plus dans le référentiel : retire-la.'
    case 'EMPTY_COURSE':
      return 'Le cours est vide : ajoute au moins un bloc.'
    case AUCUNE_BONNE_REPONSE:
      return 'Coche au moins une bonne réponse.'
    case TROP_DE_BONNES_REPONSES:
      return 'Plusieurs propositions sont cochées : autorise plusieurs réponses ou n’en garde qu’une.'
    case OBJECTIFS_VIDES:
      return 'Ce bloc est vide : ajoute un objectif ou une compétence.'
    case REPONSES_EN_DOUBLE:
      return 'Deux réponses acceptées sont identiques (aux accents et majuscules près).'
    case SCRATCH_INVALIDE:
      return 'Le programme Scratch contient des erreurs : corrige-les ou passe le bloc en « Texte ».'
    default:
      return 'Ce point empêche la publication.'
  }
}

function capitaliser(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Identifiant lisible du schéma (`$defs/nodeId`) : chapitre et partie cités par une référence.
const NODE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * Normalisation d'une réponse courte, celle du correcteur (ADR 0012) : apostrophes, espaces et
 * ligatures unifiés, accents retirés sauf `exactSpelling`, minuscules sauf `caseSensitive`,
 * ponctuation finale ignorée.
 */
function normaliserReponse(
  reponse: string,
  sensibleCasse: boolean,
  accentsObligatoires: boolean
): string {
  const texte = reponse
    .replace(/[\u2018\u2019\u02BC]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/œ/g, 'oe')
    .replace(/Œ/g, 'OE')
    .replace(/æ/g, 'ae')
    .replace(/Æ/g, 'AE')
    .trim()
  const lettres = accentsObligatoires
    ? texte.normalize('NFC')
    : texte.normalize('NFD').replace(/\p{M}/gu, '')
  return (sensibleCasse ? lettres : lettres.toLowerCase()).replace(/[\s.!?;]+$/, '')
}

type ProblemeBrut = { code: string; champ?: string; gravite?: Gravite; message?: string }

/** Les problèmes d'un bloc tel qu'il serait servi (après blocServi). */
function problemesDuBlocServi(b: Bloc): ProblemeBrut[] {
  const p: ProblemeBrut[] = []
  const exiger = (champ: string, v: unknown) => {
    if (!texteRempli(v)) p.push({ code: 'EMPTY', champ })
  }
  switch (b.type) {
    case 'heading':
    case 'prose':
    case 'callout':
      exiger('text', b.text)
      break
    case 'formula':
      exiger('latex', b.latex)
      break
    case 'steps': {
      const etapes = Array.isArray(b.steps) ? (b.steps as Etape[]) : []
      if (etapes.length === 0) p.push({ code: 'EMPTY', champ: 'steps' })
      etapes.forEach((e, i) => exiger(`steps[${i}].text`, e?.text))
      break
    }
    case 'table': {
      const lignes = Array.isArray(b.rows) ? (b.rows as unknown[][]) : []
      if (lignes.length === 0) p.push({ code: 'EMPTY', champ: 'rows' })
      if (Array.isArray(b.headers)) {
        ;(b.headers as unknown[]).forEach((c, j) => exiger(`headers[${j}]`, c))
      }
      lignes.forEach((ligne, i) => {
        if (!Array.isArray(ligne) || ligne.length === 0)
          p.push({ code: 'EMPTY', champ: `rows[${i}]` })
        else ligne.forEach((c, j) => exiger(`rows[${i}][${j}]`, c))
      })
      break
    }
    case 'reference':
      exiger('title', b.title)
      if (b.scope === 'internal') {
        const cible = (b.target ?? {}) as Record<string, unknown>
        for (const k of ['level', 'subject', 'slug']) exiger(`target.${k}`, cible[k])
        if (texteRempli(cible.slug) && !NODE_ID.test(String(cible.slug))) {
          p.push({ code: 'INVALID_FORMAT', champ: 'target.slug' })
        }
        if (cible.anchor !== undefined && !NODE_ID.test(String(cible.anchor))) {
          p.push({ code: 'INVALID_FORMAT', champ: 'target.anchor' })
        }
      } else if (!texteRempli(b.url)) {
        p.push({ code: 'EMPTY', champ: 'url' })
      } else if (!String(b.url).startsWith('https://')) {
        p.push({ code: 'INVALID_FORMAT', champ: 'url' })
      }
      break
    case 'figure':
      if (!texteRempli(b.alt)) p.push({ code: 'MISSING_ALT', champ: 'alt' })
      p.push(...problemesGeometrieFigure(b.spec))
      // Fonctions, lectures, curseurs (ADR 0038) : les règles et les mots de check-content.
      if (b.spec && typeof b.spec === 'object') {
        for (const i of checkFunctionPlot(b.spec as FigureSpec)) {
          p.push({ code: 'FIGURE_FUNCTION', champ: `spec.${i.path}`, message: i.message })
        }
      }
      break
    case 'chart':
      p.push(...problemesGraphique(b))
      break
    case 'calcul':
      for (const i of checkCalcul(b)) {
        p.push({ code: `CALCUL_${i.code}`, champ: i.path, message: libelleCalcul(i) })
      }
      break
    case 'calculatrice':
      // Les règles et les mots de check-content (calculatrice-rules.ts) : le message d'une
      // expression est celui de la calculatrice elle-même.
      for (const i of checkCalculatrice(b)) {
        p.push({ code: 'CALCULATRICE', champ: i.path, message: i.message })
      }
      break
    case 'simulateur-probabilites':
      if (!ProbabilityExperimentSchema.safeParse(b.experiment).success) {
        p.push({ code: 'INVALID_FORMAT', champ: 'experiment' })
      }
      break
    case 'extract':
      for (const i of checkExtract(b)) {
        p.push({ code: 'EXTRACT_INVALID', champ: i.path, message: i.message })
      }
      break
    case 'sentence':
      for (const i of checkSentence(b)) {
        p.push({ code: 'SENTENCE_INVALID', champ: i.path, message: i.message })
      }
      break
    case 'conjugaison':
      for (const i of checkConjugation(b)) {
        p.push({ code: 'CONJUGATION_INVALID', champ: i.path, message: i.message })
      }
      break
    case 'atelier-phrases':
      for (const i of checkWorkshop(b)) {
        p.push({ code: 'WORKSHOP_INVALID', champ: i.path, message: i.message })
      }
      break
    case 'map':
      for (const i of checkMap(b))
        p.push({ code: 'MAP_INVALID', champ: i.path, message: i.message })
      break
    case 'timeline':
      for (const i of checkTimeline(b)) {
        p.push({ code: 'TIMELINE_INVALID', champ: i.path, message: i.message })
      }
      break
    case 'tree':
      p.push(...problemesArbre(b))
      break
    case 'solid':
      p.push(...problemesSolide(b))
      break
    case 'code':
      exiger('code', b.code)
      // Un programme qui ne s'analyse pas s'afficherait en texte (ADR 0031 §6) : ce n'est pas ce
      // qu'a choisi l'enseignant en passant le bloc en Scratch. Le détail, ligne par ligne, est
      // sous le champ ; ici, une seule entrée pour la liste des problèmes.
      if (b.language === 'scratch' && texteRempli(b.code) && !parseScratch(String(b.code)).ok) {
        p.push({ code: SCRATCH_INVALIDE, champ: 'code' })
      }
      break
    case 'objectives': {
      const items = chaines(b.items)
      const competences = chaines(b.competencies)
      if (items.length === 0 && competences.length === 0) {
        p.push({ code: OBJECTIFS_VIDES, gravite: 'avertissement' })
      }
      break
    }
    case 'exercise':
      exiger('prompt', b.prompt)
      p.push(...problemesExercice(b))
      break
  }
  p.push(...problemesTeintes(b))
  return p
}

/** Les teintes d'un bloc (ADR 0037) : `\tone` de 1 à 4, au plus trois teintes par bloc. */
function problemesTeintes(b: Bloc): ProblemeBrut[] {
  return checkTones(b).issues.map((i) =>
    i.code === 'UNKNOWN_TONE'
      ? {
          code: `TONE_${i.code}`,
          champ: i.path,
          message: `La teinte « ${i.value} » n’existe pas : choisis 1, 2, 3 ou 4.`,
        }
      : {
          code: `TONE_${i.code}`,
          gravite: 'avertissement',
          message: `Ce bloc utilise ${i.tones.length} teintes : garde-en au plus ${i.max}, pour que chaque couleur dise quelque chose.`,
        }
  )
}

function problemesExercice(b: Bloc): ProblemeBrut[] {
  const p: ProblemeBrut[] = []
  switch (b.exerciseType) {
    case 'multiple-choice': {
      const choix = Array.isArray(b.choices) ? (b.choices as Partial<Choix>[]) : []
      if (choix.length < 2) p.push({ code: 'EMPTY', champ: 'choices' })
      choix.forEach((c, i) => {
        if (!texteRempli(c.text)) p.push({ code: 'EMPTY', champ: `choices[${i}].text` })
      })
      const bonnes = choix.filter((c) => c.correct === true).length
      if (bonnes === 0) p.push({ code: AUCUNE_BONNE_REPONSE, champ: 'choices' })
      else if (bonnes > 1 && b.multiple !== true) {
        p.push({ code: TROP_DE_BONNES_REPONSES, champ: 'choices' })
      }
      break
    }
    case 'short-answer': {
      const reponses = Array.isArray(b.acceptedAnswers) ? (b.acceptedAnswers as unknown[]) : []
      if (reponses.length === 0) p.push({ code: 'EMPTY', champ: 'acceptedAnswers' })
      reponses.forEach((r, i) => {
        if (!texteRempli(r)) p.push({ code: 'EMPTY', champ: `acceptedAnswers[${i}]` })
      })
      const remplies = reponses.filter(texteRempli) as string[]
      // Le schéma refuse deux réponses identiques ; le correcteur confond aussi celles qui ne
      // diffèrent que par les accents ou la casse : inutile, mais pas faux.
      if (new Set(remplies).size < remplies.length) {
        p.push({ code: REPONSES_EN_DOUBLE, champ: 'acceptedAnswers' })
      } else {
        const normalisees = remplies.map((r) =>
          normaliserReponse(r, b.caseSensitive === true, b.exactSpelling === true)
        )
        if (new Set(normalisees).size < normalisees.length) {
          p.push({ code: REPONSES_EN_DOUBLE, champ: 'acceptedAnswers', gravite: 'avertissement' })
        }
      }
      break
    }
    case 'numeric':
      if (typeof b.answer !== 'number' || !Number.isFinite(b.answer)) {
        p.push({ code: 'REQUIRED', champ: 'answer' })
      }
      break
    case 'typed-blank':
    case 'rewrite':
      for (const i of b.exerciseType === 'rewrite' ? checkRewrite(b) : checkTypedBlank(b)) {
        p.push({ code: 'TYPED_ANSWER_INVALID', champ: i.path, message: i.message })
      }
      break
    case 'pick-words':
      for (const i of checkPickWords(b)) {
        p.push({
          code: i.path === 'passage' ? 'EMPTY' : MOTS_A_TROUVER,
          champ: i.path,
          message: i.message,
        })
      }
      break
    case 'fill-blank': {
      const template = typeof b.template === 'string' ? b.template : ''
      const trous = compterTrous(template)
      const attendues = Array.isArray(b.expected) ? (b.expected as unknown[]) : []
      const banque = chaines(b.bank)
      if (trous === 0) p.push({ code: 'EMPTY', champ: 'template' })
      attendues.forEach((e, i) => {
        if (!texteRempli(e)) p.push({ code: 'EMPTY', champ: `expected[${i}]` })
      })
      if (trous > 0 && attendues.length !== trous) {
        p.push({ code: 'BLANK_COUNT_MISMATCH', champ: 'expected' })
      }
      // Le schéma veut deux étiquettes. Tant qu'une réponse manque, c'est elle qu'on signale :
      // « ajoute un distracteur » serait un mauvais conseil.
      if (banque.length < 2 && trous > 0 && attendues.every(texteRempli)) {
        p.push({ code: 'EMPTY', champ: 'bank' })
      }
      // Chaque étiquette ne se place qu'une fois : deux trous attendant « 2 » en veulent deux.
      if (sansOccurrences(chaines(attendues).filter(texteRempli), banque).length > 0) {
        p.push({ code: 'ANSWER_NOT_IN_BANK', champ: 'bank' })
      }
      break
    }
    case 'writing':
      if (!Array.isArray(b.checklist) || b.checklist.length < 2) {
        p.push({
          code: 'EMPTY',
          champ: 'checklist',
          message: 'Donne au moins deux points à vérifier.',
        })
      }
      for (const champ of ['steps', 'checklist'] as const) {
        if (chaines(b[champ]).length > 8) {
          p.push({ code: 'TOO_MANY', champ, message: 'Garde huit lignes au plus.' })
        }
      }
      if (!texteRempli(b.solution)) {
        p.push({ code: 'EMPTY', champ: 'solution', message: 'Écris un exemple de texte.' })
      }
      break
    case 'paper':
      if (!texteRempli(b.solution)) p.push({ code: 'EMPTY', champ: 'solution' })
      break
  }
  return p
}

// --- Diagramme ----------------------------------------------------------------
// Les règles sont celles de check-content (packages/content, chart-rules.ts : une seule source) ;
// seul leur libellé français est ici. Le schéma ajoute deux champs requis : `alt` et le nom de la
// série. Le message dépend de la règle ET de ses données (rang, nom…) : il est calculé ici.

function premiereSerie(b: Bloc): { label?: unknown; data?: unknown } {
  const series = Array.isArray(b.series) ? (b.series as unknown[]) : []
  const s = series[0]
  return s && typeof s === 'object' ? (s as { label?: unknown; data?: unknown }) : {}
}

/** Les lignes catégorie / valeur d'un diagramme, telles que saisies. */
export function donneesGraphique(b: Bloc): Donnee[] {
  const data = premiereSerie(b).data
  return Array.isArray(data) ? (data as Donnee[]) : []
}

function libelleGraphique(i: ChartIssue): string {
  switch (i.code) {
    case 'SERIES_COUNT':
      return 'Un diagramme a une seule série de valeurs.'
    case 'CATEGORY_COUNT':
      if (i.count < 2) return 'Ajoute au moins deux catégories.'
      return i.kind === 'pie'
        ? `Un diagramme circulaire a au plus ${i.max} catégories : retire-en ${i.count - i.max}.`
        : `Un diagramme a au plus ${i.max} catégories : retire-en ${i.count - i.max}.`
    case 'BLANK_LABEL':
      return `Nomme la catégorie ${i.index + 1}.`
    case 'DUPLICATE_LABEL':
      return `La catégorie « ${i.label} » apparaît deux fois : donne-leur des noms différents.`
    case 'NON_FINITE_VALUE':
      return `Donne une valeur à la catégorie ${i.index + 1}.`
    case 'NEGATIVE_BAR':
      return `Une barre ne peut pas être négative (catégorie ${i.index + 1}) : choisis une courbe pour des valeurs sous 0.`
    case 'NON_POSITIVE_PIE':
      return `Dans un diagramme circulaire, chaque valeur doit être plus grande que 0 (catégorie ${i.index + 1}).`
    case 'PIE_AXIS_FIELD':
      return 'Un diagramme circulaire n’a pas d’axes.'
    case 'YMAX_BELOW_LARGEST':
      return `Le haut de l’axe (${formatNumber(i.yMax)}) est sous la plus grande valeur (${formatNumber(i.largest)}).`
    case 'YSTEP_NOT_POSITIVE':
      return 'Le pas des graduations doit être plus grand que 0.'
    case 'TOO_MANY_GRADUATIONS':
      return `Ce pas donne ${i.graduations} graduations, au plus ${i.max} : choisis un pas plus grand.`
  }
}

// --- Calcul ---------------------------------------------------------------------
// Les règles sont celles de check-content (packages/content, calcul.ts) ; le libellé français ici.

export function libelleCalcul(i: CalculIssue): string {
  const ligne = 'index' in i ? `Ligne ${i.index + 1} : ` : ''
  switch (i.code) {
    case 'LINE_COUNT':
      return i.count < i.min
        ? `Un calcul a au moins ${i.min} lignes.`
        : `Un calcul a au plus ${i.max} lignes : coupe-le en deux.`
    case 'BLANK_LINE':
      return `${ligne}écris la ligne.`
    case 'UNBALANCED':
      return `${ligne}une accolade ou une parenthèse \\left…\\right n’est pas fermée.`
    case 'NO_RELATION':
      return `${ligne}une équation a un signe =, <, ≤…`
    case 'SEVERAL_RELATIONS':
      return `${ligne}un seul signe = par ligne : passe à la ligne suivante.`
    case 'RELATION_INSIDE':
      return `${ligne}écris seulement l’expression suivante, le = est ajouté tout seul.`
    case 'EMPTY_MEMBER':
      return `${ligne}il manque un membre de part et d’autre du signe.`
    case 'BLANK_NOTE':
      return `${ligne}la note est vide.`
    case 'NOTE_TOO_LONG':
      return `${ligne}la note fait ${i.length} caractères, ${i.max} au plus : garde-la courte.`
    case 'FOCUS_NOT_FOUND':
      return `${ligne}la partie mise en évidence ne se trouve pas dans la ligne.`
    case 'OP_IN_EGALITES':
      return `${ligne}l’opération sur les deux membres n’existe qu’en mode équation.`
    case 'OP_ON_FIRST_LINE':
      return 'La première ligne n’a pas d’opération : elle mène d’une ligne à la suivante.'
    case 'OP_INVALID':
      return `${ligne}l’opération s’écrit sans signe =, par exemple -13 ou \\div 4.`
  }
}

function problemesGraphique(b: Bloc): ProblemeBrut[] {
  const p: ProblemeBrut[] = []
  if (!texteRempli(b.alt)) {
    p.push({
      code: 'MISSING_ALT',
      champ: 'alt',
      message: 'Décris le diagramme dans le texte alternatif.',
    })
  }
  if (!texteRempli(premiereSerie(b).label)) {
    p.push({
      code: 'EMPTY',
      champ: 'series[0].label',
      message: 'Indique ce que mesurent les valeurs (ex. Effectif).',
    })
  }
  for (const i of checkChart(b)) {
    p.push({ code: `CHART_${i.code}`, champ: i.path, message: libelleGraphique(i) })
  }
  return p
}

/**
 * Ce que l'aperçu peut dessiner d'un diagramme en cours de saisie : les lignes nommées et
 * chiffrées (une seule fois chaque nom, strictement positives pour un circulaire), et les
 * graduations seulement si elles sont valides. Null s'il reste moins de deux catégories.
 */
export function graphiquePourApercu(b: Bloc): ChartSpec | null {
  const kind: ChartKind = b.kind === 'pie' || b.kind === 'line' ? b.kind : 'bar'
  const vus = new Set<string>()
  const data: { label: string; value: number }[] = []
  for (const d of donneesGraphique(b)) {
    const label = typeof d?.label === 'string' ? d.label.trim() : ''
    const value = d?.value
    if (label === '' || vus.has(label)) continue
    if (typeof value !== 'number' || !Number.isFinite(value)) continue
    if ((kind === 'pie' && value <= 0) || (kind === 'bar' && value < 0)) continue
    vus.add(label)
    data.push({ label, value })
  }
  if (data.length < 2) return null
  const serie = premiereSerie(b)
  const spec: ChartSpec = {
    kind,
    series: [
      {
        label: texteRempli(serie.label) ? String(serie.label) : 'Valeur',
        data: data.slice(0, maxCategories(kind)),
      },
    ],
  }
  if (kind === 'pie') return spec
  if (texteRempli(b.xLabel)) spec.xLabel = String(b.xLabel)
  if (texteRempli(b.yLabel)) spec.yLabel = String(b.yLabel)
  if (b.showValues === true) spec.showValues = true
  const graduationsValides = !checkChart({ ...b, kind, series: spec.series }).some(
    (i) => i.path === 'yMax' || i.path === 'yStep'
  )
  if (graduationsValides) {
    if (typeof b.yMax === 'number') spec.yMax = b.yMax
    if (typeof b.yStep === 'number') spec.yStep = b.yStep
  }
  return spec
}

// --- Arbre ----------------------------------------------------------------------
// Les règles sont celles de check-content (packages/content, tree-rules.ts) ; seul leur libellé
// français est ici. Un avertissement (probabilités données pour une partie des branches sœurs)
// ne bloque pas : un arbre à compléter est légitime.

/** Une branche d'arbre telle que saisie : une probabilité vide est une chaîne vide. */
export type NoeudArbre = {
  label: string
  probability?: string
  children?: NoeudArbre[]
}

/** Les branches qui partent de la racine. */
export function branchesArbre(b: Bloc): NoeudArbre[] {
  const root = b.root as { children?: unknown } | undefined
  return Array.isArray(root?.children) ? (root.children as NoeudArbre[]) : []
}

function noeudServi(n: NoeudArbre): NoeudArbre {
  const servi: NoeudArbre = { ...n }
  if (vide(servi.probability)) delete servi.probability
  if (Array.isArray(servi.children)) {
    if (servi.children.length === 0) delete servi.children
    else servi.children = servi.children.map(noeudServi)
  }
  return servi
}

function arbreServi(b: Bloc): Bloc {
  b.root = { children: branchesArbre(b).map(noeudServi) }
  if (b.outcomes !== true) delete b.outcomes
  if (b.products !== true) delete b.products
  if (b.orientation !== 'vertical') delete b.orientation
  if (!Array.isArray(b.highlightPath) || b.highlightPath.length === 0) delete b.highlightPath
  return b
}

/** Le chemin d'une feuille, écrit pour un sélecteur : « R puis B ». */
export function cheminsArbre(b: Bloc): string[][] {
  const chemins: string[][] = []
  const parcourir = (noeuds: NoeudArbre[], chemin: string[]) => {
    for (const n of noeuds) {
      const ici = [...chemin, n.label ?? '']
      if (Array.isArray(n.children) && n.children.length > 0) parcourir(n.children, ici)
      else chemins.push(ici)
    }
  }
  parcourir(branchesArbre(b), [])
  return chemins
}

function rangBranche(chemin: string): string {
  // `root.children[1].children[0]` → « branche 2.1 »
  const rangs = [...chemin.matchAll(/children\[(\d+)\]/g)].map((m) => Number(m[1]) + 1)
  return rangs.length > 0 ? `la branche ${rangs.join('.')}` : 'la racine'
}

/** `root.children[0].children` → « issues de la branche 1 ». */
function depuis(chemin: string): string {
  return `issues de ${rangBranche(chemin.replace(/\.children$/, ''))}`
}

function libelleArbre(i: TreeIssue): string {
  switch (i.code) {
    case 'NO_BRANCH':
      return 'Ajoute au moins une branche.'
    case 'TOO_DEEP':
      return `Un arbre a au plus ${i.max} niveaux.`
    case 'TOO_MANY_CHILDREN':
      return `Au plus ${i.max} branches partent d’un même nœud (${rangBranche(i.path)}).`
    case 'TOO_MANY_LEAVES':
      return `Cet arbre a ${i.count} issues, au plus ${i.max} : retire des branches.`
    case 'BLANK_LABEL':
      return `Nomme ${rangBranche(i.path)}.`
    case 'DUPLICATE_LABEL':
      return `Deux branches sœurs s’appellent « ${i.label} » : donne-leur des noms différents.`
    case 'INVALID_PROBABILITY':
      return i.reason === 'decimal-point'
        ? `Écris « ${i.value} » avec une virgule (${rangBranche(i.path)}).`
        : i.reason === 'zero-denominator'
          ? `« ${i.value} » a un dénominateur nul (${rangBranche(i.path)}).`
          : `« ${i.value} » n’est pas une probabilité : écris 3/5, 0,4, 25 %, ? ou une formule entre $ (${rangBranche(i.path)}).`
    case 'PROBABILITY_ABOVE_ONE':
      return `Une probabilité ne dépasse pas 1 (« ${i.value} », ${rangBranche(i.path)}).`
    case 'SUM_NOT_ONE':
      return `Les probabilités des branches ${depuis(i.path)} font ${i.sum} au lieu de 1.`
    case 'SUM_ABOVE_ONE':
      return `Les probabilités données aux branches ${depuis(i.path)} dépassent déjà 1.`
    case 'PARTIAL_PROBABILITIES':
      return `Seules ${i.given} branches sur ${i.count} ${depuis(i.path)} ont une probabilité : écris ? pour une case à compléter.`
    case 'OUTCOME_ON_BRANCH':
      return 'Seule une feuille a une issue.'
    case 'PRODUCT_NEEDS_PROBABILITIES':
      return 'Pour écrire les produits, donne une probabilité chiffrée à chaque branche.'
    case 'HIGHLIGHT_NOT_A_PATH':
      return 'Le chemin mis en évidence ne mène plus à une feuille : choisis-en un autre.'
  }
}

function problemesArbre(b: Bloc): ProblemeBrut[] {
  const p: ProblemeBrut[] = []
  if (!texteRempli(b.alt)) {
    p.push({
      code: 'MISSING_ALT',
      champ: 'alt',
      message: 'Décris l’arbre dans le texte alternatif.',
    })
  }
  for (const i of checkTree(b)) {
    p.push({
      code: `TREE_${i.code}`,
      champ: i.path,
      gravite: i.severity === 'warning' ? 'avertissement' : 'bloquant',
      message: libelleArbre(i),
    })
  }
  return p
}

// --- Solide ---------------------------------------------------------------------
// Les règles sont celles de check-content (packages/content, solid-rules.ts) ; seul leur libellé
// français est ici.

/** Les sortes de solide, dans l'ordre du sélecteur, avec leurs dimensions et leurs sections. */
export const SOLIDE_SORTES: {
  valeur: SolidSpec['kind']
  label: string
  dimensions: { champ: string; label: string }[]
  sections: { valeur: string; label: string }[]
  noms: string
}[] = [
  {
    valeur: 'pave',
    label: 'Pavé droit',
    dimensions: [
      { champ: 'width', label: 'Largeur' },
      { champ: 'height', label: 'Hauteur' },
      { champ: 'depth', label: 'Profondeur' },
    ],
    sections: [
      { valeur: 'base', label: 'à la base' },
      { valeur: 'front', label: 'à la face avant' },
      { valeur: 'side', label: 'à la face de gauche' },
    ],
    noms: 'face avant, puis face arrière (8)',
  },
  {
    valeur: 'cube',
    label: 'Cube',
    dimensions: [{ champ: 'edge', label: 'Arête' }],
    sections: [
      { valeur: 'base', label: 'à la base' },
      { valeur: 'front', label: 'à la face avant' },
      { valeur: 'side', label: 'à la face de gauche' },
    ],
    noms: 'face avant, puis face arrière (8)',
  },
  {
    valeur: 'prisme',
    label: 'Prisme droit',
    dimensions: [{ champ: 'depth', label: 'Profondeur' }],
    sections: [{ valeur: 'base', label: 'à la base' }],
    noms: 'base avant, puis base arrière',
  },
  {
    valeur: 'cylindre',
    label: 'Cylindre',
    dimensions: [
      { champ: 'radius', label: 'Rayon' },
      { champ: 'height', label: 'Hauteur' },
    ],
    sections: [
      { valeur: 'base', label: 'à la base' },
      { valeur: 'axis', label: 'à l’axe' },
    ],
    noms: 'centre du bas, centre du haut (2)',
  },
  {
    valeur: 'pyramide',
    label: 'Pyramide',
    dimensions: [{ champ: 'height', label: 'Hauteur' }],
    sections: [{ valeur: 'base', label: 'à la base' }],
    noms: 'sommets de la base, puis le sommet',
  },
  {
    valeur: 'cone',
    label: 'Cône',
    dimensions: [
      { champ: 'radius', label: 'Rayon' },
      { champ: 'height', label: 'Hauteur' },
    ],
    sections: [{ valeur: 'base', label: 'à la base' }],
    noms: 'centre de la base, puis le sommet (2)',
  },
  {
    valeur: 'boule',
    label: 'Boule',
    dimensions: [{ champ: 'radius', label: 'Rayon' }],
    sections: [],
    noms: 'centre (1)',
  },
]

/** Les champs propres à une sorte : changer de sorte retire ceux de l'ancienne. */
export const SOLIDE_CHAMPS = [
  'width',
  'height',
  'depth',
  'edge',
  'radius',
  'base',
  'apex',
  'names',
  'section',
  'equator',
  'parallels',
  'meridians',
  'points',
] as const

/** Les champs d'un bloc solide passé à la sorte `kind`, avec des valeurs de départ. */
export function solideDeSorte(kind: SolidSpec['kind']): Record<string, unknown> {
  const vide = Object.fromEntries(SOLIDE_CHAMPS.map((c) => [c, undefined]))
  switch (kind) {
    case 'pave':
      return { ...vide, kind, width: 4, height: 3, depth: 2 }
    case 'cube':
      return { ...vide, kind, edge: 3 }
    case 'prisme':
      return {
        ...vide,
        kind,
        depth: 4,
        base: [
          { x: 0, y: 0 },
          { x: 3, y: 0 },
          { x: 0, y: 2 },
        ],
      }
    case 'cylindre':
      return { ...vide, kind, radius: 2, height: 4 }
    case 'pyramide':
      return {
        ...vide,
        kind,
        height: 4,
        base: [
          { x: 0, y: 0 },
          { x: 4, y: 0 },
          { x: 4, y: 4 },
          { x: 0, y: 4 },
        ],
      }
    case 'cone':
      return { ...vide, kind, radius: 2, height: 4 }
    case 'boule':
      return { ...vide, kind, radius: 3 }
  }
}

function libelleSolide(i: SolidIssue): string {
  switch (i.code) {
    case 'UNKNOWN_KIND':
      return 'Choisis une sorte de solide.'
    case 'DIMENSION_NOT_POSITIVE':
      return 'Chaque dimension doit être plus grande que 0.'
    case 'BASE_SIZE':
      return `La base a de 3 à ${i.max} sommets.`
    case 'BASE_NOT_CONVEX':
      return 'La base doit être un polygone convexe : donne ses sommets dans l’ordre du tour.'
    case 'NAMES_COUNT':
      return `Ce solide prend ${i.expected} noms, il y en a ${i.count}.`
    case 'BLANK_NAME':
      return 'Un nom est vide.'
    case 'DUPLICATE_NAME':
      return `Le nom « ${i.name} » apparaît deux fois.`
    case 'SECTION_PLANE':
      return 'Ce solide n’a pas de section dans ce plan.'
    case 'SECTION_OUT_OF_RANGE':
      return `La section doit couper le solide : une distance entre ${formatNumber(i.min)} et ${formatNumber(i.max)}${i.minIncluded ? '' : ', bornes exclues'}.`
    case 'SPHERE_ONLY_FIELD':
      return 'Les parallèles, méridiens et points repérés sont réservés à la boule.'
    case 'LATITUDE_OUT_OF_RANGE':
      return 'Une latitude est comprise entre −90° et 90° (un parallèle n’est jamais un pôle).'
    case 'LONGITUDE_OUT_OF_RANGE':
      return 'Une longitude est comprise entre −180° et 180°.'
    case 'TOO_MANY_LINES':
      return `Au plus ${i.max} parallèles ou méridiens.`
  }
}

function problemesSolide(b: Bloc): ProblemeBrut[] {
  const p: ProblemeBrut[] = []
  if (!texteRempli(b.alt)) {
    p.push({
      code: 'MISSING_ALT',
      champ: 'alt',
      message: 'Décris le solide dans le texte alternatif.',
    })
  }
  for (const i of checkSolid(b)) {
    p.push({ code: `SOLID_${i.code}`, champ: i.path, message: libelleSolide(i) })
  }
  return p
}

/**
 * Ce que l'aperçu peut dessiner d'un arbre en cours de saisie : les branches nommées seulement,
 * les probabilités vides retirées, le chemin mis en évidence s'il existe encore. Null s'il ne
 * reste aucune branche nommée ou si l'arbre a une erreur de structure (trop profond, trop large).
 */
export function arbrePourApercu(b: Bloc): TreeSpec | null {
  const nommees = (noeuds: NoeudArbre[]): TreeNodeSpec[] =>
    noeuds
      .filter((n) => texteRempli(n.label))
      .map((n) => {
        const noeud: TreeNodeSpec = { label: n.label.trim() }
        if (texteRempli(n.probability)) noeud.probability = String(n.probability).trim()
        const enfants = Array.isArray(n.children) ? nommees(n.children) : []
        if (enfants.length > 0) noeud.children = enfants
        return noeud
      })
  const children = nommees(branchesArbre(b))
  if (children.length === 0) return null
  const spec: TreeSpec = { root: { children } }
  const structure = checkTree({ root: spec.root }).some((i) =>
    ['TOO_DEEP', 'TOO_MANY_CHILDREN', 'TOO_MANY_LEAVES'].includes(i.code)
  )
  if (structure) return null
  if (b.orientation === 'vertical') spec.orientation = 'vertical'
  if (b.outcomes === true) spec.outcomes = true
  const produitsPossibles = !checkTree({ root: spec.root, products: true }).some(
    (i) => i.code === 'PRODUCT_NEEDS_PROBABILITIES'
  )
  if (b.products === true && produitsPossibles) spec.products = true
  if (Array.isArray(b.highlightPath) && findPath(spec.root, b.highlightPath) !== null) {
    spec.highlightPath = b.highlightPath as string[]
  }
  return spec
}

/** Le solide que l'aperçu peut dessiner, ou null tant qu'une règle n'est pas respectée. */
export function solidePourApercu(b: Bloc): SolidSpec | null {
  if (checkSolid(b).length > 0) return null
  const spec: Record<string, unknown> = {}
  for (const champ of ['kind', ...SOLIDE_CHAMPS]) {
    if (b[champ] !== undefined) spec[champ] = b[champ]
  }
  return spec as SolidSpec
}

function probleme(
  brut: ProblemeBrut,
  lieu: { sectionId?: string; blocId?: string },
  niveau?: 'cours' | 'partie'
): Probleme {
  return {
    code: brut.code,
    gravite: brut.gravite ?? 'bloquant',
    ...lieu,
    ...(brut.champ ? { champ: brut.champ } : {}),
    message: brut.message ?? libelleProbleme(brut.code, brut.champ, niveau),
  }
}

/** Les problèmes d'un bloc, rattachés à sa partie. Le bloc est d'abord mis dans sa forme servie. */
export function problemesBloc(bloc: Bloc, sectionId: string): Probleme[] {
  return problemesDuBlocServi(blocServi(bloc)).map((b) =>
    probleme(b, { sectionId, blocId: bloc.id })
  )
}

/**
 * Tous les problèmes connus sans appel réseau : cours, parties, puis blocs dans l'ordre du plan.
 * Les références internes, qui demandent le catalogue, s'ajoutent via problemeReference.
 */
export function problemesBrouillon(b: Brouillon): Probleme[] {
  const p: Probleme[] = []
  if (!texteRempli(b.title)) p.push(probleme({ code: 'EMPTY', champ: 'title' }, {}, 'cours'))
  if (b.sections.length === 0) p.push(probleme({ code: 'EMPTY', champ: 'sections' }, {}, 'cours'))
  const textes = new Map(extraitsDuCours(b.sections).map((e) => [e.id, e.passages]))
  const images = new Set(
    b.sections.flatMap((s) =>
      s.blocks.filter((x) => (x.type as string) === 'image').map((x) => x.id)
    )
  )
  for (const s of b.sections) {
    if (!texteRempli(s.title)) {
      p.push(probleme({ code: 'EMPTY', champ: 'title' }, { sectionId: s.id }, 'partie'))
    }
    if (s.blocks.length === 0) {
      p.push(probleme({ code: 'EMPTY', champ: 'blocks' }, { sectionId: s.id }, 'partie'))
    }
    for (const bloc of s.blocks) {
      p.push(...problemesBloc(bloc, s.id))
      const lien = bloc.type === 'exercise' ? checkExtractLink(bloc.about, textes, images) : null
      if (lien) {
        p.push(
          probleme(
            { code: 'EXTRACT_NOT_FOUND', champ: lien.path, message: lien.message },
            { sectionId: s.id, blocId: bloc.id }
          )
        )
      }
    }
  }
  return p
}

/** Un texte à étudier du cours, tel qu'une question le propose. */
export type ExtraitDuCours = { id: string; nom: string; passages: number }

export function extraitsDuCours(sections: Section[]): ExtraitDuCours[] {
  return sections
    .flatMap((s) => s.blocks)
    .filter((b) => b.type === 'extract')
    .map((b, i) => ({
      id: b.id,
      nom: [b.title, b.work].find(texteRempli)?.toString() ?? `Texte ${i + 1}`,
      passages: Array.isArray(b.passages) ? b.passages.length : 0,
    }))
}

/** Vrai si au moins un problème empêche l'envoi au serveur. */
export function aDesProblemesBloquants(problemes: Probleme[]): boolean {
  return problemes.some((p) => p.gravite === 'bloquant')
}

/** Une référence interne complète, à vérifier contre le catalogue (null sinon). */
export function cibleAVerifier(
  bloc: Bloc
): { level: string; subject: string; slug: string; anchor?: string } | null {
  if (bloc.type !== 'reference' || bloc.scope !== 'internal') return null
  const c = (bloc.target ?? {}) as Record<string, unknown>
  if (![c.level, c.subject, c.slug].every(texteRempli) || !NODE_ID.test(String(c.slug))) return null
  return {
    level: String(c.level),
    subject: String(c.subject),
    slug: String(c.slug),
    ...(texteRempli(c.anchor) ? { anchor: String(c.anchor) } : {}),
  }
}

/**
 * Le problème d'une référence interne une fois le catalogue consulté : `sections` = les parties
 * du chapitre publié, `null` s'il n'est pas publié, `'erreur'` si la vérification a échoué (le
 * serveur tranchera : simple avertissement).
 */
export function problemeReference(
  bloc: Bloc,
  sectionId: string,
  sections: string[] | null | 'erreur'
): Probleme | null {
  const cible = cibleAVerifier(bloc)
  if (!cible) return null
  const lieu = { sectionId, blocId: bloc.id }
  if (sections === 'erreur') {
    return probleme(
      { code: REFERENCE_NON_VERIFIEE, champ: 'target', gravite: 'avertissement' },
      lieu
    )
  }
  if (sections === null)
    return probleme({ code: 'REFERENCE_CHAPTER_NOT_FOUND', champ: 'target' }, lieu)
  if (cible.anchor && !sections.includes(cible.anchor)) {
    return probleme({ code: 'REFERENCE_ANCHOR_NOT_FOUND', champ: 'target.anchor' }, lieu)
  }
  return null
}

/**
 * Les violations d'un 422 serveur, sous la même forme que les problèmes vérifiés ici. Un champ
 * sans partie concerne le cours ; un champ de partie sans bloc concerne la partie.
 */
export function problemesDepuisViolations(
  violations: {
    code: string
    sectionId?: string | null
    blockId?: string | null
    field?: string | null
  }[]
): Probleme[] {
  return violations.map((v) => {
    const champ = v.field ?? undefined
    const niveau = v.blockId ? undefined : v.sectionId ? 'partie' : champ ? 'cours' : undefined
    return probleme(
      { code: v.code, champ },
      {
        ...(v.sectionId ? { sectionId: v.sectionId } : {}),
        ...(v.blockId ? { blocId: v.blockId } : {}),
      },
      niveau
    )
  })
}

/**
 * Vrai si un problème porte sur `champ` ou sur l'un de ses sous-champs : `choices` est en erreur
 * si `choices[1].text` l'est, mais `choices[0].text` ne l'est pas pour autant.
 */
export function champEnErreur(problemes: Probleme[], champ: string): boolean {
  return problemes.some(
    (p) =>
      p.champ !== undefined &&
      (p.champ === champ || p.champ.startsWith(champ + '.') || p.champ.startsWith(champ + '['))
  )
}

// --- Aperçu élève --------------------------------------------------------------
// L'aperçu montre ce que verra l'élève, rien de plus. Un exercice qu'un élève ne pourrait pas
// faire tel quel n'y figure pas. Il dérive des règles de publication, sauf celles qui portent
// sur la correction (réponses attendues) : elles ne se voient pas côté élève.

function texteRempli(v: unknown): boolean {
  return typeof v === 'string' && v.trim() !== ''
}

// Problèmes de correction : invisibles côté élève, ils ne retirent pas un exercice de l'aperçu.
const CODES_CORRECTION = new Set([
  AUCUNE_BONNE_REPONSE,
  TROP_DE_BONNES_REPONSES,
  REPONSES_EN_DOUBLE,
  MOTS_A_TROUVER,
  'BLANK_COUNT_MISMATCH',
  'ANSWER_NOT_IN_BANK',
])

/** Vrai si un bloc d'exercice est assez rempli pour qu'un élève puisse le faire tel quel. */
export function exerciceComplet(bloc: Bloc): boolean {
  if (bloc.type !== 'exercise') return false
  return !problemesDuBlocServi(blocServi(bloc)).some(
    (p) =>
      (p.gravite ?? 'bloquant') === 'bloquant' &&
      !CODES_CORRECTION.has(p.code) &&
      !(p.champ && CHAMPS_CORRECTION.includes(teteDeChamp(p.champ)))
  )
}

// Champs de correction d'un exercice : saisis dans l'éditeur, jamais montrés à l'élève.
const CHAMPS_CORRECTION = [
  'expected',
  'acceptedAnswers',
  'answer',
  'tolerance',
  'caseSensitive',
  'exactSpelling',
]

function blocPourApercu(bloc: Bloc): Bloc {
  if (bloc.type === 'written') return { id: bloc.id, type: 'prose', text: bloc.titre }
  if (bloc.type === 'tree') {
    const { id, type, title, alt, caption } = bloc
    return { id, type, title, alt, caption, ...arbrePourApercu(bloc) }
  }
  if (bloc.type === 'chart') {
    // Le diagramme dessinable (graphiquePourApercu), avec ses textes : l'afficheur élève ne
    // reçoit jamais une valeur manquante ou une graduation invalide.
    const { id, type, title, alt, caption } = bloc
    return { id, type, title, alt, caption, ...graphiquePourApercu(bloc) }
  }
  if (bloc.type !== 'exercise') return bloc
  const copie: Bloc = { ...bloc }
  for (const champ of CHAMPS_CORRECTION) delete copie[champ]
  if (Array.isArray(bloc.choices)) {
    copie.choices = (bloc.choices as Choix[]).map(({ id, text }) => ({ id, text }))
  }
  return copie
}

/**
 * Le brouillon tel que l'élève le verrait : exercices incomplets retirés, champs de correction
 * effacés. Renvoie aussi le nombre d'exercices masqués, pour le signaler à l'enseignant.
 */
export function brouillonVersApercu(b: Brouillon): {
  chapitre: ChapitreResponse
  exercicesMasques: number
} {
  let exercicesMasques = 0
  const sections = b.sections.map((s) => ({
    id: s.id,
    title: s.title,
    kind: s.kind,
    blocks: s.blocks
      .filter((bloc) => {
        // Un diagramme de moins de deux catégories remplies n'a rien à dessiner.
        if (bloc.type === 'chart') return graphiquePourApercu(bloc) !== null
        if (bloc.type === 'tree') return arbrePourApercu(bloc) !== null
        // Un solide qui enfreint une règle n'a pas de dessin sûr : il attend d'être corrigé.
        if (bloc.type === 'solid') return solidePourApercu(bloc) !== null
        // Un programme vide n'a rien à montrer. Un programme Scratch qui ne s'analyse pas reste :
        // l'afficheur le montre en texte, comme il le ferait pour l'élève.
        if (bloc.type === 'code') return texteRempli(bloc.code)
        if (bloc.type !== 'exercise' || exerciceComplet(bloc)) return true
        exercicesMasques++
        return false
      })
      .map(blocPourApercu),
  }))
  return {
    chapitre: {
      schemaVersion: b.schemaVersion,
      id: b.id,
      title: b.title,
      subject: b.subject,
      level: b.level,
      sections,
    },
    exercicesMasques,
  }
}

/** Une section neuve (une leçon par défaut) avec un titre vide et aucun bloc. */
export function nouvelleSection(kind: SectionKind = 'lesson'): Section {
  return { id: genId(), title: '', kind, blocks: [] }
}

/** Un brouillon vierge : un titre vide et une première section prête à remplir. */
export function nouveauBrouillon(): Brouillon {
  return {
    schemaVersion: 1,
    id: genId(),
    title: '',
    sections: [nouvelleSection('lesson')],
  }
}

/**
 * Déplace l'élément d'index `from` vers l'index `to`, sans muter la liste d'origine.
 * Renvoie la liste inchangée si un index sort des bornes (utile pour « monter » le 1er élément).
 */
export function deplacer<T>(liste: T[], from: number, to: number): T[] {
  if (from < 0 || from >= liste.length || to < 0 || to >= liste.length || from === to) {
    return liste
  }
  const copie = [...liste]
  const [item] = copie.splice(from, 1)
  copie.splice(to, 0, item)
  return copie
}

/** Résumé court d'un bloc pour l'afficher dans le plan (scommence par son contenu réel). */
export function apercuBloc(bloc: Bloc): string {
  const premiereEtape =
    Array.isArray(bloc.steps) && bloc.steps[0] && typeof (bloc.steps[0] as Etape).text === 'string'
      ? (bloc.steps[0] as Etape).text
      : ''
  const premierItem =
    Array.isArray(bloc.items) && typeof bloc.items[0] === 'string' ? (bloc.items[0] as string) : ''
  const premiereCellule =
    Array.isArray(bloc.rows) &&
    Array.isArray(bloc.rows[0]) &&
    typeof (bloc.rows[0] as unknown[])[0] === 'string'
      ? ((bloc.rows[0] as unknown[])[0] as string)
      : ''
  const brut =
    (typeof bloc.text === 'string' &&
      (bloc.type === 'sentence' ? plainSentence(bloc.text) : bloc.text)) ||
    (typeof bloc.prompt === 'string' && bloc.prompt) ||
    (typeof bloc.title === 'string' && bloc.title) ||
    (typeof bloc.latex === 'string' && bloc.latex) ||
    // Un programme résume par sa première ligne.
    (typeof bloc.code === 'string' && bloc.code.trim().split('\n')[0]) ||
    // Une référence résume par son titre ; une figure par son texte alternatif ; un tableau par
    // sa légende ou sa première cellule.
    (typeof bloc.alt === 'string' && bloc.alt) ||
    (typeof bloc.caption === 'string' && bloc.caption) ||
    (bloc.type === 'conjugaison' && typeof bloc.verb === 'string' && bloc.verb) ||
    premiereEtape ||
    premierItem ||
    premiereCellule ||
    ''
  const nettoye = brut.replace(/[*$]/g, '').trim()
  if (!nettoye) return BLOC_LABELS[bloc.type]
  return nettoye.length > 42 ? nettoye.slice(0, 42) + '…' : nettoye
}

// --- Persistance locale (« Mes cours » : une collection de brouillons, par id) ---
// La publication vers le serveur viendra ensuite ; en attendant, les cours vivent en local.
const CLE_COLLECTION = 'brio.prof.cours'
const CLE_ANCIENNE = 'brio.prof.brouillon' // ancien stockage (un seul brouillon) → migré

function lireCollection(): Brouillon[] {
  if (typeof window === 'undefined') return []
  try {
    const brut = window.localStorage.getItem(CLE_COLLECTION)
    if (brut) {
      const parse = JSON.parse(brut)
      if (Array.isArray(parse)) return parse as Brouillon[]
    }
    // Migration : un ancien brouillon unique devient le premier cours de la collection.
    const ancien = window.localStorage.getItem(CLE_ANCIENNE)
    if (ancien) {
      const b = JSON.parse(ancien) as Brouillon
      if (b && Array.isArray(b.sections)) {
        ecrireCollection([b])
        window.localStorage.removeItem(CLE_ANCIENNE)
        return [b]
      }
    }
  } catch {
    // Stockage illisible : on repart d'une collection vide.
  }
  return []
}

function ecrireCollection(liste: Brouillon[]): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CLE_COLLECTION, JSON.stringify(liste))
  } catch {
    // Quota plein ou stockage indisponible : on ignore silencieusement.
  }
}

function maintenant(): number {
  return typeof Date !== 'undefined' ? Date.now() : 0
}

/** Tous les cours en brouillon, du plus récemment modifié au plus ancien. */
export function listerBrouillons(): Brouillon[] {
  return [...lireCollection()].sort((a, b) => (b.misAJour ?? 0) - (a.misAJour ?? 0))
}

/** Un cours par son id, ou null s'il n'existe pas (encore). */
export function chargerBrouillon(id: string): Brouillon | null {
  return lireCollection().find((b) => b.id === id) ?? null
}

/** Crée ou met à jour un cours dans la collection, en l'horodatant. */
export function enregistrerBrouillon(brouillon: Brouillon): void {
  const horodate: Brouillon = { ...brouillon, misAJour: maintenant() }
  const liste = lireCollection()
  const i = liste.findIndex((b) => b.id === brouillon.id)
  if (i >= 0) liste[i] = horodate
  else liste.push(horodate)
  ecrireCollection(liste)
}

/** Retire définitivement un cours de la collection locale. */
export function supprimerBrouillon(id: string): void {
  ecrireCollection(lireCollection().filter((b) => b.id !== id))
}

/** Petit résumé d'un cours pour la carte « Mes cours ». */
export function resumeBrouillon(b: Brouillon): { parties: number; blocs: number } {
  return {
    parties: b.sections.length,
    blocs: b.sections.reduce((n, s) => n + s.blocks.length, 0),
  }
}

// --- Pont avec le serveur (ADR 0019 §1) -------------------------------------
// Le contenu d'un cours est un document du même schéma que <ChapterView/>. On envoie ce
// document au serveur et on le relit tel quel : les champs de tenue locale (misAJour…) ne
// font pas partie du schéma et ne voyagent donc pas.

/** Le document de contenu tel que le serveur le stocke et que l'afficheur élève le rend. */
export type CoursContent = {
  schemaVersion: number
  id: string
  title: string
  subject?: string
  level?: string
  sections: Section[]
}

/** Extrait du brouillon le seul document de contenu (sans les champs de tenue locale). */
export function contenuDepuisBrouillon(b: Brouillon): CoursContent {
  return {
    schemaVersion: b.schemaVersion,
    id: b.id,
    title: b.title,
    ...(b.subject ? { subject: b.subject } : {}),
    ...(b.level ? { level: b.level } : {}),
    sections: b.sections.map((s) => ({ ...s, blocks: s.blocks.map(blocServi) })),
  }
}

/**
 * Reconstruit un brouillon éditable depuis le contenu renvoyé par le serveur. `coursId` (l'id
 * serveur) devient l'id du document ; `titre` fait foi (il vit dans une colonne à part). Un
 * contenu vide (cours fraîchement créé) démarre sur une première partie prête à remplir.
 */
export function brouillonDepuisContenu(
  coursId: string,
  titre: string,
  content: unknown
): Brouillon {
  const doc = (content && typeof content === 'object' ? content : {}) as Partial<CoursContent>
  const sections =
    Array.isArray(doc.sections) && doc.sections.length > 0
      ? (doc.sections as Section[])
      : [nouvelleSection('lesson')]
  return {
    schemaVersion: typeof doc.schemaVersion === 'number' ? doc.schemaVersion : 1,
    id: coursId,
    title: titre,
    subject: doc.subject,
    level: doc.level,
    sections,
  }
}

// --- Tampon local par cours (résilience) ------------------------------------
// À côté de l'enregistrement serveur (débounce), on écrit chaque frappe dans un tampon local
// indexé par l'id serveur du cours. Il survit à un rechargement entre deux enregistrements et
// n'est effacé qu'une fois la synchronisation serveur confirmée.
const CLE_TAMPON = 'brio.prof.tampon.'

/** Le brouillon en tampon pour ce cours, ou null. */
export function lireTampon(coursId: string): Brouillon | null {
  if (typeof window === 'undefined') return null
  try {
    const brut = window.localStorage.getItem(CLE_TAMPON + coursId)
    if (!brut) return null
    const b = JSON.parse(brut) as Brouillon
    return b && Array.isArray(b.sections) ? b : null
  } catch {
    return null
  }
}

/** Écrit (horodaté) le brouillon en tampon pour ce cours. */
export function ecrireTampon(b: Brouillon): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(CLE_TAMPON + b.id, JSON.stringify({ ...b, misAJour: maintenant() }))
  } catch {
    // Quota plein ou stockage indisponible : on ignore (le serveur reste la source de vérité).
  }
}

/** Efface le tampon d'un cours (après une synchronisation serveur réussie). */
export function effacerTampon(coursId: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(CLE_TAMPON + coursId)
  } catch {
    // Ignoré.
  }
}
