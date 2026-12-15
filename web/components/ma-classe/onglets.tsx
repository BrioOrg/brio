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
    <div className="grid items-start gap-6 lg:grid-cols-5">
      <section aria-label="Mes devoirs" className="min-w-0 lg:col-span-3">
        <DevoirsEleve
          classeId={id}
          cheminsChapitres={cheminsChapitres}
          matieresSources={matieresSources}
        />
      </section>
      <aside aria-label="Salon de la classe" className="min-w-0 lg:col-span-2">
        <SalonClasse key={id} classeId={id} />
      </aside>
    </div>
  )
}

export function OngletCours({ cours, catalogue }: { cours: CoursVisible[]; catalogue: Catalogue }) {
  const { id } = useClasseChoisie()
  const duneClasse = coursDeLaClasse(cours, id)
  if (duneClasse.length === 0) {
    return (
      <EmptyState
        icon="book-open"
        title="Pas encore de cours ici"
        description="Les cours de ton prof pour cette classe apparaîtront ici dès qu’ils seront publiés."
      />
    )
  }
  return <CoursDeTaClasse cours={duneClasse} catalogue={catalogue} />
}

export function OngletSalon() {
  const { id } = useClasseChoisie()
  return (
    <div className="mx-auto w-full max-w-3xl">
      <SalonClasse classeId={id} />
    </div>
  )
}
