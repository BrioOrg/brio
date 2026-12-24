import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { WrittenExercise } from '@/lib/exercices-rediges'
import { SceneExercise } from '../scene-exercise'

const exercise: WrittenExercise = {
  id: 'c04b7811-a470-464e-876d-b1b44d78d002',
  version: 1,
  titre: 'Le périmètre du jardin',
  enonce: 'Écris une expression de son périmètre.',
  cloture: false,
  scene: 'jardin',
}
const steps = [
  { texte: 'On réduit dans la parenthèse', formule: '= 2(2x + 3)' },
  { texte: 'On développe', formule: '= 4x + 6' },
]
const done = (correct: boolean, extra = {}): WrittenExercise => ({
  ...exercise,
  corrige: 'Le corrigé en une phrase.',
  etapesCorrige: steps,
  soumission: { reponse: '4x+6', correct, remisAt: '2026-12-23T10:00:00Z', photo: false },
  ...extra,
})

function show(initialExercise: WrittenExercise) {
  return render(
    <SceneExercise
      initialExercise={initialExercise}
      returnHref="/entrainement"
      returnLabel="Retour aux exercices"
      lessonHref="/5e/mathematiques/developper-reduire"
      lessonTitle="Développer"
    />
  )
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('SceneExercise', () => {
  it('stages the statement and gives no solution before the answer is handed in', () => {
    show(exercise)
    expect(screen.getByRole('img', { name: /Un jardin rectangulaire/ })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Corrigé' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Remettre ma réponse' })).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Revoir le cours : Développer' })).toHaveAttribute(
      'href',
      '/5e/mathematiques/developper-reduire'
    )
  })

  it('hands in the answer, then shows the steps and moves the focus to the result', async () => {
    const fetchMock = vi.fn(async (url: string) =>
      Response.json(url.includes('csrf') ? { token: 't', headerName: 'X' } : done(true))
    )
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()
    show(exercise)
    await user.type(screen.getByRole('textbox', { name: 'Ta réponse' }), '4x+6')
    await user.click(screen.getByRole('button', { name: 'Remettre ma réponse' }))

    const result = await screen.findByRole('region', { name: 'Ta réponse et le corrigé' })
    await waitFor(() => expect(result).toHaveFocus())
    expect(within(result).getByText('Bien vu !')).toBeInTheDocument()
    expect(within(result).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('never celebrates a wrong answer, and falls back to the written solution without steps', () => {
    show(done(false, { etapesCorrige: null, scene: null }))
    expect(screen.queryByText('Bien vu !')).toBeNull()
    expect(screen.getByText('Pas tout à fait')).toBeInTheDocument()
    expect(screen.getByText('Le corrigé en une phrase.')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /jardin/ })).toBeNull()
  })
})
