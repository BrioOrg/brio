import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ catalogue: vi.fn(), level: vi.fn(), list: vi.fn() }))
vi.mock('next/headers', () => ({ cookies: async () => ({ toString: () => 'JSESSIONID=test' }) }))
vi.mock('@/lib/api', () => ({ getCatalogue: mocks.catalogue, getNiveauDeLEleve: mocks.level }))
vi.mock('@/lib/exercise-library', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/exercise-library')>()),
  listCatalogueExercises: mocks.list,
}))

import Page from '../page'

beforeEach(() => {
  mocks.catalogue.mockResolvedValue([
    {
      niveauCode: '5e',
      niveauLibelle: 'Cinquième',
      matieres: [
        { matiereCode: 'mathematiques', matiereLibelle: 'Mathématiques', chapitres: [] },
        { matiereCode: 'francais', matiereLibelle: 'Français', chapitres: [] },
      ],
    },
  ])
  mocks.level.mockResolvedValue('5e')
  mocks.list.mockReset().mockResolvedValue([])
})

it('does not request exercises before an explicit subject choice', async () => {
  render(await Page({ searchParams: Promise.resolve({}) }))
  expect(screen.getByRole('heading', { name: 'Choisis une matière' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Mathématiques' })).toHaveAttribute(
    'href',
    '/explorer/exercices?matiere=mathematiques&niveau=5e'
  )
  expect(mocks.list).not.toHaveBeenCalled()
})

it('rejects unknown subjects instead of falling back to maths', async () => {
  render(await Page({ searchParams: Promise.resolve({ matiere: 'inconnue' }) }))
  expect(screen.getByRole('heading', { name: 'Choisis une matière' })).toBeVisible()
  expect(mocks.list).not.toHaveBeenCalled()
})

it('requests only the selected subject and keeps the selected level in the URL', async () => {
  render(await Page({ searchParams: Promise.resolve({ matiere: 'francais', niveau: '5e' }) }))
  expect(mocks.list).toHaveBeenCalledTimes(1)
  expect(mocks.list).toHaveBeenCalledWith('5e', 'francais', 'JSESSIONID=test')
  expect(screen.getByRole('heading', { name: 'Français' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Changer de matière' })).toHaveAttribute(
    'href',
    '/explorer/exercices'
  )
  expect(screen.getByRole('link', { name: 'Voir les cours de cette matière' })).toHaveAttribute(
    'href',
    '/5e/francais'
  )
})
