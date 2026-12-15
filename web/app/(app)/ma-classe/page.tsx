import { cookies } from 'next/headers'

import { OngletAFaire } from '@/components/ma-classe/onglets'
import { getCatalogue, getCoursVisibles } from '@/lib/api'
import { cheminsChapitres } from '@/lib/lien-devoir'
import { matieresDesSources } from '@/lib/matiere-style'

export const dynamic = 'force-dynamic'

export default async function AFairePage() {
  const cookie = (await cookies()).toString()
  const [catalogue, cours] = await Promise.all([
    getCatalogue().catch(() => []),
    getCoursVisibles(cookie).catch(() => []),
  ])
  return (
    <OngletAFaire
      cheminsChapitres={cheminsChapitres(catalogue)}
      matieresSources={matieresDesSources(catalogue, cours)}
    />
  )
}
