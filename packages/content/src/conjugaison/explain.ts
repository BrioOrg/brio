// What the conjugation machine says about a form (ADR 0066): how the tense is built, why the
// spelling moves, what two columns share. Every sentence is computed or tied to a rule, never
// guessed. In French: it is read by students, in the words of the chapters.

import { radicalsIn, TENSES, type TenseId, type VerbForm } from './conjugate'
import type { Verb } from './verbs'

const RECIPES: Partial<Record<TenseId, string>> = {
  present: 'Radical + marque de personne. Le présent n’a pas de marque de temps.',
  imparfait:
    'Radical de « nous » au présent + ai ou i + marque de personne. Seul « être » fait autrement : j’étais.',
  'passe-simple': 'Radical + une voyelle qui marque le temps (a, i, u ou in) + marque de personne.',
  futur: 'Radical + er ou r, la marque du futur + ai, as, a, ons, ez, ont.',
  'conditionnel-present':
    'Radical et marque du futur (er ou r) + terminaisons de l’imparfait : ais, ais, ait, ions, iez, aient.',
  'subjonctif-present':
    'Radical de « ils » au présent + e, es, e, ent. Avec « nous » et « vous », on retrouve la forme de l’imparfait.',
  'imperatif-present': 'Comme le présent, mais sans sujet, et à trois personnes seulement.',
}

/** The verbs whose subjunctive does not come from « ils » in the present. */
const OWN_SUBJUNCTIVE = /^(?:être|avoir|aller|(?:re|dé|satis)?faire|pouvoir|savoir|vouloir|valoir)$/

/** How the tense is built for this verb. */
export function recipe(verb: Verb, tense: TenseId, passive = false): string {
  const { label, ...definition } = TENSES[tense]
  const auxiliary = 'auxiliary' in definition ? definition.auxiliary : undefined
  if (passive) {
    return `« être » au ${label} + participe passé. Le participe passé s’accorde avec le sujet.`
  }
  if (auxiliary) {
    const simple = TENSES[auxiliary].label
    const at = /^[aeiou]/.test(simple) ? `à l’${simple}` : `au ${simple}`
    const agreement =
      verb.auxiliary === 'être'
        ? 'Avec « être », le participe passé s’accorde avec le sujet.'
        : 'Avec « avoir », le participe passé ne s’accorde jamais avec le sujet.'
    return `« ${verb.auxiliary} » ${at} + participe passé. ${agreement}`
  }
  if (verb.impersonal && (tense === 'imparfait' || tense === 'subjonctif-present')) {
    return `« ${verb.infinitive} » n’a qu’une forme à ce temps : elle se retient.`
  }
  if (tense === 'subjonctif-present' && OWN_SUBJUNCTIVE.test(verb.infinitive)) {
    return `« ${verb.infinitive} » a un radical à part au subjonctif : il se retient.`
  }
  if (tense === 'imperatif-present' && /^(?:être|avoir|savoir|vouloir)$/.test(verb.infinitive)) {
    return `L’impératif de « ${verb.infinitive} » ressemble à son subjonctif, sans sujet.`
  }
  return RECIPES[tense] ?? ''
}

/** What is particular to the verb, whatever the tense; empty when nothing is. */
export function verbNotes(verb: Verb): string[] {
  const notes: string[] = []
  const { infinitive } = verb
  if (verb.group === 1) {
    const base = infinitive.slice(0, -2)
    if (/g$/.test(base)) notes.push('Le g garde un e devant a et o, pour garder le même son.')
    else if (/c$/.test(base)) notes.push('Le c prend une cédille devant a et o : ç.')
    else if (/ay$/.test(base))
      notes.push('Devant un e muet, le y peut devenir i : les deux écritures sont justes.')
    else if (/[ou]y$/.test(base)) notes.push('Devant un e muet, le y devient i.')
    if (verb.doubles)
      notes.push(`La consonne double devant un e muet : ${base} → ${base}${base.at(-1)}.`)
    else if (/é[^aeiouyéèê]+u?$/.test(base)) notes.push('Devant une syllabe muette, é devient è.')
    else if (/[^é]e[bcdfghjklmnpqrstvz]$/.test(base))
      notes.push('Devant une syllabe muette, e devient è.')
    if (/envoyer$/.test(infinitive)) notes.push('Au futur, le radical change : enverr-.')
  }
  if (verb.bothAuxiliaries) {
    notes.push(
      `Avec un COD, « ${infinitive} » prend « avoir ». La machine montre son emploi sans COD, avec « être ».`
    )
  }
  if (verb.impersonal) notes.push('Ce verbe ne se conjugue qu’avec « il ».')
  return notes
}

const listed = (items: readonly string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} et ${items.at(-1)}`

/** « 3 radicaux dans ce tableau : vien, ven et vienn. » */
export function radicalsNote(forms: readonly VerbForm[]): string | null {
  const radicals = radicalsIn(forms)
  if (radicals.length < 2) return null
  return `${radicals.length} radicaux à ce temps : ${listed(radicals)}.`
}

const textOf = (form: VerbForm, kinds: readonly string[]) =>
  form.words
    .flat()
    .filter((p) => kinds.includes(p.kind))
    .map((p) => p.text)
    .join('')

/** What two columns have in common, checked on every person they share. */
export function compareForms(left: readonly VerbForm[], right: readonly VerbForm[]): string[] {
  const pairs = left.flatMap((l) => {
    const r = right.find((f) => f.person === l.person)
    return r ? [[l, r] as const] : []
  })
  if (pairs.length < 2) return []
  const same = (kinds: readonly string[]) =>
    pairs.every(([l, r]) => {
      const a = textOf(l, kinds)
      return a !== '' && a === textOf(r, kinds)
    })
  const remarks: string[] = []
  const whole = pairs.some((pair) => pair.some((f) => textOf(f, ['whole']) !== ''))
  if (pairs.every(([l, r]) => l.text === r.text)) return ['Les formes sont toutes les mêmes.']
  if (same(['radical'])) remarks.push('Le radical est le même à toutes les personnes.')
  if (same(['tense', 'person'])) remarks.push('Les terminaisons sont les mêmes.')
  else if (same(['person'])) {
    remarks.push(
      same(['radical'])
        ? 'Les marques de personne aussi : seule la marque de temps change.'
        : 'Les marques de personne sont les mêmes.'
    )
  }
  if (same(['auxiliary'])) remarks.push('L’auxiliaire est le même.')
  if (same(['participle']))
    remarks.push('Le participe passé est le même : seul l’auxiliaire change.')
  if (remarks.length === 0 && whole) {
    remarks.push('Certaines formes ne se découpent pas : elles se retiennent.')
  }
  return remarks
}
