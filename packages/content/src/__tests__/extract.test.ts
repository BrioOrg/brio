import { describe, expect, it } from 'vitest'

import {
  checkExtract,
  checkExtractLink,
  formatExtract,
  markGlossary,
  parseExtract,
} from '../extract'

const block = {
  author: 'Anonyme',
  work: 'Œuvre',
  passages: [{ text: 'Il vit une bête, puis des bêtes.' }],
}

describe('parseExtract', () => {
  it('keeps a prose paragraph whole, whatever its line breaks', () => {
    expect(parseExtract('prose', 'Un\ndeux\n\n\nTrois')).toEqual([
      { text: 'Un deux' },
      { text: 'Trois' },
    ])
  })
  it('opens a stanza after a blank line', () => {
    expect(parseExtract('verse', '\nA\nB\n\nC')).toEqual([
      { text: 'A' },
      { text: 'B' },
      { text: 'C', stanza: true },
    ])
  })
  it('reads a speaker in capitals only', () => {
    expect(parseExtract('theatre', 'SCAPIN : Non.\nIl dit : oui.')).toEqual([
      { speaker: 'SCAPIN', text: 'Non.' },
      { text: 'Il dit : oui.' },
    ])
  })
  it.each([
    ['prose', 'Un\n\nDeux'],
    ['verse', 'A\nB\n\nC'],
    ['theatre', 'SCAPIN : Non.\nIl sort.'],
  ] as const)('round-trips %s', (layout, text) => {
    expect(formatExtract(layout, parseExtract(layout, text))).toBe(text)
  })
})

describe('markGlossary', () => {
  it('marks whole words only, ignoring case, accents counting', () => {
    const entry = { term: 'bête', definition: 'animal' }
    const marked = markGlossary('Bête, bêtes, bete', [entry]).filter((p) => p.entry)
    expect(marked.map((p) => p.text)).toEqual(['Bête'])
  })
})

describe('checkExtract', () => {
  it('accepts a sourced text', () => {
    expect(checkExtract(block)).toEqual([])
  })
  it('reports a missing source and a word that is not in the text', () => {
    const issues = checkExtract({
      ...block,
      author: ' ',
      glossary: [{ term: 'lion', definition: 'félin' }],
    })
    expect(issues.map((i) => i.path)).toEqual(['author', 'glossary[0].term'])
  })
})

describe('checkExtractLink', () => {
  const extracts = new Map([['t', 3]])
  it.each([
    undefined,
    { extract: 't' },
    { extract: 't', from: 3 },
    { extract: 't', from: 1, to: 3 },
  ])('accepts %j', (link) => expect(checkExtractLink(link, extracts)).toBeNull())
  it('finds a linked picture', () => {
    expect(checkExtractLink({ image: 'i' }, extracts, new Set(['i']))).toBeNull()
    expect(checkExtractLink({ image: 't' }, extracts, new Set(['i']))).not.toBeNull()
  })
  it.each([{ extract: 'x' }, { extract: 't', from: 4 }, { extract: 't', from: 3, to: 2 }])(
    'refuses %j',
    (link) => expect(checkExtractLink(link, extracts)).not.toBeNull()
  )
})
