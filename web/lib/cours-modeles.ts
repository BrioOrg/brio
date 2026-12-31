// Modèles de départ d'un cours (tranche 2 de la refonte de l'éditeur).
//
// Le prof ne doit jamais ouvrir une page vide : à la création, il choisit un modèle qui pose la
// STRUCTURE du cours (des blocs vides, prêts à remplir). Aucun contenu pédagogique n'est inventé —
// c'est un produit utilisé par des mineurs : seuls des libellés de structure (« Le cours »,
// « Exemple résolu ») sont posés, exactement comme la maquette validée. Le prof écrit le reste.
//
// On réutilise les fabriques de `cours-editeur` (nouveauBloc / nouvelleSection) puis on passe par
// `contenuDepuisBrouillon` : le contenu produit est donc identique en forme à ce qu'enregistre
// l'éditeur, sans dupliquer la logique de mise en forme (blocServi).

import {
  contenuDepuisBrouillon,
  nouveauBloc,
  nouvelleSection,
  type Bloc,
  type CoursContent,
  type Section,
} from '@/lib/cours-editeur'

export type ModeleId =
  | 'cours-complet'
  | 'fiche-methode'
  | 'serie-exercices'
  | 'langue'
  | 'texte'
  | 'ecriture'
  | 'serie-francais'
  | 'histoire'
  | 'geographie'
  | 'serie-histoire-geo'
  | 'page-blanche'

export type Modele = {
  id: ModeleId
  libelle: string
  description: string
}

// Ordre du choix dans la fenêtre de création. Le premier est le choix par défaut.
const PAGE_BLANCHE: Modele = {
  id: 'page-blanche',
  libelle: 'Page blanche',
  description: 'Partir de zéro, avec une partie vide.',
}

export const MODELES: Modele[] = [
  {
    id: 'cours-complet',
    libelle: 'Cours complet',
    description: 'Objectifs, cours, exemple résolu et un exercice — la leçon de A à Z.',
  },
  {
    id: 'fiche-methode',
    libelle: 'Fiche méthode',
    description: 'Des objectifs, une méthode étape par étape, un exercice.',
  },
  {
    id: 'serie-exercices',
    libelle: 'Série d’exercices',
    description: 'Une consigne et cinq exercices, pour s’entraîner.',
  },
  PAGE_BLANCHE,
]

/** Un cours de français suit l'une de trois démarches (docs/roadmaps/francais.md §4). */
const MODELES_FRANCAIS: Modele[] = [
  {
    id: 'langue',
    libelle: 'Leçon de langue',
    description: 'Observer une phrase, poser la règle, s’entraîner, réemployer.',
  },
  {
    id: 'texte',
    libelle: 'Étude d’un texte',
    description: 'Lire un extrait, le comprendre, l’analyser, puis écrire.',
  },
  {
    id: 'ecriture',
    libelle: 'Atelier d’écriture',
    description: 'Un modèle à observer, une méthode, puis un texte à écrire.',
  },
  {
    id: 'serie-francais',
    libelle: 'Série d’exercices',
    description: 'Une consigne et cinq exercices, pour s’entraîner.',
  },
  PAGE_BLANCHE,
]

/** Un cours d'histoire part d'une période, un cours de géographie d'un paysage. */
const MODELES_HISTOIRE_GEO: Modele[] = [
  {
    id: 'histoire',
    libelle: 'Leçon d’histoire',
    description: 'Situer dans le temps et l’espace, étudier un document, raconter.',
  },
  {
    id: 'geographie',
    libelle: 'Étude de géographie',
    description: 'Situer un lieu, décrire un paysage, expliquer, comparer.',
  },
  {
    id: 'serie-histoire-geo',
    libelle: 'Série d’exercices',
    description: 'Une consigne et cinq exercices, pour s’entraîner.',
  },
  PAGE_BLANCHE,
]

export const MODELE_DEFAUT: ModeleId = 'cours-complet'

/** Les modèles proposés pour une matière ; le premier est le choix par défaut. */
export function modelesDeMatiere(matiere?: string): Modele[] {
  if (matiere === 'histoire-geographie') return MODELES_HISTOIRE_GEO
  return matiere === 'francais' ? MODELES_FRANCAIS : MODELES
}

// Un titre posé sur un bloc « heading » / « steps » : c'est un libellé de structure, pas du contenu.
function avecTitre(bloc: Bloc, titre: string): Bloc {
  return { ...bloc, ...(bloc.type === 'heading' ? { text: titre } : { title: titre }) }
}

function partie(titre: string, kind: 'lesson' | 'exercises', blocks: Bloc[]): Section {
  return { ...nouvelleSection(kind), title: titre, blocks }
}

function sectionsModele(id: ModeleId): Section[] {
  switch (id) {
    case 'cours-complet': {
      const section = nouvelleSection('lesson')
      section.blocks = [
        nouveauBloc('objectives'),
        avecTitre(nouveauBloc('heading'), 'Le cours'),
        nouveauBloc('prose'),
        avecTitre(nouveauBloc('steps'), 'Exemple résolu'),
        nouveauBloc('exercise', 'multiple-choice'),
      ]
      return [section]
    }
    case 'fiche-methode': {
      const section = nouvelleSection('lesson')
      section.blocks = [
        nouveauBloc('objectives'),
        avecTitre(nouveauBloc('steps'), 'La méthode'),
        nouveauBloc('exercise', 'multiple-choice'),
      ]
      return [section]
    }
    case 'serie-exercices': {
      const section = nouvelleSection('exercises')
      // Une consigne, puis un exercice de chacun des cinq types (le prof supprime ceux qu'il ne
      // veut pas). Cinq exercices vides, aucun énoncé inventé.
      section.blocks = [
        nouveauBloc('prose'),
        nouveauBloc('exercise', 'multiple-choice'),
        nouveauBloc('exercise', 'short-answer'),
        nouveauBloc('exercise', 'numeric'),
        nouveauBloc('exercise', 'fill-blank'),
        nouveauBloc('exercise', 'paper'),
      ]
      return [section]
    }
    case 'langue':
      return [
        partie('Observer', 'lesson', [
          nouveauBloc('objectives'),
          nouveauBloc('sentence'),
          nouveauBloc('exercise', 'pick-words'),
        ]),
        partie('La règle', 'lesson', [
          nouveauBloc('callout'),
          nouveauBloc('exercise', 'typed-blank'),
        ]),
        partie('S’entraîner', 'exercises', [
          nouveauBloc('exercise', 'multiple-choice'),
          nouveauBloc('exercise', 'rewrite'),
          nouveauBloc('exercise', 'writing'),
        ]),
      ]
    case 'texte':
      return [
        partie('Lire le texte', 'lesson', [
          nouveauBloc('objectives'),
          nouveauBloc('prose'),
          nouveauBloc('extract'),
        ]),
        partie('Comprendre', 'lesson', [
          nouveauBloc('exercise', 'multiple-choice'),
          nouveauBloc('exercise', 'pick-words'),
        ]),
        partie('Analyser', 'lesson', [
          nouveauBloc('callout'),
          nouveauBloc('exercise', 'multiple-choice'),
        ]),
        partie('Écrire', 'exercises', [nouveauBloc('exercise', 'writing')]),
      ]
    case 'ecriture':
      return [
        partie('Observer un modèle', 'lesson', [
          nouveauBloc('objectives'),
          nouveauBloc('extract'),
          nouveauBloc('exercise', 'multiple-choice'),
        ]),
        partie('La méthode', 'lesson', [nouveauBloc('steps')]),
        partie('À toi d’écrire', 'exercises', [nouveauBloc('exercise', 'writing')]),
      ]
    case 'serie-francais':
      return [
        partie('', 'exercises', [
          nouveauBloc('prose'),
          nouveauBloc('exercise', 'multiple-choice'),
          nouveauBloc('exercise', 'pick-words'),
          nouveauBloc('exercise', 'fill-blank'),
          nouveauBloc('exercise', 'typed-blank'),
          nouveauBloc('exercise', 'rewrite'),
        ]),
      ]
    case 'histoire':
      return [
        partie('Situer', 'lesson', [
          nouveauBloc('objectives'),
          nouveauBloc('timeline'),
          nouveauBloc('map'),
          nouveauBloc('exercise', 'multiple-choice'),
        ]),
        partie('Étudier un document', 'lesson', [
          nouveauBloc('extract'),
          nouveauBloc('exercise', 'multiple-choice'),
          nouveauBloc('callout'),
        ]),
        partie('S’entraîner', 'exercises', [
          nouveauBloc('exercise', 'fill-blank'),
          nouveauBloc('exercise', 'writing'),
        ]),
      ]
    case 'geographie':
      return [
        partie('Situer', 'lesson', [
          nouveauBloc('objectives'),
          nouveauBloc('map'),
          nouveauBloc('exercise', 'multiple-choice'),
        ]),
        partie('Expliquer', 'lesson', [
          nouveauBloc('prose'),
          nouveauBloc('chart'),
          nouveauBloc('callout'),
          nouveauBloc('exercise', 'multiple-choice'),
        ]),
        partie('S’entraîner', 'exercises', [
          nouveauBloc('exercise', 'fill-blank'),
          nouveauBloc('exercise', 'writing'),
        ]),
      ]
    case 'serie-histoire-geo':
      return [
        partie('', 'exercises', [
          nouveauBloc('prose'),
          nouveauBloc('exercise', 'multiple-choice'),
          nouveauBloc('exercise', 'short-answer'),
          nouveauBloc('exercise', 'numeric'),
          nouveauBloc('exercise', 'fill-blank'),
          nouveauBloc('exercise', 'paper'),
        ]),
      ]
    case 'page-blanche':
      return [nouvelleSection('lesson')]
  }
}

/**
 * Le contenu de départ à passer à `creerCours` pour le modèle choisi. « Page blanche » renvoie
 * `undefined` : on garde le comportement d'origine (le serveur crée une première partie vide).
 * L'id et le titre du contenu sont des marque-places — le serveur assigne le vrai id, et le titre
 * fait foi via la colonne dédiée (fenêtre de création).
 */
export function contenuModele(id: ModeleId): CoursContent | undefined {
  if (id === 'page-blanche') return undefined
  return contenuDepuisBrouillon({
    schemaVersion: 1,
    id: 'modele',
    title: '',
    sections: sectionsModele(id),
  })
}
