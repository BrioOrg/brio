import type { ExtractSpec } from '@brio/content'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { Extrait } from '../extrait'
import { TexteLie } from '../texte-lie'

const spec: ExtractSpec = {
  layout: 'prose',
  author: 'Anonyme',
  work: 'Le Conte',
  passages: [{ text: 'Il entra.' }, { text: 'Une bête parut.' }],
  glossary: [{ term: 'bête', definition: 'un animal' }],
}

describe('Extrait', () => {
  it('numbers the passages and gives the source', () => {
    render(<Extrait spec={spec} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('figure')).toHaveTextContent('Anonyme, Le Conte')
  })

  it('opens and closes the meaning of a word', async () => {
    render(<Extrait spec={spec} />)
    const word = screen.getByRole('button', { name: 'bête' })
    await userEvent.click(word)
    expect(word).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/un animal/, { selector: 'p' })).toBeInTheDocument()
    await userEvent.click(word)
    expect(screen.queryByText(/un animal/, { selector: 'p' })).toBeNull()
  })
})

describe('TexteLie', () => {
  it('opens the text on the passages of the question, then gives the focus back', async () => {
    render(<TexteLie spec={spec} link={{ extract: 't', from: 2 }} />)
    const open = screen.getByRole('button', { name: 'Voir le texte (paragraphe 2)' })
    await userEvent.click(open)
    const items = within(screen.getByRole('dialog')).getAllByRole('listitem')
    expect(items[0]).not.toHaveClass('bg-warning/25')
    expect(items[1]).toHaveClass('bg-warning/25')
    await userEvent.keyboard('{Escape}')
    expect(open).toHaveFocus()
  })
})
