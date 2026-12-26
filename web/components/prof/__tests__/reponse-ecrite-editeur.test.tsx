import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { expect, it } from 'vitest'

import { nouveauBloc, type Bloc } from '@/lib/cours-editeur'
import { MotsAEcrireEditeur, TransformerEditeur } from '../reponse-ecrite-editeur'

let courant: Bloc
function Banc({ Editeur }: { Editeur: typeof MotsAEcrireEditeur }) {
  const [bloc, setBloc] = useState(courant)
  courant = bloc
  return <Editeur bloc={bloc} onModifier={(p) => setBloc((b) => ({ ...b, ...p }))} />
}

it('asks one answer per blank, with its other spellings', async () => {
  courant = nouveauBloc('exercise', 'typed-blank')
  render(<Banc Editeur={MotsAEcrireEditeur} />)
  await userEvent.type(screen.getByLabelText('Phrase à compléter'), 'La {{} est {{}.')
  await userEvent.type(screen.getByLabelText('Réponse du trou 1'), 'clé / clef')
  await userEvent.type(screen.getByLabelText('Réponse du trou 2'), 'là')
  expect(courant).toMatchObject({
    template: 'La {} est {}.',
    expected: [['clé', 'clef'], ['là']],
  })
  await userEvent.type(screen.getByLabelText('Phrase à compléter'), ' Et {{}')
  expect(courant.expected).toEqual([['clé', 'clef'], ['là'], []])
})

it('takes one accepted sentence per line', async () => {
  courant = nouveauBloc('exercise', 'rewrite')
  render(<Banc Editeur={TransformerEditeur} />)
  await userEvent.type(screen.getByLabelText('Phrase de départ'), 'Il dort.')
  await userEvent.type(
    screen.getByLabelText('Phrases acceptées'),
    'Ils dorment.{Enter}{Enter}Elles dorment.{Enter}Ils dorment.'
  )
  await userEvent.click(screen.getByLabelText('Majuscules obligatoires'))
  expect(courant).toMatchObject({
    source: 'Il dort.',
    expected: ['Ils dorment.', 'Elles dorment.'],
    caseSensitive: true,
  })
})
