import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  creerDevoir: vi.fn(),
  getCoursBrouillon: vi.fn(),
  listerMesClasses: vi.fn(),
  listerMesCours: vi.fn(),
}))
const listExercises = vi.hoisted(() => vi.fn())
const push = vi.hoisted(() => vi.fn())

vi.mock('@brio/api-client', () => ({
  ...api,
  CoursApiError: class CoursApiError extends Error {
    constructor(
      public status: number,
      message: string
    ) {
      super(message)
    }
  },
}))
vi.mock('@/lib/library', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/library')>()),
  listExercises,
}))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))
vi.mock('@/components/prof/prof-head', () => ({ ProfHead: () => null }))

import { CoursApiError } from '@brio/api-client'

import { CreerDevoir } from '../creer-devoir'

const classe = (id: string, libelle: string) => ({
  id,
  libelle,
  niveauCode: '4e',
  etablissementId: 'e1',
  statut: 'active',
  anneeScolaire: '2026-2027',
})
const COURS = { id: 'co1', titre: 'Pythagore', statut: 'publie' }
const CONTENU = {
  sections: [
    {
      id: 's1',
      title: 'La leçon',
      blocks: [
        { type: 'exercise', exerciseType: 'numeric', exerciceId: 'ex1', prompt: 'Calcule BC' },
        // Never submitted: a homework counting it could not be finished, so it is not offered.
        { type: 'exercise', exerciseType: 'paper', exerciceId: 'ex3', prompt: 'Sur feuille' },
      ],
    },
    {
      id: 's2',
      title: 'Pour aller plus loin',
      blocks: [
        { type: 'exercise', exerciseType: 'short-answer', exerciceId: 'ex2', prompt: 'Démontre' },
      ],
    },
  ],
}
const bibliotheque = (id: string, titre: string, block: Record<string, unknown>) => ({
  id,
  titre,
  niveauCode: '4e',
  matiereCode: 'mathematiques',
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  block,
})
const REDIGE = bibliotheque('00000000-0000-4000-8000-0000000000a1', 'Rédaction', {
  type: 'written',
  enonce: 'Explique',
  corrige: 'Car',
  modeCorrection: 'enseignant',
})
const QCM = bibliotheque('00000000-0000-4000-8000-0000000000a2', 'QCM', {
  type: 'exercise',
  id: 'b1',
  exerciseType: 'mcq',
})

beforeEach(() => {
  Object.values(api).forEach((f) => f.mockReset())
  listExercises.mockReset()
  push.mockReset()
  api.listerMesClasses.mockResolvedValue([classe('c1', '4e A'), classe('c2', '4e B')])
  api.listerMesCours.mockResolvedValue([
    COURS,
    { id: 'co2', titre: 'Brouillon', statut: 'brouillon' },
  ])
  api.getCoursBrouillon.mockResolvedValue({ content: CONTENU })
  api.creerDevoir.mockResolvedValue(['d1', 'd2'])
  listExercises.mockResolvedValue([REDIGE, QCM])
})

const bouton = () => screen.getByRole('button', { name: /Donner/ })

async function choisirJour(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('À rendre le'), '2027-01-08')
}

describe('CreerDevoir', () => {
  it('gives exercises of a course to two classes, due 23:59 Paris time', async () => {
    const user = userEvent.setup()
    render(<CreerDevoir />)
    await user.selectOptions(await screen.findByLabelText('Cours publié'), 'co1')
    expect(await screen.findByLabelText('Calcule BC')).toBeChecked()
    expect(screen.queryByRole('option', { name: 'Brouillon' })).toBeNull()
    await user.click(screen.getByLabelText('Démontre'))
    await user.click(screen.getByLabelText('4e A (4e)'))
    await user.click(screen.getByLabelText('4e B (4e)'))
    await choisirJour(user)
    expect(screen.getByLabelText('Titre')).toHaveValue('Pythagore')

    expect(bouton()).toHaveTextContent('Donner aux 2 classes')
    await user.click(bouton())
    expect(api.creerDevoir).toHaveBeenCalledWith(expect.any(String), {
      classeIds: ['c1', 'c2'],
      titre: 'Pythagore',
      consigne: undefined,
      nature: 'exercice',
      coursId: 'co1',
      exerciceIds: ['ex1'],
      echeanceAt: '2027-01-08T22:59:00.000Z',
    })
    // Two homework: back to the list, not one class's follow-up.
    expect(push).toHaveBeenCalledWith('/prof/devoirs')
  })

  it('gives a reading of the whole course as no section list, and opens the one follow-up', async () => {
    const user = userEvent.setup()
    api.creerDevoir.mockResolvedValue(['d1'])
    render(<CreerDevoir />)
    await user.click(await screen.findByLabelText(/Un cours à lire/))
    await user.selectOptions(screen.getByLabelText('Cours publié'), 'co1')
    expect(await screen.findByLabelText('La leçon')).toBeChecked()
    expect(screen.getByLabelText('Pour aller plus loin')).toBeChecked()
    await user.click(screen.getByLabelText('4e A (4e)'))
    await choisirJour(user)
    await user.click(bouton())
    expect(api.creerDevoir).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ nature: 'lecture', coursId: 'co1', sectionCles: [] })
    )
    expect(push).toHaveBeenCalledWith('/prof/devoirs/d1')
  })

  it('sends the chosen sections when the reading is only part of the course', async () => {
    const user = userEvent.setup()
    render(<CreerDevoir />)
    await user.click(await screen.findByLabelText(/Un cours à lire/))
    await user.selectOptions(screen.getByLabelText('Cours publié'), 'co1')
    await user.click(await screen.findByLabelText('Pour aller plus loin'))
    await user.click(screen.getByLabelText('4e A (4e)'))
    await choisirJour(user)
    await user.click(bouton())
    expect(api.creerDevoir).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ sectionCles: ['s1'] })
    )
  })

  it('requires the text of a free instruction and sends no target', async () => {
    const user = userEvent.setup()
    render(<CreerDevoir />)
    await user.click(await screen.findByLabelText(/Une consigne libre/))
    expect(screen.queryByLabelText('Cours publié')).toBeNull()
    await user.click(screen.getByLabelText('4e A (4e)'))
    await user.type(screen.getByLabelText('Titre'), 'Matériel')
    await choisirJour(user)
    expect(bouton()).toBeDisabled()
    await user.type(screen.getByLabelText('Consigne'), 'Apporter le compas')
    await user.click(bouton())
    expect(api.creerDevoir).toHaveBeenCalledWith(expect.any(String), {
      classeIds: ['c1'],
      titre: 'Matériel',
      consigne: 'Apporter le compas',
      nature: 'consigne',
      echeanceAt: '2027-01-08T22:59:00.000Z',
    })
  })

  it('offers only written or paper library exercises as work to hand in', async () => {
    const user = userEvent.setup()
    render(<CreerDevoir />)
    await user.click(await screen.findByLabelText(/Un travail à rendre/))
    const select = screen.getByLabelText('Exercice de ma bibliothèque')
    expect(screen.getByRole('option', { name: /Rédaction/ })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /QCM/ })).toBeNull()
    await user.selectOptions(select, REDIGE.id)
    await user.click(screen.getByLabelText('4e B (4e)'))
    await choisirJour(user)
    await user.click(bouton())
    expect(api.creerDevoir).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        nature: 'rendu',
        exerciceBibliothequeId: REDIGE.id,
        titre: 'Rédaction',
      })
    )
  })

  it('opens from the library with the exercise and its nature chosen', async () => {
    render(<CreerDevoir exerciceInitial={REDIGE.id} />)
    expect(await screen.findByLabelText('Exercice de ma bibliothèque')).toHaveValue(REDIGE.id)
    expect(screen.getByLabelText(/Un travail à rendre/)).toBeChecked()
    expect(screen.getByLabelText('Titre')).toHaveValue('Rédaction')
  })

  it('shows the server’s refusal and lets the teacher try again', async () => {
    const user = userEvent.setup()
    api.creerDevoir.mockRejectedValue(
      new CoursApiError(400, 'Ce cours n’est pas publié pour toutes les classes choisies.')
    )
    render(<CreerDevoir />)
    await user.selectOptions(await screen.findByLabelText('Cours publié'), 'co1')
    await screen.findByLabelText('Calcule BC')
    await user.click(screen.getByLabelText('4e A (4e)'))
    await choisirJour(user)
    await user.click(bouton())
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ce cours n’est pas publié pour toutes les classes choisies.'
    )
    expect(bouton()).toBeEnabled()
    expect(push).not.toHaveBeenCalled()
  })

  it('cannot be sent without a class or a due date', async () => {
    const user = userEvent.setup()
    render(<CreerDevoir />)
    await user.selectOptions(await screen.findByLabelText('Cours publié'), 'co1')
    await screen.findByLabelText('Calcule BC')
    expect(bouton()).toBeDisabled()
    await user.click(screen.getByLabelText('4e A (4e)'))
    expect(bouton()).toBeDisabled()
    await choisirJour(user)
    expect(bouton()).toBeEnabled()
  })
})
