import { redirect } from 'next/navigation'

import { ENTRAINEMENT } from '@/lib/entrainement'

/** The former Brio exercise library (ADR 0055), now in « S'entraîner » (ADR 0057). */
export default async function CatalogueExercisesPage({
  searchParams,
}: {
  searchParams: Promise<{ matiere?: string | string[]; niveau?: string | string[] }>
}) {
  const { matiere, niveau } = await searchParams
  redirect(
    typeof matiere === 'string' && typeof niveau === 'string' && matiere && niveau
      ? `/entrainement/${encodeURIComponent(niveau)}/${encodeURIComponent(matiere)}`
      : ENTRAINEMENT
  )
}
