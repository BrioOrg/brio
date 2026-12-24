import Link from 'next/link'

import { BipArt, type BipCharacter } from '@/components/ui/bip'
import { Icon } from '@/components/ui/icon'
import { libraryExerciseHref, type CatalogueExercise } from '@/lib/exercise-library'

const LOOKS: { tint: string; character: BipCharacter }[] = [
  { tint: 'bip-mint', character: 'tomato' },
  { tint: 'bip-sky', character: 'calc' },
  { tint: 'bip-rose', character: 'book' },
]

/** The standalone Brio exercises of a chapter, as illustrated cards. */
export function ExercicesBrio({
  exercices,
  retour,
}: {
  exercices: CatalogueExercise[]
  retour: string
}) {
  return (
    <ul aria-label="Exercices Brio" className="grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
      {exercices.map(({ id, titre, remis }, index) => {
        const { tint, character } = LOOKS[index % LOOKS.length]
        return (
          <li key={id} className="min-w-0">
            <Link
              href={libraryExerciseHref(id, retour)}
              className="bip-card flex h-full bg-surface-panel text-ink sm:flex-col"
            >
              <span
                aria-hidden="true"
                className={`grid shrink-0 place-items-center border-on-tint p-3 max-sm:w-28 max-sm:border-r-2 sm:border-b-2 ${tint}`}
              >
                <BipArt name={character} className="w-24 sm:w-44" />
              </span>
              <span className="grid min-w-0 content-center gap-2 p-4 sm:p-5">
                <strong className="bip-heading break-words">{titre}</strong>
                <span className="inline-flex items-center gap-2 font-extrabold">
                  {remis && <Icon name="check" weight="bold" size={16} />}
                  {remis ? 'Fait' : 'Ouvrir'}
                  {!remis && <Icon name="arrow-right" size={16} />}
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
