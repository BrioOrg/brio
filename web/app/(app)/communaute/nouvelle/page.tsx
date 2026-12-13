import type { Metadata } from 'next'

import { PoserQuestion } from '@/components/communaute/poser-question'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Poser une question — Brio',
}

export default function NouvelleQuestionPage() {
  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <SiteHeader
        crumbs={[{ label: 'Communauté', href: '/communaute' }, { label: 'Poser une question' }]}
      />
      <main className="bip-width flex max-w-3xl flex-col gap-6 py-6 sm:py-8">
        <h1 className="bip-display text-ink">Poser une question</h1>
        <PoserQuestion />
      </main>
    </div>
  )
}
