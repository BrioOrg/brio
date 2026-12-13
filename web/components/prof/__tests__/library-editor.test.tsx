import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type { Catalogue } from '@/lib/api'
import { LibraryEditor } from '../library-editor'

const { getTeacherCatalogue } = vi.hoisted(() => ({ getTeacherCatalogue: vi.fn() }))
vi.mock('@/lib/teacher-subjects', () => ({ getTeacherCatalogue }))

const CATALOGUE: Catalogue = [
  {
    niveauCode: '5e',
    niveauLibelle: '5e',
    matieres: [{ matiereCode: 'francais', matiereLibelle: 'Français', chapitres: [] }],
  },
]

beforeEach(() => {
  vi.clearAllMocks()
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = vi.fn()
})

afterEach(() => {
  cleanup()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

// Level and subject are required selects filled from the catalogue: before it arrives, a
// duplicated exercise's level and subject have no option to show, and the browser refused the
// submit without a word (#490, flaky library e2e).
it('keeps Enregistrer disabled until the catalogue has loaded', async () => {
  let charger: (catalogue: Catalogue) => void = () => {}
  getTeacherCatalogue.mockReturnValue(new Promise<Catalogue>((resolve) => (charger = resolve)))
  render(<LibraryEditor onClose={vi.fn()} onSave={vi.fn()} />)

  fireEvent.change(screen.getByLabelText('Titre'), { target: { value: 'Égalité' } })
  const enregistrer = screen.getByRole('button', { name: 'Enregistrer' })
  expect(enregistrer).toBeDisabled()

  await act(async () => charger(CATALOGUE))
  expect(enregistrer).toBeEnabled()
})
