'use client'

import { formatLectureDuration } from '@/lib/lecture-duration'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getParcours } from '@/lib/progression'
import { parRubrique } from '@/lib/rubriques'
import { Icon } from '@/components/ui/icon'
import { BipArt, BipLevel } from '@/components/ui/bip'
import { subjectCharacter } from '@/lib/matiere-style'
import { EmptyState } from '@/components/ui/empty-state'

/** A chapter as it comes from the public catalogue (no per-student state). */
export type AtlasChapter = {
  slug: string
  titre: string
  dureeEstimeeMinutes: number
  ordre: number
  rubrique?: string | null
}

type ChapterAtlasProps = {
  niveau: string
  niveauLibelle: string
  matiere: string
  matiereLibelle: string
  chapters: AtlasChapter[]
}

function searchable(text: string) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function ChapterAtlas({
  niveau,
  niveauLibelle,
  matiere,
  matiereLibelle,
  chapters,
}: ChapterAtlasProps) {
  const [query, setQuery] = useState('')
  const [states, setStates] = useState<Map<string, { etat: string; pourcentage: number }> | null>(
    null
  )
  useEffect(() => {
    let alive = true
    getParcours(niveau, matiere)
      .then((list) => {
        if (alive && list) setStates(new Map(list.map((c) => [c.chapitreId, c])))
      })
      .catch(() => {
        /* The catalogue stays accessible without progression. */
      })
    return () => {
      alive = false
    }
  }, [niveau, matiere])

  // #278: every chapter is open. Only "fait" means complete, even out of order.
  const done = (chapter: AtlasChapter) => states?.get(chapter.slug)?.etat === 'fait'
  const next = chapters.find((c) => !done(c))
  const finished = chapters.length > 0 && !next
  const term = searchable(query)
  const featured = term ? undefined : (next ?? chapters.at(-1))
  const rows = chapters.filter((c) => c !== featured && searchable(c.titre).includes(term))
  const href = (chapter: AtlasChapter) => `/${niveau}/${matiere}/${chapter.slug}`
  const progress = (chapter: AtlasChapter) =>
    done(chapter) ? 100 : (states?.get(chapter.slug)?.pourcentage ?? 0)
  const started = featured && !finished && progress(featured) > 0
  return (
    <>
      <div className="flex flex-wrap gap-4 items-center justify-between mb-7">
        <h1 className="bip-display">
          {matiereLibelle} <BipLevel code={niveau} label={niveauLibelle} />
        </h1>
        {chapters.length > 0 && (
          <label className="flex items-center gap-2 border-2 rounded-full px-4 min-h-12 w-full sm:w-68 focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-current">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="10" cy="10" r="8" />
              <path d="M16 16l6 6" />
            </svg>
            <input
              type="search"
              aria-label="Chercher un chapitre"
              placeholder="Chercher un chapitre…"
              className="min-w-0 flex-1 outline-none placeholder:text-ink-muted"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        )}
      </div>
      {!chapters.length && (
        <EmptyState
          icon="book-open"
          title="Aucun chapitre pour l'instant"
          description="Les chapitres de cette matière apparaîtront ici dès qu'ils seront publiés."
        />
      )}
      {featured && (
        <Link
          href={href(featured)}
          className="bip-feature bip-card bip-sky grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-4 p-5 mb-9 sm:px-9 sm:py-6"
        >
          <div className="col-span-2 sm:col-span-1 flex items-center gap-2 font-black">
            <Icon name={finished ? 'check' : 'book-open'} size={20} />
            {finished ? 'Parcours terminé' : started ? 'Chapitre en cours' : 'Chapitre à découvrir'}
          </div>
          <BipArt
            name={subjectCharacter(matiere)}
            className="w-24 col-start-2 row-start-2 sm:row-start-1 sm:row-span-3 sm:w-56 lg:w-80"
          />
          <div className="col-start-1 row-start-2">
            <h2 className="bip-title sm:text-balance">{featured.titre}</h2>
            {progress(featured) > 0 && <Progress value={progress(featured)} complete={finished} />}
          </div>
          <span className="bip-action bip-primary col-span-2 sm:col-span-1 sm:justify-self-start">
            {finished ? 'Revoir le chapitre' : started ? 'Continuer' : 'Voir le chapitre'}
            <Icon name="arrow-right" size={18} />
          </span>
        </Link>
      )}
      <p role="status" className={term && !rows.length ? 'text-ink-muted' : 'sr-only'}>
        {term &&
          (rows.length
            ? `${rows.length} chapitre${rows.length > 1 ? 's' : ''}`
            : 'Aucun chapitre trouvé. Essaie un autre mot.')}
      </p>
      {rows.length > 0 && (
        <section aria-labelledby="chapitres">
          <h2 id="chapitres" className="bip-heading">
            {term ? 'Résultats' : 'Autres chapitres'}
          </h2>
          {parRubrique(rows, chapters).map((groupe) => (
            <div key={groupe.rubrique}>
              {groupe.rubrique && (
                <h3 className="mt-6 mb-2 text-lg font-extrabold">{groupe.rubrique}</h3>
              )}
              <ol className="divide-y divide-line border-b border-line border-t border-t-current">
                {groupe.chapitres.map((chapter) => {
                  const pct = progress(chapter)
                  return (
                    <li key={chapter.slug}>
                      <Link
                        href={href(chapter)}
                        className="bip-row grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_auto_auto] gap-x-4 gap-y-1 py-4 px-1 items-center"
                      >
                        <strong className="font-extrabold sm:text-lg">{chapter.titre}</strong>
                        {pct > 0 ? (
                          <Progress value={pct} complete={done(chapter)} />
                        ) : (
                          <span className="inline-flex items-center gap-2 text-sm text-ink-muted">
                            <svg
                              width="16"
                              height="16"
                              aria-hidden="true"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <circle cx="12" cy="12" r="10" />
                              <path d="M12 5v7l5 3" />
                            </svg>
                            <span>
                              <span className="sr-only">Lecture ≈ </span>
                              {formatLectureDuration(chapter.dureeEstimeeMinutes)}
                            </span>
                          </span>
                        )}
                        <Icon
                          name="caret-right"
                          size={18}
                          className="col-start-2 row-start-1 row-span-2 sm:col-start-3 sm:row-span-1"
                        />
                      </Link>
                    </li>
                  )
                })}
              </ol>
            </div>
          ))}
        </section>
      )}
    </>
  )
}

function Progress({ value, complete }: { value: number; complete: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-extrabold">
      <span
        role="progressbar"
        aria-label={`Avancement ${value} %`}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-16 h-2 rounded-full overflow-hidden bg-current/20"
      >
        <span className="block h-full bg-current rounded-full" style={{ width: `${value}%` }} />
      </span>
      {complete ? 'Terminé' : `${value} % effectués`}
    </span>
  )
}
