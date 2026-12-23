import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Catalogue, CoursVisible } from '@/lib/api'

const mocks = vi.hoisted(() => ({ classId: 'class-a', list: vi.fn() }))
vi.mock('@/components/ma-classe/espace-classe', () => ({
  useClasseChoisie: () => ({ id: mocks.classId }),
}))
vi.mock('@/lib/exercices-rediges', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/exercices-rediges')>()),
  listLessonWrittenExercises: mocks.list,
}))

import { ClassExerciseLibrary } from '../class-exercise-library'
import { ExercicesBrio } from '@/components/entrainement/exercices-brio'

const catalogue: Catalogue = [
  {
    niveauCode: '5e',
    niveauLibelle: 'Cinquième',
    matieres: [
      {
        matiereCode: 'mathematiques',
        matiereLibelle: 'Mathématiques',
        chapitres: [
          { slug: 'calcul', titre: 'Calcul littéral', dureeEstimeeMinutes: 10, ordre: 1 },
        ],
      },
      { matiereCode: 'francais', matiereLibelle: 'Français', chapitres: [] },
    ],
  },
]
const course = (
  id: string,
  titre: string,
  matiereCode: string,
  classeIds = ['class-a']
): CoursVisible => ({
  id,
  titre,
  matiereCode,
  classeIds,
  niveauCode: '5e',
  enseignant: 'Mme Test',
  publieAt: '2026-12-15T10:00:00Z',
})
const courses = [
  course('math-a', 'Calcul littéral', 'mathematiques'),
  course('math-b', 'Géométrie', 'mathematiques'),
  course('french-a', 'Grammaire', 'francais'),
  course('private', 'Autre classe', 'mathematiques', ['class-b']),
]

beforeEach(() => {
  mocks.classId = 'class-a'
  mocks.list.mockReset()
  mocks.list.mockImplementation(({ coursId }: { coursId: string }) =>
    Promise.resolve([{ id: `exercise-${coursId}`, titre: `Exercice ${coursId}` }])
  )
  window.history.replaceState(null, '', '/ma-classe/exercices')
})

describe('teacher exercise library', () => {
  it('requires an explicit subject even when only one is available', async () => {
    render(<ClassExerciseLibrary cours={[courses[0]]} catalogue={catalogue} />)
    expect(screen.getByRole('heading', { name: 'Choisis une matière' })).toBeVisible()
    expect(mocks.list).not.toHaveBeenCalled()
    expect(screen.queryByText('Calcul littéral')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Mathématiques' }))
    expect(await screen.findByRole('link', { name: 'Exercice math-a' })).toBeVisible()
    expect(window.location.search).toBe('?classe=class-a&matiere=mathematiques')
  })

  it('groups only the selected class and subject courses', async () => {
    render(<ClassExerciseLibrary cours={courses} catalogue={catalogue} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mathématiques' }))
    const group = await screen.findByRole('region', { name: 'Calcul littéral' })
    expect(within(group).getByRole('link', { name: 'Exercice math-a' })).toHaveAttribute(
      'href',
      '/exercices-rediges/exercise-math-a?retour=%2Fma-classe%2Fexercices%3Fclasse%3Dclass-a%26matiere%3Dmathematiques'
    )
    expect(
      within(group).getByRole('link', { name: 'Revoir le cours : Calcul littéral' })
    ).toHaveAttribute('href', '/cours/math-a')
    expect(screen.getByRole('region', { name: 'Géométrie' })).toBeVisible()
    expect(screen.queryByText('Grammaire')).not.toBeInTheDocument()
    expect(screen.queryByText('Autre classe')).not.toBeInTheDocument()
    expect(mocks.list.mock.calls.map(([lesson]) => lesson)).toEqual([
      { coursId: 'math-a' },
      { coursId: 'math-b' },
    ])
  })

  it('identifies a future teacher subject by its actual code and fetches only that subject', async () => {
    render(
      <ClassExerciseLibrary
        cours={[...courses, course('spanish-a', 'Vocabulaire espagnol', 'espagnol')]}
        catalogue={catalogue}
      />
    )
    expect(screen.getByRole('button', { name: 'espagnol', exact: true })).toBeVisible()
    expect(mocks.list).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'espagnol', exact: true }))
    expect(await screen.findByRole('link', { name: 'Exercice spanish-a' })).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Calcul littéral' })).not.toBeInTheDocument()
    expect(mocks.list.mock.calls.map(([lesson]) => lesson)).toEqual([{ coursId: 'spanish-a' }])
  })

  it('clears the previous subject and aborts its request on class change', async () => {
    const view = render(<ClassExerciseLibrary cours={courses} catalogue={catalogue} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mathématiques' }))
    await screen.findByRole('link', { name: 'Exercice math-a' })
    const previousSignal = mocks.list.mock.calls[0][1] as AbortSignal
    mocks.classId = 'class-b'
    window.history.replaceState(null, '', '/ma-classe/exercices?classe=class-b')
    view.rerender(<ClassExerciseLibrary cours={courses} catalogue={catalogue} />)
    expect(previousSignal.aborted).toBe(true)
    expect(screen.getByRole('heading', { name: 'Choisis une matière' })).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Exercice math-a' })).not.toBeInTheDocument()
    expect(mocks.list).toHaveBeenCalledTimes(2)
    await userEvent.click(screen.getByRole('button', { name: 'Mathématiques' }))
    expect(await screen.findByRole('link', { name: 'Exercice private' })).toBeVisible()
  })

  it('restores a valid source context and rejects an unknown subject', async () => {
    window.history.replaceState(null, '', '/ma-classe/exercices?classe=class-a&matiere=inconnue')
    const view = render(<ClassExerciseLibrary cours={courses} catalogue={catalogue} />)
    expect(mocks.list).not.toHaveBeenCalled()
    view.unmount()
    window.history.replaceState(null, '', '/ma-classe/exercices?classe=class-a&matiere=francais')
    render(<ClassExerciseLibrary cours={courses} catalogue={catalogue} />)
    expect(await screen.findByRole('link', { name: 'Exercice french-a' })).toBeVisible()
    expect(mocks.list.mock.calls.map(([lesson]) => lesson)).toEqual([{ coursId: 'french-a' }])
  })

  it('shows a loading failure and retries without losing the subject', async () => {
    mocks.list.mockRejectedValueOnce(new Error('offline'))
    render(<ClassExerciseLibrary cours={[courses[0]]} catalogue={catalogue} />)
    await userEvent.click(screen.getByRole('button', { name: 'Mathématiques' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de charger')
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))
    await waitFor(() => expect(screen.getByRole('link', { name: 'Exercice math-a' })).toBeVisible())
    await userEvent.click(screen.getByRole('button', { name: 'Changer de matière' }))
    expect(screen.getByRole('heading', { name: 'Choisis une matière' })).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Exercice math-a' })).not.toBeInTheDocument()
  })
})

it('says which Brio exercises are done and preserves the source return URL', () => {
  const exercise = { niveau: '5e', matiere: 'mathematiques', slug: 'calcul' }
  render(
    <ExercicesBrio
      retour="/entrainement/5e/mathematiques/calcul"
      exercices={[
        { ...exercise, id: 'public', titre: 'Le jardin', remis: false },
        { ...exercise, id: 'done', titre: 'La piscine', remis: true },
      ]}
    />
  )
  expect(screen.getByRole('list', { name: 'Exercices Brio' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Le jardin Ouvrir' })).toHaveAttribute(
    'href',
    '/exercices-rediges/public?retour=%2Fentrainement%2F5e%2Fmathematiques%2Fcalcul'
  )
  expect(screen.getByRole('link', { name: 'La piscine Fait' })).toBeVisible()
})
