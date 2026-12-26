import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { ImageLegendee, ImageLiee } from '../image-legendee'

const spec = {
  asset: 'images/chapitre/vague.webp',
  alt: 'Une vague au-dessus de trois barques.',
  caption: 'La mer',
  credit: 'Musée, domaine public',
  width: 1400,
  height: 941,
}

describe('ImageLegendee', () => {
  it('shows the picture with its description, caption and credit', () => {
    render(<ImageLegendee spec={spec} />)
    expect(screen.getByRole('img', { name: spec.alt })).toHaveAttribute(
      'src',
      '/images/chapitre/vague.webp'
    )
    expect(screen.getByRole('figure')).toHaveTextContent('La merMusée, domaine public')
  })

  it('never loads an outside address: the description replaces the picture', () => {
    render(<ImageLegendee spec={{ ...spec, asset: 'https://ailleurs.fr/a.webp' }} />)
    expect(screen.queryByRole('img')).toBeNull()
    expect(screen.getByText(spec.alt)).toBeInTheDocument()
  })
})

describe('ImageLiee', () => {
  it('opens the picture over the question, then gives the focus back', async () => {
    render(<ImageLiee spec={spec} />)
    const open = screen.getByRole('button', { name: 'Voir l’image' })
    await userEvent.click(open)
    const dialog = screen.getByRole('dialog', { name: 'L’image' })
    expect(within(dialog).getByRole('img', { name: spec.alt })).toBeInTheDocument()
    expect(within(dialog).getByRole('region', { name: 'Image entière' })).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Agrandir' }))
    expect(within(dialog).getByRole('region', { name: /agrandie/ })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    expect(open).toHaveFocus()
  })
})
