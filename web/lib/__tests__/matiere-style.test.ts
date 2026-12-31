import { describe, expect, it } from 'vitest'
import { matieresDesSources, styleMatiere, subjectCharacter, subjectOfPath } from '../matiere-style'

describe('subject identity', () => {
  it('uses the same color and icon for every item in one subject', () => {
    expect(styleMatiere('mathematiques').tint).not.toBe(styleMatiere('francais').tint)
    expect(styleMatiere('mathematiques').icon).not.toBe(styleMatiere('francais').icon)
  })

  it('gives each subject its character, and the book to the others', () => {
    expect(subjectCharacter('mathematiques')).toBe('calc')
    expect(subjectCharacter('francais')).toBe('plume')
    expect(subjectCharacter('histoire-geographie')).toBe('globe')
    expect(subjectCharacter('anglais')).toBe('book')
    expect(subjectCharacter()).toBe('book')
  })

  it('reads the subject of a catalogue chapter, never of a teacher course', () => {
    expect(subjectOfPath('/6e/francais/monstres')).toBe('francais')
    expect(subjectOfPath('/cours/1234')).toBeUndefined()
    expect(subjectOfPath('/6e/francais/monstres/imprimer')).toBeUndefined()
    expect(subjectOfPath('/prof/6e/francais/monstres')).toBeUndefined()
  })

  it('resolves both kinds of source without guessing from a title', () => {
    const sources = matieresDesSources(
      [
        {
          niveauCode: '5e',
          niveauLibelle: 'Cinquième',
          matieres: [
            {
              matiereCode: 'mathematiques',
              matiereLibelle: 'Mathématiques',
              chapitres: [
                { slug: 'fractions', titre: 'Fractions', dureeEstimeeMinutes: 10, ordre: 1 },
              ],
            },
          ],
        },
      ],
      [
        {
          id: 'c1',
          titre: 'Français dans le titre ne change pas la matière',
          niveauCode: '5e',
          matiereCode: 'mathematiques',
          enseignant: null,
          publieAt: '2026-10-01T10:00:00Z',
          classeIds: ['classe'],
        },
      ]
    )
    expect(sources['chapitre:fractions']).toEqual(sources['cours:c1'])
    expect(sources['cours:inconnu']).toBeUndefined()
    expect(styleMatiere().label).toBe('Matière non précisée')
  })
})
