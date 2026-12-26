import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { nouveauBloc, type Bloc } from '@/lib/cours-editeur'
import { RepererMotsEditeur, suivreMots } from '../reperer-mots-editeur'

describe('suivreMots', () => {
  it.each([
    ['a word added before', 'Il court.', 'Hier il court.', [1], [2]],
    ['a word removed after', 'Il court vite.', 'Il court.', [1], [1]],
    ['the chosen word replaced', 'Il court.', 'Il marche.', [1], []],
  ])('follows %s', (_, avant, apres, choisis, attendu) =>
    expect(suivreMots(avant, apres, choisis)).toEqual(attendu)
  )
})

describe('RepererMotsEditeur', () => {
  it('marks the words to find by touching them', async () => {
    let courant: Bloc = nouveauBloc('exercise', 'pick-words')
    function Banc() {
      const [bloc, setBloc] = useState(courant)
      courant = bloc
      return <RepererMotsEditeur bloc={bloc} onModifier={(p) => setBloc((b) => ({ ...b, ...p }))} />
    }
    render(<Banc />)
    await userEvent.type(screen.getByLabelText('Texte à observer'), 'Il court vite')
    await userEvent.click(screen.getByRole('button', { name: 'vite' }))
    await userEvent.click(screen.getByRole('button', { name: 'court' }))
    expect(courant).toMatchObject({ passage: 'Il court vite', expected: [1, 2] })
    await userEvent.click(screen.getByRole('button', { name: 'vite' }))
    expect(courant.expected).toEqual([1])
  })
})
