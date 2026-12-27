// The course block `atelier-phrases` (ADR 0066): the workshop, opened on a sentence of the bank.

import { findSentence } from './sentences'

export type WorkshopSpec = { sentence: string; consigne?: string }
export type WorkshopIssue = { path: 'sentence'; message: string }

export function checkWorkshop(block: {
  sentence?: unknown
  [key: string]: unknown
}): WorkshopIssue[] {
  return findSentence(block.sentence)
    ? []
    : [{ path: 'sentence', message: 'Choisis une phrase de l’atelier.' }]
}
