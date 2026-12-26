import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'

import { nouveauBloc, type Bloc } from '@/lib/cours-editeur'
import { PhraseEditeur, suivreGroupe } from '../phrase-editeur'

let courant: Bloc
function Banc() {
  const [bloc, setBloc] = useState(courant)
  courant = bloc
  return <PhraseEditeur bloc={bloc} onModifier={(p) => setBloc((b) => ({ ...b, ...p }))} />
}
const bouton = (name: string | RegExp) => screen.getByRole('button', { name })
const analysee = () => ({
  ...nouveauBloc('sentence'),
  text: '[Les enfants] [mangent] une pomme.',
  groups: ['subject', 'verb'],
  agreements: [{ group: 2, with: 1 }],
})

describe('suivreGroupe', () => {
  const avant = 'Les enfants mangent une pomme.'
  it.each([
    ['a word added before', 'Hier les enfants mangent une pomme.', [2, 2], [3, 3]],
    ['a word added right before', 'Les enfants ne mangent une pomme.', [2, 2], [3, 3]],
    ['a word added right after', 'Les enfants mangent vite une pomme.', [2, 2], [2, 2]],
    ['a word added inside', 'Les petits enfants mangent une pomme.', [0, 1], [0, 2]],
    ['its last word corrected', 'Les élèves mangent une pomme.', [0, 1], [0, 1]],
    ['an edit over its end', 'Les chats dorment une pomme.', [0, 1], null],
    ['its words removed', 'Les enfants une pomme.', [2, 2], null],
  ])('%s', (_, apres, [from, to], attendu) =>
    expect(suivreGroupe(avant, apres, { from, to, role: 'verb' })).toEqual(
      attendu && { from: attendu[0], to: attendu[1], role: 'verb' }
    )
  )
})

describe('PhraseEditeur', () => {
  beforeEach(() => {
    courant = nouveauBloc('sentence')
  })

  it('names a group from its first and last words, then links two groups', async () => {
    render(<Banc />)
    await userEvent.type(screen.getByLabelText('Phrase'), 'Les enfants mangent.')
    await userEvent.click(bouton('mangent'))
    await userEvent.click(bouton('verbe'))
    await userEvent.click(bouton('enfants'))
    await userEvent.click(bouton('Les'))
    await userEvent.click(bouton('sujet'))
    expect(courant).toMatchObject({
      text: '[Les enfants] [mangent].',
      groups: ['subject', 'verb'],
    })
    await userEvent.click(bouton(/^mangent/))
    await userEvent.selectOptions(screen.getByLabelText('S’accorde avec'), 'Les enfants')
    expect(courant.agreements).toEqual([{ group: 2, with: 1 }])
    await userEvent.selectOptions(screen.getByLabelText('S’accorde avec'), 'Aucun groupe')
    expect(courant.agreements).toBeUndefined()
  })

  it('renames a group and keeps its agreement', async () => {
    courant = analysee()
    render(<Banc />)
    await userEvent.click(bouton(/^enfants/))
    await userEvent.click(bouton('nom'))
    expect(courant).toMatchObject({
      groups: ['noun', 'verb'],
      agreements: [{ group: 2, with: 1 }],
    })
  })

  it('removes a group with its agreement', async () => {
    courant = analysee()
    render(<Banc />)
    await userEvent.click(bouton(/^enfants/))
    await userEvent.click(bouton('Retirer ce groupe'))
    expect(courant).toMatchObject({ text: 'Les enfants [mangent] une pomme.', groups: ['verb'] })
    expect(courant.agreements).toBeUndefined()
  })

  it('keeps the groups when words are written around them', async () => {
    courant = analysee()
    render(<Banc />)
    const phrase = screen.getByLabelText('Phrase')
    await userEvent.type(phrase, 'Hier, ', { initialSelectionStart: 0, initialSelectionEnd: 0 })
    expect(courant).toMatchObject({
      text: 'Hier, [Les enfants] [mangent] une pomme.',
      agreements: [{ group: 2, with: 1 }],
    })
  })

  it('never lets a new group run over a named one', async () => {
    courant = analysee()
    render(<Banc />)
    await userEvent.click(bouton('une'))
    await userEvent.click(bouton('pomme'))
    await userEvent.click(bouton('COD'))
    expect(courant.text).toBe('[Les enfants] [mangent] [une pomme].')
    expect(courant.agreements).toEqual([{ group: 2, with: 1 }])
  })
})
