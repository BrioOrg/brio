'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'

import { useClasseChoisie } from '@/components/ma-classe/espace-classe'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Icon } from '@/components/ui/icon'
import { Skeleton } from '@/components/ui/skeleton'
import type { Catalogue, CoursVisible } from '@/lib/api'
import {
  classExercisesHref,
  exerciseSubjectLabel,
  libraryExerciseHref,
} from '@/lib/exercise-library'
import { listLessonWrittenExercises, type WrittenExerciseSummary } from '@/lib/exercices-rediges'
import { styleMatiere } from '@/lib/matiere-style'

type LibraryProps = {
  cours: CoursVisible[]
  catalogue: Catalogue
  initialSubject?: string
  initialClass?: string
}

type CourseGroup = {
  course: CoursVisible
  exercises: WrittenExerciseSummary[]
  failed: boolean
}

export function ClassExerciseLibrary(props: LibraryProps) {
  const classe = useClasseChoisie()
  // Remounting clears the previous class's subject, pending request and results.
  return <ExercisesForClass key={classe.id} {...props} classId={classe.id} />
}

function ExercisesForClass({
  cours,
  catalogue,
  initialSubject,
  initialClass,
  classId,
}: LibraryProps & { classId: string }) {
  const courses = useMemo(
    () => cours.filter((course) => course.classeIds.includes(classId)),
    [cours, classId]
  )
  const subjects = [...new Set(courses.map((course) => course.matiereCode))].sort((a, b) =>
    exerciseSubjectLabel(a, catalogue).localeCompare(exerciseSubjectLabel(b, catalogue), 'fr')
  )
  const [subject, setSubject] = useState(() => {
    // The URL is also updated when switching classes in the persistent class frame.
    const query =
      typeof window === 'undefined'
        ? new URLSearchParams({ classe: initialClass ?? '', matiere: initialSubject ?? '' })
        : new URL(window.location.href).searchParams
    const requested = query.get('classe') === classId ? query.get('matiere') : null
    return requested && subjects.includes(requested) ? requested : null
  })
  const selectedCourses = useMemo(
    () => courses.filter((course) => course.matiereCode === subject),
    [courses, subject]
  )
  const [loaded, setLoaded] = useState<{ subject: string; groups: CourseGroup[] } | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!subject) return
    const controller = new AbortController()
    void Promise.allSettled(
      selectedCourses.map((course) =>
        listLessonWrittenExercises({ coursId: course.id }, controller.signal)
      )
    ).then((results) => {
      if (controller.signal.aborted) return
      setLoaded({
        subject,
        groups: selectedCourses.map((course, index) => {
          const result = results[index]
          return {
            course,
            exercises: result.status === 'fulfilled' ? result.value : [],
            failed: result.status === 'rejected',
          }
        }),
      })
    })
    return () => controller.abort()
  }, [subject, selectedCourses, attempt])

  function selectSubject(next: string | null) {
    setSubject(next)
    setLoaded(null)
    window.history.replaceState(null, '', classExercisesHref(classId, next ?? undefined))
  }

  const groups = loaded?.subject === subject ? loaded.groups : null
  const retour = classExercisesHref(classId, subject ?? undefined)

  return (
    <section aria-labelledby="class-exercises-heading" className="grid gap-5 lg:col-span-5">
      <header className="grid gap-2">
        <h2 id="class-exercises-heading" className="bip-title">
          Exercices de ta classe
        </h2>
        <p className="text-ink-muted">Les exercices associés aux cours de tes professeurs.</p>
      </header>
      {!subject ? (
        <section aria-labelledby="class-exercise-subject-heading" className="grid gap-4">
          <h3 id="class-exercise-subject-heading" className="bip-heading">
            Choisis une matière
          </h3>
          {subjects.length === 0 ? (
            <EmptyState
              title="Pas encore de cours dans cette classe"
              description="Les matières apparaîtront ici quand tes professeurs publieront leurs cours."
              action={
                <Link
                  href="/ma-classe"
                  className="min-h-11 py-2 font-semibold underline underline-offset-4"
                >
                  Voir mes devoirs
                </Link>
              }
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {subjects.map((code) => {
                const style = styleMatiere(code)
                return (
                  <li key={code}>
                    <button
                      type="button"
                      onClick={() => selectSubject(code)}
                      className={`bip-card flex min-h-16 w-full items-center gap-4 p-5 text-left ${style.tint}`}
                    >
                      <Icon name={style.icon} size={28} />
                      <span className="bip-heading flex-1">
                        {exerciseSubjectLabel(code, catalogue)}
                      </span>
                      <Icon name="arrow-right" size={20} />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="bip-heading">{exerciseSubjectLabel(subject, catalogue)}</h3>
            <button
              type="button"
              onClick={() => selectSubject(null)}
              className="min-h-11 py-2 font-semibold underline underline-offset-4"
            >
              Changer de matière
            </button>
          </div>
          {!groups ? (
            <div aria-busy="true" aria-label="Chargement des exercices" className="grid gap-3">
              <Skeleton className="h-24 w-full" />
              <span className="sr-only" role="status">
                Chargement des exercices…
              </span>
            </div>
          ) : (
            <div className="grid gap-6">
              {groups.map(({ course, exercises, failed }) => (
                <section
                  key={course.id}
                  aria-labelledby={`exercise-course-${course.id}`}
                  className="grid gap-3"
                >
                  <header className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-line pb-3">
                    <div className="grid gap-1">
                      <h3 id={`exercise-course-${course.id}`} className="bip-heading break-words">
                        {course.titre}
                      </h3>
                      {course.enseignant && (
                        <p className="text-sm text-ink-muted">Par {course.enseignant}</p>
                      )}
                    </div>
                    <Link
                      href={`/cours/${encodeURIComponent(course.id)}`}
                      aria-label={`Revoir le cours : ${course.titre}`}
                      className="min-h-11 py-2 font-semibold underline underline-offset-4"
                    >
                      Revoir le cours
                    </Link>
                  </header>
                  {failed ? (
                    <div className="grid gap-3">
                      <p role="alert">Impossible de charger les exercices de ce cours.</p>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setLoaded(null)
                          setAttempt((value) => value + 1)
                        }}
                      >
                        Réessayer
                      </Button>
                    </div>
                  ) : exercises.length === 0 ? (
                    <p className="py-3 text-sm text-ink-muted">
                      Pas encore d’exercices pour ce cours.
                    </p>
                  ) : (
                    <ol className="grid gap-2">
                      {exercises.map((exercise, index) => (
                        <li key={exercise.id}>
                          <Link
                            href={libraryExerciseHref(exercise.id, retour)}
                            className="group flex min-h-16 items-center gap-4 rounded-md border border-line bg-surface-panel px-4 py-3 hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                          >
                            <span
                              aria-hidden="true"
                              className="font-display text-xl font-black text-ink-muted"
                            >
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <span className="flex-1 break-words font-display text-lg font-extrabold">
                              {exercise.titre}
                            </span>
                            <Icon name="arrow-up-right" size={20} />
                          </Link>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
