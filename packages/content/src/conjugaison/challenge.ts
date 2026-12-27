// The challenge of the conjugation machine (ADR 0066): one piece of a form is hidden, the student
// types it. Randomness is injected, as in the probability simulator (ADR 0053).

import { conjugate, hasTense, personsOf, type TenseId, type VerbForm } from './conjugate'
import type { Verb } from './verbs'

export type HiddenPart = 'radical' | 'ending' | 'whole' | 'auxiliary' | 'participle'

export type Challenge = {
  form: VerbForm
  hidden: HiddenPart
  /** What stays visible on each side of the gap. */
  before: string
  after: string
  answer: string
  /** Whether the subject is feminine: « nous » does not tell. */
  feminine: boolean
}

const pick = <T>(items: readonly T[], rng: () => number): T =>
  items[Math.min(items.length - 1, Math.floor(rng() * items.length))]

/** The parts of a form that can be hidden: never an empty one. */
export function hideable(form: VerbForm): HiddenPart[] {
  if (form.words.length > 1) return ['auxiliary', 'participle']
  const [pieces] = form.words
  if (pieces[0].kind === 'whole') return ['whole']
  const ending = pieces.slice(1).some((p) => p.text !== '')
  // « va ! » has no ending: hiding it would ask for nothing.
  return ending ? ['radical', 'ending'] : ['whole']
}

export function hide(form: VerbForm, hidden: HiddenPart, feminine = false): Challenge {
  const texts = form.words.map((w) => w.map((p) => p.text).join(''))
  const make = (before: string, answer: string, after: string): Challenge => ({
    form,
    hidden,
    before,
    answer,
    after,
    feminine,
  })
  switch (hidden) {
    case 'whole':
      return make('', form.text, '')
    case 'auxiliary':
      return make('', texts.slice(0, -1).join(' '), ` ${texts.at(-1)}`)
    case 'participle':
      return make(`${texts.slice(0, -1).join(' ')} `, texts.at(-1)!, '')
    default: {
      const radical = form.words[0][0].text
      const ending = form.text.slice(radical.length)
      return hidden === 'radical' ? make('', radical, ending) : make(radical, ending, '')
    }
  }
}

/** A new question on a verb; null when the verb has none of these tenses. */
export function makeChallenge(
  verb: Verb,
  tenses: readonly TenseId[],
  rng: () => number,
  previous?: Challenge
): Challenge | null {
  const possible = tenses.filter((t) => hasTense(verb, t))
  if (possible.length === 0) return null
  const all = possible.flatMap((tense) =>
    personsOf(verb, tense).flatMap((person) => {
      const feminine = !verb.impersonal && rng() < 0.5
      const form = conjugate(verb, tense, person, { feminine })
      return form ? hideable(form).map((hidden) => hide(form, hidden, feminine)) : []
    })
  )
  // Never the same question twice in a row, unless it is the only one.
  const fresh = all.filter(
    (c) => c.form.text !== previous?.form.text || c.hidden !== previous.hidden
  )
  return pick(fresh.length > 0 ? fresh : all, rng)
}

const clean = (text: string) =>
  text.trim().toLowerCase().normalize('NFC').replace(/['’]/g, '’').replace(/\s+/g, ' ')

/**
 * Accents count, capitals do not (ADR 0062). The student may type the missing piece or the whole
 * form, with or without its pronoun.
 */
export function checkChallenge(challenge: Challenge, typed: string): boolean {
  const given = clean(typed)
  if (given === '') return false
  const { form, before, after } = challenge
  const accepted = [form.text, ...form.variants].map(clean)
  return [clean(before + given + after), given].some(
    (attempt) =>
      accepted.includes(attempt) || accepted.some((a) => clean(form.pronoun + a) === attempt)
  )
}
