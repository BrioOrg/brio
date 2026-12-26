import { notFound } from 'next/navigation'
import { getCatalogue } from '@/lib/api'
import { SiteHeader } from '@/components/site-header'
import { BipFeature } from '@/components/ui/bip'
import { subjectCharacter } from '@/lib/matiere-style'
import { PageMain, PageTitle } from '@/components/ui/page'
import { EmptyState } from '@/components/ui/empty-state'

// Rendered per request: the catalogue changes on re-ingestion or reset, and a page
// cached at first render would keep serving the old content (#154).
export const dynamic = 'force-dynamic'

export default async function NiveauPage({ params }: { params: Promise<{ niveau: string }> }) {
  const { niveau } = await params
  const catalogue = await getCatalogue()
  const entry = catalogue.find((n) => n.niveauCode === niveau)
  if (!entry) notFound()

  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <SiteHeader
        crumbs={[{ label: 'Bibliothèque', href: '/explorer' }, { label: entry.niveauLibelle }]}
      />

      <PageMain>
        <PageTitle title="Choisis une matière" detail={entry.niveauLibelle} />

        <section aria-labelledby="matieres-heading">
          <h2 id="matieres-heading" className="sr-only">
            Matières
          </h2>

          {entry.matieres.length === 0 ? (
            <EmptyState
              icon="book-open"
              title="Aucune matière pour l'instant"
              description="Les matières de cette classe apparaîtront ici dès qu'elles seront disponibles."
            />
          ) : (
            <ul className="flex flex-col gap-4">
              {entry.matieres.map(({ matiereCode, matiereLibelle, chapitres }) => (
                <li key={matiereCode}>
                  <BipFeature
                    href={`/${niveau}/${matiereCode}`}
                    title={matiereLibelle}
                    detail={`${chapitres.length} chapitre${chapitres.length > 1 ? 's' : ''}`}
                    action="Voir les chapitres"
                    character={subjectCharacter(matiereCode)}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </PageMain>
    </div>
  )
}
