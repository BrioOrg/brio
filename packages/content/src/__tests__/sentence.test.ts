import { describe, expect, it } from 'vitest'

import {
  bracketSentence,
  checkSentence,
  parseSentence,
  plainSentence,
  sentenceSpans,
  type SentenceSpan,
} from '../sentence'

describe('parseSentence', () => {
  it('numbers the bracketed groups and keeps the rest', () => {
    expect(parseSentence('[Les enfants] [mangent] une pomme.')).toEqual([
      { text: 'Les enfants', group: 1 },
      { text: ' ' },
      { text: 'mangent', group: 2 },
      { text: ' une pomme.' },
    ])
    expect(plainSentence('[Les enfants] [mangent].')).toBe('Les enfants mangent.')
  })

  it.each(['[Il court.', 'Il] court.', '[] court.', '[ ] court.', '[Il [court]].'])(
    'refuses « %s »',
    (text) => expect(parseSentence(text)).toBeNull()
  )
})

describe('checkSentence', () => {
  const paths = (block: object) => checkSentence(block).map((i) => i.path)
  const ok = { text: '[Il] [court].', groups: ['subject', 'verb'] }

  it('accepts a sentence with its groups and its agreements', () => {
    expect(checkSentence(ok)).toEqual([])
    expect(checkSentence({ ...ok, agreements: [{ group: 2, with: 1 }] })).toEqual([])
  })

  it.each([
    ['no sentence', {}, 'text'],
    ['an empty sentence', { ...ok, text: ' ' }, 'text'],
    ['an open bracket', { ...ok, text: '[Il court' }, 'text'],
    ['no group', { text: 'Il court.', groups: [] }, 'groups'],
    ['a group without a name', { ...ok, groups: ['subject'] }, 'groups'],
    ['a name too many', { ...ok, groups: ['subject', 'verb', 'noun'] }, 'groups'],
    ['an unknown name', { ...ok, groups: ['subject', 'toString'] }, 'groups'],
    ['an agreement with itself', { ...ok, agreements: [{ group: 1, with: 1 }] }, 'agreements'],
    ['an agreement with group 0', { ...ok, agreements: [{ group: 1, with: 0 }] }, 'agreements'],
    ['an agreement out of range', { ...ok, agreements: [{ group: 3, with: 1 }] }, 'agreements'],
  ])('refuses %s', (_, block, path) => expect(paths(block)).toEqual([path]))
})

describe('spans', () => {
  it.each<[string, SentenceSpan[]]>([
    [
      '[Les enfants] [mangent] une pomme.',
      [
        { from: 0, to: 1, role: 'subject' },
        { from: 2, to: 2, role: 'verb' },
      ],
    ],
    [
      '[L’eau] de la [rivière] monte-t-[elle] ?',
      [
        { from: 0, to: 1, role: 'subject' },
        { from: 4, to: 4, role: 'verb' },
        { from: 6, to: 6, role: 'noun' },
      ],
    ],
  ])('reads « %s » and writes it back', (text, spans) => {
    const roles = spans.map((s) => s.role)
    expect(sentenceSpans(text, roles)).toEqual(spans)
    expect(bracketSentence(plainSentence(text), spans)).toBe(text)
  })

  it('keeps the punctuation out of a rewritten group', () => {
    const spans = sentenceSpans('Il est [content.]', ['attribute'])
    expect(bracketSentence('Il est content.', spans)).toBe('Il est [content].')
  })
})
