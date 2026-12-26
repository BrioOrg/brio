import { describe, expect, it } from 'vitest'

import { checkRewrite, checkTypedBlank, typedWords } from '../typed'

const paths = (issues: { path: string }[]) => issues.map((i) => i.path)

describe('checkTypedBlank', () => {
  it.each([
    [
      'one answer per blank',
      { template: 'La {} est {}.', expected: [['clé', 'clef'], ['là']] },
      [],
    ],
    ['no blank', { template: 'La clé.', expected: [] }, ['template']],
    ['nothing yet', {}, ['template']],
    ['a missing answer', { template: '{} et {}', expected: [['a']] }, ['expected']],
    ['an answer too many', { template: '{}', expected: [['a'], ['b']] }, ['expected']],
    [
      'empty answers',
      { template: '{} et {}', expected: [[], ['b', ' ']] },
      ['expected[0]', 'expected[1]'],
    ],
    ['a bare string', { template: '{}', expected: ['a'] }, ['expected[0]']],
  ])('%s', (_, block, attendu) => expect(paths(checkTypedBlank(block))).toEqual(attendu))
})

describe('checkRewrite', () => {
  it.each([
    ['a transformed sentence', { source: 'Il dort.', expected: ['Ils dorment.'] }, []],
    ['no sentence', { source: ' ', expected: ['Ils dorment.'] }, ['source']],
    ['no answer', { source: 'Il dort.', expected: [] }, ['expected']],
    ['an empty answer', { source: 'Il dort.', expected: ['Ils dorment.', ''] }, ['expected']],
    ['the same sentence', { source: 'Il dort.', expected: ['Il dort. '] }, ['expected']],
  ])('%s', (_, block, attendu) => expect(paths(checkRewrite(block))).toEqual(attendu))
})

it('counts words on spaces, a lone punctuation mark included', () => {
  expect(typedWords('  Viens-tu  ce soir\u00a0? ')).toEqual(['Viens-tu', 'ce', 'soir', '?'])
})
