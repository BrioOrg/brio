import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  catalogue: vi.fn(),
  niveau: vi.fn(),
  chapitre: vi.fn(),
  brio: vi.fn(),
  parcours: vi.fn(),
  resultats: vi.fn(),
}))
vi.mock('next/headers', () => ({ cookies: async () => ({ toString: () => 'JSESSIONID=test' }) }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NOT_FOUND')
  },
}))
vi.mock('@/lib/api', () => ({
  getCatalogue: mocks.catalogue,
  getNiveauDeLEleve: mocks.niveau,
  getChapitreByTriplet: mocks.chapitre,
}))
vi.mock('@/lib/exercise-library', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/exercise-library')>()),
  listCatalogueExercises: mocks.brio,
}))
vi.mock('@/lib/entrainement', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/entrainement')>()),
  getParcoursServeur: mocks.parcours,
  getResultats: mocks.resultats,
}))

import ChapitrePage from '../[niveau]/[matiere]/[slug]/page'
import MatierePage from '../[niveau]/[matiere]/page'
import AccueilPage from '../page'

const chapitre = (slug: string, titre: string, ordre: number) => ({
  slug,
  titre,
  ordre,
  dureeEstimeeMinutes: 10,
})
const etape = (chapitreId: string, exercicesReussis: number, exercicesTotal: number) => ({
  chapitreId,
  ordre: 1,
  etat: 'en_cours',
  pourcentage: 0,
  exercicesReussis,
  exercicesTotal,
})
const brio = (id: string, remis = false) => ({
  id,
  titre: `Brio ${id}`,
  niveau: '5e',
  matiere: 'mathematiques',
  slug: 'calcul',
  remis,
})
const exercice = (id: string) => ({
  id,
  type: 'exercise',
  exerciceId: `uuid-${id}`,
  exerciseType: 'numeric',
  prompt: `Question ${id}`,
})

beforeEach(() => {
  mocks.catalogue.mockReset().mockResolvedValue([
    {
      niveauCode: '5e',
      niveauLibelle: 'Cinquième',
      matieres: [
        {
          matiereCode: 'mathematiques',
          matiereLibelle: 'Mathématiques',
          chapitres: [
            chapitre('calcul', 'Calcul littéral', 1),
            chapitre('angles', 'Les angles', 2),
            chapitre('fractions', 'Les fractions', 3),
          ],
        },
        { matiereCode: 'francais', matiereLibelle: 'Français', chapitres: [] },
      ],
    },
  ])
  mocks.niveau.mockReset().mockResolvedValue('5e')
  mocks.parcours
    .mockReset()
    .mockResolvedValue([etape('calcul', 2, 5), etape('angles', 4, 4), etape('fractions', 0, 3)])
  mocks.brio.mockReset().mockResolvedValue([brio('jardin')])
  mocks.chapitre.mockReset().mockResolvedValue({
    id: 'calcul',
    title: 'Calcul littéral',
    sections: [
      { id: 's1', title: 'Développer', kind: 'lesson', blocks: [exercice('a'), exercice('b')] },
    ],
  })
  mocks.resultats.mockReset().mockResolvedValue(new Map())
})

describe('home', () => {
  it('asks for a subject, without loading any exercise', async () => {
    mocks.parcours.mockResolvedValue([])
    render(await AccueilPage())
    expect(screen.getByRole('heading', { name: 'Choisis une matière' })).toBeVisible()
    expect(screen.getByRole('link', { name: /^Mathématiques/ })).toHaveAttribute(
      'href',
      '/entrainement/5e/mathematiques'
    )
    expect(screen.queryByText('Reprends ton entraînement')).not.toBeInTheDocument()
    expect(mocks.brio).not.toHaveBeenCalled()
  })

  it('resumes a chapter that is started and not finished', async () => {
    render(await AccueilPage())
    const reprendre = screen.getByRole('region', { name: 'Calcul littéral' })
    expect(reprendre).toHaveTextContent('2 réussis sur 5')
    expect(screen.getByRole('link', { name: 'Continuer' })).toHaveAttribute(
      'href',
      '/entrainement/5e/mathematiques/calcul'
    )
  })
})

describe('subject', () => {
  const page = (niveau: string, matiere: string) =>
    MatierePage({ params: Promise.resolve({ niveau, matiere }) })

  it('rejects an unknown subject instead of falling back to maths', async () => {
    await expect(page('5e', 'inconnue')).rejects.toThrow('NOT_FOUND')
    expect(mocks.brio).not.toHaveBeenCalled()
  })

  it('requests only the chosen subject', async () => {
    render(await page('5e', 'francais'))
    expect(mocks.brio.mock.calls).toEqual([['5e', 'francais', 'JSESSIONID=test']])
    expect(screen.getByRole('heading', { level: 1, name: 'Français' })).toBeVisible()
    expect(screen.getByText('Pas encore d’exercices pour cette matière à ce niveau')).toBeVisible()
  })

  it('tells where the student stands in each chapter', async () => {
    render(await page('5e', 'mathematiques'))
    const calcul = screen.getByRole('link', { name: /Calcul littéral/ })
    expect(calcul).toHaveTextContent('2 réussis sur 5')
    expect(calcul).toHaveTextContent('+ 1 exercice Brio')
    expect(screen.getByRole('link', { name: /Les angles/ })).toHaveTextContent('Tout réussi')
    expect(screen.getByRole('link', { name: /Les fractions/ })).toHaveTextContent('3 exercices')
  })

  it('keeps the chapters reachable, without inventing a count, when progress is down', async () => {
    mocks.parcours.mockRejectedValue(new Error('down'))
    render(await page('5e', 'mathematiques'))
    expect(screen.getByRole('link', { name: /Les angles/ })).not.toHaveTextContent(/réussi|\d ex/)
  })
})

describe('chapter', () => {
  const page = (slug = 'calcul') =>
    ChapitrePage({ params: Promise.resolve({ niveau: '5e', matiere: 'mathematiques', slug }) })

  it('mixes Brio and course exercises with their own state', async () => {
    mocks.brio.mockResolvedValue([brio('jardin', true), { ...brio('autre'), slug: 'angles' }])
    mocks.resultats.mockResolvedValue(
      new Map([
        ['uuid-a', 'reussi'],
        ['uuid-b', 'a-reprendre'],
      ])
    )
    render(await page())
    expect(screen.getByRole('link', { name: 'Brio jardin Fait' })).toBeVisible()
    expect(screen.queryByText('Brio autre')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Question a/ })).toHaveTextContent('Réussi')
    expect(screen.getByRole('link', { name: /Question b/ })).toHaveTextContent('À reprendre')
    expect(screen.getByText('1 réussi sur 2')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Continuer la série' })).toHaveAttribute(
      'href',
      '/entrainement/5e/mathematiques/calcul/serie'
    )
  })

  it('says so when results or Brio exercises cannot be loaded', async () => {
    mocks.resultats.mockRejectedValue(new Error('down'))
    mocks.brio.mockRejectedValue(new Error('down'))
    render(await page())
    expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual([
      'Impossible de charger les exercices Brio pour le moment.',
      'Impossible de charger tes résultats pour le moment.',
    ])
    expect(screen.queryByText(/réussi/)).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Question a/ })).toBeVisible()
  })

  it('refuses a chapter that is not in the catalogue', async () => {
    await expect(page('cache')).rejects.toThrow('NOT_FOUND')
  })
})
