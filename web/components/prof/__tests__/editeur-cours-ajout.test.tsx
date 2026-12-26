import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// L'éditeur charge le cours + le référentiel depuis l'API : on moque ces appels (pas de back).
const { getCoursBrouillon, enregistrerCours, listerCompetences } = vi.hoisted(() => ({
  getCoursBrouillon: vi.fn(),
  enregistrerCours: vi.fn(),
  listerCompetences: vi.fn(),
}))

vi.mock('@brio/api-client', () => ({
  getCoursBrouillon,
  enregistrerCours,
  listerCompetences,
  CoursApiError: class CoursApiError extends Error {},
}))
vi.mock('@/lib/api-base-url', () => ({ apiBaseUrl: () => 'http://test' }))

import { EditeurCours } from '../editeur-cours'

describe('EditeurCours — ajout de bloc par « + »', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
    getCoursBrouillon.mockResolvedValue({
      titre: 'Mon cours',
      content: {
        schemaVersion: 1,
        id: 'c1',
        title: 'Mon cours',
        sections: [{ id: 's1', title: '', kind: 'lesson', blocks: [] }],
      },
      updatedAt: null,
      statut: 'brouillon',
      versionPubliee: null,
      classeIds: [],
      niveauCode: '6e',
    })
    enregistrerCours.mockResolvedValue(undefined)
    listerCompetences.mockResolvedValue([])
  })

  it('n’affiche plus la barre « Insérer » du haut', async () => {
    render(<EditeurCours coursId="c1" />)
    await screen.findByLabelText('Titre du cours')
    expect(screen.queryByText('Insérer :')).toBeNull()
  })

  it('ouvre le menu depuis un « + » et insère le bloc choisi à cet endroit', async () => {
    render(<EditeurCours coursId="c1" />)
    await screen.findByLabelText('Titre du cours')

    // Partie vide : un seul point d'ajout (le bouton « Ajouter un bloc »).
    expect(screen.getAllByLabelText('Ajouter un bloc ici')).toHaveLength(1)

    await userEvent.click(screen.getByLabelText('Ajouter un bloc ici'))

    // Le menu propose le contenu ET les exercices.
    expect(screen.getByRole('menuitem', { name: 'Formule' })).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'QCM' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Texte' }))

    // Le menu se referme, et un bloc a été inséré → deux « + » encadrent désormais le bloc.
    expect(screen.queryByRole('menuitem', { name: 'Texte' })).toBeNull()
    expect(screen.getAllByLabelText('Ajouter un bloc ici')).toHaveLength(2)
  })

  it('insère un diagramme depuis la palette (#229)', async () => {
    render(<EditeurCours coursId="c1" />)
    await screen.findByLabelText('Titre du cours')

    await userEvent.click(screen.getByLabelText('Ajouter un bloc ici'))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Diagramme' }))

    expect(screen.getByRole('group', { name: 'Sorte de diagramme' })).toBeInTheDocument()
    expect(screen.getByLabelText('Catégorie 1')).toBeInTheDocument()
  })

  it('range les outils de maths sous « Autres blocs » dans un cours de français (#521)', async () => {
    const detail = await getCoursBrouillon()
    getCoursBrouillon.mockResolvedValue({ ...detail, matiereCode: 'francais' })
    render(<EditeurCours coursId="c1" />)
    await screen.findByLabelText('Titre du cours')

    await userEvent.click(screen.getByLabelText('Ajouter un bloc ici'))
    const noms = screen.getAllByRole('menuitem').map((m) => m.textContent)
    const rang = (nom: string) => noms.findIndex((n) => n?.endsWith(nom))
    expect(screen.getByText('Autres blocs')).toBeInTheDocument()
    expect(rang('Texte')).toBeLessThan(rang('QCM'))
    expect(rang('Calculatrice')).toBeGreaterThan(rang('QCM'))
  })

  it('ferme le menu avec la touche Échap', async () => {
    render(<EditeurCours coursId="c1" />)
    await screen.findByLabelText('Titre du cours')

    await userEvent.click(screen.getByLabelText('Ajouter un bloc ici'))
    expect(screen.getByRole('menuitem', { name: 'Formule' })).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('menuitem', { name: 'Formule' })).toBeNull()
    // Le focus revient sur le « + » qui avait ouvert le menu.
    expect(screen.getByLabelText('Ajouter un bloc ici')).toHaveFocus()
  })

  it('donne le focus à la première option à l’ouverture, et les flèches parcourent les options', async () => {
    render(<EditeurCours coursId="c1" />)
    await screen.findByLabelText('Titre du cours')

    await userEvent.click(screen.getByLabelText('Ajouter un bloc ici'))
    const options = screen
      .getAllByRole('menuitem')
      .filter((o) => o.getAttribute('aria-disabled') !== 'true')
    expect(options[0]).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}')
    expect(options[1]).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(options[options.length - 1]).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(options[0]).toHaveFocus()
  })

  describe('position du menu dans la fenêtre', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    // jsdom ne calcule aucune mise en page : on place le « + » et on donne sa taille au menu.
    function simulerMiseEnPage({
      hautDuPlus,
      hauteurMenu,
    }: {
      hautDuPlus: number
      hauteurMenu: number
    }) {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: HTMLElement
      ) {
        const estMenu = this.getAttribute('role') === 'menu'
        const top = estMenu ? 0 : hautDuPlus
        const height = estMenu ? hauteurMenu : 24
        return DOMRect.fromRect({ x: 0, y: top, width: 300, height })
      })
    }

    async function ouvrirMenu() {
      render(<EditeurCours coursId="c1" />)
      await screen.findByLabelText('Titre du cours')
      await userEvent.click(screen.getByLabelText('Ajouter un bloc ici'))
      return screen.getByRole('menu')
    }

    it('s’ouvre vers le bas quand il y a la place', async () => {
      simulerMiseEnPage({ hautDuPlus: 100, hauteurMenu: 300 })
      const menu = await ouvrirMenu()
      expect(menu).toHaveAttribute('data-placement', 'dessous')
      expect(menu.style.maxHeight).toBe('')
    })

    it('s’ouvre vers le haut quand le « + » est en bas de l’écran', async () => {
      simulerMiseEnPage({ hautDuPlus: window.innerHeight - 40, hauteurMenu: 300 })
      const menu = await ouvrirMenu()
      expect(menu).toHaveAttribute('data-placement', 'dessus')
      expect(menu.style.maxHeight).toBe('')
    })

    it('se limite à la place disponible et défile quand il ne tient d’aucun côté', async () => {
      simulerMiseEnPage({ hautDuPlus: 200, hauteurMenu: window.innerHeight * 2 })
      const menu = await ouvrirMenu()
      // Plus de place sous le « + » (en haut de l'écran) : il reste dessous, tronqué à l'écran.
      expect(menu).toHaveAttribute('data-placement', 'dessous')
      const hauteurMax = parseFloat(menu.style.maxHeight)
      expect(hauteurMax).toBeGreaterThan(0)
      expect(200 + 24 + hauteurMax).toBeLessThanOrEqual(window.innerHeight)
    })
  })
})
