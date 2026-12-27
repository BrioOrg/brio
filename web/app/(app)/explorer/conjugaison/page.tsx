import type { Metadata } from 'next'

import { ConjugationMachine } from '@/components/outils-francais/conjugation-machine'
import { SiteHeader } from '@/components/site-header'

const title = 'Machine à conjuguer'

export const metadata: Metadata = { title: `${title} — Brio` }

/** The conjugation machine (ADR 0066). Nothing is asked of the backend; nothing is stored. */
export default function ConjugationPage() {
  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <SiteHeader crumbs={[{ label: 'Bibliothèque', href: '/explorer' }, { label: title }]} />
      <main className="bip-main bip-width flex flex-col gap-6 pt-7 pb-12 md:pt-10">
        <div>
          <h1 className="bip-display font-display font-black">{title}</h1>
          <p className="mt-2 text-ink-muted">
            Choisis un verbe, un temps et une personne : la machine montre chaque morceau de la
            forme.
          </p>
        </div>
        <ConjugationMachine />
      </main>
    </div>
  )
}
