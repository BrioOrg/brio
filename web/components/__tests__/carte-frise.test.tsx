import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Carte } from '../carte'
import { Frise } from '../frise'

const area = (name: string) => ({
  name,
  tone: 1 as const,
  ring: [
    [23, 38],
    [24, 38],
    [24, 39],
  ] as [number, number][],
})

describe('Carte', () => {
  it('says what it shows and names its places and areas', () => {
    render(
      <Carte
        spec={{
          base: 'grece',
          alt: 'Carte de la Grèce antique',
          places: [{ name: 'Athènes', at: [23.7, 38] }],
          areas: [area('l’Attique')],
        }}
      />
    )
    const map = screen.getByRole('img', { name: 'Carte de la Grèce antique' })
    expect(within(map).getByText('Athènes')).toBeTruthy()
    expect(
      within(screen.getByRole('list', { name: 'Légende' })).getByText('l’Attique')
    ).toBeTruthy()
  })

  it('keeps the names of a map to read out of the page', () => {
    const { container } = render(
      <Carte
        spec={{
          base: 'grece',
          alt: 'Carte muette',
          areas: [{ ...area('l’Attique'), mark: 'A' }],
          legend: false,
        }}
      />
    )
    expect(container.innerHTML).not.toContain('Attique')
    expect(screen.getByText('A')).toBeTruthy()
  })
})

describe('Frise', () => {
  it('lists its periods and its events with their dates', () => {
    render(
      <Frise
        spec={{
          from: -1000,
          to: 500,
          step: 500,
          periods: [{ name: 'Antiquité', from: -1000, to: 476, tone: 1 }],
          events: [{ name: 'l’Iliade', year: -800, about: true }],
        }}
      />
    )
    expect(screen.getByRole('list', { name: 'Périodes' }).textContent).toMatch(
      /Antiquité \(1000\sav\.\sJ\.-C\. à 476\)/
    )
    expect(screen.getByRole('list', { name: 'Évènements' }).textContent).toMatch(
      /vers 800\sav\.\sJ\.-C\. : l’Iliade/
    )
  })
})
