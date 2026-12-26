import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ChapterInteractionProvider } from '@/components/chapter-interaction-context'
import { ExerciceWidget } from '@/components/exercice-widget'

vi.mock('@/lib/api', () => ({ soumettre: vi.fn() }))

const afficher = () =>
  render(
    <ChapterInteractionProvider>
      <ExerciceWidget
        exerciceId="ex-1"
        exerciseType="pick-words"
        prompt="Touche les verbes."
        passage="Elle entre et sourit."
      />
    </ChapterInteractionProvider>
  )
const mot = (name: RegExp) => screen.getByRole('button', { name })

describe('ExerciceWidget — pick-words', () => {
  beforeEach(() => vi.clearAllMocks())

  it('asks for a word before sending', async () => {
    const { soumettre } = await import('@/lib/api')
    afficher()
    await userEvent.click(mot(/vérifier/i))
    expect(screen.getByRole('alert')).toHaveTextContent('Touche au moins un mot du texte.')
    expect(soumettre).not.toHaveBeenCalled()
  })

  it('sends the ranks, then says words are missing without saying which', async () => {
    const { soumettre } = await import('@/lib/api')
    vi.mocked(soumettre).mockResolvedValue({
      correct: false,
      choiceFeedback: [{ choiceId: '1', correct: true }],
    } as never)
    afficher()
    await userEvent.click(mot(/^et$/))
    await userEvent.click(mot(/^et$/))
    await userEvent.click(mot(/^entre$/))
    expect(mot(/^entre$/)).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(mot(/vérifier/i))
    await waitFor(() => expect(soumettre).toHaveBeenCalledWith('ex-1', { words: [1] }))
    expect(await screen.findByText('Tes mots sont justes, mais il en manque.')).toBeVisible()
    expect(mot(/^entre \(juste\)$/)).toBeDisabled()
    expect(mot(/^sourit$/)).toBeDisabled()
  })
})
