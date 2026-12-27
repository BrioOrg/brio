import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
// @ts-expect-error — a plain Node script, without type declarations
import { blind, chapterProblems, coverage } from '../../../../scripts/content-coverage.mjs'

const script = fileURLToPath(new URL('../../../../scripts/content-coverage.mjs', import.meta.url))
const run = (...args: string[]) => spawnSync('node', [script, ...args], { encoding: 'utf8' })

const CODE = 'c4.geo.thales.calculer'
const codes = new Map([[CODE, { niveaux: ['3e'] }]])

function qcm(id: string, right: number, extra = {}) {
  return {
    id,
    type: 'exercise',
    exerciseType: 'multiple-choice',
    prompt: 'Quelle égalité ?',
    competencies: [CODE],
    explanation: 'Parce que.',
    choices: [0, 1, 2].map((i) => ({ id: `c${i}`, text: `Choix ${i}`, correct: i === right })),
    ...extra,
  }
}
const chapter = (blocks: object[], level = '3e') => ({ id: 'test', level, sections: [{ blocks }] })
const problems = (blocks: object[], level?: string): string[] =>
  chapterProblems(chapter(blocks, level), codes)

describe('chapterProblems', () => {
  it('should accept graded exercises whose right answers move around', () => {
    expect(problems([qcm('a', 0), qcm('b', 1), qcm('c', 2), qcm('d', 1)])).toEqual([])
  })

  it('should report the right answer always at the same place', () => {
    expect(problems([qcm('a', 0), qcm('b', 0), qcm('c', 0), qcm('d', 1)])).toEqual([
      'la bonne réponse est en position 1 dans 3 QCM sur 4',
    ])
  })

  it('should report ungraded types and a chapter nobody can finish', () => {
    const ordering = { id: 'o', type: 'exercise', exerciseType: 'ordering', prompt: 'Ordonne.' }
    expect(problems([qcm('a', 0), ordering])).toEqual([
      'o : type « ordering » jamais corrigé',
      "impossible à terminer : 50 % d'exercices corrigés, il en faut 80 %",
    ])
  })

  it('should report a code of another level and a missing explanation', () => {
    expect(problems([qcm('a', 0, { explanation: undefined })], '4e')).toEqual([
      "a : pas d'explication",
      `a : ${CODE} n'est pas un code de 4e`,
    ])
  })
})

describe('coverage', () => {
  it('should count graded exercises only', () => {
    const paper = { id: 'p', type: 'exercise', exerciseType: 'paper', competencies: [CODE] }
    expect(coverage([chapter([qcm('a', 0), paper])], [CODE]).get(CODE).count).toBe(1)
  })
})

describe('blind', () => {
  it('should keep the question and drop every answer field', () => {
    const served = blind(qcm('a', 0, { answer: 6, expected: ['x'], solution: 's', rubric: ['r'] }))
    expect(Object.keys(served).sort()).toEqual([
      'choices',
      'exerciseType',
      'id',
      'multiple',
      'prompt',
    ])
    expect(served.choices).toEqual(['Choix 0', 'Choix 1', 'Choix 2'])
  })

  it('should keep the sentence to rewrite: without it the exercise cannot be solved', () => {
    const served = blind({
      id: 'r',
      exerciseType: 'rewrite',
      prompt: 'Mets au pluriel.',
      source: 'Le chat dort.',
      expected: ['Les chats dorment.'],
    })
    expect(served.source).toBe('Le chat dort.')
    expect(served).not.toHaveProperty('expected')
  })
})

describe('command line', () => {
  it('should summarise every level', () => {
    const { status, stdout } = run()
    expect(status).toBe(0)
    for (const level of ['6e', '5e', '4e', '3e']) expect(stdout).toContain(`${level} : `)
  })

  it('should reject an unknown level or chapter', () => {
    expect(run('2nde').status).toBe(2)
    expect(run('--chapitre', 'inconnu').status).toBe(2)
  })
})
