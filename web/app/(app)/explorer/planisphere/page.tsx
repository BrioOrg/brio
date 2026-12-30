import type { Metadata } from 'next'

import { Planisphere } from '@/components/outils-histoire-geo/planisphere'
import { SiteHeader } from '@/components/site-header'

const title = 'Le planisphère'

export const metadata: Metadata = { title: `${title} — Brio` }

/** The world map tool (ADR 0069). Nothing is asked of the backend; nothing is stored. */
export default function Page() {
  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <SiteHeader crumbs={[{ label: 'Bibliothèque', href: '/explorer' }, { label: title }]} />
      <main className="bip-main bip-width flex flex-col gap-6 pt-7 pb-12 md:pt-10">
        <div>
          <h1 className="bip-display font-display font-black">{title}</h1>
          <p className="mt-2 text-ink-muted">
            Regarde comment on met la Terre à plat, compare la taille des continents et retrouve les
            grands repères.
          </p>
        </div>
        <Planisphere />
      </main>
    </div>
  )
}
