import { describe, expect, it } from 'vitest'

import {
  changedWords,
  checkWorkshop,
  findSentence,
  frameGroup,
  judge,
  moveTile,
  namingHint,
  observeMove,
  plainText,
  removeTile,
  replaceTile,
  restoreTile,
  startBench,
  tileText,
  transformSentence,
  TRANSFORMS,
  visibleTiles,
  WORKSHOP_SENTENCES,
  wordsOf,
  type WorkshopSentence,
} from '../../index'

const sentence = (id: string) => {
  const found = findSentence(id)
  if (!found) throw new Error(`unknown sentence ${id}`)
  return found
}
const at = (s: WorkshopSentence, text: string) => {
  const index = s.groups.findIndex((g) => g.text === text)
  if (index < 0) throw new Error(`no group ${text}`)
  return index
}

describe('the bank', () => {
  it('names each sentence once and serves the three levels', () => {
    const ids = WORKSHOP_SENTENCES.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const level of ['6e', '5e', '4e']) {
      expect(WORKSHOP_SENTENCES.filter((s) => s.level === level).length).toBeGreaterThanOrEqual(14)
    }
  })

  it.each(WORKSHOP_SENTENCES.map((s) => [s.id, s] as const))('%s is consistent', (_id, s) => {
    expect(s.groups.filter((g) => g.role === 'subject')).toHaveLength(1)
    expect(s.groups.filter((g) => g.role === 'verb')).toHaveLength(1)
    expect(judge(s, startBench(s))).toEqual({ status: 'free', text: plainText(s), messages: [] })

    for (const g of s.groups) {
      // Only an adverbial says where it may stand.
      expect(g.places !== undefined).toBe(g.role === 'adverbial')
      if (g.pronoun?.verb) expect(g.pronoun.verb).toContain(g.pronoun.word)
    }

    const words = wordsOf(plainText(s)).map((w) => w.toLowerCase())
    expect(s.transforms.negative).toMatch(/ (?:ne |n’).* (?:pas) /)
    expect(s.transforms.question).toMatch(/-(?:t-)?(?:il|elle|ils|elles) .*\u00a0?\?$/)
    expect(s.transforms.number).toMatch(/\.$/)
    // The four are written, and a missing passive is explained.
    for (const t of TRANSFORMS) {
      const { text, message } = transformSentence(s, t)
      expect(message).not.toBe('')
      if (t !== 'passive') expect(text).not.toBeNull()
      if (text) {
        const changed = changedWords(plainText(s), text).filter((w) => w.changed)
        expect(changed.length).toBeGreaterThan(0)
        expect(changed.length).toBeLessThan(words.length + 2)
      }
    }
    // A passive needs a direct object.
    if (s.transforms.passive) {
      expect(s.groups.some((g) => g.role === 'direct-object')).toBe(true)
      expect(s.transforms.passive).toMatch(/ par /)
    }
  })
})

describe('removing a group', () => {
  it('keeps the sentence right without an adverbial', () => {
    const s = sentence('zoe-gouter')
    const bench = removeTile(startBench(s), at(s, 'ce matin'))
    expect(judge(s, bench)).toMatchObject({
      status: 'free',
      text: 'Zoé prépare le gouter dans la cabane.',
    })
    expect(judge(s, restoreTile(bench, 0)).text).toBe(plainText(s))
  })

  it('says when the meaning changes, and when the sentence breaks', () => {
    const s = sentence('tortue-salade')
    expect(judge(s, removeTile(startBench(s), at(s, 'la salade'))).status).toBe('changed')
    const broken = judge(s, removeTile(startBench(s), at(s, 'mange')))
    expect(broken.status).toBe('broken')
    expect(broken.text).toBe('Dans le jardin, une vieille tortue la salade.')
  })

  it('knows that a group of place is sometimes needed', () => {
    const s = sentence('sculpteur-atelier')
    expect(judge(s, removeTile(startBench(s), at(s, 'à l’atelier')))).toEqual({
      status: 'broken',
      text: 'Le sculpteur va.',
      messages: ['Il manque quelque chose : « va » attend la suite.'],
    })
  })
})

describe('moving a group', () => {
  it('writes the commas an adverbial takes before the verb', () => {
    const s = sentence('potier-four')
    const bench = startBench(s)
    const move = (to: number) => judge(s, moveTile(s, bench, 0, to))
    expect(move(1)).toMatchObject({
      status: 'free',
      text: 'Le potier du village, chaque matin, allume le four.',
    })
    expect(move(2)).toMatchObject({
      status: 'free',
      text: 'Le potier du village allume chaque matin le four.',
    })
    expect(move(9)).toMatchObject({
      status: 'free',
      text: 'Le potier du village allume le four chaque matin.',
    })
  })

  it('refuses a complement before the verb, without naming its function', () => {
    const s = sentence('guide-sommet')
    const verdict = judge(s, moveTile(s, startBench(s), at(s, 'le sommet'), 0))
    expect(verdict).toMatchObject({ status: 'broken', text: 'Le sommet la guide montre.' })
    expect(verdict.messages.join(' ')).not.toMatch(/COD|COI|sujet|attribut|circonstanciel/)
  })

  it('lets two complements swap when French does', () => {
    const s = sentence('facteur-colis')
    expect(judge(s, moveTile(s, startBench(s), at(s, 'à ma voisine'), 2))).toMatchObject({
      status: 'free',
      text: 'Le facteur donne à ma voisine le colis.',
    })
    expect(judge(s, moveTile(s, startBench(s), at(s, 'à ma voisine'), 1)).status).toBe('broken')
  })

  it('keeps an essential group of place where it is', () => {
    const s = sentence('sculpteur-atelier')
    expect(judge(s, moveTile(s, startBench(s), 2, 0)).status).toBe('broken')
  })

  it('keeps a needed group of place next to the verb', () => {
    const s = sentence('chevalier-tournoi')
    expect(judge(s, moveTile(s, startBench(s), 0, 2)).status).toBe('broken')
    expect(frameGroup(s, at(s, 'le chevalier'))?.text).toBe(
      'C’est le chevalier qui revient du tournoi à la nuit tombée.'
    )
  })

  it('does not put a group between a pronoun and its verb', () => {
    const s = sentence('potier-four')
    const bench = replaceTile(s, startBench(s), at(s, 'le potier du village'))
    expect(judge(s, moveTile(s, bench, 0, 1)).status).toBe('broken')
    expect(judge(s, bench).text).toBe('Chaque matin, il allume le four.')
  })

  it('only learns from a move what the move shows', () => {
    const s = sentence('zoe-gouter')
    const bench = startBench(s)
    const see = (i: number, to: number) => observeMove(s, bench, moveTile(s, bench, i, to), i)
    expect(see(at(s, 'ce matin'), 4)).toBe('moves')
    expect(see(at(s, 'le gouter'), 0)).toBe('stays')
    // « Zoé, ce matin, prépare »: it is « ce matin » that moves, not « Zoé ».
    expect(see(at(s, 'Zoé'), 0)).toBeNull()
  })

  it('puts a removed group back at its rank', () => {
    const s = sentence('zoe-gouter')
    const removed = removeTile(startBench(s), at(s, 'le gouter'))
    const moved = moveTile(s, removed, at(s, 'dans la cabane'), 0)
    const back = restoreTile(moved, at(s, 'le gouter'))
    expect([...back.order].sort()).toEqual([0, 1, 2, 3, 4])
    expect(visibleTiles(s, back)).toHaveLength(5)
  })
})

describe('replacing a group by a pronoun', () => {
  it('joins the pronoun to the verb', () => {
    const s = sentence('conteuse-legende')
    const bench = replaceTile(s, startBench(s), at(s, 'aux enfants'))
    expect(judge(s, bench).text).toBe('La conteuse leur raconte une légende.')
    expect(tileText(s, bench, at(s, 'aux enfants'))).toBeNull()
    // A second one takes its place: « leur en raconte une » is another lesson.
    const other = replaceTile(s, bench, at(s, 'une légende'))
    expect(judge(s, other).text).toBe('La conteuse en raconte une aux enfants.')
  })

  it('leaves the pronoun in place when it stands alone', () => {
    const s = sentence('valet-maitre')
    expect(judge(s, replaceTile(s, startBench(s), at(s, 'de son maitre'))).text).toBe(
      'À chaque scène, le valet se moque de lui.'
    )
  })

  it('does nothing to a group no pronoun replaces', () => {
    const s = sentence('potier-four')
    expect(replaceTile(s, startBench(s), 0)).toEqual(startBench(s))
  })
})

describe('framing a group', () => {
  it('takes qui for the subject, que for the others', () => {
    const s = sentence('cloche-affaires')
    expect(frameGroup(s, at(s, 'les élèves'))).toEqual({
      word: 'qui',
      text: 'Ce sont les élèves qui rangent leurs affaires quand la cloche sonne.',
    })
    expect(frameGroup(s, at(s, 'leurs affaires'))).toEqual({
      word: 'que',
      text: 'Ce sont leurs affaires que les élèves rangent quand la cloche sonne.',
    })
  })

  it('elides que, and refuses the verb and the attribute', () => {
    const s = sentence('tortue-salade')
    expect(frameGroup(s, at(s, 'la salade'))?.text).toBe(
      'C’est la salade qu’une vieille tortue mange dans le jardin.'
    )
    expect(frameGroup(s, at(s, 'mange'))).toBeNull()
    const sea = sentence('mer-grise')
    expect(frameGroup(sea, at(sea, 'grise'))).toBeNull()
  })
})

describe('transformations', () => {
  it('marks every word that agrees', () => {
    const s = sentence('spectateurs-acteurs')
    const { text } = transformSentence(s, 'number')
    const changed = changedWords(plainText(s), text!).filter((w) => w.changed)
    expect(changed.map((w) => w.text)).toEqual(['Le', 'spectateur', 'ému', 'applaudit'])
  })

  it('explains a missing passive', () => {
    expect(transformSentence(sentence('malo-parle'), 'passive')).toEqual({
      text: null,
      message: expect.stringContaining('pas de voix passive'),
    })
  })
})

it('hints at a test, never at the answer', () => {
  for (const s of WORKSHOP_SENTENCES) {
    for (const g of s.groups) {
      expect(namingHint(g)).not.toMatch(/COD|COI|complément|attribut|c’est le verbe/)
    }
  }
})

it('checks the sentence of a course block', () => {
  expect(checkWorkshop({ sentence: 'potier-four' })).toEqual([])
  expect(checkWorkshop({ sentence: 'nope' })).toHaveLength(1)
  expect(checkWorkshop({})).toHaveLength(1)
})
