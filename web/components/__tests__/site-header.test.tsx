import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

// The account and progression parts of the bar fetch on mount; they are not under test here.
vi.mock('@/components/session-actions', () => ({ SessionActions: () => null }))
vi.mock('@/components/xp-badge', () => ({ XpBadge: () => null }))
vi.mock('@/components/streak-badge', () => ({ StreakBadge: () => null }))

import { SiteHeader } from '../site-header'
import { ShellContext } from '../shell-context'

describe('SiteHeader', () => {
  it('has no theme control: the theme choice lives on the Paramètres page (#284)', () => {
    render(<SiteHeader crumbs={[{ label: 'Paramètres' }]} />)
    expect(screen.queryByRole('button', { name: /Thème/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/Thème/)).not.toBeInTheDocument()
  })

  it('keeps the burger menu, the way to Paramètres', () => {
    render(<SiteHeader />)
    expect(screen.getByRole('button', { name: 'Menu' })).toBeInTheDocument()
  })
})

it('omits redundant section labels under the primary navigation', () => {
  render(
    <ShellContext.Provider value={true}>
      <SiteHeader crumbs={[{ label: 'Annales' }]} />
    </ShellContext.Provider>
  )
  expect(screen.queryByRole('navigation', { name: "Fil d'ariane" })).toBeNull()
})

it('keeps useful navigation back to a parent page', () => {
  render(
    <ShellContext.Provider value={true}>
      <SiteHeader crumbs={[{ label: 'Explorer', href: '/explorer' }, { label: 'Calculatrice' }]} />
    </ShellContext.Provider>
  )
  expect(screen.getByRole('link', { name: 'Explorer' })).toHaveAttribute('href', '/explorer')
  expect(screen.getByText('Calculatrice')).toHaveAttribute('aria-current', 'page')
})
