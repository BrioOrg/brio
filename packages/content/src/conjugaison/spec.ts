// The course block `conjugaison` (ADR 0066): the machine, opened on a verb and a tense.
// Rules shared by check-content and the teacher editor, with French messages for the author.

import { hasTense, TENSES, type TenseId } from './conjugate'
import { findVerb } from './verbs'

export type ConjugationSpec = {
  verb: string
  tense: TenseId
  /** A second tense of the same verb, shown beside the first. */
  compare?: TenseId
  consigne?: string
}

export type ConjugationIssue = { path: 'verb' | 'tense' | 'compare'; message: string }

export const isTense = (value: unknown): value is TenseId =>
  typeof value === 'string' && Object.hasOwn(TENSES, value)

export function checkConjugation(block: {
  verb?: unknown
  tense?: unknown
  compare?: unknown
  [key: string]: unknown
}): ConjugationIssue[] {
  const name = typeof block.verb === 'string' ? block.verb.trim() : ''
  if (name === '') return [{ path: 'verb', message: 'Écris le verbe à l’infinitif.' }]
  const verb = findVerb(name)
  if (!verb) return [{ path: 'verb', message: `La machine ne connait pas le verbe « ${name} ».` }]
  const issues: ConjugationIssue[] = []
  const check = (path: 'tense' | 'compare', tense: unknown) => {
    if (!isTense(tense)) issues.push({ path, message: 'Choisis un temps.' })
    else if (!hasTense(verb, tense)) {
      issues.push({
        path,
        message: `« ${verb.infinitive} » ne se conjugue pas à ce temps : ${TENSES[tense].label}.`,
      })
    }
  }
  check('tense', block.tense)
  if (block.compare !== undefined) {
    if (block.compare === block.tense) {
      issues.push({ path: 'compare', message: 'Choisis deux temps différents.' })
    } else check('compare', block.compare)
  }
  return issues
}
