import { describe, expect, it } from 'vitest'

import { centuryQuestion, centuryRule, gapRule } from '../challenge'
import { centuryOf, yearsBetween } from '../dates'

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

describe('timeline tool', () => {
  it('explains the century of a year, a round year and a year before Jesus Christ', () => {
    expect(centuryRule(1789).join(' ')).toMatch(/il reste 17\. On ajoute 1 : 17 \+ 1 = 18\./)
    expect(centuryRule(1789).at(-1)).toBe('Ce siècle va de 1701 à 1800.')
    expect(centuryRule(1800)[1]).toBe('Il reste 18.')
    expect(centuryRule(52)[0]).toMatch(/premier siècle/)
    expect(centuryRule(-52).join(' ')).toMatch(/à rebours/)
  })

  it('counts across the birth of Jesus Christ as it explains it', () => {
    expect(yearsBetween(-52, 476)).toBe(52 + 476 - 1)
    expect(gapRule(476, -52)).toBe(
      'On ajoute 52 et 476, puis on enlève 1, car l’année 0 n’existe pas.'
    )
    expect(gapRule(-323, -490)).toMatch(/490 − 323\.$/)
  })

  it('asks a year with four different centuries, the right one among them', () => {
    const rng = seeded(7)
    for (let i = 0; i < 500; i++) {
      const { year, answer, choices } = centuryQuestion(rng)
      expect(answer).toBe(centuryOf(year))
      expect(new Set(choices).size).toBe(4)
      expect(choices).toContain(answer)
      expect(Math.min(...choices)).toBeGreaterThan(0)
    }
  })
})
