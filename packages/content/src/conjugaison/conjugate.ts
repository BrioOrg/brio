// The conjugation machine (ADR 0066): a verb form as the pieces it is built from.
//
// Everything a student sees comes from here: the pieces (radical, tense mark, person mark), the
// auxiliary and the participle, the spellings accepted. Pure, no React, no DOM.

import { findVerb, type PastSeries, type RawForm, type Verb } from './verbs'

export const TENSES = {
  present: { label: 'présent', mood: 'indicatif' },
  imparfait: { label: 'imparfait', mood: 'indicatif' },
  'passe-simple': { label: 'passé simple', mood: 'indicatif' },
  futur: { label: 'futur simple', mood: 'indicatif' },
  'passe-compose': { label: 'passé composé', mood: 'indicatif', auxiliary: 'present' },
  'plus-que-parfait': { label: 'plus-que-parfait', mood: 'indicatif', auxiliary: 'imparfait' },
  'passe-anterieur': { label: 'passé antérieur', mood: 'indicatif', auxiliary: 'passe-simple' },
  'futur-anterieur': { label: 'futur antérieur', mood: 'indicatif', auxiliary: 'futur' },
  'conditionnel-present': { label: 'conditionnel présent', mood: 'conditionnel' },
  'conditionnel-passe': {
    label: 'conditionnel passé',
    mood: 'conditionnel',
    auxiliary: 'conditionnel-present',
  },
  'subjonctif-present': { label: 'subjonctif présent', mood: 'subjonctif' },
  'subjonctif-passe': {
    label: 'subjonctif passé',
    mood: 'subjonctif',
    auxiliary: 'subjonctif-present',
  },
  'imperatif-present': { label: 'impératif présent', mood: 'impératif' },
} as const satisfies Record<string, { label: string; mood: string; auxiliary?: string }>

export type TenseId = keyof typeof TENSES
export type Mood = (typeof TENSES)[TenseId]['mood']
export const TENSE_IDS = Object.keys(TENSES) as TenseId[]

/** 0 je, 1 tu, 2 il or elle, 3 nous, 4 vous, 5 ils or elles. */
export type Person = 0 | 1 | 2 | 3 | 4 | 5
export const PERSONS: readonly Person[] = [0, 1, 2, 3, 4, 5]

export type PieceKind =
  /** What carries the meaning. */
  | 'radical'
  /** What tells the tense; empty in the present. */
  | 'tense'
  /** What tells the person. */
  | 'person'
  /** A form that does not come apart: « sommes ». */
  | 'whole'
  /** A conjugated « avoir » or « être », or the « été » of the passive. */
  | 'auxiliary'
  | 'participle'
  /** The e, s or es of a participle that agrees. */
  | 'agreement'

export type Piece = { kind: PieceKind; text: string }

export type VerbForm = {
  verb: string
  tense: TenseId
  person: Person
  /** « je », « j’ », « que nous »… with its space; empty in the imperative. */
  pronoun: string
  /** One list per written word: « a », « été », « mangé+e ». */
  words: Piece[][]
  /** The form without its pronoun. */
  text: string
  /** Other correct spellings of `text`: « paye », « connaît ». */
  variants: string[]
}

export type FormOptions = { feminine?: boolean; passive?: boolean }

const piece = (kind: PieceKind, text: string): Piece => ({ kind, text })
const join = (pieces: readonly Piece[]) => pieces.map((p) => p.text).join('')

const IMPERFECT_PERSON = ['s', 's', 't', 'ons', 'ez', 'ent'] as const
const imperfectMark = (p: Person) => (p === 3 || p === 4 ? 'i' : 'ai')
const FUTURE_PERSON = ['ai', 'as', 'a', 'ons', 'ez', 'ont'] as const
const PRESENT_ER = ['e', 'es', 'e', 'ons', 'ez', 'ent'] as const

const PAST: Record<PastSeries, { marks: readonly string[]; persons: readonly string[] }> = {
  a: { marks: ['a', 'a', 'a', 'â', 'â', 'è'], persons: ['i', 's', '', 'mes', 'tes', 'rent'] },
  i: { marks: ['i', 'i', 'i', 'î', 'î', 'i'], persons: ['s', 's', 't', 'mes', 'tes', 'rent'] },
  // haïr: the diaeresis leaves no room for a circumflex.
  ï: { marks: ['ï', 'ï', 'ï', 'ï', 'ï', 'ï'], persons: ['s', 's', 't', 'mes', 'tes', 'rent'] },
  u: { marks: ['u', 'u', 'u', 'û', 'û', 'u'], persons: ['s', 's', 't', 'mes', 'tes', 'rent'] },
  in: {
    marks: ['in', 'in', 'in', 'în', 'în', 'in'],
    persons: ['s', 's', 't', 'mes', 'tes', 'rent'],
  },
}

/** The radical before a or o: « nous mangeons », « il lança ». */
function soft(radical: string) {
  return radical.replace(/g$/, 'ge').replace(/c$/, 'ç')
}

/** é or e, then the consonants before the ending: « préfér », « célébr », « lev ». */
const ACUTE = /é([bcdfghjklmnpqrstvxz]+u?)$/
const MUTE_E = /e([bcdfghjklmnpqrstvz])$/

/** The radical of a verb in -er before a silent e: « je lève », « je préfère », « je nettoie ». */
function beforeSilentE(radical: string, doubles: boolean) {
  if (doubles) return radical + radical.at(-1)
  if (/[aou]y$/.test(radical)) return radical.slice(0, -1) + 'i'
  return radical.replace(ACUTE, 'è$1').replace(MUTE_E, 'è$1')
}

/** `radical+ending` as pieces. */
function split(raw: RawForm): Piece[] {
  const at = raw.indexOf('+')
  if (at < 0) return [piece('whole', raw)]
  return [
    piece('radical', raw.slice(0, at)),
    piece('tense', ''),
    piece('person', raw.slice(at + 1)),
  ]
}

const build = (radical: string, tenses: readonly string[], person: string): Piece[] => [
  piece('radical', radical),
  ...tenses.map((t) => piece('tense', t)),
  piece('person', person),
]

type Radicals = {
  present: readonly RawForm[]
  imperfect: (p: Person) => string
  /** Radical and mark of the future: « grimp », « er ». */
  future: readonly [string, string]
  past: (p: Person) => string
  series: PastSeries
  subjunctive: readonly RawForm[]
  imperative: readonly RawForm[] | null
}

const subjunctiveOf = (strong: string, weak: string): RawForm[] =>
  PRESENT_ER.map((e, p) => `${p === 3 || p === 4 ? weak : strong}+${e}`)

function radicalsOf(verb: Verb): Radicals {
  const irregular = verb.irregular
  if (irregular) {
    const [radical, mark] = irregular.future.split('|')
    const [past, series] = irregular.past.split('|')
    const s = irregular.subjunctive
    return {
      present: irregular.present,
      imperfect: () => irregular.imperfect,
      future: [radical, mark],
      past: () => past,
      series: series as PastSeries,
      subjunctive: s.length === 6 ? s : subjunctiveOf(s[0], s[1]),
      imperative: irregular.imperative,
    }
  }
  if (verb.group === 2) {
    const short = verb.infinitive.slice(0, -1)
    const long = `${short}ss`
    const present = [
      ...['s', 's', 't'].map((e) => `${short}+${e}`),
      ...['ons', 'ez', 'ent'].map((e) => `${long}+${e}`),
    ]
    return {
      present,
      imperfect: () => long,
      future: [short, 'r'],
      past: () => short.slice(0, -1),
      series: 'i',
      subjunctive: subjunctiveOf(long, long),
      imperative: [present[1], present[3], present[4]],
    }
  }
  const base = verb.infinitive.slice(0, -2)
  const strong = beforeSilentE(base, verb.doubles)
  const present = PRESENT_ER.map((e, p) => `${p === 3 ? soft(base) : p === 4 ? base : strong}+${e}`)
  return {
    present,
    imperfect: (p) => (p === 3 || p === 4 ? base : soft(base)),
    future: /envoyer$/.test(verb.infinitive)
      ? [verb.infinitive.replace(/oyer$/, 'er'), 'r']
      : [strong, 'er'],
    past: (p) => (p === 5 ? base : soft(base)),
    series: 'a',
    subjunctive: subjunctiveOf(strong, base),
    imperative: [present[0], present[3], present[4]],
  }
}

function simplePieces(verb: Verb, tense: TenseId, person: Person): Piece[] {
  const r = radicalsOf(verb)
  switch (tense) {
    case 'imparfait':
      return build(r.imperfect(person), [imperfectMark(person)], IMPERFECT_PERSON[person])
    case 'futur':
      return build(r.future[0], [r.future[1]], FUTURE_PERSON[person])
    case 'conditionnel-present':
      return build(r.future[0], [r.future[1], imperfectMark(person)], IMPERFECT_PERSON[person])
    case 'passe-simple': {
      const { marks, persons } = PAST[r.series]
      return build(r.past(person), [marks[person]], persons[person])
    }
    case 'subjonctif-present': {
      const [radical, tenseMark, mark] = split(r.subjunctive[person])
      // « que nous ayons », « que nous soyons »: the only two without the i of the imparfait. The
      // other radicals in y write both letters: « que nous voyions ».
      const hasI = (person === 3 || person === 4) && !/^(?:a|so)y$/.test(radical.text)
      return [radical, hasI ? piece('tense', 'i') : tenseMark, mark]
    }
    case 'imperatif-present':
      return split((r.imperative ?? [])[[1, 3, 4].indexOf(person)])
    default:
      // falloir and pleuvoir give their only form.
      return split(r.present[r.present.length === 1 ? 0 : person])
  }
}

/** The participle and its agreement: « mangé », « mangé+e+s ». */
function participlePieces(verb: Verb, agree: { feminine: boolean; plural: boolean } | null) {
  const base = verb.participle ?? verb.infinitive.replace(/er$/, 'é').replace(/ir$/, 'i')
  const e = agree?.feminine ? 'e' : ''
  const s = agree?.plural && !/[sx]$/.test(base + e) ? 's' : ''
  return e + s === ''
    ? [piece('participle', base)]
    : [piece('participle', base), piece('agreement', e + s)]
}

/** The persons a verb has in a tense: none, one, three or six. */
export function personsOf(verb: Verb, tense: TenseId): readonly Person[] {
  if (tense === 'imperatif-present') {
    return verb.impersonal || (verb.irregular && !verb.irregular.imperative) ? [] : [1, 3, 4]
  }
  return verb.impersonal ? [2] : PERSONS
}

/** Whether the machine conjugates the verb in this tense and this voice. */
export function hasTense(verb: Verb, tense: TenseId, passive = false): boolean {
  if (passive && (!verb.passive || tense === 'imperatif-present')) return false
  return personsOf(verb, tense).length > 0
}

/** The spellings of a simple form that are as correct as the one shown. */
function simpleVariants(verb: Verb, tense: TenseId, pieces: readonly Piece[]): string[] {
  const text = join(pieces)
  const found: string[] = []
  // je paie, je paye
  if (/ayer$/.test(verb.infinitive)) {
    const stem = verb.infinitive.slice(0, -3)
    if (text.startsWith(`${stem}ie`)) found.push(text.replace(`${stem}ie`, `${stem}ye`))
  }
  // je cèderai (1990), je céderai
  if (tense === 'futur' || tense === 'conditionnel-present') {
    const base = verb.infinitive.slice(0, -2)
    if (verb.group === 1 && ACUTE.test(base)) found.push(text.replace(pieces[0].text, base))
  }
  // il connait (1990), il connaît
  if (verb.irregular?.circumflex) {
    const third = tense === 'present' && /ait$/.test(text)
    if (third || tense === 'futur' || tense === 'conditionnel-present') {
      const hat = text.replace(/ait(?=r|$)/, 'aît')
      if (hat !== text) found.push(hat)
    }
  }
  if (verb.infinitive === 'vouloir' && tense === 'imperatif-present') {
    found.push({ veuille: 'veux', veuillons: 'voulons', veuillez: 'voulez' }[text] ?? text)
  }
  return traditional(verb, [text, ...found]).slice(1)
}

/** Adds the traditional spelling of a radical: « bruler », « brûler ». */
function traditional(verb: Verb, texts: string[]): string[] {
  if (!verb.traditional) return texts
  const [now, before] = verb.traditional
  return texts.concat(texts.map((t) => t.replace(now, before)))
}

const SUBJECTS = ['je', 'tu', 'il', 'nous', 'vous', 'ils'] as const

/** « je », « j’ », « elle », « qu’il »: the pronoun, elided before the word it meets. */
export function pronounOf(
  person: Person,
  next: string,
  options: { feminine?: boolean; subjunctive?: boolean; aspiratedH?: boolean } = {}
): string {
  const vowel = options.aspiratedH ? /^[aeiouyàâéèêëîïôöûüœ]/i : /^[aeiouyàâéèêëîïôöûüœh]/i
  let subject: string = SUBJECTS[person]
  if (options.feminine) subject = subject.replace('il', 'elle')
  const written = person === 0 && vowel.test(next) ? 'j’' : `${subject} `
  if (!options.subjunctive) return written
  return (/^[ie]/.test(subject) ? 'qu’' : 'que ') + written
}

const AVOIR = findVerb('avoir')!
const ETRE = findVerb('être')!

/** Conjugates one form, or returns null when the verb does not have it. */
export function conjugate(
  verb: Verb,
  tense: TenseId,
  person: Person,
  { feminine = false, passive = false }: FormOptions = {}
): VerbForm | null {
  if (!hasTense(verb, tense, passive) || !personsOf(verb, tense).includes(person)) return null

  const definition: { mood: Mood; auxiliary?: TenseId } = TENSES[tense]
  // An impersonal « il » stands for nobody: it is never « elle ».
  const isFeminine = feminine && !verb.impersonal
  const agreement = { feminine: isFeminine, plural: person >= 3 }
  let words: Piece[][]
  let variants: string[]

  if (!definition.auxiliary && !passive) {
    const pieces = simplePieces(verb, tense, person)
    words = [pieces]
    variants = simpleVariants(verb, tense, pieces)
  } else {
    // The conjugated auxiliary, « été » in a compound passive, then the participle.
    const helper = passive
      ? definition.auxiliary
        ? AVOIR
        : ETRE
      : verb.auxiliary === 'être'
        ? ETRE
        : AVOIR
    const head = join(simplePieces(helper, definition.auxiliary ?? tense, person))
    const before = passive && definition.auxiliary ? [head, 'été'] : [head]
    const agrees = passive || verb.auxiliary === 'être'
    const participle = participlePieces(verb, agrees ? agreement : null)
    words = [...before.map((text) => [piece('auxiliary', text)]), participle]
    variants = traditional(verb, [join(participle)])
      .slice(1)
      .map((p) => [...before, p].join(' '))
  }

  const text = words.map(join).join(' ')
  return {
    verb: verb.infinitive,
    tense,
    person,
    pronoun:
      definition.mood === 'impératif'
        ? ''
        : pronounOf(person, text, {
            feminine: isFeminine,
            subjunctive: definition.mood === 'subjonctif',
            aspiratedH: verb.aspiratedH && words.length === 1,
          }),
    words,
    text,
    variants: [...new Set(variants)].filter((v) => v !== text),
  }
}

/** Every form of a tense, in the order of the persons. */
export function conjugateTense(verb: Verb, tense: TenseId, options: FormOptions = {}): VerbForm[] {
  return personsOf(verb, tense).flatMap((p) => conjugate(verb, tense, p, options) ?? [])
}

/** The different radicals of a tense, in order: « vien », « ven », « vienn ». */
export function radicalsIn(forms: readonly VerbForm[]): string[] {
  return [
    ...new Set(
      forms.flatMap((f) =>
        f.words
          .flat()
          .filter((p) => p.kind === 'radical')
          .map((p) => p.text)
      )
    ),
  ]
}
