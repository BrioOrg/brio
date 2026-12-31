import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { nouveauBloc, type Bloc } from '@/lib/cours-editeur'

import { CarteEditeur } from '../carte-editeur'
import { FriseEditeur } from '../frise-editeur'

let current: Bloc
function Harness({ type }: { type: 'map' | 'timeline' }) {
  const [bloc, setBloc] = useState<Bloc>(() => nouveauBloc(type))
  current = bloc
  const Editeur = type === 'map' ? CarteEditeur : FriseEditeur
  return <Editeur bloc={bloc} onModifier={(patch) => setBloc((b) => ({ ...b, ...patch }))} />
}

describe('CarteEditeur', () => {
  it('turns a click into a place with a longitude and a latitude', () => {
    render(<Harness type="map" />)
    const zone = screen.getByTestId('carte-cliquable')
    zone.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 195 }) as DOMRect
    // The middle of the world: longitude 0, latitude 0.
    fireEvent.click(zone, { clientX: 200, clientY: 97.35, detail: 1 })
    const [place] = current.places as { name: string; at: [number, number] }[]
    expect(place.at[0]).toBeCloseTo(0, 0)
    expect(Math.abs(place.at[1])).toBeLessThan(1)
  })

  it('draws an area point after point, and takes a point back', async () => {
    const user = userEvent.setup()
    render(<Harness type="map" />)
    await user.click(screen.getByRole('button', { name: '＋ Une zone' }))
    const zone = screen.getByTestId('carte-cliquable')
    zone.getBoundingClientRect = () => ({ left: 0, top: 0, width: 400, height: 195 }) as DOMRect
    for (const x of [150, 200, 250]) fireEvent.click(zone, { clientX: x, clientY: 60, detail: 1 })
    expect((current.areas as { ring: unknown[] }[])[0].ring).toHaveLength(3)
    await user.click(screen.getByRole('button', { name: 'Retirer un point' }))
    expect((current.areas as { ring: unknown[] }[])[0].ring).toHaveLength(2)
  })

  it('adds and corrects a place without a mouse', async () => {
    const user = userEvent.setup()
    render(<Harness type="map" />)
    await user.click(screen.getByRole('button', { name: '＋ Un lieu' }))
    await user.clear(screen.getByLabelText('Nom du lieu 1'))
    await user.type(screen.getByLabelText('Nom du lieu 1'), 'Paris')
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '2.3' } })
    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '48.9' } })
    expect(current.places).toMatchObject([{ name: 'Paris', at: [2.3, 48.9] }])
  })
})

describe('FriseEditeur', () => {
  it('writes a date before Jesus Christ as a negative year', async () => {
    const user = userEvent.setup()
    render(<Harness type="timeline" />)
    await user.click(screen.getByRole('button', { name: '＋ Un évènement' }))
    fireEvent.change(screen.getByLabelText('Date 1'), { target: { value: '52' } })
    await user.type(screen.getByLabelText('Évènement 1'), 'Alésia')
    expect(current.events).toMatchObject([{ name: 'Alésia', year: -52 }])
    await user.selectOptions(
      screen.getByLabelText('Date 1 : avant ou après Jésus-Christ'),
      'apr. J.-C.'
    )
    expect(current.events).toMatchObject([{ year: 52 }])
  })

  it('chains the periods and shows the frieze once it holds', async () => {
    const user = userEvent.setup()
    render(<Harness type="timeline" />)
    expect(screen.queryByRole('list', { name: 'Périodes' })).toBeNull()
    await user.click(screen.getByRole('button', { name: '＋ Une période' }))
    expect(current.periods).toMatchObject([{ from: -3500, to: 2000 }])
    expect(screen.getByRole('list', { name: 'Périodes' })).toBeTruthy()
  })
})
