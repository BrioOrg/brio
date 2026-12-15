import { describe, expect, it } from 'vitest'
import { etatAuMontage } from '../diapos'

describe('exercise tab deep links', () => {
  it('keeps the exercise tab in continuous layout even when the saved reading preference is slides', () => {
    expect(
      etatAuMontage([], { mode: 'lecture', index: 0 }, '?onglet=exercices', 'interactif')
    ).toEqual({ mode: 'lecture', index: 0 })
  })
  it('does not interpret repeated tab values as a valid exercise deep link', () => {
    expect(
      etatAuMontage(
        [],
        { mode: 'lecture', index: 0 },
        '?onglet=exercices&onglet=cours',
        'interactif'
      )
    ).toEqual({ mode: 'interactif', index: 0 })
  })
})
