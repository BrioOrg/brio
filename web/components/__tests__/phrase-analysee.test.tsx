import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PhraseAnalysee } from '../phrase-analysee'

describe('PhraseAnalysee', () => {
  it('names each group in reading order, without relying on colour', () => {
    render(
      <PhraseAnalysee
        spec={{
          text: '[Léa] [semble] [fatiguée].',
          groups: ['subject', 'verb', 'attribute'],
          agreements: [{ group: 3, with: 1 }],
          caption: 'Le verbe *semble* relie les deux.',
        }}
      />
    )
    const figure = screen.getByRole('figure')
    expect(figure.querySelector('p')?.textContent).toBe(
      'Léa (sujet)  semble (verbe)  fatiguée. (attribut du sujet) '
    )
    expect(screen.getByRole('list', { name: 'Accords' })).toHaveTextContent(
      '« fatiguée » s’accorde avec « Léa ».'
    )
    expect(figure).toHaveTextContent('Le verbe semble relie les deux.')
  })

  it('still shows the sentence when the block is broken', () => {
    render(<PhraseAnalysee spec={{ text: '[Il court.', groups: [] }} />)
    expect(screen.getByText('[Il court.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
  })
})
