import { cookies } from 'next/headers'
import Link from 'next/link'
import type { Metadata } from 'next'

import { CatalogueExerciseCards } from '@/components/exercices-rediges/catalogue-exercise-cards'
import { EmptyState } from '@/components/ui/empty-state'
import { Icon } from '@/components/ui/icon'
import { PILL_TAB } from '@/components/ui/page'
import { getCatalogue, getNiveauDeLEleve } from '@/lib/api'
import {
  catalogueExercisesHref,
  exerciseSubjectLabel,
  listCatalogueExercises,
} from '@/lib/exercise-library'
import { styleMatiere } from '@/lib/matiere-style'

export const metadata: Metadata = { title: 'Exercices Brio — Brio' }
export const dynamic = 'force-dynamic'

type Query = { matiere?: string | string[]; niveau?: string | string[] }

export default async function CatalogueExercisesPage({
  searchParams,
}: {
  searchParams: Promise<Query>
}) {
  const cookie = (await cookies()).toString()
  const [query, catalogue, studentLevel] = await Promise.all([
    searchParams,
    getCatalogue(),
    getNiveauDeLEleve(cookie).catch(() => null),
  ])
  const requestedSubject = typeof query.matiere === 'string' ? query.matiere : undefined
  const subjects = [
    ...new Map(
      catalogue.flatMap((level) =>
        level.matieres.map((subject) => [subject.matiereCode, subject.matiereLibelle] as const)
      )
    ),
  ].sort((a, b) => a[1].localeCompare(b[1], 'fr'))
  const subject = subjects.find(([code]) => code === requestedSubject)
  const levels = subject
    ? catalogue.filter((level) => level.matieres.some((item) => item.matiereCode === subject[0]))
    : []
  const requestedLevel = typeof query.niveau === 'string' ? query.niveau : undefined
  const selectedLevel =
    levels.find((level) => level.niveauCode === requestedLevel) ??
    levels.find((level) => level.niveauCode === studentLevel) ??
    levels[0]
  // An explicit subject is the gate, including catalogues containing only one subject.
  const exercises =
    subject && selectedLevel
      ? await listCatalogueExercises(selectedLevel.niveauCode, subject[0], cookie)
      : []
  const retour =
    subject && selectedLevel
      ? catalogueExercisesHref(subject[0], selectedLevel.niveauCode)
      : '/explorer/exercices'

  return (
    <main className="bip-width grid gap-6 py-6 sm:py-8">
      <Link
        href="/explorer"
        className="min-h-11 w-fit py-2 font-semibold underline underline-offset-4"
      >
        Retour à la Bibliothèque
      </Link>
      <header className="grid gap-2">
        <p className="text-sm font-extrabold text-ink-muted">Bibliothèque</p>
        <h1 className="bip-display">Exercices Brio</h1>
        <p className="text-ink-muted">Des exercices pour mettre tes cours en pratique.</p>
      </header>
      {!subject ? (
        <section aria-labelledby="exercise-subject-heading" className="grid gap-4">
          <h2 id="exercise-subject-heading" className="bip-heading">
            Choisis une matière
          </h2>
          {subjects.length === 0 ? (
            <EmptyState title="Les matières arrivent bientôt" />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2">
              {subjects.map(([code, label]) => {
                const level =
                  catalogue.find(
                    (item) =>
                      item.niveauCode === studentLevel &&
                      item.matieres.some((item) => item.matiereCode === code)
                  ) ??
                  catalogue.find((item) => item.matieres.some((item) => item.matiereCode === code))
                const style = styleMatiere(code)
                return (
                  <li key={code}>
                    <Link
                      href={catalogueExercisesHref(code, level?.niveauCode ?? '')}
                      className={`bip-card flex min-h-16 items-center gap-4 p-5 ${style.tint}`}
                    >
                      <Icon name={style.icon} size={28} />
                      <span className="bip-heading flex-1">{label}</span>
                      <Icon name="arrow-right" size={20} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="bip-title">{exerciseSubjectLabel(subject[0], catalogue)}</h2>
            <Link
              href="/explorer/exercices"
              className="min-h-11 py-2 font-semibold underline underline-offset-4"
            >
              Changer de matière
            </Link>
          </div>
          <nav aria-label="Niveau des exercices" className="flex flex-wrap gap-2">
            {levels.map((level) => (
              <Link
                key={level.niveauCode}
                href={catalogueExercisesHref(subject[0], level.niveauCode)}
                aria-current={level === selectedLevel ? 'page' : undefined}
                className={PILL_TAB}
              >
                {level.niveauLibelle}
              </Link>
            ))}
          </nav>
          {exercises.length > 0 ? (
            <CatalogueExerciseCards exercises={exercises} catalogue={catalogue} retour={retour} />
          ) : (
            <EmptyState
              icon="pencil-line"
              title="Pas encore d’exercices pour cette matière à ce niveau"
              action={
                selectedLevel && (
                  <Link
                    href={`/${encodeURIComponent(selectedLevel.niveauCode)}/${encodeURIComponent(subject[0])}`}
                    className="min-h-11 py-2 font-semibold underline underline-offset-4"
                  >
                    Voir les cours de cette matière
                  </Link>
                )
              }
            />
          )}
        </>
      )}
    </main>
  )
}
