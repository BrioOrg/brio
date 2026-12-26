import { describe, expect, it } from 'vitest'

import { checkPickWords, splitWords, wordsOf } from '../words'

describe('wordsOf', () => {
  it.each([
    ['L’homme entra.', ['L’', 'homme', 'entra']],
    ["Qu'il vienne aujourd'hui !", ["Qu'", 'il', 'vienne', "aujourd'hui"]],
    ['« Oui, dit-elle. Viendra-t-il ? »', ['Oui', 'dit', 'elle', 'Viendra', 'il']],
    ['Un arc-en-ciel, un rendez-vous.', ['Un', 'arc-en-ciel', 'un', 'rendez-vous']],
    ['Où êtes-vous né en 1711 ?', ['Où', 'êtes', 'vous', 'né', 'en', '1711']],
  ])('splits %s', (text, words) => expect(wordsOf(text)).toEqual(words))

  it('loses no character', () => {
    const text = '« L’a-t-il vue ? » demanda-t-on ; peut-être.'
    expect(
      splitWords(text)
        .map((t) => t.text)
        .join('')
    ).toBe(text)
  })
})

describe('checkPickWords', () => {
  it('needs a passage and words that exist in it', () => {
    expect(checkPickWords({ passage: 'Il court.', expected: [1] })).toEqual([])
    expect(checkPickWords({ passage: ' ', expected: [0] })[0].path).toBe('passage')
    expect(checkPickWords({ passage: 'Il court.', expected: [] })[0].path).toBe('expected')
    expect(checkPickWords({ passage: 'Il court.', expected: [2] })[0].path).toBe('expected')
  })
})
