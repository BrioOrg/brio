import type { Metadata } from 'next'

import { TimeLine } from '@/components/outils-histoire-geo/time-line'
import { SiteHeader } from '@/components/site-header'

const title = 'La frise du temps'

export const metadata: Metadata = { title: `${title} — Brio` }
export const dynamic = 'force-dynamic'
/** The timeline tool (ADR 0069). Nothing is asked of the backend; nothing is stored. */
export default function Page() {
  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <SiteHeader crumbs={[{ label: 'Bibliothèque', href: '/explorer' }, { label: title }]} />
      <main className="bip-main bip-width flex flex-col gap-6 pt-7 pb-12 md:pt-10">
        <div>
          <h1 className="bip-display font-display font-black">{title}</h1>
          <p className="mt-2 text-ink-muted">
            Trouve le siècle d’une année, place-la dans l’Histoire et compte les années entre deux
            dates.
          </p>
        </div>
        <TimeLine today={new Date().getFullYear()} />
      </main>
    </div>
  )
}
