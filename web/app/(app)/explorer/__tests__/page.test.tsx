import { render, screen, within } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/api', () => ({
  getCatalogue: vi.fn(),
  getNiveauDeLEleve: vi.fn(),
}))

vi.mock('next/headers', () => ({
  cookies: async () => ({ toString: () => 'JSESSIONID=abc' }),
}))

vi.mock('next/navigation', () => ({
  // Read by the SiteHeader's section links.
  usePathname: () => '/explorer',
}))

const niveau = (niveauCode: string, niveauLibelle: string) => ({
  niveauCode,
  niveauLibelle,
  matieres: [
    {
      matiereCode: 'mathematiques',
      matiereLibelle: 'Mathématiques',
      chapitres: [{ slug: 'un-chapitre', titre: 'Un chapitre', dureeEstimeeMinutes: 55, ordre: 0 }],
    },
  ],
})

const CATALOGUE = [niveau('6e', 'Sixième'), niveau('5e', 'Cinquième'), niveau('3e', 'Troisième')]

async function renderPage(niveauEleve: () => Promise<string | null>) {
  const { getCatalogue, getNiveauDeLEleve } = await import('@/lib/api')
  vi.mocked(getCatalogue).mockResolvedValue(CATALOGUE)
  vi.mocked(getNiveauDeLEleve).mockImplementation(niveauEleve)
  const { default: Page } = await import('../page')
  render(await Page())
}

describe('ExplorerPage', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.resetAllMocks()
  })

  it('met le niveau de l’élève en avant, en premier, avec ses matières', async () => {
    await renderPage(() => Promise.resolve('5e'))

    const { getNiveauDeLEleve } = await import('@/lib/api')
    expect(getNiveauDeLEleve).toHaveBeenCalledWith('JSESSIONID=abc')

    const niveaux = within(screen.getByRole('region', { name: 'Les niveaux' })).getAllByRole('link')
    expect(niveaux.map((a) => a.getAttribute('href'))).toEqual(['/5e', '/6e', '/3e'])
    expect(niveaux[0]).toHaveTextContent('Ton niveau')
    expect(niveaux[1]).not.toHaveTextContent('Ton niveau')

    const matieres = screen.getByRole('region', { name: 'Les matières de ton niveau' })
    expect(screen.getByRole('heading', { name: 'Bibliothèque', level: 1 })).toBeVisible()
    expect(within(matieres).getByText('1 chapitre à découvrir')).toBeVisible()
    expect(
      within(matieres).getByRole('link', { name: /voir les chapitres/i })
    ).toHaveAccessibleName(/Cinquième/)
    expect(within(matieres).getByRole('link', { name: /mathématiques/i })).toHaveAttribute(
      'href',
      '/5e/mathematiques'
    )
  })

  it.each([
    ['sans classe', () => Promise.resolve(null)],
    ['dont la classe est hors catalogue', () => Promise.resolve('2nde')],
    ['quand le backend échoue', () => Promise.reject(new Error('indisponible'))],
  ])('ne met aucun niveau en avant pour un compte %s', async (_cas, niveauEleve) => {
    await renderPage(niveauEleve)

    expect(screen.queryByText('Ton niveau')).toBeNull()
    expect(screen.queryByRole('region', { name: 'Les matières de ton niveau' })).toBeNull()
    const niveaux = within(screen.getByRole('region', { name: 'Les niveaux' })).getAllByRole('link')
    expect(niveaux.map((a) => a.getAttribute('href'))).toEqual(['/6e', '/5e', '/3e'])
  })

  it('propose les annales et ne parle pas des cours du prof', async () => {
    await renderPage(() => Promise.resolve('5e'))

    expect(screen.getByRole('link', { name: /annales/i })).toHaveAttribute('href', '/annales')
    expect(screen.queryByRole('heading', { name: 'Les cours de ta classe' })).toBeNull()
  })

  // critère 8 (#395, spec U5 §2.2) : la carte ne promet plus de « vrais sujets d'examen » tant
  // que le contenu servi est une démonstration ; elle dit ce que la page permet de faire.
  it('présente la carte des annales par « Choisis un sujet », sans promettre de vrais sujets', async () => {
    await renderPage(() => Promise.resolve('5e'))

    const carte = within(screen.getByRole('main')).getByRole('link', { name: /annales/i })
    expect(carte).toHaveAttribute('href', '/annales')
    expect(carte).toHaveTextContent('Choisis un sujet')
    expect(document.body).not.toHaveTextContent(/vrais sujets/i)
  })

  // #421 : la calculatrice graphique, dans une section « Les outils » placée en dernier.
  it('propose la calculatrice graphique dans « Les outils », en dernière section', async () => {
    await renderPage(() => Promise.resolve('5e'))

    const outils = screen.getByRole('region', { name: 'Les outils' })
    expect(outils).toHaveTextContent('Des outils pour essayer, tracer et vérifier par toi-même.')
    expect(within(outils).getByRole('heading', { level: 3, name: 'Mathématiques' })).toBeVisible()
    const maths = within(outils).getByRole('list', { name: 'Mathématiques' })
    const carte = within(maths).getByRole('link', { name: /Calculatrice graphique/ })
    expect(carte).toHaveAttribute('href', '/explorer/calculatrice')
    expect(carte).toHaveTextContent(
      'Trace des courbes et bouge des curseurs pour voir ce qui change.'
    )
    const sections = within(screen.getByRole('main')).getAllByRole('region')
    expect(sections[sections.length - 1]).toBe(outils)
    // Full width on a phone (V6, gate 5 of #421).
    expect(carte.closest('li')).toHaveClass('col-span-2', 'sm:col-span-1')
  })

  it('propose les deux outils de français dans « Les outils » (ADR 0066)', async () => {
    await renderPage(() => Promise.resolve('5e'))
    const liste = within(screen.getByRole('region', { name: 'Les outils' })).getByRole('list', {
      name: 'Français',
    })
    expect(within(liste).getByRole('link', { name: /Atelier de phrases/ })).toHaveAttribute(
      'href',
      '/explorer/phrases'
    )
    expect(within(liste).getByRole('link', { name: /Machine à conjuguer/ })).toHaveAttribute(
      'href',
      '/explorer/conjugaison'
    )
  })

  it('garde les annales et les outils accessibles si le catalogue est indisponible', async () => {
    const { getCatalogue, getNiveauDeLEleve } = await import('@/lib/api')
    vi.mocked(getCatalogue).mockRejectedValue(new Error('indisponible'))
    vi.mocked(getNiveauDeLEleve).mockResolvedValue('5e')
    const { default: Page } = await import('../page')
    render(await Page())
    expect(screen.getByText('Le catalogue arrive bientôt')).toBeVisible()
    expect(screen.queryByText('Voir les chapitres')).toBeNull()
    expect(screen.getByRole('link', { name: /Annales/ })).toHaveAttribute('href', '/annales')
    expect(screen.getByRole('region', { name: 'Les outils' })).toBeVisible()
  })
})
