'use client'

import { CoursDeTaClasse } from '@/components/cours-de-ta-classe'
import { DevoirsEleve } from '@/components/devoirs-eleve'
import { useClasseChoisie } from '@/components/ma-classe/espace-classe'
import { SalonClasse } from '@/components/messagerie/salon-classe'
import { EmptyState } from '@/components/ui/empty-state'
import type { Catalogue, CoursVisible } from '@/lib/api'
import type { MatiereRepere } from '@/lib/matiere-style'

const coursDeLaClasse = (cours: CoursVisible[], classeId: string) =>
  cours.filter((c) => c.classeIds.includes(classeId))

export function OngletAFaire({
  cheminsChapitres,
  matieresSources = {},
}: {
  cheminsChapitres: Record<string, string>
  matieresSources?: Record<string, MatiereRepere>
}) {
  const { id } = useClasseChoisie()
  return (
    <>
      <section aria-label="Mes devoirs" className="min-w-0 lg:col-span-3 lg:row-start-4">
        <DevoirsEleve
          classeId={id}
          cheminsChapitres={cheminsChapitres}
          matieresSources={matieresSources}
        />
      </section>
      <aside
        aria-label="Salon de la classe"
        className="min-w-0 lg:col-span-2 lg:col-start-4 lg:row-span-4 lg:row-start-1"
      >
        <SalonClasse key={id} classeId={id} />
      </aside>
    </>
  )
}

export function OngletCours({ cours, catalogue }: { cours: CoursVisible[]; catalogue: Catalogue }) {
  const { id } = useClasseChoisie()
  const duneClasse = coursDeLaClasse(cours, id)
  if (duneClasse.length === 0) {
    return (
      <div className="lg:col-span-5">
        <EmptyState
          icon="book-open"
          title="Pas encore de cours ici"
          description="Les cours de ton prof pour cette classe apparaîtront ici dès qu’ils seront publiés."
        />
      </div>
    )
  }
  return (
    <div className="lg:col-span-5">
      <CoursDeTaClasse cours={duneClasse} catalogue={catalogue} />
    </div>
  )
}

export function OngletSalon() {
  const { id } = useClasseChoisie()
  return (
    <div className="mx-auto w-full max-w-3xl lg:col-span-5">
      <SalonClasse classeId={id} />
    </div>
  )
}
