import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useSerie } from '../serie-context'
import { SerieExercices } from '../serie-exercices'

function Question({ id }: { id: string }) {
  const signaler = useSerie()
  return (
    <>
      <button onClick={() => signaler?.(id, true)}>{`Bonne réponse ${id}`}</button>
      <button onClick={() => signaler?.(id, false)}>{`Mauvaise réponse ${id}`}</button>
    </>
  )
}

const exercice = (id: string, corrige = true) => ({
  id,
  section: `Section ${id}`,
  corrige,
  contenu: <Question id={id} />,
})
const clic = (name: string) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => vi.stubGlobal('scrollTo', vi.fn()))

describe('SerieExercices', () => {
  it('counts what was solved in this series and redoes only the rest', async () => {
    render(
      <SerieExercices
        titre="Le calcul"
        retourHref="/retour"
        depart={0}
        exercices={[exercice('a'), exercice('b'), exercice('papier', false)]}
      />
    )
    expect(screen.getByText('Exercice 1 sur 3')).toBeInTheDocument()
    await clic('Mauvaise réponse a')
    await clic('Bonne réponse a')
    // A wrong answer after the right one does not undo it.
    await clic('Mauvaise réponse a')
    await clic('Exercice suivant')
    expect(screen.getByRole('heading', { name: 'Section b' })).toHaveFocus()
    await clic('Passer')
    // On paper: nothing to check, so nothing to skip.
    await clic('Terminer la série')

    expect(screen.getByRole('heading', { name: 'Série terminée !' })).toHaveFocus()
    expect(screen.getByText('1 réussi sur 2')).toBeVisible()
    await clic('Reprendre l’exercice restant')
    expect(screen.getByText('Exercice 1 sur 1')).toBeInTheDocument()
    await clic('Bonne réponse b')
    await clic('Terminer la série')
    expect(screen.getByText('1 réussi sur 1')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Retour au chapitre' })).toHaveAttribute(
      'href',
      '/retour'
    )
  })

  it('judges a series opened on one exercise from there on, and never shows a zero score', async () => {
    render(
      <SerieExercices
        titre="Le calcul"
        retourHref="/retour"
        depart={1}
        exercices={[exercice('a'), exercice('b')]}
      />
    )
    expect(screen.getByRole('heading', { name: 'Section b' })).toBeVisible()
    await clic('Passer')
    expect(screen.queryByText(/réussi/)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reprendre l’exercice restant' })).toBeVisible()
  })
})
