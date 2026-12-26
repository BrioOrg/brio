import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/progression', () => ({ getParcours: vi.fn() }))

import { getParcours } from '@/lib/progression'
import { ChapterAtlas } from '../chapter-atlas'

const mock = vi.mocked(getParcours)

const CHAPTERS = [
  { slug: 'ch-a', titre: 'Nombres relatifs', dureeEstimeeMinutes: 30, ordre: 0 },
  { slug: 'ch-b', titre: 'Fractions', dureeEstimeeMinutes: 42, ordre: 1 },
  { slug: 'ch-c', titre: 'Pythagore', dureeEstimeeMinutes: 73, ordre: 2 },
]

function renderAtlas() {
  return render(
    <ChapterAtlas
      niveau="3e"
      niveauLibelle="Troisième"
      matiere="mathematiques"
      matiereLibelle="Mathématiques"
      chapters={CHAPTERS}
    />
  )
}

beforeEach(() => {
  mock.mockReset()
})

describe('ChapterAtlas', () => {
  it('logged out (null) — every chapter is a reachable link, no fabricated state', async () => {
    mock.mockResolvedValue(null)
    renderAtlas()

    for (const c of CHAPTERS) {
      const link = screen.getByRole('link', { name: new RegExp(c.titre, 'i') })
      expect(link).toHaveAttribute('href', `/3e/mathematiques/${c.slug}`)
    }
    // No lock and no "done" claim without real data.
    expect(screen.queryByText('Verrouillé')).toBeNull()
    expect(screen.queryByText('Terminé')).toBeNull()
    expect(screen.getByText('40 min')).toBeVisible()
    expect(screen.getByText('1 h 15 min')).toBeVisible()
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('renders the real states joined by chapitreId = slug, with no lock', async () => {
    mock.mockResolvedValue([
      { chapitreId: 'ch-a', ordre: 0, etat: 'fait', pourcentage: 100 },
      { chapitreId: 'ch-b', ordre: 1, etat: 'en_cours', pourcentage: 40 },
      { chapitreId: 'ch-c', ordre: 2, etat: 'verrouille', pourcentage: 0 },
    ])
    renderAtlas()

    // Done chapter: still a link, marked "Terminé".
    await waitFor(() => expect(screen.getByText('Terminé')).toBeInTheDocument())
    expect(screen.getByRole('link', { name: /Nombres relatifs.*Terminé/i })).toBeInTheDocument()

    // The feature picks the first unfinished chapter and retains its real progress.
    expect(screen.getByText('Chapitre en cours')).toBeInTheDocument()
    expect(screen.getByText('40 % effectués')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Continuer/ })).toHaveAttribute(
      'href',
      '/3e/mathematiques/ch-b'
    )

    // Real completion bars only: done = 100, started = 40 (#82).
    const values = screen
      .getAllByRole('progressbar')
      .map((b) => b.getAttribute('aria-valuenow'))
      .sort()
    expect(values).toEqual(['100', '40'])

    // A chapter the backend still computes as locked is an open link, with no lock shown.
    expect(screen.getByRole('link', { name: /Pythagore/i })).toHaveAttribute(
      'href',
      '/3e/mathematiques/ch-c'
    )
    expect(screen.queryByText(/verrouillé/i)).toBeNull()
    expect(document.querySelector('[aria-disabled]')).toBeNull()

    expect(screen.getByRole('heading', { name: 'Fractions' })).toBeVisible()
  })

  it('features the first chapter not done, even after a skipped one', async () => {
    // Chapter 2 done before chapter 1: the first one not done is still chapter 1.
    mock.mockResolvedValue([
      { chapitreId: 'ch-a', ordre: 0, etat: 'en_cours', pourcentage: 0 },
      { chapitreId: 'ch-b', ordre: 1, etat: 'fait', pourcentage: 100 },
      { chapitreId: 'ch-c', ordre: 2, etat: 'en_cours', pourcentage: 25 },
    ])
    renderAtlas()

    await screen.findByText('Terminé')
    expect(
      screen.getByRole('link', { name: /Nombres relatifs.*Voir le chapitre/i })
    ).toHaveAttribute('href', '/3e/mathematiques/ch-a')
    expect(screen.getAllByText('Chapitre à découvrir')).toHaveLength(1)
    expect(screen.getByText('25 % effectués')).toBeInTheDocument()
  })

  it('every chapter done: the last one can be reviewed, no current chapter', async () => {
    mock.mockResolvedValue(
      CHAPTERS.map((c) => ({ chapitreId: c.slug, ordre: c.ordre, etat: 'fait', pourcentage: 100 }))
    )
    renderAtlas()

    await waitFor(() => expect(screen.getByText('Parcours terminé')).toBeInTheDocument())
    expect(screen.getAllByText('Terminé')).toHaveLength(3)
    expect(screen.queryByText('Continuer')).toBeNull()
    expect(screen.getByRole('link', { name: /Revoir le chapitre/ })).toHaveAttribute(
      'href',
      '/3e/mathematiques/ch-c'
    )
  })

  it('falls back to a neutral node for an unknown state code', async () => {
    mock.mockResolvedValue([{ chapitreId: 'ch-a', ordre: 0, etat: 'wibble', pourcentage: 0 }])
    renderAtlas()

    // Unknown state must not lock or claim completion — it stays a reachable link.
    await waitFor(() =>
      expect(screen.getByRole('link', { name: /Nombres relatifs/i })).toBeInTheDocument()
    )
    expect(screen.queryByText('Verrouillé')).toBeNull()
  })

  it('searches featured and ordinary chapters without accents and restores the list', () => {
    mock.mockResolvedValue(null)
    renderAtlas()
    const search = screen.getByRole('searchbox', { name: 'Chercher un chapitre' })
    fireEvent.change(search, { target: { value: 'NOMBRES RÉLATIFS' } })
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByRole('link')).toHaveAttribute('href', '/3e/mathematiques/ch-a')
    fireEvent.change(search, { target: { value: 'graphique' } })
    expect(screen.getByRole('status')).toHaveTextContent('Aucun chapitre trouvé')
    expect(screen.queryByRole('link')).toBeNull()
    fireEvent.change(search, { target: { value: '' } })
    expect(screen.getAllByRole('link')).toHaveLength(3)
  })

  it('lists the chapters under their headings, in the order of the subject', async () => {
    mock.mockResolvedValue(null)
    const rubriques = ['Lire', 'Langue', 'Lire']
    render(
      <ChapterAtlas
        niveau="6e"
        niveauLibelle="Sixième"
        matiere="francais"
        matiereLibelle="Français"
        chapters={CHAPTERS.map((c, i) => ({ ...c, rubrique: rubriques[i] }))}
      />
    )

    // The first chapter is the featured one: « Lire » still comes first.
    const titres = screen.getAllByRole('heading', { level: 3 })
    expect(titres.map((t) => t.textContent)).toEqual(['Lire', 'Langue'])
    expect(titres[0]!.nextElementSibling).toHaveTextContent('Pythagore')
    expect(titres[0]!.nextElementSibling).not.toHaveTextContent('Fractions')
    expect(titres[1]!.nextElementSibling).toHaveTextContent('Fractions')
  })

  it('shows no heading for a subject that is a single list', () => {
    mock.mockResolvedValue(null)
    renderAtlas()
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull()
  })
})
