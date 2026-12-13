import { notFound } from 'next/navigation'
import { getCatalogue } from '@/lib/api'
import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { ChapterAtlas } from '@/components/chapter-atlas'

// Rendered per request: the catalogue changes on re-ingestion or reset, and a page
// cached at first render would keep serving the old content (#154).
export const dynamic = 'force-dynamic'

export default async function MatierePage({
  params,
}: {
  params: Promise<{ niveau: string; matiere: string }>
}) {
  const { niveau, matiere } = await params
  const catalogue = await getCatalogue()
  const niveauEntry = catalogue.find((n) => n.niveauCode === niveau)
  const matiereEntry = niveauEntry?.matieres.find((m) => m.matiereCode === matiere)
  if (!niveauEntry || !matiereEntry) notFound()

  return (
    <main className="bip-main bip-width pt-5 pb-12 md:pt-8">
      <nav aria-label="Fil d’ariane" className="flex items-center gap-2 text-sm font-black mb-4">
        <Link href="/explorer" className="inline-flex items-center gap-2 min-h-11 hover:underline">
          <Icon name="arrow-left" size={16} />
          Bibliothèque
        </Link>
        <Icon name="caret-right" size={14} className="text-ink-muted" />
        <Link className="inline-flex items-center min-h-11 hover:underline" href={`/${niveau}`}>
          {niveauEntry.niveauLibelle}
        </Link>
      </nav>
      <ChapterAtlas
        key={`${niveau}/${matiere}`}
        niveau={niveau}
        niveauLibelle={niveauEntry.niveauLibelle}
        matiere={matiere}
        matiereLibelle={matiereEntry.matiereLibelle}
        chapters={matiereEntry.chapitres}
      />
    </main>
  )
}
