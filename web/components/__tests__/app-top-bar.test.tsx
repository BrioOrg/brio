import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { AppSection } from '@/lib/app-sections'

let pathname = '/'

vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
}))

async function setup(path = '/', sections?: AppSection[], label?: string) {
  pathname = path
  const { AppTopBar } = await import('../app-top-bar')
  const { APP_SECTIONS } = await import('@/lib/app-sections')
  render(<AppTopBar sections={sections ?? APP_SECTIONS} label={label} actions={null} />)
}

describe('AppTopBar', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('links to every student section, named by its label', async () => {
    await setup()
    expect(screen.getByRole('navigation', { name: 'Navigation principale' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Accueil' })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: 'Ma classe' })).toHaveAttribute('href', '/ma-classe')
    expect(screen.getByRole('link', { name: 'Bibliothèque' })).toHaveAttribute('href', '/explorer')
    expect(screen.getByRole('link', { name: 'Profil' })).toHaveAttribute('href', '/profil')
  })

  it('marks only the current section', async () => {
    await setup('/devoirs')
    expect(screen.getByRole('link', { name: 'Ma classe' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Bibliothèque' })).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('link', { name: 'Accueil' })).not.toHaveAttribute('aria-current')
  })

  it('marks no section on the Paramètres page', async () => {
    await setup('/parametres')
    for (const name of ['Accueil', 'Ma classe', 'Bibliothèque']) {
      expect(screen.getByRole('link', { name })).not.toHaveAttribute('aria-current')
    }
  })

  // critères 1, 5 et 6 (#395) : l'entrée S’entraîner mène à /annales ; elle est le seul lien courant
  // sur /annales, et un sujet ouvert depuis les annales reste dans Explorer.
  it('links to S’entraîner and marks it the only current section on /annales', async () => {
    await setup('/annales')
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' })
    const annales = within(nav).getByRole('link', { name: 'S’entraîner' })
    expect(annales).toHaveAttribute('href', '/entrainement')
    const courants = nav.querySelectorAll('[aria-current="page"]')
    expect(courants).toHaveLength(1)
    expect(courants[0]).toBe(annales)
  })

  it('keeps an opened annale subject in Explorer, and only there', async () => {
    await setup('/3e/mathematiques/brevet-2025-demo')
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' })
    const courants = nav.querySelectorAll('[aria-current="page"]')
    expect(courants).toHaveLength(1)
    expect(courants[0]).toBe(within(nav).getByRole('link', { name: 'Bibliothèque' }))
    expect(within(nav).getByRole('link', { name: 'S’entraîner' })).not.toHaveAttribute(
      'aria-current'
    )
  })

  it('treats catalogue routes as Explorer', async () => {
    await setup('/3e/mathematiques')
    expect(screen.getByRole('link', { name: 'Bibliothèque' })).toHaveAttribute(
      'aria-current',
      'page'
    )
  })

  it('shows every label without a hover: no infobulle', async () => {
    await setup()
    await userEvent.tab()
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })

  it('lists the sections it is given, in order, under the given name', async () => {
    await setup(
      '/prof',
      [
        { key: 'a', label: 'Classes', icon: 'users', href: '/prof', routes: ['/prof'] },
        {
          key: 'b',
          label: 'Cours',
          icon: 'book-open',
          href: '/prof/cours',
          routes: ['/prof/cours'],
        },
      ],
      'Espace enseignant'
    )
    const nav = screen.getByRole('navigation', { name: 'Espace enseignant' })
    const links = within(nav).getAllByRole('link')
    expect(links.map((a) => a.textContent)).toEqual(['Classes', 'Cours'])
    expect(links[0]).toHaveAttribute('aria-current', 'page')
    expect(links[1]).not.toHaveAttribute('aria-current')
  })
})
