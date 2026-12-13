import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { getTeacherSubjects, saveTeacherSubjects } from '@/lib/teacher-subjects'
import { NouveauCoursDialog } from '../nouveau-cours-dialog'
import { TeacherPreferences } from '../teacher-preferences'

vi.mock('@/lib/teacher-subjects', () => {
  const options = [
    { matiereCode: 'mathematiques', matiereLibelle: 'Mathématiques' },
    { matiereCode: 'svt', matiereLibelle: 'SVT' },
  ]
  return {
    subjectOptions: async () => options,
    getTeacherSubjects: vi.fn(),
    saveTeacherSubjects: vi.fn(),
    getTeacherCatalogue: async () => [
      { niveauCode: '6e', niveauLibelle: 'Sixième', matieres: options },
      { niveauCode: '5e', niveauLibelle: 'Cinquième', matieres: options.slice(0, 1) },
    ],
  }
})
vi.mock('@brio/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@brio/api-client')>()),
  listerMesEtablissements: async () => [],
}))

describe('Teacher subjects', () => {
  beforeEach(() => vi.clearAllMocks())

  it('lets teachers add and remove subjects without losing a selection after a failed save', async () => {
    vi.mocked(getTeacherSubjects).mockResolvedValueOnce(['svt'])
    vi.mocked(saveTeacherSubjects)
      .mockRejectedValueOnce(new Error())
      .mockResolvedValueOnce(['mathematiques'])
    const user = userEvent.setup()
    render(<TeacherPreferences />)
    const science = await screen.findByLabelText('SVT')
    expect(science).toBeChecked()
    await user.click(screen.getByLabelText('Mathématiques'))
    const save = screen.getByRole('button', { name: 'Enregistrer' })
    await user.click(save)
    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible')
    expect(saveTeacherSubjects).toHaveBeenCalledWith(['svt', 'mathematiques'])
    expect(science).toBeChecked()
    await user.click(science)
    await user.click(save)
    expect(await screen.findByRole('status')).toHaveTextContent('enregistrées')
    expect(saveTeacherSubjects).toHaveBeenLastCalledWith(['mathematiques'])
  })

  it('preselects only available defaults and permits any other subject', async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    render(
      <NouveauCoursDialog defaultSubject="svt" onValiderAction={submit} onFermerAction={vi.fn()} />
    )
    const level = screen.getByLabelText('Niveau')
    const subject = screen.getByLabelText('Matière')
    await waitFor(() => expect(level).toBeEnabled())
    await user.type(screen.getByLabelText('Titre du cours'), 'Test')
    await user.selectOptions(level, '5e')
    expect(subject).toHaveValue('')
    await user.selectOptions(level, '6e')
    expect(subject).toHaveValue('svt')
    await user.selectOptions(subject, 'mathematiques')
    await user.click(screen.getByRole('button', { name: 'Créer le cours' }))
    expect(submit).toHaveBeenCalledWith({
      titre: 'Test',
      niveauCode: '6e',
      matiereCode: 'mathematiques',
    })
  })
})
