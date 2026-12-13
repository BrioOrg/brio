import 'katex/dist/katex.min.css'
import type { Metadata } from 'next'

import { LaboratoireProbabilites } from '@/components/probabilites/probability-simulator'
import { SiteHeader } from '@/components/site-header'

const title = 'Simulateur de probabilités'

export const metadata: Metadata = { title: `${title} — Brio` }

/** The probability simulator (ADR 0053). Nothing is asked of the backend; nothing is stored. */
export default function ProbabilitySimulatorPage() {
  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <SiteHeader crumbs={[{ label: 'Bibliothèque', href: '/explorer' }, { label: title }]} />
      <main className="bip-main bip-width flex flex-col gap-6 pt-7 pb-12 md:pt-10">
        <div>
          <h1 className="bip-display font-display font-black">{title}</h1>
          <p className="mt-2 text-ink-muted">
            Choisis un objet, lance-le autant de fois que tu veux et regarde la fréquence se
            rapprocher de la probabilité.
          </p>
        </div>
        <LaboratoireProbabilites />
      </main>
    </div>
  )
}
