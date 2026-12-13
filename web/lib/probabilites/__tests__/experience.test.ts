import { describe, expect, it } from 'vitest'

import {
  evenementInitial,
  experienceDe,
  invalidite,
  issues,
  loi,
  probabiliteEvenement,
  raccourcis,
  rngGraine,
  tirer,
  type Experience,
} from '../experience'
import { fraction, sum, toLatex, toText } from '../fraction'
import { ajouter, ESSAIS_MAX, historiqueVide, succes, trajectoire } from '../historique'

const de = experienceDe({ kind: 'de', poids: [1, 1, 1, 1, 1, 1] })
const urne: Experience = { ...experienceDe({ kind: 'urne', poids: [3, 2] }) }

describe('fractions', () => {
  it('should reduce and write fractions', () => {
    expect(fraction(3, 6)).toEqual({ num: 1, den: 2 })
    expect(toLatex(fraction(2, 12))).toBe('\\dfrac{1}{6}')
    expect(toText(fraction(4, 4))).toBe('1')
    expect(sum([fraction(1, 6), fraction(1, 3)])).toEqual({ num: 1, den: 2 })
  })
})

describe('loi d’une expérience', () => {
  it('should give every face of a fair die one chance in six', () => {
    expect(loi(de).map(toText)).toEqual(Array(6).fill('1/6'))
  })

  it('should follow the weights of a loaded die', () => {
    const truque = experienceDe({ kind: 'de', poids: [1, 1, 1, 1, 1, 5] })
    expect(loi(truque).map(toText)).toEqual(['1/10', '1/10', '1/10', '1/10', '1/10', '1/2'])
  })

  it('should give an impossible outcome a probability of zero', () => {
    const vide = experienceDe({ kind: 'urne', poids: [3, 0, 2] })
    expect(issues(vide).map((i) => toText(i.probabilite))).toEqual(['3/5', '0', '2/5'])
  })

  it('should multiply along two draws with replacement', () => {
    const deux = { ...urne, epreuves: 2 as const }
    const p = Object.fromEntries(issues(deux).map((i) => [i.label, toText(i.probabilite)]))
    expect(p['(R ; R)']).toBe('9/25')
    expect(p['(R ; B)']).toBe('6/25')
  })

  it('should take the first ball away when drawing without replacement', () => {
    const sansRemise = { ...urne, epreuves: 2 as const, remise: false }
    const p = Object.fromEntries(issues(sansRemise).map((i) => [i.label, toText(i.probabilite)]))
    expect(p['(R ; R)']).toBe('3/10')
    expect(p['(B ; B)']).toBe('1/10')
    expect(toText(sum(issues(sansRemise).map((i) => i.probabilite)))).toBe('1')
  })

  it('should read two dice by their sum', () => {
    const somme = issues({ ...de, epreuves: 2 })
    expect(somme.map((i) => i.label)).toEqual([
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
    ])
    expect(toText(somme.find((i) => i.label === '7')!.probabilite)).toBe('1/6')
  })
})

describe('événements', () => {
  it('should add the probabilities of the outcomes of an event', () => {
    const pair = raccourcis(de).find((r) => r.label === 'Nombre pair')!
    expect(pair.ids).toEqual(['1', '3', '5'])
    expect(toText(probabiliteEvenement(issues(de), new Set(pair.ids)))).toBe('1/2')
  })

  it('should offer « Somme égale à 7 » for two dice', () => {
    const deux = { ...de, epreuves: 2 as const }
    const sept = raccourcis(deux).find((r) => r.label === 'Somme égale à 7')!
    expect(toText(probabiliteEvenement(issues(deux), new Set(sept.ids)))).toBe('1/6')
  })

  it('should start on the first possible outcome', () => {
    expect([...evenementInitial(experienceDe({ kind: 'urne', poids: [0, 2] }))]).toEqual(['1'])
  })
})

describe('validité', () => {
  it('should refuse an empty urn and two draws without replacement from a single ball', () => {
    expect(invalidite(experienceDe({ kind: 'urne', poids: [0, 0] }))).toMatch(/vide/)
    const une = { ...experienceDe({ kind: 'urne', poids: [1, 0] }), epreuves: 2 as const }
    expect(invalidite(une)).toBeNull()
    expect(invalidite({ ...une, remise: false })).toMatch(/deux boules/)
  })
})

describe('tirages', () => {
  it('should never draw an outcome of weight zero', () => {
    const rng = rngGraine(7)
    const objet = experienceDe({ kind: 'roue', poids: [0, 3, 0, 1] })
    for (let k = 0; k < 2000; k++) expect([1, 3]).toContain(tirer(objet, rng).cle)
  })

  it('should never draw the same single ball twice without replacement', () => {
    const rng = rngGraine(3)
    const exp: Experience = {
      ...experienceDe({ kind: 'urne', poids: [1, 4] }),
      epreuves: 2,
      remise: false,
    }
    for (let k = 0; k < 2000; k++) expect(tirer(exp, rng).faces).not.toEqual([0, 0])
  })

  it('should settle near the probability over many trials', () => {
    const rng = rngGraine(42)
    let h = historiqueVide(6)
    h = ajouter(
      h,
      Array.from({ length: 60_000 }, () => tirer(de, rng).cle)
    )
    const six = succes(h, new Set([5])) / h.n
    expect(six).toBeGreaterThan(1 / 6 - 0.01)
    expect(six).toBeLessThan(1 / 6 + 0.01)
  })
})

describe('historique', () => {
  it('should count, cap at the maximum and sample the trajectory', () => {
    let h = historiqueVide(2)
    h = ajouter(h, [0, 1, 1, 0])
    expect(h.effectifs).toEqual([2, 2])
    expect(trajectoire(h, new Set([0])).map((p) => p.frequence)).toEqual([1, 0.5, 1 / 3, 0.5])

    h = ajouter(h, Array(ESSAIS_MAX).fill(1))
    expect(h.n).toBe(ESSAIS_MAX)
    const t = trajectoire(h, new Set([0]), 100)
    expect(t.length).toBeLessThanOrEqual(101)
    expect(t.at(-1)!.n).toBe(ESSAIS_MAX)
  })

  it('should keep an older history intact when a newer one grows from it', () => {
    const a = ajouter(historiqueVide(2), [0])
    const b = ajouter(a, [1, 1])
    expect(a.n).toBe(1)
    expect(a.effectifs).toEqual([1, 0])
    expect(b.effectifs).toEqual([1, 2])
  })
})
