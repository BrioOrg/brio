import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ deposerCopie: vi.fn() }))
vi.mock('@brio/api-client', () => api)
import { DeposerCopie } from '../deposer-copie'

beforeEach(() => {
  api.deposerCopie.mockReset()
})

it('keeps the file picker collapsed and preserves the upload receipt when reopened', async () => {
  const user = userEvent.setup()
  api.deposerCopie.mockResolvedValue({ id: 'p1', filename: 'copie.pdf' })
  render(<DeposerCopie devoirId="d1" />)
  const input = screen.getByLabelText('Choisir une photo ou un scan de ma copie')
  expect(input).not.toBeVisible()
  await user.click(screen.getByText('Déposer ma copie'))
  expect(input).toBeVisible()
  const file = new File(['copie'], 'copie.pdf', { type: 'application/pdf' })
  await user.upload(input, file)
  expect(await screen.findByText('✓ copie.pdf déposée')).toBeVisible()
  expect(api.deposerCopie).toHaveBeenCalledWith(expect.any(String), 'd1', file)
  await user.click(screen.getByText('Déposer ma copie'))
  expect(input).not.toBeVisible()
  await user.click(screen.getByText('Déposer ma copie'))
  expect(screen.getByText('✓ copie.pdf déposée')).toBeVisible()
})

it('leaves the form usable after a failed upload', async () => {
  const user = userEvent.setup()
  api.deposerCopie.mockRejectedValue(new Error('Unavailable'))
  render(<DeposerCopie devoirId="d1" />)
  await user.click(screen.getByText('Déposer ma copie'))
  const input = screen.getByLabelText('Choisir une photo ou un scan de ma copie')
  await user.upload(input, new File(['copie'], 'copie.pdf', { type: 'application/pdf' }))
  expect(await screen.findByText(/Le dépôt a échoué/)).toBeVisible()
  expect(input).toBeEnabled()
})
