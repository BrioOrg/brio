import type { Metadata } from 'next'
import { cookies } from 'next/headers'

import { SentenceWorkshop } from '@/components/outils-francais/sentence-workshop'
import { SiteHeader } from '@/components/site-header'
import { getNiveauDeLEleve } from '@/lib/api'

const title = 'Atelier de phrases'

export const metadata: Metadata = { title: `${title} — Brio` }

export const dynamic = 'force-dynamic'

/** The sentence workshop (ADR 0066). It opens on the student's level; nothing is stored. */
export default async function WorkshopPage() {
  const cookie = (await cookies()).toString()
  // Any failure simply opens the first level.
  const niveau = await getNiveauDeLEleve(cookie).catch(() => null)
  // The bank stops at 4e: a 3e student starts from the last level.
  const level = niveau === '5e' ? '5e' : niveau === '4e' || niveau === '3e' ? '4e' : '6e'

  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <SiteHeader crumbs={[{ label: 'Bibliothèque', href: '/explorer' }, { label: title }]} />
      <main className="bip-main bip-width flex flex-col gap-6 pt-7 pb-12 md:pt-10">
        <div>
          <h1 className="bip-display font-display font-black">{title}</h1>
          <p className="mt-2 text-ink-muted">
            Supprime, déplace, remplace : chaque test t’aide à trouver la fonction d’un groupe.
          </p>
        </div>
        <SentenceWorkshop initialLevel={level} />
      </main>
    </div>
  )
}
