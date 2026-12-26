import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { EcrireTexte } from '../ecrire-texte'
import { oublierTextes } from '@/lib/texte-en-cours'

const session = vi.hoisted(() => ({ getMoi: vi.fn() }))
vi.mock('@/lib/session', () => session)

const props = {
  id: 'ex-heros',
  prompt: 'Présente ton héros.',
  steps: ['Donne son nom.'],
  checklist: ['Mes verbes sont au passé.', 'On sait qui est le héros.'],
  solution: 'Malo avait douze ans.',
}

beforeEach(() => {
  window.sessionStorage.clear()
  session.getMoi.mockResolvedValue({ id: 'eleve-1' })
})
afterEach(() => vi.clearAllMocks())

describe('EcrireTexte', () => {
  it('guides, then offers the checklist, then the example, and never a verdict', async () => {
    render(<EcrireTexte {...props} />)
    expect(screen.getByText('Donne son nom.')).toBeInTheDocument()
    const fini = screen.getByRole('button', { name: 'J’ai fini, je me relis' })
    expect(fini).toBeDisabled()

    const zone = screen.getByRole('textbox', { name: 'Ton texte' })
    await userEvent.type(zone, 'Lou partit, dit-on, vers l’île.')
    expect(screen.getByText('5 mots')).toBeInTheDocument()
    expect(screen.queryByText('Malo avait douze ans.')).not.toBeInTheDocument()

    await userEvent.click(fini)
    expect(screen.getByText('Relis ton texte')).toHaveFocus()
    const point = screen.getByRole('checkbox', { name: 'Mes verbes sont au passé.' })
    await userEvent.click(point)
    expect(point).toBeChecked()
    await userEvent.click(point)
    expect(point).not.toBeChecked()
    expect(screen.queryByText('Malo avait douze ans.')).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Voir un exemple' }))
    expect(screen.getByText('Malo avait douze ans.')).toBeInTheDocument()
    expect(zone).toBeEnabled()
    expect(screen.queryByText(/bravo|juste|faux/i)).not.toBeInTheDocument()
  })

  it('keeps the text through a reload, for its author only, until logout', async () => {
    const premier = render(<EcrireTexte {...props} />)
    await userEvent.type(screen.getByRole('textbox'), 'Mon récit')
    await waitFor(() => expect(window.sessionStorage).toHaveLength(1))
    premier.unmount()

    const retour = render(<EcrireTexte {...props} />)
    expect(await screen.findByDisplayValue('Mon récit')).toBeInTheDocument()
    retour.unmount()

    session.getMoi.mockResolvedValue({ id: 'eleve-2' })
    const autre = render(<EcrireTexte {...props} />)
    await waitFor(() => expect(session.getMoi).toHaveBeenCalledTimes(3))
    expect(screen.getByRole('textbox')).toHaveValue('')
    autre.unmount()

    window.sessionStorage.setItem('autre-chose', 'x')
    oublierTextes()
    expect(Object.keys(window.sessionStorage)).toEqual(['autre-chose'])
  })
})
