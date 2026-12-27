import { describe, expect, it } from 'vitest'

import {
  checkChallenge,
  checkConjugation,
  compareForms,
  conjugate,
  conjugateTense,
  findVerb,
  hasTense,
  hide,
  hideable,
  makeChallenge,
  PERSONS,
  radicalsIn,
  radicalsNote,
  recipe,
  suggestVerbs,
  TENSE_IDS,
  verbNotes,
  VERBS,
  type TenseId,
} from '../../index'

const verb = (name: string) => {
  const found = findVerb(name)
  if (!found) throw new Error(`unknown verb ${name}`)
  return found
}
/** The forms of a tense, without pronouns. */
const forms = (name: string, tense: TenseId, options = {}) =>
  conjugateTense(verb(name), tense, options)
    .map((f) => f.text)
    .join(' ')
/** « grimp|i|ons »: the pieces of one form. */
const pieces = (name: string, tense: TenseId, person: (typeof PERSONS)[number], options = {}) =>
  conjugate(verb(name), tense, person, options)!
    .words.map((w) => w.map((p) => p.text).join('|'))
    .join(' ')
const spoken = (name: string, tense: TenseId, person: (typeof PERSONS)[number], options = {}) => {
  const f = conjugate(verb(name), tense, person, options)!
  return f.pronoun + f.text
}

describe('the verb list', () => {
  it('names each verb once', () => {
    const names = VERBS.map((v) => v.infinitive)
    expect(new Set(names).size).toBe(names.length)
  })

  it('finds a verb whatever its accents or its spelling, and refuses the others', () => {
    expect(findVerb(' Connaître ')?.infinitive).toBe('connaitre')
    expect(findVerb('etre')?.infinitive).toBe('être')
    expect(findVerb('blablater')).toBeUndefined()
    // Pronominal verbs are not covered: « laver » would be a wrong answer.
    expect(findVerb('se laver')).toBeUndefined()
    expect(findVerb('')).toBeUndefined()
  })

  it('suggests the verbs that start like what is typed', () => {
    expect(suggestVerbs('ven').map((v) => v.infinitive)).toEqual(['vendre', 'venir'])
    expect(suggestVerbs('')).toEqual([])
  })
})

describe('simple tenses', () => {
  it.each<[string, TenseId, string]>([
    ['chanter', 'present', 'chante chantes chante chantons chantez chantent'],
    ['finir', 'present', 'finis finis finit finissons finissez finissent'],
    ['être', 'present', 'suis es est sommes êtes sont'],
    ['prendre', 'present', 'prends prends prend prenons prenez prennent'],
    ['vouloir', 'present', 'veux veux veut voulons voulez veulent'],
    ['dire', 'present', 'dis dis dit disons dites disent'],
    ['interdire', 'present', 'interdis interdis interdit interdisons interdisez interdisent'],
    ['craindre', 'present', 'crains crains craint craignons craignez craignent'],
    ['manger', 'imparfait', 'mangeais mangeais mangeait mangions mangiez mangeaient'],
    ['lancer', 'passe-simple', 'lançai lanças lança lançâmes lançâtes lancèrent'],
    ['venir', 'passe-simple', 'vins vins vint vînmes vîntes vinrent'],
    ['appeler', 'futur', 'appellerai appelleras appellera appellerons appellerez appelleront'],
    ['envoyer', 'futur', 'enverrai enverras enverra enverrons enverrez enverront'],
    ['courir', 'conditionnel-present', 'courrais courrais courrait courrions courriez courraient'],
    ['voir', 'subjonctif-present', 'voie voies voie voyions voyiez voient'],
    ['avoir', 'subjonctif-present', 'aie aies ait ayons ayez aient'],
    ['aller', 'subjonctif-present', 'aille ailles aille allions alliez aillent'],
    ['ouvrir', 'imperatif-present', 'ouvre ouvrons ouvrez'],
    ['aller', 'imperatif-present', 'va allons allez'],
    ['savoir', 'imperatif-present', 'sache sachons sachez'],
  ])('%s, %s', (name, tense, expected) => {
    expect(forms(name, tense)).toBe(expected)
  })

  it('cuts a form as the 5e chapter does', () => {
    expect(pieces('grimper', 'present', 3)).toBe('grimp||ons')
    expect(pieces('grimper', 'imparfait', 3)).toBe('grimp|i|ons')
    expect(pieces('grimper', 'imparfait', 5)).toBe('grimp|ai|ent')
    expect(pieces('grimper', 'futur', 3)).toBe('grimp|er|ons')
    expect(pieces('grimper', 'conditionnel-present', 3)).toBe('grimp|er|i|ons')
    expect(pieces('finir', 'subjonctif-present', 3)).toBe('finiss|i|ons')
    expect(pieces('venir', 'futur', 0)).toBe('viend|r|ai')
  })

  it('keeps one piece for a form that does not come apart', () => {
    expect(conjugate(verb('être'), 'present', 3)!.words).toEqual([
      [{ kind: 'whole', text: 'sommes' }],
    ])
  })

  it('accepts the other correct spellings', () => {
    const variants = (name: string, tense: TenseId, p: (typeof PERSONS)[number]) =>
      conjugate(verb(name), tense, p)!.variants
    expect(variants('payer', 'present', 0)).toEqual(['paye'])
    expect(variants('payer', 'present', 3)).toEqual([])
    expect(variants('céder', 'futur', 0)).toEqual(['céderai'])
    expect(variants('lever', 'futur', 0)).toEqual([])
    expect(variants('connaitre', 'present', 2)).toEqual(['connaît'])
    expect(variants('connaitre', 'conditionnel-present', 2)).toEqual(['connaîtrait'])
    expect(variants('connaitre', 'imparfait', 2)).toEqual([])
    expect(variants('bruler', 'passe-compose', 0)).toEqual(['ai brûlé'])
  })
})

describe('pronouns', () => {
  it('elides je and que', () => {
    expect(spoken('aimer', 'present', 0)).toBe('j’aime')
    expect(spoken('habiter', 'present', 0)).toBe('j’habite')
    expect(spoken('hurler', 'present', 0)).toBe('je hurle')
    expect(spoken('hurler', 'passe-compose', 0)).toBe('j’ai hurlé')
    expect(spoken('avoir', 'subjonctif-present', 0)).toBe('que j’aie')
    expect(spoken('finir', 'subjonctif-present', 2)).toBe('qu’il finisse')
    expect(spoken('finir', 'subjonctif-present', 5, { feminine: true })).toBe('qu’elles finissent')
    expect(spoken('finir', 'imperatif-present', 1)).toBe('finis')
  })
})

describe('compound tenses and voices', () => {
  it('agrees the participle with the subject after être only', () => {
    expect(spoken('partir', 'passe-compose', 5, { feminine: true })).toBe('elles sont parties')
    expect(spoken('partir', 'passe-compose', 0, { feminine: true })).toBe('je suis partie')
    expect(spoken('finir', 'passe-compose', 5, { feminine: true })).toBe('elles ont fini')
    expect(pieces('partir', 'plus-que-parfait', 4, { feminine: true })).toBe('étiez parti|es')
  })

  it('takes the auxiliary at the right tense', () => {
    expect(spoken('finir', 'futur-anterieur', 0)).toBe('j’aurai fini')
    expect(spoken('finir', 'passe-anterieur', 2)).toBe('il eut fini')
    expect(spoken('finir', 'conditionnel-passe', 3)).toBe('nous aurions fini')
    expect(spoken('finir', 'subjonctif-passe', 0)).toBe('que j’aie fini')
  })

  it('writes the passive voice', () => {
    const passive = { passive: true, feminine: true }
    expect(spoken('surprendre', 'imparfait', 2, passive)).toBe('elle était surprise')
    expect(spoken('surprendre', 'passe-compose', 5, { passive: true })).toBe('ils ont été surpris')
    expect(spoken('surprendre', 'subjonctif-present', 0, passive)).toBe('que je sois surprise')
    expect(conjugate(verb('dormir'), 'present', 0, { passive: true })).toBeNull()
    expect(hasTense(verb('finir'), 'imperatif-present', true)).toBe(false)
  })

  it('gives an impersonal verb its only person', () => {
    expect(conjugateTense(verb('falloir'), 'present').map((f) => f.pronoun + f.text)).toEqual([
      'il faut',
    ])
    expect(spoken('pleuvoir', 'subjonctif-present', 2)).toBe('qu’il pleuve')
    expect(spoken('neiger', 'passe-compose', 2, { feminine: true })).toBe('il a neigé')
    expect(conjugate(verb('falloir'), 'present', 0)).toBeNull()
    expect(hasTense(verb('falloir'), 'imperatif-present')).toBe(false)
  })
})

describe('explanations', () => {
  it('has a recipe for every tense of every verb, in both voices', () => {
    for (const v of VERBS) {
      for (const tense of TENSE_IDS) {
        if (!hasTense(v, tense)) continue
        expect(recipe(v, tense)).not.toBe('')
        if (hasTense(v, tense, true)) expect(recipe(v, tense, true)).toContain('« être »')
      }
    }
  })

  it('names the auxiliary and its tense', () => {
    expect(recipe(verb('finir'), 'plus-que-parfait')).toMatch(/^« avoir » à l’imparfait \+/)
    expect(recipe(verb('partir'), 'passe-compose')).toMatch(/s’accorde avec le sujet/)
  })

  it('lists the radicals of a tense', () => {
    expect(radicalsIn(conjugateTense(verb('venir'), 'present'))).toEqual(['vien', 'ven', 'vienn'])
    expect(radicalsNote(conjugateTense(verb('venir'), 'present'))).toBe(
      '3 radicaux à ce temps : vien, ven et vienn.'
    )
    expect(radicalsNote(conjugateTense(verb('chanter'), 'present'))).toBeNull()
  })

  it('explains why the spelling moves', () => {
    expect(verbNotes(verb('manger'))).toEqual([expect.stringContaining('Le g garde un e')])
    expect(verbNotes(verb('jeter'))).toEqual([expect.stringContaining('jet → jett')])
    expect(verbNotes(verb('lever'))).toEqual([expect.stringContaining('e devient è')])
    expect(verbNotes(verb('régler'))).toEqual([expect.stringContaining('é devient è')])
    expect(verbNotes(verb('chanter'))).toEqual([])
  })

  it('only says what is true of the two columns', () => {
    const at = (name: string, tense: TenseId) => conjugateTense(verb(name), tense)
    expect(compareForms(at('voir', 'futur'), at('voir', 'conditionnel-present'))).toEqual([
      'Le radical est le même à toutes les personnes.',
    ])
    expect(compareForms(at('voir', 'imparfait'), at('voir', 'conditionnel-present'))).toEqual([
      'Les marques de personne sont les mêmes.',
    ])
    expect(compareForms(at('finir', 'passe-compose'), at('finir', 'plus-que-parfait'))).toEqual([
      'Le participe passé est le même : seul l’auxiliaire change.',
    ])
    expect(compareForms(at('venir', 'imparfait'), at('voir', 'imparfait'))).toEqual([
      'Les terminaisons sont les mêmes.',
    ])
  })
})

describe('the challenge', () => {
  const rngOf = (...values: number[]) => {
    let i = 0
    return () => values[i++ % values.length]
  }

  it('hides one piece, and accepts the piece or the whole form', () => {
    const form = conjugate(verb('finir'), 'imparfait', 3)!
    expect(hideable(form)).toEqual(['radical', 'ending'])
    const c = hide(form, 'ending')
    expect([c.before, c.answer, c.after]).toEqual(['finiss', 'ions', ''])
    for (const typed of ['ions', ' IONS ', 'finissions', 'nous finissions']) {
      expect(checkChallenge(c, typed)).toBe(true)
    }
    for (const typed of ['', 'ons', 'aient']) expect(checkChallenge(c, typed)).toBe(false)
  })

  it('counts accents and accepts both spellings', () => {
    const past = hide(conjugate(verb('venir'), 'passe-simple', 3)!, 'ending')
    expect(checkChallenge(past, 'înmes')).toBe(true)
    expect(checkChallenge(past, 'inmes')).toBe(false)
    const future = hide(conjugate(verb('céder'), 'futur', 0)!, 'radical')
    expect(checkChallenge(future, 'cèd')).toBe(true)
    expect(checkChallenge(future, 'céd')).toBe(true)
    expect(checkChallenge(future, 'ced')).toBe(false)
  })

  it('hides the auxiliary or the participle of a compound tense', () => {
    const form = conjugate(verb('partir'), 'passe-compose', 5, { feminine: true })!
    expect(hideable(form)).toEqual(['auxiliary', 'participle'])
    expect(checkChallenge(hide(form, 'participle'), 'parties')).toBe(true)
    expect(checkChallenge(hide(form, 'participle'), 'partis')).toBe(false)
    expect(checkChallenge(hide(form, 'auxiliary'), 'sont')).toBe(true)
  })

  it('always hides something, whatever the verb and the tense, and knows its own answer', () => {
    for (const v of VERBS) {
      for (const tense of TENSE_IDS) {
        for (const form of conjugateTense(v, tense)) {
          for (const hidden of hideable(form)) {
            const c = hide(form, hidden)
            expect(c.answer).not.toBe('')
            expect(c.before + c.answer + c.after).toBe(form.text)
            expect(checkChallenge(c, c.answer)).toBe(true)
          }
        }
      }
    }
  })

  it('does not ask the same question twice in a row', () => {
    const first = makeChallenge(verb('venir'), ['present'], rngOf(0))!
    const second = makeChallenge(verb('venir'), ['present'], rngOf(0), first)!
    expect([second.form.text, second.hidden]).not.toEqual([first.form.text, first.hidden])
    expect(makeChallenge(verb('falloir'), ['imperatif-present'], rngOf(0))).toBeNull()
  })
})

describe('checkConjugation', () => {
  it('accepts a known verb, a tense and another tense to compare', () => {
    expect(checkConjugation({ verb: 'venir', tense: 'futur' })).toEqual([])
    expect(
      checkConjugation({ verb: 'Venir', tense: 'futur', compare: 'conditionnel-present' })
    ).toEqual([])
  })

  it.each([
    [{ tense: 'futur' }, 'verb'],
    [{ verb: 'blablater', tense: 'futur' }, 'verb'],
    [{ verb: 'venir' }, 'tense'],
    [{ verb: 'venir', tense: 'toString' }, 'tense'],
    [{ verb: 'pouvoir', tense: 'imperatif-present' }, 'tense'],
    [{ verb: 'venir', tense: 'futur', compare: 'futur' }, 'compare'],
    [{ verb: 'venir', tense: 'futur', compare: 'x' }, 'compare'],
  ])('refuses %j', (block, path) => {
    expect(checkConjugation(block).map((i) => i.path)).toEqual([path])
  })
})
