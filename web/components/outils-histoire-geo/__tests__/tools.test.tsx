import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { Planisphere } from '../planisphere'
import { TimeLine } from '../time-line'

const region = (name: string) => within(screen.getByRole('region', { name }))

describe('Planisphere', () => {
  it('compares two regions on the globe and on the map', async () => {
    const user = userEvent.setup()
    render(<Planisphere />)
    const compare = region('Compare deux surfaces')
    expect(compare.getByRole('status').textContent).toMatch(
      /l’Afrique a une surface 14 fois plus grande que le Groenland.*à peu près la même surface/
    )
    await user.click(screen.getByRole('button', { name: 'Peters' }))
    expect(compare.getByRole('status').textContent).not.toMatch(/la même surface/)
    expect(screen.getByRole('img', { name: /projection Peters/ })).toBeTruthy()
  })

  it('says when a projection cuts a region instead of comparing it', async () => {
    const user = userEvent.setup()
    render(<Planisphere />)
    await user.click(screen.getByRole('button', { name: 'Lambert' }))
    expect(region('Compare deux surfaces').getByRole('status').textContent).toMatch(
      /on ne peut pas comparer/
    )
  })

  it('asks a landmark, explains a mistake without the answer, then goes on', async () => {
    const user = userEvent.setup()
    render(<Planisphere rng={() => 0} />)
    const quiz = region('Le défi')
    await user.click(quiz.getByRole('button', { name: 'Commencer le défi' }))
    // With a constant 0, the first landmark is the Arctic circle.
    await user.click(quiz.getByRole('button', { name: 'Tropique du Capricorne' }))
    expect(quiz.getByRole('status').textContent).toMatch(/^Presque/)
    expect(quiz.getByRole('status').textContent).not.toMatch(/arctique/i)
    await user.click(quiz.getByRole('button', { name: 'Cercle polaire arctique' }))
    expect(quiz.getByRole('status').textContent).toMatch(/Bien vu/)
    const next = quiz.getByRole('button', { name: 'Question suivante' })
    expect(document.activeElement).toBe(next)
    await user.click(next)
    expect(quiz.queryByText(/Bien vu/)).toBeNull()
  })
})

describe('TimeLine', () => {
  const century = () => region('Dans quel siècle ?').getByRole('status').textContent

  it('gives the century, the millennium and the period of a year', async () => {
    const user = userEvent.setup()
    render(<TimeLine today={2026} />)
    expect(century()).toMatch(/XVIIIe siècle.*IIe millénaire, Époque contemporaine/)
    const field = screen.getByLabelText('Année')
    await user.clear(field)
    await user.type(field, '52')
    await user.click(
      within(screen.getByRole('group', { name: 'Année : avant ou après Jésus-Christ' })).getByRole(
        'button',
        { name: 'av. J.-C.' }
      )
    )
    expect(century()).toMatch(/Ier siècle av. J.-C..*Antiquité/)
  })

  it('refuses the year 0 and the future', async () => {
    const user = userEvent.setup()
    render(<TimeLine today={2026} />)
    const field = screen.getByLabelText('Année')
    await user.clear(field)
    await user.type(field, '0')
    expect(screen.getByText(/L’année 0 n’existe pas/)).toBeTruthy()
    await user.clear(field)
    await user.type(field, '3000')
    expect(screen.getByText('La frise s’arrête en 2026.')).toBeTruthy()
  })

  it('counts the years across the birth of Jesus Christ', () => {
    render(<TimeLine today={2026} />)
    expect(region('Combien d’années entre deux dates ?').getByRole('status').textContent).toMatch(
      /^527 ans/
    )
  })
})
