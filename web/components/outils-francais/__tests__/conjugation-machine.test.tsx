import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ConjugationMachine } from '../conjugation-machine'

const stage = () =>
  screen.getAllByRole('status').find((s) => s.tagName === 'P' && !s.className.includes('sr-only'))!
const pieces = () =>
  within(screen.getByRole('list', { name: 'Les morceaux du verbe' }))
    .getAllByRole('listitem')
    .map((li) => li.textContent)
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const type = (name: string, value: string) =>
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } })

describe('ConjugationMachine', () => {
  it('shows the form, its pieces and every person', () => {
    render(<ConjugationMachine />)
    expect(stage()).toHaveTextContent('nous venions')
    expect(pieces()).toEqual(['venradical', 'imarque de temps', 'onsmarque de personne'])
    expect(screen.getByRole('row', { name: /^ils/ })).toHaveTextContent('ils venaient')

    fireEvent.change(screen.getByRole('combobox', { name: 'Temps' }), {
      target: { value: 'conditionnel-present' },
    })
    press('je')
    expect(stage()).toHaveTextContent('je viendrais')
    expect(pieces()).toContain('rmarque du futur')
    expect(pieces()).toContain('aimarque de l’imparfait')
  })

  it('says when a mark is absent', () => {
    render(<ConjugationMachine initialTense="present" />)
    expect(pieces()).toContain('–rienmarque de temps')
  })

  it('takes a typed verb, suggests some, and refuses what it does not know', () => {
    render(<ConjugationMachine />)
    type('Verbe à l’infinitif', 'conn')
    const list = screen.getByRole('group', { name: 'Verbes proposés' })
    expect(within(list).getByRole('button', { name: 'connaitre' })).toBeVisible()

    type('Verbe à l’infinitif', 'blablater')
    press('Conjuguer')
    expect(screen.getByRole('alert')).toHaveTextContent('Je ne connais pas le verbe « blablater »')
    expect(stage()).toHaveTextContent('nous venions')

    type('Verbe à l’infinitif', 'se laver')
    press('Conjuguer')
    expect(screen.getByRole('alert')).toHaveTextContent('verbes pronominaux')

    type('Verbe à l’infinitif', 'connaître')
    press('Conjuguer')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(stage()).toHaveTextContent('nous connaissions')
  })

  it('agrees the participle and turns the verb passive', () => {
    render(<ConjugationMachine initialVerb="surprendre" initialTense="passe-compose" />)
    press('Voix passive')
    press('Sujet féminin')
    press('elles')
    expect(stage()).toHaveTextContent('elles ont été surprises')
  })

  it('keeps what a verb cannot do out of reach, and finds it again after', () => {
    render(<ConjugationMachine initialVerb="finir" initialTense="imperatif-present" />)
    expect(stage()).toHaveTextContent('finissons !')
    expect(screen.getByRole('button', { name: 'je' })).toBeDisabled()
    // « pouvoir » has no imperative: the machine shows its present.
    type('Verbe à l’infinitif', 'pouvoir')
    press('Conjuguer')
    expect(stage()).toHaveTextContent('nous pouvons')
    expect(screen.getByRole('button', { name: 'Voix passive' })).toBeDisabled()
    type('Verbe à l’infinitif', 'pleuvoir')
    press('Conjuguer')
    expect(stage()).toHaveTextContent('il pleut')
    press('finir')
    expect(stage()).toHaveTextContent('finissons !')
  })

  it('compares two tenses, then two verbs', () => {
    render(<ConjugationMachine initialTense="futur" />)
    press('Avec un autre temps')
    expect(screen.getByRole('columnheader', { name: 'conditionnel présent' })).toBeVisible()
    expect(screen.getByRole('list', { name: 'À remarquer' })).toHaveTextContent(
      'Le radical est le même'
    )
    // Choosing the second tense as the first one swaps them: never twice the same column.
    fireEvent.change(screen.getByRole('combobox', { name: 'Temps' }), {
      target: { value: 'conditionnel-present' },
    })
    expect(screen.getByRole('columnheader', { name: 'futur simple' })).toBeVisible()

    press('Avec un autre verbe')
    expect(screen.getByRole('columnheader', { name: 'finir, conditionnel présent' })).toBeVisible()
  })

  it('hides a piece, explains a wrong answer, then accepts the right one', () => {
    // 0.9999 picks the last question: the ending of « elles venaient ».
    render(<ConjugationMachine rng={() => 0.9999} />)
    press('Commencer le défi')
    const field = screen.getByRole('textbox', { name: /^la terminaison/ })
    expect(field).toHaveFocus()
    fireEvent.change(field, { target: { value: 'ait' } })
    press('Vérifier')
    expect(screen.getByText(/Presque/)).toBeVisible()
    expect(screen.queryByText(/Bien vu/)).toBeNull()
    fireEvent.change(field, { target: { value: 'aient' } })
    press('Vérifier')
    expect(screen.getByText(/Bien vu/)).toHaveTextContent('ils venaient')
    expect(screen.getByRole('button', { name: 'Question suivante' })).toHaveFocus()
    press('Question suivante')
    expect(screen.queryByText(/Bien vu/)).toBeNull()
  })

  it('has no challenge in a course', () => {
    render(<ConjugationMachine presentation="course" initialCompare="futur" />)
    expect(screen.queryByRole('heading', { name: 'Le défi' })).toBeNull()
    expect(screen.getByRole('columnheader', { name: 'futur simple' })).toBeVisible()
  })
})
