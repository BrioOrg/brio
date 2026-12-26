// The course block `sentence` (ADR 0061): a sentence whose groups of words are named.
//
// The groups are bracketed in the text, « [Les enfants] [mangent] une pomme. », and named in the
// same order by `groups`. So nothing here depends on how a text is split into words, and the server
// reads the block without splitting any.
//
// Rules shared by check-content and the teacher editor, with French messages for the author.

import { splitWords } from './words'

/** What a group is in the sentence (its function), or what a word is (its class). */
export const SENTENCE_ROLES = {
  subject: 'sujet',
  verb: 'verbe',
  'direct-object': 'COD',
  'indirect-object': 'COI',
  attribute: 'attribut du sujet',
  adverbial: 'complément circonstanciel',
  noun: 'nom',
  determiner: 'déterminant',
  adjective: 'adjectif',
  pronoun: 'pronom',
  adverb: 'adverbe',
  preposition: 'préposition',
  conjunction: 'conjonction',
} as const

export type SentenceRole = keyof typeof SENTENCE_ROLES

/** Group `group` agrees with group `with`; both count from 1, in reading order. */
export type SentenceAgreement = { group: number; with: number }

export type SentenceSpec = {
  text: string
  groups: readonly SentenceRole[]
  agreements?: readonly SentenceAgreement[]
  caption?: string
}

/** A piece of the sentence; `group` counts from 1 and is absent on the words left unnamed. */
export type SentencePart = { text: string; group?: number }

/** Splits a bracketed sentence, or returns null when a bracket is empty, nested or left open. */
export function parseSentence(text: string): SentencePart[] | null {
  const parts: SentencePart[] = []
  let group = 0
  for (const m of text.matchAll(/\[([^[\]]*)\]|[^[\]]+|[[\]]/g)) {
    if (m[1] !== undefined) {
      if (m[1].trim() === '') return null
      parts.push({ text: m[1], group: ++group })
    } else if (m[0] === '[' || m[0] === ']') return null
    else parts.push({ text: m[0] })
  }
  return parts
}

/** The sentence as a student reads it, without its brackets. */
export function plainSentence(text: string): string {
  return text.replace(/[[\]]/g, '')
}

export type SentenceIssue = { path: 'text' | 'groups' | 'agreements'; message: string }

export function checkSentence(block: {
  text?: unknown
  groups?: unknown
  agreements?: unknown
  [key: string]: unknown
}): SentenceIssue[] {
  const text = typeof block.text === 'string' ? block.text : ''
  if (plainSentence(text).trim() === '') {
    return [{ path: 'text', message: 'Écris la phrase à analyser.' }]
  }
  const parts = parseSentence(text)
  if (!parts) {
    return [{ path: 'text', message: 'Un crochet de la phrase est vide ou mal fermé.' }]
  }
  const count = parts.filter((p) => p.group !== undefined).length
  const groups = Array.isArray(block.groups) ? (block.groups as unknown[]) : []
  if (count === 0) {
    return [{ path: 'groups', message: 'Touche les mots d’un groupe, puis dis ce qu’il est.' }]
  }
  if (
    groups.length !== count ||
    groups.some((g) => typeof g !== 'string' || !Object.hasOwn(SENTENCE_ROLES, g))
  ) {
    return [{ path: 'groups', message: 'Chaque groupe de la phrase doit avoir un nom.' }]
  }
  const agreements = (
    Array.isArray(block.agreements) ? block.agreements : []
  ) as Partial<SentenceAgreement>[]
  const exists = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= count
  if (agreements.some((a) => !exists(a?.group) || !exists(a?.with) || a.group === a.with)) {
    return [{ path: 'agreements', message: 'Un accord doit relier deux groupes de la phrase.' }]
  }
  return []
}

/** A group while it is edited: its first and last words, by rank, and its name. */
export type SentenceSpan = { from: number; to: number; role: SentenceRole }

/** Brackets the groups of a plain sentence. The spans must be sorted and must not overlap. */
export function bracketSentence(plain: string, spans: readonly SentenceSpan[]): string {
  const opens = new Set(spans.map((s) => s.from))
  const closes = new Set(spans.map((s) => s.to))
  return splitWords(plain)
    .map(({ text, word }) =>
      word === undefined
        ? text
        : (opens.has(word) ? '[' : '') + text + (closes.has(word) ? ']' : '')
    )
    .join('')
}

/** The inverse of `bracketSentence`: the words each group covers. */
export function sentenceSpans(text: string, groups: readonly SentenceRole[]): SentenceSpan[] {
  const parts = parseSentence(text) ?? []
  // The ranks are those of the whole sentence, whatever the pieces would give on their own.
  const words: { start: number; end: number }[] = []
  let at = 0
  for (const token of splitWords(plainSentence(text))) {
    if (token.word !== undefined) words.push({ start: at, end: at + token.text.length })
    at += token.text.length
  }
  const spans: SentenceSpan[] = []
  let start = 0
  for (const part of parts) {
    const end = start + part.text.length
    const role = part.group === undefined ? undefined : groups[part.group - 1]
    const from = words.findIndex((w) => w.end > start)
    const to = words.findLastIndex((w) => w.start < end)
    if (role && from >= 0 && to >= from) spans.push({ from, to, role })
    start = end
  }
  return spans
}
