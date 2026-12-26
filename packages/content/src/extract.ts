// The course block `extract` (ADR 0059): a passage of a literary or documentary text.
//
// What is numbered is the paragraph, the verse or the reply, never a printed line: a line moves
// with the width of the screen, so « ligne 12 » would be wrong on a phone.
//
// Rules shared by check-content and the teacher editor, with French messages written for the
// author, as for the calculator block.

import { parseRichText } from './rich-text'

export type ExtractLayout = 'prose' | 'verse' | 'theatre'

export type ExtractPassage = {
  text: string
  /** Theatre: who speaks. Absent on a stage direction. */
  speaker?: string
  /** Verse: a new stanza starts here. */
  stanza?: boolean
}

export type GlossaryEntry = { term: string; definition: string }

export type ExtractSpec = {
  layout: ExtractLayout
  title?: string
  author: string
  work: string
  date?: string
  /** Edition or translator the text was copied from. */
  edition?: string
  passages: readonly ExtractPassage[]
  glossary?: readonly GlossaryEntry[]
}

/** An exercise's link to the picture it is about (ADR 0065). */
export type PictureLink = { image: string }

/** An exercise's link to the text it is about: the whole extract, or some of its passages. */
export type ExtractLink = { extract: string; from?: number; to?: number }

export type ExtractIssue = { path: string; message: string }

const isWord = (c: string | undefined) => c !== undefined && /[\p{L}\p{N}]/u.test(c)

/** Splits plain text on the glossary's terms, whole words only, ignoring case. */
export function markGlossary(
  text: string,
  glossary: readonly GlossaryEntry[]
): { text: string; entry?: GlossaryEntry }[] {
  // Longest first, so that « pomme de terre » wins over « pomme ».
  const entries = glossary
    .filter((g) => g.term.trim() !== '')
    .sort((a, b) => b.term.length - a.term.length)
  const lower = text.toLowerCase()
  const parts: { text: string; entry?: GlossaryEntry }[] = []
  let start = 0
  let i = 0
  while (i < text.length) {
    const entry = isWord(text[i - 1])
      ? undefined
      : entries.find((g) => {
          const term = g.term.trim().toLowerCase()
          return lower.startsWith(term, i) && !isWord(text[i + term.length])
        })
    if (!entry) {
      i++
      continue
    }
    if (i > start) parts.push({ text: text.slice(start, i) })
    const end = i + entry.term.trim().length
    parts.push({ text: text.slice(i, end), entry })
    start = i = end
  }
  if (start < text.length) parts.push({ text: text.slice(start) })
  return parts
}

const filled = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

export function checkExtract(block: {
  passages?: unknown
  glossary?: unknown
  [key: string]: unknown
}): ExtractIssue[] {
  const issues: ExtractIssue[] = []
  if (!filled(block.author)) {
    issues.push({ path: 'author', message: 'Indique l’auteur du texte (ou « Anonyme »).' })
  }
  if (!filled(block.work)) {
    issues.push({ path: 'work', message: 'Indique l’œuvre d’où vient le texte.' })
  }
  const passages = (
    Array.isArray(block.passages) ? block.passages : []
  ) as Partial<ExtractPassage>[]
  if (passages.length === 0) issues.push({ path: 'passages', message: 'Colle le texte à étudier.' })
  passages.forEach((p, i) => {
    if (!filled(p?.text)) {
      issues.push({ path: `passages[${i}].text`, message: `Le passage ${i + 1} est vide.` })
    }
  })
  const glossary = (Array.isArray(block.glossary) ? block.glossary : []) as Partial<GlossaryEntry>[]
  const seen = new Set<string>()
  glossary.forEach((g, i) => {
    if (!filled(g?.term)) {
      issues.push({ path: `glossary[${i}].term`, message: `Écris le mot ${i + 1} du lexique.` })
      return
    }
    const term = g.term.trim()
    if (seen.has(term.toLowerCase())) {
      issues.push({ path: `glossary[${i}].term`, message: `« ${term} » est expliqué deux fois.` })
    }
    seen.add(term.toLowerCase())
    if (!filled(g.definition)) {
      issues.push({ path: `glossary[${i}].definition`, message: `Explique le mot « ${term} ».` })
    }
    const entry = { term, definition: '' }
    // Same reading as the renderer: a word inside bold or italic text is not marked.
    const found = passages.some((p) =>
      parseRichText(p?.text ?? '').some(
        (t) => t.kind === 'text' && markGlossary(t.value, [entry]).some((m) => m.entry)
      )
    )
    if (!found) {
      issues.push({ path: `glossary[${i}].term`, message: `« ${term} » n’est pas dans le texte.` })
    }
  })
  return issues
}

/**
 * Checks one exercise's link against the extracts (block id → passages) and the pictures of the same
 * document.
 */
export function checkExtractLink(
  link: unknown,
  extracts: ReadonlyMap<string, number>,
  pictures: ReadonlySet<string> = new Set()
): ExtractIssue | null {
  if (link === undefined || link === null) return null
  const { image } = link as Partial<PictureLink>
  if (image !== undefined) {
    return pictures.has(image)
      ? null
      : { path: 'about', message: 'L’image liée à cette question n’existe plus.' }
  }
  const { extract, from, to } = link as Partial<ExtractLink>
  const count = extracts.get(extract ?? '')
  if (count === undefined) {
    return {
      path: 'about',
      message: 'Le texte lié à cette question n’existe plus : choisis-en un.',
    }
  }
  const first = from ?? 1
  const last = to ?? (from === undefined ? count : from)
  if (first < 1 || last < first || last > count) {
    return { path: 'about', message: `Les passages liés doivent être compris entre 1 et ${count}.` }
  }
  return null
}

/** The passages a link covers, both ends included. */
export function linkedRange(link: ExtractLink, count: number): { from: number; to: number } {
  return { from: link.from ?? 1, to: link.to ?? link.from ?? count }
}

/**
 * The passages of a pasted text. Prose: a paragraph per block of text. Verse: one per line, a
 * blank line opens a stanza. Theatre: one reply per line, « SCAPIN : … » naming the speaker.
 */
export function parseExtract(layout: ExtractLayout, source: string): ExtractPassage[] {
  const text = source.replace(/\r\n?/g, '\n')
  if (layout === 'prose') {
    return text
      .split(/\n\s*\n/)
      .map((p) => ({ text: p.replace(/\s*\n\s*/g, ' ').trim() }))
      .filter((p) => p.text !== '')
  }
  const passages: ExtractPassage[] = []
  let gap = false
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (line === '') {
      gap = passages.length > 0
      continue
    }
    if (layout === 'verse') {
      passages.push(gap ? { text: line, stanza: true } : { text: line })
    } else {
      // Capitals only: « Il dit : non » is not a speaker.
      const m = /^([\p{Lu}][\p{Lu}\s.'’-]*?)\s*:\s*(.+)$/u.exec(line)
      passages.push(m ? { speaker: m[1].trim(), text: m[2] } : { text: line })
    }
    gap = false
  }
  return passages
}

/** The inverse of `parseExtract`, to edit an existing block as plain text. */
export function formatExtract(layout: ExtractLayout, passages: readonly ExtractPassage[]): string {
  if (layout === 'prose') return passages.map((p) => p.text).join('\n\n')
  return passages
    .map((p) => (p.stanza ? '\n' : '') + (p.speaker ? `${p.speaker} : ` : '') + p.text)
    .join('\n')
}
