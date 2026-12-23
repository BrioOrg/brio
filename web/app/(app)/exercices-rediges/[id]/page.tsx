import 'katex/dist/katex.min.css'

import Link from 'next/link'
import { lireDevoirs } from '@/lib/espace-eleve'
import { BandeauDevoirVue } from '@/components/bandeau-devoir'
import { cookies } from 'next/headers'
import { getCatalogue, getCoursVisibles } from '@/lib/api'
import { exerciseReturnHref } from '@/lib/exercise-navigation'

import { SceneExercise } from '@/components/exercices-rediges/scene-exercise'
import { WrittenExerciseReader } from '@/components/exercices-rediges/written-exercise-reader'
import { SiteHeader } from '@/components/site-header'
import {
  getWrittenExercise,
  writtenExerciseErrorMessage,
  writtenExerciseLessonHref,
} from '@/lib/exercices-rediges'

export const dynamic = 'force-dynamic'

export default async function WrittenExercisePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams?: Promise<{ devoir?: string; retour?: string | string[] }>
}) {
  const { id } = await params
  const cookie = (await cookies()).toString()

  const result = await getWrittenExercise(id, cookie).then(
    (exercise) => ({ exercise, error: null }),
    (error: unknown) => ({
      exercise: null,
      error: writtenExerciseErrorMessage(
        error,
        'Impossible de charger cet exercice pour le moment.'
      ),
    })
  )
  if (!result.exercise) {
    return (
      <>
        <SiteHeader crumbs={[{ label: 'Exercice' }]} />
        <main className="mx-auto max-w-3xl space-y-4 px-4 py-8 sm:px-6">
          <h1 className="font-display text-2xl font-black text-ink">Exercice</h1>
          <p role="alert" className="font-prose text-base text-ink">
            {result.error}
          </p>
          <Link href="/explorer" className="font-semibold text-accent-ink underline">
            Retour à la Bibliothèque
          </Link>
        </main>
      </>
    )
  }

  const exercise = result.exercise
  const query = await searchParams
  const homeworkId = query?.devoir
  const homework = homeworkId
    ? (await lireDevoirs(cookie).catch(() => null))?.find(
        (item) => item.id === homeworkId && item.sourceType === 'redige' && item.sourceRef === id
      )
    : null
  const lessonHref = writtenExerciseLessonHref(exercise)
  const returnHref = homework ? '/ma-classe' : exerciseReturnHref(exercise, query?.retour)
  let lessonTitle: string | undefined
  try {
    if (exercise.coursId) {
      lessonTitle = (await getCoursVisibles(cookie)).find(
        (course) => course.id === exercise.coursId
      )?.titre
    } else {
      const catalogue = await getCatalogue()
      lessonTitle = catalogue
        .find((level) => level.niveauCode === exercise.niveau)
        ?.matieres.find((subject) => subject.matiereCode === exercise.matiere)
        ?.chapitres.find((chapter) => chapter.slug === exercise.slug)?.titre
    }
  } catch {
    // Reading and submitting the exercise must survive an unavailable navigation catalogue.
  }
  const homeworkNote = homework && (
    <>
      <BandeauDevoirVue enseignant={homework.enseignant} echeanceAt={homework.echeanceAt} />
      {homework.consigne && <p className="whitespace-pre-wrap break-words">{homework.consigne}</p>}
    </>
  )
  const returnLabel = homework ? 'Retour à mes devoirs' : 'Retour aux exercices'
  if (!exercise.coursId) {
    return (
      <SceneExercise
        key={`${exercise.id}:${exercise.version}`}
        initialExercise={exercise}
        returnHref={returnHref}
        returnLabel={returnLabel}
        lessonHref={lessonHref}
        lessonTitle={lessonTitle}
      >
        {homeworkNote}
      </SceneExercise>
    )
  }
  return (
    <>
      <SiteHeader
        crumbs={[
          { label: homework ? 'Ma classe' : 'Exercices', href: returnHref },
          { label: 'Exercice' },
        ]}
      />
      <main className="bip-width space-y-6 py-6 sm:py-8">
        <Link
          href={returnHref}
          className="inline-flex min-h-11 items-center rounded-sm font-prose text-sm font-semibold text-accent-ink underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {returnLabel}
        </Link>
        <p className="text-sm font-extrabold text-ink-muted">Exercice de ton professeur</p>
        <h1 className="bip-display text-ink">{exercise.titre}</h1>
        {homeworkNote}
        {lessonTitle && (
          <nav
            aria-label="Cours associés"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 border-y-2 border-line py-3"
          >
            <span className="font-extrabold">Revoir le cours</span>
            <Link
              href={lessonHref}
              className="inline-flex min-h-11 items-center rounded-sm font-semibold text-accent-ink underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {lessonTitle}
            </Link>
          </nav>
        )}
        <WrittenExerciseReader
          key={`${exercise.id}:${exercise.version}`}
          initialExercise={exercise}
        />
      </main>
    </>
  )
}
