import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { BlockRenderer } from '@/components/blocs/block-renderer'
import { BlocEditeur } from '@/components/prof/bloc-editeur'
import {
  blocsDeMatiere,
  brouillonVersApercu,
  contenuDepuisBrouillon,
  nouveauBloc,
  nouveauBrouillon,
  problemesBloc,
  type Bloc,
} from '@/lib/cours-editeur'

const published = (block: Bloc) => {
  const draft = nouveauBrouillon()
  return contenuDepuisBrouillon({
    ...draft,
    sections: [{ ...draft.sections[0], blocks: [block] }],
  }).sections[0].blocks[0]
}

function Harness({ type }: { type: 'conjugaison' | 'atelier-phrases' }) {
  const [draft] = useState(nouveauBrouillon)
  const [block, setBlock] = useState(() => nouveauBloc(type))
  const course = { ...draft, sections: [{ ...draft.sections[0], blocks: [block] }] }
  return (
    <>
      <BlocEditeur bloc={block} onModifier={(p) => setBlock((b) => ({ ...b, ...p }))} />
      <section aria-label="Aperçu élève">
        <BlockRenderer block={brouillonVersApercu(course).chapitre.sections[0].blocks[0]} apercu />
      </section>
    </>
  )
}

const preview = () => within(screen.getByRole('region', { name: 'Aperçu élève' }))
const set = (role: 'textbox' | 'combobox', name: string, value: string) =>
  fireEvent.change(screen.getAllByRole(role, { name })[0], { target: { value } })

describe('French tools in a course', () => {
  it('opens the machine on the verb and the tenses the teacher chose', () => {
    render(<Harness type="conjugaison" />)
    // Nothing to show until the verb is known.
    expect(preview().queryByRole('table')).toBeNull()
    set('textbox', 'Verbe à l’infinitif', 'venir')
    set('combobox', 'Temps', 'futur')
    set('combobox', 'Comparer avec (facultatif)', 'conditionnel-present')
    set('textbox', 'Consigne (facultative)', 'Compare les **radicaux**.')

    expect(preview().getByText('radicaux', { selector: 'strong' })).toBeVisible()
    expect(preview().getByRole('columnheader', { name: 'futur simple' })).toBeVisible()
    expect(preview().getByRole('columnheader', { name: 'conditionnel présent' })).toBeVisible()
  })

  it('opens the workshop on the sentence the teacher chose', () => {
    render(<Harness type="atelier-phrases" />)
    set('combobox', 'Phrase de départ', 'loup-silencieux')
    expect(preview().getByRole('group', { name: 'Groupes de la phrase' })).toHaveTextContent(
      'le loup'
    )
  })

  it('serves what the schema allows, and reports the rest before publication', () => {
    const verb = { ...nouveauBloc('conjugaison'), verb: ' venir ', compare: '', consigne: ' ' }
    expect(published(verb)).toEqual({
      id: verb.id,
      type: 'conjugaison',
      verb: 'venir',
      tense: 'imparfait',
    })
    expect(problemesBloc({ ...verb, verb: 'blablater', compare: undefined }, 's')).toContainEqual(
      expect.objectContaining({ champ: 'verb', gravite: 'bloquant' })
    )
    expect(problemesBloc(nouveauBloc('atelier-phrases'), 's')).toContainEqual(
      expect.objectContaining({ champ: 'sentence', gravite: 'bloquant' })
    )
  })

  it('stands with the French blocks, not with the maths tools', () => {
    const { contenu } = blocsDeMatiere('francais')
    expect(contenu.map((b) => b.type)).toEqual(
      expect.arrayContaining(['conjugaison', 'atelier-phrases'])
    )
  })
})
