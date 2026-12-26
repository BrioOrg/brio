// The words of a passage a student can pick (exercise type `pick-words`, ADR 0060).
//
// An exercise stores its answers as word numbers, so the way a text is split is part of the
// content format: changing it here would silently change the answers of existing exercises.

export type PassageToken = { text: string; /** Rank among the words, from 0. */ word?: number }

const WORD = /aujourd['’]hui|\p{L}*\p{L}['’](?=\p{L})|[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/giu
/** « dit-elle », « a-t-il », « donne-moi »: the verb is a word of its own. */
const CLITIC =
  /^(.+?)(-(?:t-)?)(je|tu|il|elle|on|nous|vous|ils|elles|ce|le|la|les|lui|leur|moi|toi|y|en)$/iu

export function splitWords(passage: string): PassageToken[] {
  const tokens: PassageToken[] = []
  let word = 0
  let end = 0
  const push = (text: string) => tokens.push({ text, word: word++ })
  for (const m of passage.matchAll(WORD)) {
    if (m.index > end) tokens.push({ text: passage.slice(end, m.index) })
    const clitic = /^rendez-vous$/i.test(m[0]) ? null : CLITIC.exec(m[0])
    if (clitic) {
      push(clitic[1])
      tokens.push({ text: clitic[2] })
      push(clitic[3])
    } else push(m[0])
    end = m.index + m[0].length
  }
  if (end < passage.length) tokens.push({ text: passage.slice(end) })
  return tokens
}

/** The words of a passage, in order: `words[n]` is the word an answer calls `n`. */
export function wordsOf(passage: string): string[] {
  return splitWords(passage)
    .filter((t) => t.word !== undefined)
    .map((t) => t.text)
}

export type PickWordsIssue = { path: 'passage' | 'expected'; message: string }

export function checkPickWords(block: {
  passage?: unknown
  expected?: unknown
  [key: string]: unknown
}): PickWordsIssue[] {
  const count = typeof block.passage === 'string' ? wordsOf(block.passage).length : 0
  if (count === 0) return [{ path: 'passage', message: 'Écris la phrase ou le texte à observer.' }]
  const expected = Array.isArray(block.expected) ? (block.expected as unknown[]) : []
  if (expected.length === 0) {
    return [{ path: 'expected', message: 'Touche au moins un mot à trouver.' }]
  }
  if (expected.some((n) => !Number.isInteger(n) || (n as number) < 0 || (n as number) >= count)) {
    return [{ path: 'expected', message: 'Un mot à trouver n’existe plus dans le texte.' }]
  }
  return []
}
