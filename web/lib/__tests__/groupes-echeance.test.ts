import { describe, expect, it } from 'vitest'

import { groupeEcheance, grouperParEcheance } from '../groupes-echeance'

// Wednesday 16 December 2026, 10:00 in Paris (UTC+1).
const MERCREDI = Date.parse('2026-12-16T09:00:00Z')
const a = (echeanceAt: string, fait = false) => ({ echeanceAt, fait })

describe('groupeEcheance', () => {
  it('puts an unfinished homework past its due date in « En retard »', () => {
    expect(groupeEcheance(a('2026-12-16T08:59:00Z'), MERCREDI)).toBe('en-retard')
  })

  it('takes a done homework past its due date out of the groups (Terminés)', () => {
    expect(groupeEcheance(a('2026-12-15T17:00:00Z', true), MERCREDI)).toBeNull()
  })

  it('keeps a done homework still due in its group, so the bar counts it', () => {
    expect(groupeEcheance(a('2026-12-17T07:00:00Z', true), MERCREDI)).toBe('pour-demain')
  })

  it('counts today and tomorrow as « Pour demain »', () => {
    expect(groupeEcheance(a('2026-12-16T17:00:00Z'), MERCREDI)).toBe('pour-demain')
    expect(groupeEcheance(a('2026-12-17T22:59:00Z'), MERCREDI)).toBe('pour-demain')
  })

  it('reads days in Paris: 23:30 UTC on Thursday is already Friday', () => {
    expect(groupeEcheance(a('2026-12-17T23:30:00Z'), MERCREDI)).toBe('cette-semaine')
  })

  it('ends « Cette semaine » on Sunday night, Paris time', () => {
    expect(groupeEcheance(a('2026-12-20T22:59:00Z'), MERCREDI)).toBe('cette-semaine')
    expect(groupeEcheance(a('2026-12-20T23:00:00Z'), MERCREDI)).toBe('plus-tard')
  })

  it('on a Sunday, Monday is « Pour demain » and nothing is left for this week', () => {
    const dimanche = Date.parse('2026-12-20T09:00:00Z')
    expect(groupeEcheance(a('2026-12-21T07:00:00Z'), dimanche)).toBe('pour-demain')
    expect(groupeEcheance(a('2026-12-22T07:00:00Z'), dimanche)).toBe('plus-tard')
  })

  it('puts an unreadable date « Plus tard »', () => {
    expect(groupeEcheance(a('bientôt'), MERCREDI)).toBe('plus-tard')
  })
})

describe('grouperParEcheance', () => {
  it('sorts each group by due date, unreadable last, and the done ones most recent first', () => {
    const devoirs = [
      { id: 'tard', ...a('2027-01-10T17:00:00Z') },
      { id: 'illisible', ...a('?') },
      { id: 'tot', ...a('2027-01-05T17:00:00Z') },
      { id: 'fini-ancien', ...a('2026-12-01T17:00:00Z', true) },
      { id: 'fini-recent', ...a('2026-12-14T17:00:00Z', true) },
    ]
    const { groupes, termines } = grouperParEcheance(devoirs, MERCREDI)
    expect(groupes['plus-tard'].map((d) => d.id)).toEqual(['tot', 'tard', 'illisible'])
    expect(termines.map((d) => d.id)).toEqual(['fini-recent', 'fini-ancien'])
    expect(groupes['en-retard']).toEqual([])
  })
})
