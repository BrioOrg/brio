import type { Metadata } from 'next'

import { ChoixTheme } from '@/components/parametres/choix-theme'
import { SiteHeader } from '@/components/site-header'
import { BLOCK_TITLE, PageMain, PageTitle } from '@/components/ui/page'

export const metadata: Metadata = {
  title: 'Paramètres — Brio',
}

/**
 * The user's own options, reached from the burger menu by students and teachers alike. Only
 * what works today: the theme. Other settings (interactive-mode sounds, account…) join as
 * sections of this page when they exist.
 */
export default function ParametresPage() {
  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <SiteHeader crumbs={[{ label: 'Paramètres' }]} />
      <PageMain narrow>
        <PageTitle title="Paramètres" />
        <section aria-labelledby="parametres-apparence">
          <h2 id="parametres-apparence" className={BLOCK_TITLE}>
            Apparence
          </h2>
          <ChoixTheme />
        </section>
      </PageMain>
    </div>
  )
}
