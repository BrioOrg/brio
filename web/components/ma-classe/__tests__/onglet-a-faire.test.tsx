import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  mesClasses: vi.fn(),
  listerMesDevoirs: vi.fn(),
  cocherDevoir: vi.fn(),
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
  fait: false,
  sectionCles: [],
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
    devoir('submitted', 'Copie rendue', { statutRendu: 'rendu', fait: true, faitPar: 'auto' }),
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

describe('À faire by due date (ADR 0056 §7)', () => {
  // Wednesday 16 December 2026, 10:00 in Paris. Only Date is faked: promises and timers stay real.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-16T09:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  const groupe = (titre: string) =>
    screen.getByRole('heading', { name: titre, level: 3 }).closest('section')!

  it('groups homework by due date, each group with a done/total bar, late without one', async () => {
    api.listerMesDevoirs.mockResolvedValue([
      devoir('retard', 'Oublié', { echeanceAt: '2026-12-14T17:00:00Z' }),
      devoir('demain', 'Pour jeudi', { echeanceAt: '2026-12-17T07:00:00Z' }),
      devoir('demain-fait', 'Déjà fait', {
        echeanceAt: '2026-12-17T07:00:00Z',
        fait: true,
        faitPar: 'coche',
      }),
      devoir('semaine', 'Pour vendredi', { echeanceAt: '2026-12-18T07:00:00Z' }),
      devoir('tard', 'Après les vacances', { echeanceAt: '2027-01-05T07:00:00Z' }),
      devoir('fini', 'Rendu la semaine dernière', {
        echeanceAt: '2026-12-10T17:00:00Z',
        fait: true,
        faitPar: 'auto',
        statutRendu: 'rendu',
      }),
    ])
    afficher()
    await screen.findByText('Oublié')

    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'En retard',
      'Pour demain',
      'Cette semaine',
      'Plus tard',
    ])
    expect(within(groupe('En retard')).queryByRole('progressbar')).toBeNull()
    expect(within(groupe('Pour demain')).getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '1'
    )
    expect(within(groupe('Pour demain')).getByRole('progressbar')).toHaveAttribute(
      'aria-valuemax',
      '2'
    )
    expect(within(groupe('Cette semaine')).getByText('Pour vendredi')).toBeVisible()
    expect(within(groupe('Plus tard')).getByText('Après les vacances')).toBeVisible()

    // Terminés is folded: its homework shows once opened.
    const termines = screen.getByRole('heading', { name: 'Terminés' }).closest('details')!
    expect(termines).not.toHaveAttribute('open')
    expect(termines).toHaveTextContent('Rendu la semaine dernière')
  })

  it('ticks and unticks a homework, and the bar follows', async () => {
    const user = userEvent.setup()
    api.cocherDevoir.mockResolvedValue(undefined)
    api.listerMesDevoirs.mockResolvedValue([
      devoir('d1', 'Lire la leçon', { echeanceAt: '2026-12-17T07:00:00Z' }),
    ])
    afficher()
    const fait = await screen.findByRole('checkbox', { name: 'Fait' })

    await user.click(fait)
    expect(api.cocherDevoir).toHaveBeenLastCalledWith(expect.any(String), 'd1', true)
    expect(fait).toBeChecked()
    expect(within(groupe('Pour demain')).getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '1'
    )

    await user.click(fait)
    expect(api.cocherDevoir).toHaveBeenLastCalledWith(expect.any(String), 'd1', false)
    expect(fait).not.toBeChecked()
  })

  it('puts the tick back and says so when the server refuses it', async () => {
    const user = userEvent.setup()
    api.cocherDevoir.mockRejectedValue(new Error('500'))
    api.listerMesDevoirs.mockResolvedValue([
      devoir('d1', 'Lire la leçon', { echeanceAt: '2026-12-17T07:00:00Z' }),
    ])
    afficher()
    await user.click(await screen.findByRole('checkbox', { name: 'Fait' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ta coche n’a pas été enregistrée')
    expect(screen.getByRole('checkbox', { name: 'Fait' })).not.toBeChecked()
  })

  it('shows a homework Brio derived as done, which the student cannot untick', async () => {
    api.listerMesDevoirs.mockResolvedValue([
      devoir('d1', 'Exercices faits', {
        echeanceAt: '2026-12-17T07:00:00Z',
        fait: true,
        faitPar: 'auto',
        statutRendu: 'rendu',
      }),
    ])
    afficher()
    const fait = await screen.findByRole('checkbox', { name: 'Fait' })
    expect(fait).toBeChecked()
    expect(fait).toBeDisabled()
    expect(fait).toHaveAccessibleDescription('Brio l’a vu')
  })

  it('shows a free instruction with its text and no link, and a reading with its sections', async () => {
    api.listerMesDevoirs.mockResolvedValue([
      devoir('consigne', 'Apporter le compas', {
        echeanceAt: '2026-12-17T07:00:00Z',
        nature: 'consigne',
        sourceType: 'aucune',
        sourceRef: null,
        nombreExercices: 0,
        consigne: 'Et une équerre.',
      }),
      devoir('lecture', 'Lire Pythagore', {
        echeanceAt: '2026-12-18T07:00:00Z',
        nature: 'lecture',
        sourceType: 'cours',
        sectionCles: ['s1', 's2'],
      }),
    ])
    afficher()
    const consigne = (await screen.findByText('Apporter le compas')).closest('li')!
    expect(within(consigne).getByText('Et une équerre.')).toBeVisible()
    expect(within(consigne).queryByRole('link')).toBeNull()
    expect(within(consigne).queryByText(/exercice/)).toBeNull()
    expect(within(consigne).getByRole('checkbox', { name: 'Fait' })).toBeEnabled()
    const lecture = screen.getByText('Lire Pythagore').closest('li')!
    expect(lecture).toHaveTextContent('2 sections à lire')
  })
})
