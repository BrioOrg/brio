import { describe, expect, it } from 'vitest'

import {
  MODELE_DEFAUT,
  MODELES,
  contenuModele,
  modelesDeMatiere,
  type ModeleId,
} from '@/lib/cours-modeles'
import type { Bloc, Section } from '@/lib/cours-editeur'

function blocs(section: Section): Bloc[] {
  return section.blocks
}

describe('cours-modeles — le catalogue', () => {
  it('propose quatre modèles aux identifiants uniques', () => {
    const ids = MODELES.map((m) => m.id)
    expect(ids).toHaveLength(4)
    expect(new Set(ids).size).toBe(4)
    for (const m of MODELES) {
      expect(m.libelle.trim().length).toBeGreaterThan(0)
      expect(m.description.trim().length).toBeGreaterThan(0)
    }
  })

  it('a un modèle par défaut valide, le premier de la liste', () => {
    expect(MODELES.map((m) => m.id)).toContain(MODELE_DEFAUT)
    expect(MODELES[0].id).toBe(MODELE_DEFAUT)
  })
})

describe('cours-modeles — le squelette généré', () => {
  it('« cours complet » pose objectifs → titre → texte → étapes → exercice QCM', () => {
    const content = contenuModele('cours-complet')
    expect(content).toBeDefined()
    const section = content!.sections[0]
    expect(content!.sections).toHaveLength(1)
    expect(section.kind).toBe('lesson')
    expect(blocs(section).map((b) => b.type)).toEqual([
      'objectives',
      'heading',
      'prose',
      'steps',
      'exercise',
    ])
    const heading = blocs(section)[1]
    expect(heading.text).toBe('Le cours')
    const exercice = blocs(section)[4]
    expect(exercice.exerciseType).toBe('multiple-choice')
  })

  it('« fiche méthode » pose objectifs → étapes → exercice', () => {
    const section = contenuModele('fiche-methode')!.sections[0]
    expect(blocs(section).map((b) => b.type)).toEqual(['objectives', 'steps', 'exercise'])
  })

  it('« série d’exercices » pose une consigne et cinq exercices, en partie « exercices »', () => {
    const section = contenuModele('serie-exercices')!.sections[0]
    expect(section.kind).toBe('exercises')
    expect(blocs(section)[0].type).toBe('prose')
    expect(blocs(section).filter((b) => b.type === 'exercise')).toHaveLength(5)
  })

  it('« page blanche » ne pose aucun contenu (comportement d’origine)', () => {
    expect(contenuModele('page-blanche')).toBeUndefined()
  })

  it('n’invente aucun contenu : énoncés d’exercice et paragraphes vides', () => {
    const modeles: ModeleId[] = ['cours-complet', 'fiche-methode', 'serie-exercices']
    for (const id of modeles) {
      for (const section of contenuModele(id)!.sections) {
        for (const b of section.blocks) {
          if (b.type === 'exercise') expect(b.prompt ?? '').toBe('')
          if (b.type === 'prose') expect(b.text ?? '').toBe('')
        }
      }
    }
  })
})

describe('cours-modeles — le français', () => {
  const FRANCAIS: ModeleId[] = ['langue', 'texte', 'ecriture', 'serie-francais']

  it('propose ses propres modèles en français, et les autres matières gardent les leurs', () => {
    expect(modelesDeMatiere('francais').map((m) => m.id)).toEqual([...FRANCAIS, 'page-blanche'])
    expect(modelesDeMatiere('mathematiques')).toBe(MODELES)
    expect(modelesDeMatiere('')).toBe(MODELES)
  })

  it.each([
    ['langue', ['Observer', 'La règle', 'S’entraîner']],
    ['texte', ['Lire le texte', 'Comprendre', 'Analyser', 'Écrire']],
    ['ecriture', ['Observer un modèle', 'La méthode', 'À toi d’écrire']],
  ] as const)('« %s » pose ses parties dans l’ordre', (id, titres) => {
    const { sections } = contenuModele(id)!
    expect(sections.map((s) => s.title)).toEqual(titres)
    expect(sections.at(-1)!.kind).toBe('exercises')
    expect(sections.at(-1)!.blocks.some((b) => b.exerciseType === 'writing')).toBe(true)
  })

  it('n’utilise aucun outil de mathématiques et n’invente aucun contenu', () => {
    for (const id of FRANCAIS) {
      const blocs = contenuModele(id)!.sections.flatMap((s) => s.blocks)
      expect(blocs.some((b) => b.exerciseType === 'numeric' || b.type === 'formula')).toBe(false)
      for (const b of blocs) {
        for (const champ of ['prompt', 'text', 'template', 'source', 'passage', 'solution'])
          expect(b[champ] ?? '').toBe('')
      }
    }
  })
})

describe('cours-modeles — l’histoire-géographie', () => {
  it('propose une leçon d’histoire, une étude de géographie et une série', () => {
    expect(modelesDeMatiere('histoire-geographie').map((m) => m.id)).toEqual([
      'histoire',
      'geographie',
      'serie-histoire-geo',
      'page-blanche',
    ])
  })

  it('part d’une frise et d’une carte en histoire, d’une carte en géographie', () => {
    const debut = (id: ModeleId) => contenuModele(id)!.sections[0].blocks.map((b) => b.type)
    expect(debut('histoire')).toEqual(['objectives', 'timeline', 'map', 'exercise'])
    expect(debut('geographie')).toEqual(['objectives', 'map', 'exercise'])
  })

  it.each([
    [
      'histoire',
      [
        ['Situer', 'lesson', ['objectives', 'timeline', 'map', 'multiple-choice']],
        ['Étudier un document', 'lesson', ['extract', 'multiple-choice', 'callout']],
        ['S’entraîner', 'exercises', ['fill-blank', 'writing']],
      ],
    ],
    [
      'geographie',
      [
        ['Situer', 'lesson', ['objectives', 'map', 'multiple-choice']],
        ['Expliquer', 'lesson', ['prose', 'chart', 'callout', 'multiple-choice']],
        ['S’entraîner', 'exercises', ['fill-blank', 'writing']],
      ],
    ],
    [
      'serie-histoire-geo',
      [
        [
          '',
          'exercises',
          ['prose', 'multiple-choice', 'short-answer', 'numeric', 'fill-blank', 'paper'],
        ],
      ],
    ],
  ] as const)('« %s » pose ses parties et ses blocs dans l’ordre', (id, attendu) => {
    const { sections } = contenuModele(id)!
    expect(
      sections.map((s) => [s.title, s.kind, s.blocks.map((b) => b.exerciseType ?? b.type)])
    ).toEqual(attendu)
  })
})
