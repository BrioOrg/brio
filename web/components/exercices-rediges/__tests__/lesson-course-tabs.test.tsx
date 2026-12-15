import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LessonCourseTabs } from '../lesson-course-tabs'

vi.mock('@/components/chapitre-interactif/mode-context', () => ({ useModeChapitre: () => null }))
vi.mock('../lesson-written-exercises', () => ({
  LessonWrittenExercises: () => <p>Exercices de fractions</p>,
}))

beforeEach(() => window.history.replaceState({}, '', '/cours/fractions'))

describe('course and exercise tabs', () => {
  it('keeps the existing answer mounted while switching tabs and records the return context', async () => {
    const user = userEvent.setup()
    render(
      <LessonCourseTabs lesson={{ coursId: 'fractions' }} title="Fractions">
        <label>
          Réponse dans le cours
          <input />
        </label>
      </LessonCourseTabs>
    )
    const answer = screen.getByRole('textbox', { name: 'Réponse dans le cours' })
    await user.type(answer, 'Une moitié')
    await user.click(screen.getByRole('tab', { name: /^Exercices$/ }))
    expect(answer).not.toBeVisible()
    expect(screen.getByText('Exercices de fractions')).toBeVisible()
    expect(window.location.search).toBe('?onglet=exercices')
    await user.click(screen.getByRole('tab', { name: /^Cours$/ }))
    expect(answer).toBeVisible()
    expect(answer).toHaveValue('Une moitié')
    expect(window.location.search).toBe('')
  })
  it('opens the exercise tab on a direct return without hiding it behind the course', () => {
    render(
      <LessonCourseTabs lesson={{ coursId: 'fractions' }} title="Fractions" initialTab="exercices">
        <p>Texte du cours</p>
      </LessonCourseTabs>
    )
    expect(screen.getByRole('tab', { name: /^Exercices$/ })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    expect(screen.getByText('Texte du cours')).not.toBeVisible()
  })
})
