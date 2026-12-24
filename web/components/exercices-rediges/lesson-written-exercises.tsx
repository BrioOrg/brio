'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import {
  listLessonWrittenExercises,
  type WrittenExerciseLesson,
  type WrittenExerciseSummary,
} from '@/lib/exercices-rediges'

export function LessonWrittenExercises({ lesson }: { lesson: WrittenExerciseLesson }) {
  const key =
    'coursId' in lesson ? lesson.coursId : `${lesson.niveau}/${lesson.matiere}/${lesson.slug}`
  return <ExerciseLinks key={key} lesson={lesson} />
}

function ExerciseLinks({ lesson }: { lesson: WrittenExerciseLesson }) {
  const [exercises, setExercises] = useState<WrittenExerciseSummary[] | null>(null)
  const [error, setError] = useState(false)
  const [revision, setRevision] = useState(0)
  const coursId = 'coursId' in lesson ? lesson.coursId : undefined
  const niveau = 'niveau' in lesson ? lesson.niveau : undefined
  const matiere = 'matiere' in lesson ? lesson.matiere : undefined
  const slug = 'slug' in lesson ? lesson.slug : undefined
  const courseHref = coursId
    ? `/cours/${encodeURIComponent(coursId)}`
    : `/${encodeURIComponent(niveau ?? '')}/${encodeURIComponent(matiere ?? '')}/${encodeURIComponent(slug ?? '')}`
  const returnHref = `${courseHref}?onglet=exercices`

  useEffect(() => {
    const source = coursId
      ? { coursId }
      : niveau && matiere && slug
        ? { niveau, matiere, slug }
        : null
    if (!source) return
    const controller = new AbortController()
    void listLessonWrittenExercises(source, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted) setExercises(items)
      },
      () => {
        if (!controller.signal.aborted) setError(true)
      }
    )
    return () => controller.abort()
  }, [coursId, niveau, matiere, slug, revision])

  if (error) {
    return (
      <div className="space-y-3">
        <p role="alert">Impossible de charger les exercices pour le moment.</p>
        <Button
          variant="secondary"
          onClick={() => {
            setError(false)
            setRevision((value) => value + 1)
          }}
        >
          Réessayer
        </Button>
      </div>
    )
  }
  if (!exercises) return <p role="status">Chargement des exercices…</p>
  if (exercises.length === 0) {
    // A catalogue chapter still has its own exercises, one link above.
    if (!coursId) return null
    return <p className="text-ink-muted">Aucun exercice n’est encore disponible pour ce cours.</p>
  }

  return (
    <nav aria-label="Exercices du cours">
      <ol className="space-y-3">
        {exercises.map(({ id, titre }, index) => (
          <li key={id}>
            <Link
              href={`/exercices-rediges/${id}?retour=${encodeURIComponent(returnHref)}`}
              className="bip-card flex min-h-14 items-center gap-4 bg-surface-panel p-4 text-ink transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sun font-display text-lg font-extrabold text-on-tint">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 font-display text-lg font-extrabold">{titre}</span>
              <Icon name="arrow-right" size={20} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  )
}
