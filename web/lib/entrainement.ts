import { ParcoursSchema, type ParcoursChapitre } from '@brio/api-client'
import { z } from 'zod'

import type { ChapitreResponse } from '@/components/chapter-view'
import { requestExercise } from '@/lib/exercices-rediges'

/** « S'entraîner » (ADR 0057): a subject, then a chapter, then its exercises. */
export const ENTRAINEMENT = '/entrainement'

export type ExerciceDuCours = {
  /** Block id, unique in the chapter. */
  id: string
  exerciceId?: string
  prompt: string
  type: string
  sectionId: string
  sectionTitle: string
  sectionKind: string
}

/** Every exercise a chapter holds, in reading order. */
export function exercicesDuCours(chapitre: ChapitreResponse): ExerciceDuCours[] {
  return chapitre.sections.flatMap((section) =>
    section.blocks.flatMap((block) =>
      block.type === 'exercise' && block.prompt
        ? [
            {
              id: block.id,
              exerciceId: block.exerciceId,
              prompt: block.prompt,
              type: block.exerciseType ?? '',
              sectionId: section.id,
              sectionTitle: section.title,
              sectionKind: section.kind,
            },
          ]
        : []
    )
  )
}

export type EtatExercice = 'reussi' | 'a-reprendre'

const resultatsSchema = z.array(z.object({ exerciceId: z.string(), reussi: z.boolean() }))

/** The student's own results, by `exerciceId`; an exercise never answered is absent. */
export async function getResultats(
  exercices: ExerciceDuCours[],
  cookie: string
): Promise<Map<string, EtatExercice>> {
  const ids = exercices.flatMap(({ exerciceId }) => (exerciceId ? [exerciceId] : []))
  if (ids.length === 0) return new Map()
  const resultats = await requestExercise(
    `/api/exercices/resultats?${new URLSearchParams({ ids: ids.join(',') })}`,
    resultatsSchema,
    { cookie }
  )
  return new Map(resultats.map((r) => [r.exerciceId, r.reussi ? 'reussi' : 'a-reprendre']))
}

/** The student's track read from a Server Component, which has to relay the cookies. */
export function getParcoursServeur(
  niveau: string,
  matiere: string,
  cookie: string
): Promise<ParcoursChapitre[]> {
  return requestExercise(
    `/api/progression/parcours/${encodeURIComponent(niveau)}/${encodeURIComponent(matiere)}`,
    ParcoursSchema,
    { cookie }
  )
}

/** « 3 réussis sur 14 », or how many there are when none is solved. Null when unknown. */
export function avancement(chapitre: ParcoursChapitre | undefined): string | null {
  const total = chapitre?.exercicesTotal
  if (!total) return null
  const reussis = chapitre?.exercicesReussis ?? 0
  if (reussis === 0) return `${total} exercice${total > 1 ? 's' : ''}`
  if (reussis >= total) return 'Tout réussi'
  return `${reussis} réussi${reussis > 1 ? 's' : ''} sur ${total}`
}
