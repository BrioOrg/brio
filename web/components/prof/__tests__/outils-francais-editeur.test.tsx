import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { BlockRenderer } from '@/components/blocs/block-renderer'
import { BlocEditeur } from '@/components/prof/bloc-editeur'
import {
  apercuBloc,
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

  it('starts empty, on the imparfait for the machine', () => {
    expect(nouveauBloc('conjugaison')).toEqual({
      id: expect.any(String),
      type: 'conjugaison',
      verb: '',
      tense: 'imparfait',
    })
    expect(nouveauBloc('atelier-phrases')).toEqual({
      id: expect.any(String),
      type: 'atelier-phrases',
      sentence: '',
    })
  })

  it('keeps the second tense and the instruction when they are filled in', () => {
    const verb = {
      ...nouveauBloc('conjugaison'),
      verb: 'venir',
      compare: 'futur',
      consigne: 'Compare.',
    }
    expect(published(verb)).toEqual(verb)
    const workshop = { ...nouveauBloc('atelier-phrases'), sentence: 'potier-four' }
    expect(published({ ...workshop, consigne: 'Teste.' })).toEqual({
      ...workshop,
      consigne: 'Teste.',
    })
    expect(published({ ...workshop, consigne: ' ' })).toEqual(workshop)
    // A draft saved with something else than text is left for the checks to report.
    expect(published({ ...verb, verb: 3 })).toMatchObject({ verb: 3 })
  })

  it('names each problem, and has none once the block is filled in', () => {
    expect(problemesBloc(nouveauBloc('conjugaison'), 's')).toContainEqual(
      expect.objectContaining({ code: 'CONJUGATION_INVALID', champ: 'verb' })
    )
    expect(problemesBloc(nouveauBloc('atelier-phrases'), 's')).toContainEqual(
      expect.objectContaining({ code: 'WORKSHOP_INVALID', champ: 'sentence' })
    )
    expect(problemesBloc({ ...nouveauBloc('conjugaison'), verb: 'venir' }, 's')).toEqual([])
    expect(
      problemesBloc({ ...nouveauBloc('atelier-phrases'), sentence: 'potier-four' }, 's')
    ).toEqual([])
  })

  it('sums up the machine by its verb in the plan of the course', () => {
    const block = nouveauBloc('conjugaison')
    expect(apercuBloc({ ...block, verb: 'venir' })).toBe('venir')
    expect(apercuBloc({ ...block, verb: 3 })).toBe('Machine à conjuguer')
    expect(apercuBloc(block)).toBe('Machine à conjuguer')
    // Only the machine has a verb to show.
    expect(apercuBloc({ ...nouveauBloc('prose'), verb: 'venir' })).toBe('Texte')
  })

  it('stands with the French blocks, not with the maths tools', () => {
    const { contenu } = blocsDeMatiere('francais')
    expect(contenu.map((b) => b.type)).toEqual(
      expect.arrayContaining(['conjugaison', 'atelier-phrases'])
    )
  })
})
