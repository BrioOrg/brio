import { describe, expect, it } from 'vitest'

import { aujourdhuiParis, finDeJourParis, formatEcheance } from '../echeance'

describe('finDeJourParis', () => {
  it('is 23:59 in Paris in winter (UTC+1)', () => {
    expect(finDeJourParis('2026-12-18')).toBe('2026-12-18T22:59:00.000Z')
  })

  it('is 23:59 in Paris in summer (UTC+2)', () => {
    expect(finDeJourParis('2027-06-18')).toBe('2027-06-18T21:59:00.000Z')
  })

  it('follows the clock change: the last Sunday of March is already summer time', () => {
    expect(finDeJourParis('2027-03-28')).toBe('2027-03-28T21:59:00.000Z')
  })

  it('reads back as the chosen day', () => {
    expect(formatEcheance(finDeJourParis('2027-01-04')!)).toBe('4 janvier')
  })

  it('refuses what is not a day', () => {
    expect(finDeJourParis('')).toBeNull()
    expect(finDeJourParis('18/12/2026')).toBeNull()
  })
})

describe('aujourdhuiParis', () => {
  it('is the Paris day, which may already be tomorrow in UTC terms', () => {
    expect(aujourdhuiParis(Date.parse('2026-12-17T23:30:00Z'))).toBe('2026-12-18')
  })
})
