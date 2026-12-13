import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LaboratoireProbabilites, ProbabilitySimulator } from '../probability-simulator'

const toujours = (valeur: number) => () => valeur
const statut = () => screen.getByRole('status')
const ligne = (nom: string | RegExp) =>
  within(screen.getByRole('table', { name: 'Résultats par issue' })).getByRole('row', { name: nom })
const cellules = (row: HTMLElement) =>
  within(row)
    .getAllByRole('cell')
    .map((c) => c.textContent)

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  )
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Simulateur de probabilités dans un cours', () => {
  it('cumule les lots de 10, 100 et 1 000 essais puis remet les résultats à zéro', () => {
    render(<ProbabilitySimulator rng={toujours(0)} />)

    expect(screen.getByRole('combobox', { name: 'Expérience' })).toHaveValue('die')
    expect(statut()).toHaveTextContent(/^0 essai$/)
    fireEvent.click(screen.getByRole('button', { name: 'Lancer 10 essais' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lancer 100 essais' }))
    fireEvent.click(screen.getByRole('button', { name: /Lancer 1\s000 essais/ }))
    expect(statut()).toHaveTextContent(/1\s110 essais/)
    expect(cellules(ligne(/^1/))[0]).toMatch(/1\s110/)

    fireEvent.click(screen.getByRole('button', { name: 'Remettre à zéro' }))
    expect(statut()).toHaveTextContent(/^0 essai$/)
  })

  it('affiche les probabilités exactes de l’urne et repart de zéro en changeant d’expérience', () => {
    render(<ProbabilitySimulator rng={toujours(0)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lancer 100 essais' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Expérience' }), {
      target: { value: 'urn' },
    })

    expect(statut()).toHaveTextContent(/^0 essai$/)
    expect(ligne(/Rouge/)).toHaveTextContent('3/5')
    expect(ligne(/Rouge/)).toHaveTextContent(/60\s?%/)
    expect(ligne(/Bleue/)).toHaveTextContent('2/5')
  })

  it('annonce le résultat d’un seul lancer', () => {
    render(<ProbabilitySimulator initialExperiment="coin" rng={toujours(0.9)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lancer une fois' }))
    expect(statut()).toHaveTextContent('1 essai, dernier résultat : Face')
  })
})

describe('Événement suivi', () => {
  it('additionne les probabilités des issues cochées et compte ses réalisations', () => {
    render(<ProbabilitySimulator rng={toujours(0.99)} />)
    const issues = screen.getByRole('group', { name: 'Issues de E' })

    // The event starts on the first outcome.
    expect(within(issues).getByRole('button', { name: '1' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Nombre pair' }))
    expect(within(issues).getByRole('button', { name: '1' })).toHaveAttribute(
      'aria-pressed',
      'false'
    )
    expect(within(issues).getByRole('button', { name: '6' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )

    const probabilite = screen.getByText('Probabilité de E').parentElement!
    expect(probabilite).toHaveTextContent('1/2')

    fireEvent.click(screen.getByRole('button', { name: 'Lancer 10 essais' }))
    const frequence = screen.getByText('Fréquence observée de E').parentElement!
    expect(frequence).toHaveTextContent(/100\s?%/)
    expect(frequence).toHaveTextContent('10 sur 10')
    expect(
      screen.getByRole('img', { name: /Après 10 essais, la fréquence observée de E est 100/ })
    ).toBeInTheDocument()

    fireEvent.click(within(issues).getByRole('button', { name: '6' }))
    expect(probabilite).toHaveTextContent('1/3')
    expect(frequence).toHaveTextContent('0 sur 10')
  })
})

describe('Simulateur de probabilités dans Explorer', () => {
  it('truque le dé et suit ses nouvelles probabilités', () => {
    render(<LaboratoireProbabilites rng={toujours(0)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Lancer 10 essais' }))

    fireEvent.click(screen.getByRole('button', { name: 'Truqué' }))
    expect(statut()).toHaveTextContent(/^0 essai$/)
    expect(ligne(/^6/)).toHaveTextContent('3/8')
    fireEvent.click(screen.getByRole('button', { name: '6 : un de plus' }))
    expect(ligne(/^6/)).toHaveTextContent('4/9')
    expect(ligne(/^1/)).toHaveTextContent('1/9')
  })

  it('compose une urne et refuse de tirer dans une urne vide', () => {
    render(<LaboratoireProbabilites rng={toujours(0)} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Urne' }))
    fireEvent.click(screen.getByRole('button', { name: 'Une couleur de plus' }))
    expect(ligne(/Orange/)).toHaveTextContent('1/6')

    for (let k = 0; k < 3; k++)
      fireEvent.click(screen.getByRole('button', { name: 'Rouge : un de moins' }))
    for (let k = 0; k < 2; k++)
      fireEvent.click(screen.getByRole('button', { name: 'Bleue : un de moins' }))
    fireEvent.click(screen.getByRole('button', { name: 'Orange : un de moins' }))

    expect(screen.getByText(/L’urne est vide/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Lancer une fois' })).toBeDisabled()
  })

  it('fait tourner une roue dont les secteurs suivent leur taille', () => {
    render(<LaboratoireProbabilites rng={toujours(0)} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Roue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Secteur A : un de plus' }))
    expect(ligne(/^A/)).toHaveTextContent('2/5')
    fireEvent.click(screen.getByRole('button', { name: 'Lancer une fois' }))
    expect(statut()).toHaveTextContent('1 essai, dernier résultat : A')
  })

  it('lance des essais tout seul jusqu’à la pause', () => {
    vi.useFakeTimers()
    render(<LaboratoireProbabilites rng={toujours(0)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Rapide' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lecture automatique' }))
    act(() => {
      vi.advanceTimersByTime(180 * 3)
    })
    expect(statut()).toHaveTextContent(/^30 essais$/)
    expect(statut()).toHaveAttribute('aria-live', 'off')

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    act(() => {
      vi.advanceTimersByTime(180 * 3)
    })
    expect(statut()).toHaveTextContent(/^30 essais$/)
    expect(statut()).toHaveAttribute('aria-live', 'polite')
  })
})

describe('Deux épreuves dans Explorer', () => {
  it('tire deux boules sans remise et montre l’arbre pondéré', () => {
    render(<LaboratoireProbabilites rng={toujours(0)} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Urne' }))
    fireEvent.click(screen.getByRole('button', { name: 'Tirer deux fois' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sans remise' }))

    expect(ligne(/R ; R/)).toHaveTextContent('3/10')
    expect(ligne(/B ; B/)).toHaveTextContent('1/10')
    expect(screen.getAllByRole('img', { name: /Arbre pondéré/ }).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: 'Lancer une fois' }))
    expect(statut()).toHaveTextContent(/1 essai, dernier résultat : \(R\s; R\)/)
  })

  it('lit deux dés par leur somme dans un tableau à double entrée', () => {
    render(<LaboratoireProbabilites rng={toujours(0)} />)
    fireEvent.click(screen.getByRole('button', { name: 'Deux fois' }))
    fireEvent.click(screen.getByRole('button', { name: 'Somme égale à 7' }))

    expect(screen.getByText('Probabilité de E').parentElement!).toHaveTextContent('1/6')
    const tableau = screen.getByRole('table', { name: /Tableau à double entrée/ })
    expect(within(tableau).getAllByText(/\(dans E\)/)).toHaveLength(6)

    fireEvent.click(screen.getByRole('button', { name: 'Le couple' }))
    expect(ligne(/^\(6 ; 6\)/)).toHaveTextContent('1/36')
  })
})
