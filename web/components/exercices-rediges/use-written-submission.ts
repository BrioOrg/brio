'use client'

import { useRef, useState } from 'react'

import {
  getWrittenExercise,
  submitWrittenExercise,
  WrittenExerciseApiError,
  writtenExerciseErrorMessage,
  type WrittenExercise,
} from '@/lib/exercices-rediges'

/**
 * Hands in the single copy of a written exercise. A 409 means the exercise moved on (closed, new
 * version, or already handed in from another tab), so the current one is read again.
 */
export function useWrittenSubmission(initialExercise: WrittenExercise) {
  const [exercise, setExercise] = useState(initialExercise)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)

  async function submit(answer: string, photo?: File) {
    if (pending.current || exercise.soumission || exercise.cloture) return
    pending.current = true
    setBusy(true)
    setError('')
    try {
      setExercise(await submitWrittenExercise(exercise.id, exercise.version, answer, photo))
    } catch (cause) {
      if (cause instanceof WrittenExerciseApiError && cause.status === 409) {
        try {
          const current = await getWrittenExercise(exercise.id)
          setExercise(current)
          if (current.cloture || current.soumission) return
        } catch {
          // Keep the current answer available if a second request also fails.
        }
      }
      setError(writtenExerciseErrorMessage(cause, 'Impossible de remettre ta réponse. Réessaie.'))
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return { exercise, setExercise, busy, error, setError, submit }
}
