import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  mesClasses: vi.fn(),
  listerMesDevoirs: vi.fn(),
  listerSalons: vi.fn(),
  messagesDuSalon: vi.fn(),
  publierDansSalon: vi.fn(),
  signalerMessageSalon: vi.fn(),
}))

vi.mock('@brio/api-client', () => ({
  ...api,
  MessagerieError: class MessagerieError extends Error {},
}))
vi.mock('next/navigation', () => ({ usePathname: () => '/ma-classe' }))
vi.mock('@/components/deposer-copie', () => ({ DeposerCopie: () => null }))

import { EspaceClasse } from '../espace-classe'
import { OngletAFaire } from '../onglets'

const classe4eB = {
  id: 'c1',
  libelle: '4e B',
  niveauCode: '4e',
  etablissementNom: 'Collège Jean Moulin',
  anneeScolaire: '2026-2027',
  nomAffiche: 'Inès',
}
const classe3eA = { ...classe4eB, id: 'c2', libelle: '3e A', niveauCode: '3e' }

const devoir = (id: string, titre: string, sur: Record<string, unknown> = {}) => ({
  id,
  classeId: 'c1',
  titre,
  echeanceAt: '2026-10-03T18:00:00Z',
  nombreExercices: 1,
  statutRendu: 'non_commence',
  corrige: false,
  sourceType: 'chapitre',
  sourceRef: 'x',
  ...sur,
})

function afficher() {
  return render(
    <EspaceClasse>
      <OngletAFaire cheminsChapitres={{}} />
    </EspaceClasse>
  )
}

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset())
  api.mesClasses.mockResolvedValue([classe4eB])
  api.listerSalons.mockResolvedValue([
    { id: 's1', classeId: 'c1', titre: 'Salon 4e B' },
    { id: 's2', classeId: 'c2', titre: 'Salon 3e A' },
  ])
  api.messagesDuSalon.mockResolvedValue([])
})

describe('Ma classe overview', () => {
  it('shows homework and a separate salon while courses stay one click away', async () => {
    api.listerMesDevoirs.mockResolvedValue([devoir('d1', 'DM à faire')])
    afficher()
    expect(await screen.findByText('DM à faire')).toBeVisible()
    expect(await screen.findByRole('region', { name: 'Salon 4e B' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Mes cours' })).toHaveAttribute(
      'href',
      '/ma-classe/cours'
    )
    expect(screen.queryByRole('region', { name: 'Mes cours' })).toBeNull()
  })

  it('switches the salon with the class and clears the previous class draft', async () => {
    const user = userEvent.setup()
    api.mesClasses.mockResolvedValue([classe4eB, classe3eA])
    api.listerMesDevoirs.mockResolvedValue([])
    afficher()
    await user.type(await screen.findByLabelText('Ton message'), 'Brouillon de 4e')
    await user.selectOptions(screen.getByLabelText('Classe'), 'c2')
    const salon = await screen.findByRole('region', { name: 'Salon 3e A' })
    expect(within(salon).getByLabelText('Ton message')).toHaveValue('')
    expect(screen.queryByRole('region', { name: 'Salon 4e B' })).toBeNull()
  })

  it.each([
    ['empty', () => api.listerMesDevoirs.mockResolvedValue([])],
    ['failed', () => api.listerMesDevoirs.mockRejectedValue(new Error('500'))],
    ['loading', () => api.listerMesDevoirs.mockReturnValue(new Promise(() => {}))],
  ])('keeps the salon usable when homework is %s', async (_name, prepare) => {
    prepare()
    afficher()
    expect(await screen.findByLabelText('Ton message')).toBeVisible()
  })
})

it('orders unfinished homework by deadline and puts missing dates last', async () => {
  api.listerMesDevoirs.mockResolvedValue([
    devoir('late', 'À faire plus tard', { echeanceAt: '2026-11-10T18:00:00Z' }),
    devoir('missing', 'Sans date valide', { echeanceAt: 'unknown' }),
    devoir('soon', 'À faire en premier', { echeanceAt: '2026-10-10T18:00:00Z' }),
  ])
  afficher()
  const heading = await screen.findByRole('heading', { name: 'À faire' })
  expect(
    within(heading.parentElement!)
      .getAllByRole('listitem')
      .map((item) => item.textContent)
  ).toEqual([
    expect.stringContaining('À faire en premier'),
    expect.stringContaining('À faire plus tard'),
    expect.stringContaining('Sans date valide'),
  ])
  expect(screen.queryByRole('link', { name: /Corrections disponibles/ })).toBeNull()
})

it('links to genuine feedback only for the selected class', async () => {
  const user = userEvent.setup()
  api.mesClasses.mockResolvedValue([classe4eB, classe3eA])
  api.listerMesDevoirs.mockResolvedValue([
    devoir('corrected', 'Copie corrigée', {
      corrige: true,
      note: 12.5,
      appreciation: 'Explique ton raisonnement.',
    }),
    devoir('submitted', 'Copie rendue', { statutRendu: 'rendu' }),
  ])
  afficher()
  const shortcut = await screen.findByRole('link', { name: /Corrections disponibles/ })
  expect(shortcut).toHaveAttribute('href', '#corrections-disponibles')
  const feedback = screen.getByRole('region', { name: 'Correction de Copie corrigée' })
  expect(feedback).toHaveTextContent('Note : 12,5')
  expect(feedback).toHaveTextContent('Explique ton raisonnement.')
  expect(screen.getByRole('heading', { name: 'Terminés' }).parentElement).not.toHaveTextContent(
    'Copie corrigée'
  )
  await user.selectOptions(screen.getByLabelText('Classe'), 'c2')
  expect(screen.queryByRole('link', { name: /Corrections disponibles/ })).toBeNull()
  expect(screen.queryByText('Explique ton raisonnement.')).toBeNull()
})
