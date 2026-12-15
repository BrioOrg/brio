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
    const href = '/explorer/exercices?matiere=mathematiques&niveau=5e'
    expect(exerciseReturnHref(brio, href)).toBe(href)
    const classHref = '/ma-classe/exercices?classe=classe-5eB&matiere=mathematiques'
    expect(exerciseReturnHref(teacher, classHref)).toBe(classHref)
  })
  it('returns to the associated course exercise tab by default', () => {
    expect(exerciseReturnHref(brio, undefined)).toBe(
      '/5e/mathematiques/developper-reduire?onglet=exercices'
    )
    expect(exerciseReturnHref(teacher, undefined)).toBe('/cours/course-1?onglet=exercices')
  })
  it.each([
    '//example.com/explorer/exercices',
    'https://example.com',
    '/\\example.com',
    '/prof',
    '/cours/another-course?onglet=exercices',
    '/ma-classe/exercices?matiere=mathematiques',
    '/explorer/exercices?matiere=maths&matiere=francais',
    '/explorer/exercices?redirect=https://example.com',
    '/explorer/exercices#bad',
    '/explorer/exercices?matiere=%0Amaths',
    ['/explorer/exercices', '/prof'],
  ])('rejects unsafe, cross-source or ambiguous context %s', (candidate) => {
    expect(exerciseReturnHref(brio, candidate)).toBe(
      '/5e/mathematiques/developper-reduire?onglet=exercices'
    )
  })
})
