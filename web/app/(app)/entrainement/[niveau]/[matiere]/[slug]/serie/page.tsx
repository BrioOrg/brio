import 'katex/dist/katex.min.css'

import { buildDeck } from '@brio/content'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'

import {
  BlockRenderer,
  CORRIGES_AUTOMATIQUEMENT,
  extraitsDe,
} from '@/components/blocs/block-renderer'
import { SerieExercices } from '@/components/entrainement/serie-exercices'
import { getChapitreByTriplet } from '@/lib/api'
import { exercicesDuCours, getResultats } from '@/lib/entrainement'

export const metadata: Metadata = { title: 'Série d’exercices — Brio' }
export const dynamic = 'force-dynamic'

/**
 * A chapter's exercises one after the other (ADR 0057). `?exercice=` opens the whole series on that
 * exercise; without it, the series holds those not solved yet, or all of them once they all are.
 */
export default async function SeriePage({
  params,
  searchParams,
}: {
  params: Promise<{ niveau: string; matiere: string; slug: string }>
  searchParams: Promise<{ exercice?: string | string[] }>
}) {
  const [{ niveau, matiere, slug }, { exercice }] = await Promise.all([params, searchParams])
  const cookie = (await cookies()).toString()
  const chapitre = await getChapitreByTriplet(niveau, matiere, slug).catch(() => null)
  if (!chapitre) notFound()

  const adresse = `/entrainement/${niveau}/${matiere}/${slug}`
  const tous = exercicesDuCours(chapitre)
  if (tous.length === 0) redirect(adresse)

  const depart = tous.findIndex((e) => e.id === exercice)
  const resultats =
    depart === -1 ? await getResultats(tous, cookie).catch(() => new Map<string, string>()) : null
  const aFaire = tous.filter((e) => !e.exerciceId || resultats?.get(e.exerciceId) !== 'reussi')
  const serie = depart === -1 && aFaire.length > 0 ? aFaire : tous

  // An exercise slide of the interactive mode already holds the figures the exercise is about.
  const deck = buildDeck(chapitre)
  const blocs = new Map(chapitre.sections.flatMap((s) => s.blocks.map((b) => [b.id, b] as const)))
  const extraits = extraitsDe(chapitre.sections)
  const cours = `/${[niveau, matiere, slug].map(encodeURIComponent).join('/')}`

  return (
    <SerieExercices
      titre={chapitre.title}
      retourHref={adresse}
      depart={Math.max(depart, 0)}
      exercices={serie.map((e) => ({
        id: e.id,
        section: e.sectionTitle,
        corrige: CORRIGES_AUTOMATIQUEMENT.has(e.type),
        contenu: (
          deck.find((d) => d.kind === 'exercice' && d.blockIds.includes(e.id))?.blockIds ?? [e.id]
        ).map((id) => {
          const bloc = blocs.get(id)
          return (
            bloc && (
              <BlockRenderer
                key={id}
                block={bloc}
                apercu={false}
                extraits={extraits}
                courseSection={
                  e.sectionKind === 'exercises'
                    ? undefined
                    : {
                        id: e.sectionId,
                        title: e.sectionTitle,
                        href: `${cours}#${encodeURIComponent(e.sectionId)}`,
                      }
                }
              />
            )
          )
        }),
      }))}
    />
  )
}
