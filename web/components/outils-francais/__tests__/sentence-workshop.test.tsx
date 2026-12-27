import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SentenceWorkshop } from '../sentence-workshop'

const tiles = () => within(screen.getByRole('group', { name: 'Groupes de la phrase' }))
const pick = (name: string) => fireEvent.click(tiles().getByRole('button', { name }))
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const bench = () => within(screen.getByRole('region', { name: 'Teste les groupes' }))
const result = () => bench().getByRole('status')
const seen = () => screen.getByRole('region', { name: 'Ce que tu as observé' })

describe('SentenceWorkshop', () => {
  it('needs a group before a test', () => {
    render(<SentenceWorkshop initialSentence="potier-four" />)
    expect(screen.getByRole('button', { name: 'Supprimer' })).toBeDisabled()
    pick('le four')
    expect(screen.getByRole('button', { name: 'Supprimer' })).toBeEnabled()
    expect(tiles().getByRole('button', { name: 'le four' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('removes a group, says what it does, and puts it back', () => {
    render(<SentenceWorkshop initialSentence="potier-four" />)
    pick('chaque matin')
    press('Supprimer')
    expect(result()).toHaveTextContent('Le potier du village allume le four.')
    expect(result()).toHaveTextContent('La phrase se dit.')
    pick('le four')
    press('Supprimer')
    expect(result()).toHaveTextContent('La phrase ne se dit pas.')
    expect(seen()).toHaveTextContent('ne se supprime pas')
    press('Remettre « le four »')
    expect(result()).toHaveTextContent('La phrase se dit.')
    press('Phrase de départ')
    expect(result()).toHaveTextContent('Chaque matin, le potier du village allume le four.')
  })

  it('moves a group with the arrows', () => {
    render(<SentenceWorkshop initialSentence="potier-four" />)
    pick('chaque matin')
    expect(screen.getByRole('button', { name: 'Déplacer vers la gauche' })).toBeDisabled()
    press('Déplacer vers la droite')
    expect(result()).toHaveTextContent('Le potier du village, chaque matin, allume le four.')
    expect(seen()).toHaveTextContent('se déplace')
  })

  it('replaces and frames a group, without naming it', () => {
    render(<SentenceWorkshop initialSentence="potier-four" />)
    pick('le four')
    press(/Encadrer/)
    expect(result()).toHaveTextContent(
      'C’est le four que le potier du village allume chaque matin.'
    )
    press('Remplacer par un pronom')
    expect(result()).toHaveTextContent('Chaque matin, le potier du village l’allume.')
    expect(tiles().queryByRole('button', { name: 'le four' })).toBeNull()
    expect(seen()).toHaveTextContent('« C’est… que »')
    expect(seen()).not.toHaveTextContent(/COD/)
  })

  it('checks the names, points to a test when one is wrong, then gives the answers', () => {
    render(<SentenceWorkshop initialSentence="guide-sommet" />)
    const naming = within(screen.getByRole('region', { name: 'Nomme les groupes' }))
    const choose = (group: string, value: string) =>
      fireEvent.change(naming.getByRole('combobox', { name: `« ${group} »` }), {
        target: { value },
      })
    expect(naming.getByRole('button', { name: 'Vérifier' })).toBeDisabled()
    choose('la guide', 'subject')
    choose('le sommet', 'adverbial')
    press('Vérifier')
    expect(naming.getByText('Bien vu !')).toBeVisible()
    expect(naming.getByText(/Remplace ce groupe par un pronom/)).toBeVisible()
    expect(naming.getByRole('status')).toHaveTextContent('Il reste des groupes à nommer')

    choose('le sommet', 'direct-object')
    expect(naming.queryByText(/Pas tout à fait/)).toBeNull()
    choose('montre', 'verb')
    press('Vérifier')
    expect(naming.getByRole('status')).toHaveTextContent('Tu as nommé tous les groupes')
  })

  it('gives the answers on request, after a try only', () => {
    render(<SentenceWorkshop initialSentence="guide-sommet" />)
    expect(screen.queryByRole('button', { name: 'Voir les réponses' })).toBeNull()
    fireEvent.change(screen.getByRole('combobox', { name: '« montre »' }), {
      target: { value: 'subject' },
    })
    press('Vérifier')
    press('Voir les réponses')
    expect(screen.getByRole('combobox', { name: '« le sommet »' })).toHaveValue('direct-object')
  })

  it('transforms the sentence and marks what changed', () => {
    const { container } = render(<SentenceWorkshop initialSentence="potier-four" />)
    press('Nombre du sujet')
    const marks = [...container.querySelectorAll('mark')].map((m) => m.textContent)
    expect(marks).toEqual(['les', 'potiers', 'allument'])
  })

  it('starts again with another sentence, at the level of the student', () => {
    render(<SentenceWorkshop initialLevel="5e" />)
    expect(screen.getByRole('combobox', { name: 'Phrase' })).toHaveValue('potier-four')
    pick('chaque matin')
    press('Supprimer')
    press('Phrase suivante')
    expect(result()).toHaveTextContent('L’apprentie parle au potier.')
    expect(seen()).toHaveTextContent('Tes tests s’écriront ici')
    press('4e')
    expect(screen.getByRole('combobox', { name: 'Phrase' })).toHaveValue('cloche-affaires')
  })
})
