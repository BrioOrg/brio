import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ChapterInteractionProvider } from '@/components/chapter-interaction-context'
import { ExerciceWidget } from '@/components/exercice-widget'
import { soumettre } from '@/lib/api'

vi.mock('@/lib/api', () => ({ soumettre: vi.fn() }))

const afficher = (props: {
  exerciseType: string
  prompt: string
  template?: string
  source?: string
}) =>
  render(
    <ChapterInteractionProvider>
      <ExerciceWidget exerciceId="ex-1" {...props} />
    </ChapterInteractionProvider>
  )
const repondre = (correct: boolean, verdicts: boolean[]) =>
  vi.mocked(soumettre).mockResolvedValue({
    correct,
    choiceFeedback: verdicts.map((v, i) => ({ choiceId: String(i), correct: v })),
  } as never)
const verifier = () => userEvent.click(screen.getByRole('button', { name: /vérifier/i }))

beforeEach(() => vi.clearAllMocks())

describe('ExerciceWidget — typed-blank', () => {
  const props = {
    exerciseType: 'typed-blank',
    prompt: 'Conjugue au présent.',
    template: 'Nous (finir) {} et vous (partir) {}.',
  }

  it('asks for every blank before sending', async () => {
    afficher(props)
    await userEvent.type(screen.getByLabelText('Trou 2'), 'partez')
    await verifier()
    expect(screen.getByRole('alert')).toHaveTextContent('Remplis tous les trous.')
    expect(soumettre).not.toHaveBeenCalled()
  })

  it('says which blank is wrong, then gives the words back to correct', async () => {
    repondre(false, [false, true])
    afficher(props)
    const trou = screen.getByLabelText('Trou 1')
    expect(trou).toHaveAttribute('spellcheck', 'false')
    expect(trou).toHaveAttribute('autocorrect', 'off')
    await userEvent.type(trou, 'finisson')
    await userEvent.type(screen.getByLabelText('Trou 2'), 'partez')
    await verifier()
    await waitFor(() =>
      expect(soumettre).toHaveBeenCalledWith('ex-1', { blanks: ['finisson', 'partez'] })
    )
    expect(await screen.findByText('Ce qui est barré est à corriger.')).toBeVisible()
    expect(screen.getByText('finisson')).toHaveTextContent('finisson (à corriger)')
    expect(screen.getByText('partez')).toHaveTextContent('partez (juste)')
    await userEvent.click(screen.getByRole('button', { name: /réessayer/i }))
    expect(screen.getByLabelText('Trou 1')).toHaveValue('finisson')
  })
})

describe('ExerciceWidget — rewrite', () => {
  const props = {
    exerciseType: 'rewrite',
    prompt: 'Mets la phrase au pluriel.',
    source: 'Le cheval galope.',
  }

  it('shows the sentence, checks on Entrée and marks the words', async () => {
    repondre(false, [true, false, true])
    afficher(props)
    expect(screen.getByText('Le cheval galope.')).toBeVisible()
    await userEvent.type(screen.getByLabelText('Ta phrase'), 'Les  chevals galopent !{Enter}')
    await waitFor(() =>
      expect(soumettre).toHaveBeenCalledWith('ex-1', { text: 'Les chevals galopent !' })
    )
    const phrase = await screen.findByLabelText('Ta phrase')
    expect(phrase.textContent).toBe('Les (juste) chevals (à corriger) galopent (juste) !')
    await userEvent.click(screen.getByRole('button', { name: /réessayer/i }))
    expect(screen.getByLabelText('Ta phrase')).toHaveValue('Les  chevals galopent !')
  })

  it('announces a missing word without naming it', async () => {
    repondre(false, [true, true])
    afficher(props)
    await userEvent.type(screen.getByLabelText('Ta phrase'), 'Les galopent')
    await verifier()
    expect(await screen.findByText('Tes mots sont justes, mais il en manque.')).toBeVisible()
  })

  it('asks for a sentence before sending', async () => {
    afficher(props)
    await userEvent.type(screen.getByLabelText('Ta phrase'), ' ?')
    await verifier()
    expect(screen.getByRole('alert')).toHaveTextContent('Écris ta phrase.')
    expect(soumettre).not.toHaveBeenCalled()
  })
})
