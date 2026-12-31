import { describe, expect, it } from 'vitest'

import {
  centuryBounds,
  centuryOf,
  formatYear,
  isYear,
  millenniumOf,
  periodOf,
  toRoman,
  yearsBetween,
} from '../dates'

describe('dates (negative years are before Jesus Christ)', () => {
  it.each([
    [1, 1],
    [100, 1],
    [101, 2],
    [476, 5],
    [1492, 15],
    [1789, 18],
    [2000, 20],
    [2001, 21],
  ])('puts the year %i in the century %i', (year, century) => {
    expect(centuryOf(year)).toBe(century)
  })

  it('counts the centuries before Jesus Christ backwards from his birth', () => {
    expect([-1, -100, -101, -323, -508, -3000].map(centuryOf)).toEqual([1, 1, 2, 4, 6, 30])
    expect([-3000, -52, 476, 2026].map(millenniumOf)).toEqual([3, 1, 1, 3])
  })

  it('agrees with itself: every year stands inside the bounds of its century', () => {
    for (const year of [-3500, -3000, -753, -101, -100, -1, 1, 100, 101, 800, 1900, 2026]) {
      const [from, to] = centuryBounds(year)
      expect(year).toBeGreaterThanOrEqual(from)
      expect(year).toBeLessThanOrEqual(to)
    }
  })

  it('knows there is no year 0', () => {
    expect(isYear(0)).toBe(false)
    expect(yearsBetween(-1, 1)).toBe(1)
    expect(yearsBetween(-52, 476)).toBe(527)
    expect(yearsBetween(1492, 1789)).toBe(297)
  })

  it('writes centuries in Roman numerals and years in French', () => {
    expect([1, 4, 5, 9, 14, 19, 21, 30].map(toRoman)).toEqual([
      'I',
      'IV',
      'V',
      'IX',
      'XIV',
      'XIX',
      'XXI',
      'XXX',
    ])
    expect(formatYear(-52)).toMatch(/^52\sav\.\sJ\.-C\.$/)
    expect(formatYear(1492)).toBe('1492')
  })

  it('starts the centuries on the year 1, not on the round year', () => {
    expect(centuryBounds(1789)).toEqual([1701, 1800])
    expect(centuryBounds(-323)).toEqual([-400, -301])
  })

  it('finds the period of a year', () => {
    expect([-5000, -52, 800, 1600, 1900].map((y) => periodOf(y).label)).toEqual([
      'Préhistoire',
      'Antiquité',
      'Moyen Âge',
      'Temps modernes',
      'Époque contemporaine',
    ])
  })
})
