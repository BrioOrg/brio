import { z } from 'zod'

import type { Catalogue } from '@/lib/api'
import { requestExercise } from '@/lib/exercices-rediges'
import { styleMatiere } from '@/lib/matiere-style'

const catalogueExerciseSchema = z.object({
  id: z.string().uuid(),
  titre: z.string(),
  niveau: z.string(),
  matiere: z.string(),
  slug: z.string(),
})

export type CatalogueExercise = z.infer<typeof catalogueExerciseSchema>

export function listCatalogueExercises(niveau: string, matiere: string, cookie: string) {
  const query = new URLSearchParams({ niveau, matiere })
  return requestExercise(
    `/api/exercices-rediges/catalogue?${query}`,
    z.array(catalogueExerciseSchema),
    { cookie }
  )
}

export function exerciseSubjectLabel(code: string, catalogue: Catalogue) {
  return (
    catalogue.flatMap((level) => level.matieres).find((subject) => subject.matiereCode === code)
      ?.matiereLibelle ?? styleMatiere(code).label
  )
}

export function catalogueExercisesHref(matiere: string, niveau: string) {
  return `/explorer/exercices?${new URLSearchParams({ matiere, niveau })}`
}

export function classExercisesHref(classe: string, matiere?: string) {
  const query = new URLSearchParams({ classe })
  if (matiere) query.set('matiere', matiere)
  return `/ma-classe/exercices?${query}`
}

export function libraryExerciseHref(id: string, retour: string) {
  return `/exercices-rediges/${encodeURIComponent(id)}?${new URLSearchParams({ retour })}`
}
