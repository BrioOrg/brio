import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { nouveauBloc, problemesBrouillon, type Bloc } from '@/lib/cours-editeur'
import { ExtraitEditeur } from '../extrait-editeur'
import { LienTexteEditeur } from '../lien-texte-editeur'

let courant: Bloc
function Banc({ initial, lien }: { initial: Bloc; lien?: boolean }) {
  const [bloc, setBloc] = useState(initial)
  courant = bloc
  const props = { bloc, onModifier: (p: object) => setBloc((b) => ({ ...b, ...p })) }
  return lien ? (
    <LienTexteEditeur {...props} extraits={[{ id: 't', nom: 'Le Conte', passages: 2 }]} />
  ) : (
    <ExtraitEditeur {...props} />
  )
}

describe('ExtraitEditeur', () => {
  it('splits the pasted text, and splits it again when the layout changes', async () => {
    render(<Banc initial={nouveauBloc('extract')} />)
    await userEvent.type(screen.getByLabelText('Texte'), 'Un{Enter}deux{Enter}{Enter}Trois')
    expect(courant.passages).toEqual([{ text: 'Un deux' }, { text: 'Trois' }])
    await userEvent.click(screen.getByRole('button', { name: 'Poème' }))
    expect(courant.passages).toHaveLength(3)
  })
})

describe('LienTexteEditeur', () => {
  it('links a question to passages of a text, then unlinks it', async () => {
    render(<Banc initial={{ id: 'q', type: 'exercise' }} lien />)
    await userEvent.selectOptions(screen.getByLabelText('Texte lié'), 'Le Conte')
    await userEvent.type(screen.getByLabelText('du passage'), '2')
    expect(courant.about).toEqual({ extract: 't', from: 2 })
    await userEvent.selectOptions(screen.getByLabelText('Texte lié'), 'Aucun')
    expect(courant.about).toBeUndefined()
  })
})

describe('problemesBrouillon', () => {
  it('reports a question whose text was deleted', () => {
    const question = { ...nouveauBloc('exercise', 'short-answer'), about: { extract: 'absent' } }
    const problemes = problemesBrouillon({
      schemaVersion: 1,
      id: 'c',
      title: 'C',
      sections: [{ id: 's', title: 'S', kind: 'lesson', blocks: [question] }],
    })
    expect(problemes.map((p) => p.code)).toContain('EXTRACT_NOT_FOUND')
  })
})
