import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { AssignExercise } from '../assign-exercise'

const { assignerExercice, listerMesClasses, push } = vi.hoisted(() => ({
  assignerExercice: vi.fn(),
  listerMesClasses: vi.fn(),
  push: vi.fn(),
}))

vi.mock('@brio/api-client', () => ({ assignerExercice, listerMesClasses }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }))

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

it('assigns the library id to the selected class with a future deadline', async () => {
  listerMesClasses.mockResolvedValue([{ id: 'group', libelle: '3e C', niveauCode: '3e' }])
  assignerExercice.mockResolvedValue('homework')
  render(<AssignExercise id="resource" titre="Fractions" onClose={vi.fn()} />)
  const due = await screen.findByLabelText('À rendre le')
  fireEvent.change(due, { target: { value: '2100-01-03T11:00' } })
  fireEvent.click(screen.getByRole('button', { name: 'Donner à la classe' }))
  await waitFor(() => expect(push).toHaveBeenCalledWith('/prof/devoirs/homework'))
  expect(assignerExercice).toHaveBeenCalledWith(expect.any(String), {
    titre: 'Fractions',
    exerciceId: 'resource',
    classeId: 'group',
    echeanceAt: new Date('2100-01-03T11:00').toISOString(),
    consigne: undefined,
  })
})

it('offers class creation instead of submitting when the teacher has no class', async () => {
  listerMesClasses.mockResolvedValue([])
  render(<AssignExercise id="resource" titre="Fractions" onClose={vi.fn()} />)
  expect(await screen.findByRole('link')).toHaveAttribute('href', '/prof/classes')
  expect(screen.queryByText('Donner à la classe')).toBeNull()
})
