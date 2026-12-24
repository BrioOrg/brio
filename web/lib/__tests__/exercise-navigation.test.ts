import { describe, expect, it } from 'vitest'
import { exerciseReturnHref } from '../exercise-navigation'
import type { WrittenExercise } from '../exercices-rediges'

const brio: WrittenExercise = {
  id: 'exercise',
  titre: 'Périmètre',
  version: 1,
  enonce: 'Question',
  cloture: false,
  niveau: '5e',
  matiere: 'mathematiques',
  slug: 'developper-reduire',
}
const teacher: WrittenExercise = { ...brio, coursId: 'course-1' }

describe('exercise return navigation', () => {
  it('preserves a source-specific subject and level selection', () => {
    const tab = '/5e/mathematiques/developper-reduire?onglet=exercices'
    expect(exerciseReturnHref(brio, tab)).toBe(tab)
    const classHref = '/ma-classe/exercices?classe=classe-5eB&matiere=mathematiques'
    expect(exerciseReturnHref(teacher, classHref)).toBe(classHref)
  })
  it('returns to the chapter in S’entraîner, or to the teacher course, by default', () => {
    expect(exerciseReturnHref(brio, undefined)).toBe(
      '/entrainement/5e/mathematiques/developper-reduire'
    )
    expect(exerciseReturnHref(teacher, undefined)).toBe('/cours/course-1?onglet=exercices')
  })
  it.each([
    '//example.com/entrainement/5e/mathematiques/developper-reduire',
    'https://example.com',
    '/\\example.com',
    '/prof',
    '/cours/another-course?onglet=exercices',
    '/ma-classe/exercices?matiere=mathematiques',
    '/entrainement/5e/mathematiques/autre-chapitre',
    '/entrainement/5e/mathematiques/developper-reduire?redirect=https://example.com',
    '/entrainement/5e/mathematiques/developper-reduire#bad',
    '/5e/mathematiques/developper-reduire?onglet=exercices&onglet=cours',
    '/5e/mathematiques/developper-reduire?onglet=%0Aexercices',
    ['/entrainement/5e/mathematiques/developper-reduire', '/prof'],
  ])('rejects unsafe, cross-source or ambiguous context %s', (candidate) => {
    expect(exerciseReturnHref(brio, candidate)).toBe(
      '/entrainement/5e/mathematiques/developper-reduire'
    )
  })
})
