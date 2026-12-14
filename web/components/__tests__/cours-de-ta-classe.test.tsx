import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { CoursDeTaClasse } from '../cours-de-ta-classe'
import type { Catalogue } from '@/lib/api'

const catalogue = [
  {
    niveauCode: '5e',
    niveauLibelle: '5e',
    matieres: [
      { matiereCode: 'mathematiques', matiereLibelle: 'Mathématiques', chapitres: [] },
      { matiereCode: 'francais', matiereLibelle: 'Français', chapitres: [] },
      { matiereCode: 'histoire', matiereLibelle: 'Histoire', chapitres: [] },
    ],
  },
] satisfies Catalogue

const cours = (n: number) => ({
  id: `00000000-0000-4000-8000-00000000c00${n}`,
  titre: `Cours numéro ${n}`,
  niveauCode: '5e',
  matiereCode: 'mathematiques',
  enseignant: 'M. Dubois',
  publieAt: `2026-10-0${10 - n}T08:00:00Z`,
  classeIds: ['c1'],
})
const liste = (k: number) => Array.from({ length: k }, (_, i) => cours(i + 1))

describe('CoursDeTaClasse', () => {
  it('keeps every published course accessible in publication order within its subject', () => {
    render(<CoursDeTaClasse cours={liste(5)} catalogue={catalogue} />)
    const region = screen.getByRole('region', { name: 'Mes cours' })
    expect(within(region).getAllByRole('listitem')).toHaveLength(5)
    expect(
      within(region)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
    ).toEqual(liste(5).map((c) => `/cours/${c.id}`))
    expect(region.textContent).not.toContain('·')
  })
})

it('regroupe les cours visibles par matière et garde accessibles ceux sans libellé', () => {
  render(
    <CoursDeTaClasse
      cours={[
        cours(1),
        { ...cours(2), matiereCode: 'francais' },
        { ...cours(3), matiereCode: 'inconnue' },
        cours(4),
      ]}
      catalogue={catalogue}
    />
  )

  expect(
    screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
  ).toEqual(['Français', 'Mathématiques', 'Autres cours'])
  const [francais, maths, autres] = screen.getAllByRole('list')
  expect(within(francais).getByRole('link', { name: /Cours numéro 2/ })).toHaveAttribute(
    'href',
    `/cours/${cours(2).id}`
  )
  expect(
    within(maths)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
  ).toEqual([`/cours/${cours(1).id}`, `/cours/${cours(4).id}`])
  expect(within(autres).getByRole('link', { name: /Cours numéro 3/ })).toHaveAttribute(
    'href',
    `/cours/${cours(3).id}`
  )
})
