import Link from 'next/link'

import { BipArt } from '@/components/ui/bip'
import { Icon } from '@/components/ui/icon'
import type { Catalogue } from '@/lib/api'
import { libraryExerciseHref, type CatalogueExercise } from '@/lib/exercise-library'

export function CatalogueExerciseCards({
  exercises,
  catalogue,
  retour,
}: {
  exercises: CatalogueExercise[]
  catalogue: Catalogue
  retour: string
}) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Exercices Brio">
      {exercises.map((exercise, index) => {
        const chapter = catalogue
          .find((level) => level.niveauCode === exercise.niveau)
          ?.matieres.find((subject) => subject.matiereCode === exercise.matiere)
          ?.chapitres.find((item) => item.slug === exercise.slug)
        return (
          <li key={exercise.id} className="min-w-0">
            <Link
              href={libraryExerciseHref(exercise.id, retour)}
              className="bip-card flex h-full flex-col overflow-hidden bg-surface-panel text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span
                aria-hidden="true"
                className={`flex items-start justify-between gap-4 border-b-2 border-on-tint p-5 ${index % 3 === 0 ? 'bip-mint' : index % 3 === 1 ? 'bip-sky' : 'bip-rose'}`}
              >
                <span className="font-display text-2xl font-black">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <BipArt name="book" className="w-32" />
              </span>
              <span className="flex flex-1 flex-col gap-3 p-5">
                <span className="text-sm font-extrabold">Brio</span>
                <span className="bip-heading break-words">{exercise.titre}</span>
                {chapter && <span className="text-sm text-ink-muted">{chapter.titre}</span>}
              </span>
              <span className="flex items-center justify-between gap-3 border-t border-line bg-surface-raised px-5 py-4 font-extrabold">
                Ouvrir l’exercice <Icon name="arrow-up-right" size={20} />
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
