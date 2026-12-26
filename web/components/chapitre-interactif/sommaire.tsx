'use client'

import { formatLectureDuration } from '@/lib/lecture-duration'
import Link from 'next/link'
import { BipArt, type BipCharacter } from '@/components/ui/bip'
import { Icon } from '@/components/ui/icon'
import { subjectCharacter, subjectOfPath } from '@/lib/matiere-style'
import { useModeChapitre } from './mode-context'

const covers = new Map<string, BipCharacter>([
  ['proportionnalite-pourcentages', 'pancakes'],
  ['division-decimale-problemes', 'calc'],
  ['fractions-comparer-additionner', 'pancakes'],
  ['nombres-relatifs', 'calc'],
  ['statistiques', 'tomato'],
  ['fonctions-dependance', 'taxi'],
])

type Part = { id: string; title: string; minutes?: number }

export function ChapterCover({
  slug,
  title,
  minutes,
  sections,
}: {
  slug: string
  title: string
  minutes?: number
  sections: Part[]
}) {
  const ctx = useModeChapitre()
  const interactive = ctx?.mode === 'interactif'
  const subject = subjectOfPath(ctx?.chemin)
  const parts = sections.flatMap((section) => {
    const index = ctx?.deck.findIndex((d) => 'sectionId' in d && d.sectionId === section.id) ?? -1
    return index > 0 ? [{ ...section, index }] : []
  })
  return (
    <header className="mb-6">
      {interactive && (
        <Link
          className="inline-flex items-center gap-2 min-h-11 font-black text-sm mb-2 hover:underline"
          href={ctx.parcoursHref}
        >
          <Icon name="arrow-left" size={16} />
          Tous les chapitres
        </Link>
      )}
      <div className="bip-card bip-sky flex items-center justify-between p-5 gap-2 sm:p-7">
        <div className="min-w-0">
          <h1 className="bip-title text-balance focus:outline-none" data-diapo-titre tabIndex={-1}>
            {title}
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <Icon name="book-open" size={17} />
            {parts.length > 0 && (
              <span>
                {parts.length} partie{parts.length > 1 ? 's' : ''}
              </span>
            )}
            {minutes != null && (
              <span>
                {parts.length > 0 && '· '}Lecture ≈ {formatLectureDuration(minutes)}
              </span>
            )}
          </p>
        </div>
        <BipArt
          name={
            covers.get(slug) ?? (subject === 'mathematiques' ? 'book' : subjectCharacter(subject))
          }
          className="w-20 shrink-0 sm:w-44"
        />
      </div>
      {interactive && parts.length > 0 && (
        <section aria-label="Sommaire" className="mt-6">
          <h2 className="bip-heading mb-3">Sommaire</h2>
          <ol className="divide-y divide-line border-y border-line">
            {parts.map((part, i) => (
              <li key={part.id}>
                <button
                  type="button"
                  className="bip-row flex min-h-12 cursor-pointer w-full text-left py-2 items-center gap-3"
                  onClick={() => ctx.aller(part.index)}
                >
                  <span className="bip-stamp">{i + 1}</span>
                  <strong className="flex-1">{part.title}</strong>
                  {part.minutes != null && (
                    <span className="text-sm text-ink-muted">
                      {formatLectureDuration(part.minutes)}
                    </span>
                  )}
                  <Icon name="caret-right" size={16} />
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </header>
  )
}
