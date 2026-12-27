// The sentence workshop (ADR 0066): what happens to a sentence when a group is removed, moved,
// replaced by a pronoun or framed by « C’est… qui ».
//
// A sentence comes from the bank (`sentences.ts`), which says what each group allows. These
// functions put the pieces together and judge the result, so the screen never decides anything.
// The messages do not name the function of a group: finding it is the student's work.
// Pure, no React, no DOM.

import type { SentenceRole } from '../sentence'
import { splitWords } from '../words'

/** The functions a group can have in the workshop, in the order a student is offered them. */
export const WORKSHOP_ROLES = [
  'subject',
  'verb',
  'direct-object',
  'indirect-object',
  'attribute',
  'adverbial',
] as const satisfies readonly SentenceRole[]
export type WorkshopRole = (typeof WORKSHOP_ROLES)[number]

/** Where an adverbial may stand: before the subject, before the verb, right after it, at the end. */
export type Place = 'front' | 'middle' | 'after-verb' | 'end'

/** What the sentence becomes without the group. */
export type Removal =
  /** Still correct, a detail is lost. */
  | 'free'
  /** Still correct, but it says something else. */
  | 'changed'
  /** No longer a sentence. */
  | 'broken'

export type WorkshopGroup = {
  text: string
  role: WorkshopRole
  removal: Removal
  /** Said when the group is removed, in place of the usual sentence. */
  removalNote?: string
  /** Adverbials only. Empty: it cannot leave its place. */
  places?: readonly Place[]
  /**
   * The pronoun that replaces the group. With `verb`, the pronoun joins the verb (« la mange ») and
   * the group leaves its place; without, it stands where the group was (« elle », « de lui »).
   */
  pronoun?: { word: string; verb?: string }
  /** False when « C’est… que » does not suit the group. */
  frame?: boolean
}

export const TRANSFORMS = ['negative', 'question', 'passive', 'number'] as const
export type Transform = (typeof TRANSFORMS)[number]

export type WorkshopSentence = {
  id: string
  level: '6e' | '5e' | '4e'
  groups: readonly WorkshopGroup[]
  /** The complements may swap: « donne à ma voisine le colis ». */
  swap?: boolean
  transforms: Partial<Record<Transform, string>>
  /** Said with a transformation, in place of the usual explanation. */
  notes?: Partial<Record<Transform, string>>
}

/** The sentence on the bench: the order of its groups, those put aside, those replaced. */
export type Bench = {
  order: readonly number[]
  removed: readonly number[]
  replaced: readonly number[]
}

export const startBench = (sentence: WorkshopSentence): Bench => ({
  order: sentence.groups.map((_, i) => i),
  removed: [],
  replaced: [],
})

/**
 * A group that may leave its place. The others keep their order around the verb: the subject, the
 * complements, and a group of place the verb needs (« va à l’atelier »).
 */
const isFree = (group: WorkshopGroup) => group.role === 'adverbial' && group.places?.length !== 0

const PRONOUN = /^(?:je|tu|il|elle|on|nous|vous|ils|elles)$/i

/** A group as it stands on the bench; `null` once its pronoun has joined the verb. */
export function tileText(sentence: WorkshopSentence, bench: Bench, index: number): string | null {
  const group = sentence.groups[index]
  if (group.role === 'verb') {
    const joined = bench.replaced
      .map((i) => sentence.groups[i].pronoun?.verb)
      .find((verb) => verb !== undefined)
    return joined ?? group.text
  }
  if (!bench.replaced.includes(index) || !group.pronoun) return group.text
  return group.pronoun.verb ? null : group.pronoun.word
}

/** The groups still in the sentence, in order. */
export function visibleTiles(sentence: WorkshopSentence, bench: Bench): number[] {
  return bench.order.filter(
    (i) => !bench.removed.includes(i) && tileText(sentence, bench, i) !== null
  )
}

function placeOf(sentence: WorkshopSentence, tiles: readonly number[], at: number): Place {
  const { groups } = sentence
  const before = tiles.slice(0, at)
  const after = tiles.slice(at + 1)
  const isVerb = (i: number) => groups[i].role === 'verb'
  if (!before.some((i) => !isFree(groups[i]))) return 'front'
  // Without a verb there is nothing to stand before: no comma.
  if (after.some(isVerb)) return 'middle'
  return before.some(isVerb) && after.some((i) => !isFree(groups[i])) ? 'after-verb' : 'end'
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const finish = (text: string) => `${capitalise(text.trim())}.`

/** Writes the groups as a sentence: spaces, commas around what comes before the verb, full stop. */
export function writeSentence(sentence: WorkshopSentence, bench: Bench): string {
  const tiles = visibleTiles(sentence, bench)
  let text = ''
  tiles.forEach((i, at) => {
    const word = tileText(sentence, bench, i)!
    if (!isFree(sentence.groups[i])) {
      text += `${text === '' ? '' : ' '}${word}`
      return
    }
    const place = placeOf(sentence, tiles, at)
    const last = at === tiles.length - 1
    if (place === 'front') text += `${text === '' ? '' : ' '}${word}${last ? '' : ','}`
    else if (place === 'middle') {
      text += `${text.endsWith(',') ? '' : ','} ${word}${last ? '' : ','}`
    } else text += ` ${word}`
  })
  return finish(text)
}

export type Verdict = {
  status: Removal
  /** The sentence as it now reads. */
  text: string
  /** What is wrong, or what the change shows. */
  messages: string[]
}

const quote = (text: string) => `« ${text} »`

const REMOVED_MESSAGE: Record<WorkshopRole, (text: string, verb: string) => string> = {
  subject: () => 'La phrase ne tient plus : on ne sait plus qui fait l’action.',
  verb: () => 'La phrase ne tient plus : elle a perdu son centre.',
  attribute: (_, verb) => `Il manque quelque chose : ${quote(verb)} attend la suite.`,
  'direct-object': (_, verb) => `Il manque quelque chose : ${quote(verb)} attend la suite.`,
  'indirect-object': (_, verb) => `Il manque quelque chose : ${quote(verb)} attend la suite.`,
  adverbial: (_, verb) => `Il manque quelque chose : ${quote(verb)} attend la suite.`,
}

function removalMessage(sentence: WorkshopSentence, index: number): string {
  const group = sentence.groups[index]
  if (group.removalNote) return group.removalNote
  if (group.removal === 'free') {
    return `Sans ${quote(group.text)}, la phrase reste correcte. On perd seulement une précision.`
  }
  if (group.removal === 'changed') {
    return `Sans ${quote(group.text)}, la phrase se dit encore, mais elle n’a plus tout à fait le même sens.`
  }
  const verb = sentence.groups.find((g) => g.role === 'verb')!.text
  return REMOVED_MESSAGE[group.role](group.text, verb)
}

/** The groups that are not where French puts them. */
function misplaced(sentence: WorkshopSentence, bench: Bench): string[] {
  const tiles = visibleTiles(sentence, bench)
  const { groups } = sentence
  const messages: string[] = []

  const core = tiles.filter((i) => !isFree(groups[i]))
  const verbAt = core.findIndex((i) => groups[i].role === 'verb')
  const inOrder = core.every((i, at) => {
    if (at === 0) return true
    const swapped = sentence.swap && verbAt >= 0 && at - 1 > verbAt
    // A complement before the verb is caught by the comparison with the verb itself.
    return i > core[at - 1] || (swapped && groups[i].role !== 'subject')
  })
  if (!inOrder) {
    messages.push(
      'On ne dit pas la phrase dans cet ordre : un des groupes ne peut pas quitter sa place.'
    )
  }

  if (!inOrder) return messages
  tiles.forEach((i, at) => {
    const group = groups[i]
    if (!isFree(group)) return
    const place = placeOf(sentence, tiles, at)
    const subject = tiles.find((t) => groups[t].role === 'subject')
    // « Il, chaque matin, allume »: nothing comes between a subject pronoun and its verb.
    const afterPronoun =
      place === 'middle' &&
      subject !== undefined &&
      PRONOUN.test(tileText(sentence, bench, subject) ?? '')
    if (!group.places?.includes(place) || afterPronoun) {
      messages.push(`Ici, ${quote(group.text)} sonne mal. Essaie au début ou à la fin.`)
    }
  })
  return messages
}

/** Reads the bench: is it still a sentence, and what does it show? */
export function judge(sentence: WorkshopSentence, bench: Bench): Verdict {
  const text = writeSentence(sentence, bench)
  const removed = bench.removed.map((i) => sentence.groups[i])
  const wrong = [
    ...bench.removed
      .filter((i) => sentence.groups[i].removal === 'broken')
      .map((i) => removalMessage(sentence, i)),
    ...misplaced(sentence, bench),
  ]
  if (wrong.length > 0) return { status: 'broken', text, messages: [...new Set(wrong)] }
  const kept = bench.removed.map((i) => removalMessage(sentence, i))
  if (removed.some((g) => g.removal === 'changed'))
    return { status: 'changed', text, messages: kept }
  return { status: 'free', text, messages: kept }
}

/** Moves a group to a rank among those in sight. The same bench comes back when nothing moves. */
export function moveTile(
  sentence: WorkshopSentence,
  bench: Bench,
  index: number,
  to: number
): Bench {
  const tiles = visibleTiles(sentence, bench)
  const from = tiles.indexOf(index)
  if (from < 0) return bench
  const target = Math.max(0, Math.min(tiles.length - 1, to))
  if (target === from) return bench
  const moved = tiles.filter((i) => i !== index)
  moved.splice(target, 0, index)
  // The groups out of sight keep their rank in the whole order, so putting one back is a return.
  const slots = bench.order.map((i) => (tiles.includes(i) ? null : i))
  let next = 0
  return { ...bench, order: slots.map((i) => i ?? moved[next++]) }
}

/**
 * What a move shows of a group: that it moves, that it cannot, or nothing. Moving the subject past
 * « ce matin » proves nothing about the subject, and a clumsy place proves nothing about a group
 * that has better ones.
 */
export function observeMove(
  sentence: WorkshopSentence,
  before: Bench,
  after: Bench,
  index: number
): 'moves' | 'stays' | null {
  const { groups } = sentence
  if (isFree(groups[index])) return misplaced(sentence, after).length === 0 ? 'moves' : null
  const core = (bench: Bench) =>
    visibleTiles(sentence, bench)
      .filter((i) => !isFree(groups[i]))
      .join()
  // Coming back into order, or swapping two complements, is not a refusal.
  if (core(before) === core(after) || misplaced(sentence, after).length === 0) return null
  return misplaced(sentence, before).length === 0 ? 'stays' : null
}

export const removeTile = (bench: Bench, index: number): Bench => ({
  ...bench,
  removed: [...bench.removed, index],
})

export const restoreTile = (bench: Bench, index: number): Bench => ({
  ...bench,
  removed: bench.removed.filter((i) => i !== index),
  replaced: bench.replaced.filter((i) => i !== index),
})

/** Replaces a group by its pronoun. Two pronouns never join the verb at once: the last one stays. */
export function replaceTile(sentence: WorkshopSentence, bench: Bench, index: number): Bench {
  const pronoun = sentence.groups[index].pronoun
  if (!pronoun || bench.replaced.includes(index)) return bench
  const others = pronoun.verb
    ? bench.replaced.filter((i) => !sentence.groups[i].pronoun?.verb)
    : bench.replaced
  return { ...bench, replaced: [...others, index] }
}

export type FrameResult = { text: string; word: 'qui' | 'que' }

/** « C’est… qui » or « C’est… que » around a group of the sentence as it was given. */
export function frameGroup(sentence: WorkshopSentence, index: number): FrameResult | null {
  const { groups } = sentence
  const group = groups[index]
  if (group.role === 'verb' || group.role === 'attribute' || group.frame === false) return null
  const bare = group.role === 'subject' || group.role === 'direct-object'
  const plural = bare && /^(?:les|des|ces|mes|tes|ses|nos|vos|leurs)\s/i.test(group.text)
  // What keeps its place first: an adverbial that stood at the front goes to the end.
  const rest = groups
    .map((g, i) => ({ ...g, i }))
    .filter(({ i }) => i !== index)
    .sort((a, b) => Number(isFree(a)) - Number(isFree(b)))
    .map((g) => g.text)
    .join(' ')
  const word = group.role === 'subject' ? 'qui' : 'que'
  const link =
    word === 'que' && /^[aeiouyàâéèêëîïôöûüœh]/i.test(rest) ? `qu’${rest}` : `${word} ${rest}`
  return { text: `${plural ? 'Ce sont' : 'C’est'} ${group.text} ${link}.`, word }
}

/** The words of `result` that are not in `source`: what a transformation added or changed. */
export function changedWords(source: string, result: string): { text: string; changed: boolean }[] {
  const left = new Map<string, number>()
  for (const { text, word } of splitWords(source)) {
    if (word !== undefined) {
      const key = text.toLowerCase()
      left.set(key, (left.get(key) ?? 0) + 1)
    }
  }
  return splitWords(result).map(({ text, word }) => {
    if (word === undefined) return { text, changed: false }
    const key = text.toLowerCase()
    const count = left.get(key) ?? 0
    if (count > 0) left.set(key, count - 1)
    return { text, changed: count === 0 }
  })
}

export const plainText = (sentence: WorkshopSentence): string =>
  writeSentence(sentence, startBench(sentence))

const TRANSFORM_MESSAGE: Record<Transform, string> = {
  negative: '« ne… pas » entoure le verbe conjugué.',
  question: 'Un pronom vient se placer après le verbe conjugué, avec un trait d’union.',
  passive:
    'Deux groupes échangent leur place. Le verbe se dit avec « être » et son participe passé s’accorde avec le nouveau sujet.',
  number: 'Le sujet change de nombre. Regarde tous les mots qui changent avec lui.',
}

/** Why a sentence has no passive: in words that do not give the functions away. */
const NO_PASSIVE =
  'Cette phrase n’a pas de voix passive : aucun groupe, après le verbe, ne peut devenir le sujet.'

export function transformSentence(
  sentence: WorkshopSentence,
  transform: Transform
): { text: string | null; message: string } {
  const text = sentence.transforms[transform] ?? null
  return {
    text,
    message: sentence.notes?.[transform] ?? (text ? TRANSFORM_MESSAGE[transform] : NO_PASSIVE),
  }
}

/** Which test to try, when a group is not named right. Never the answer. */
export function namingHint(group: WorkshopGroup): string {
  switch (group.role) {
    case 'subject':
      return 'Encadre ce groupe : est-ce « C’est… qui » ou « C’est… que » ?'
    case 'verb':
      return 'Mets la phrase à la forme négative : qu’est-ce que « ne… pas » entoure ?'
    case 'direct-object':
    case 'indirect-object':
      return 'Remplace ce groupe par un pronom, puis regarde s’il commence par une préposition.'
    case 'attribute':
      return 'Remplace le verbe par « être » : ce groupe dit-il comment est le sujet ?'
    case 'adverbial':
      return group.removal === 'free'
        ? 'Essaie de supprimer ce groupe, puis de le déplacer.'
        : 'Pose la question : où ? quand ? comment ? pourquoi ?'
  }
}
