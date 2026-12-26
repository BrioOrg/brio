import 'katex/dist/katex.min.css'

import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { RichTextRenderer } from '@/components/blocs/rich-text'
import { ExercicesBrio } from '@/components/entrainement/exercices-brio'
import { Retour } from '@/components/entrainement/retour'
import { BipLevel } from '@/components/ui/bip'
import { EmptyState } from '@/components/ui/empty-state'
import { Icon } from '@/components/ui/icon'
import { PageMain } from '@/components/ui/page'
import { getCatalogue, getChapitreByTriplet } from '@/lib/api'
import { exercicesDuCours, getResultats, type EtatExercice } from '@/lib/entrainement'
import { listCatalogueExercises } from '@/lib/exercise-library'

export const metadata: Metadata = { title: 'S’entraîner — Brio' }
export const dynamic = 'force-dynamic'

const TYPES: Record<string, string> = {
  'multiple-choice': 'Choix',
  numeric: 'Nombre',
  'short-answer': 'Réponse courte',
  'fill-blank': 'À compléter',
  'pick-words': 'À repérer',
  'typed-blank': 'À écrire',
  rewrite: 'À transformer',
  writing: 'À écrire',
  paper: 'Sur feuille',
}
const ETATS = {
  reussi: { label: 'Réussi', icon: 'check', tint: 'border-on-tint bg-mint text-on-tint' },
  'a-reprendre': {
    label: 'À reprendre',
    icon: 'arrow-counter-clockwise',
    tint: 'border-on-tint bg-apricot text-on-tint',
  },
} as const

export default async function EntrainementChapitrePage({
  params,
}: {
  params: Promise<{ niveau: string; matiere: string; slug: string }>
}) {
  const { niveau, matiere, slug } = await params
  const cookie = (await cookies()).toString()
  const [catalogue, chapitre] = await Promise.all([
    getCatalogue(),
    getChapitreByTriplet(niveau, matiere, slug).catch(() => null),
  ])
  const niveauEntry = catalogue.find((n) => n.niveauCode === niveau)
  const matiereEntry = niveauEntry?.matieres.find((m) => m.matiereCode === matiere)
  if (!chapitre || !niveauEntry || !matiereEntry?.chapitres.some((c) => c.slug === slug)) notFound()

  const exercices = exercicesDuCours(chapitre)
  const [resultats, brioDeLaMatiere] = await Promise.all([
    getResultats(exercices, cookie).catch(() => null),
    listCatalogueExercises(niveau, matiere, cookie).catch(() => null),
  ])
  const brio = brioDeLaMatiere?.filter((e) => e.slug === slug)
  const adresse = `/entrainement/${niveau}/${matiere}/${slug}`
  const serie = `/entrainement/${niveau}/${matiere}/${slug}/serie`
  const reussis = [...(resultats?.values() ?? [])].filter((etat) => etat === 'reussi').length
  const sections = [...Map.groupBy(exercices, (e) => e.sectionId)]

  return (
    <PageMain className="gap-7">
      <div className="grid gap-3">
        <Retour href={`/entrainement/${niveau}/${matiere}`}>
          {matiereEntry.matiereLibelle} <BipLevel code={niveau} label={niveauEntry.niveauLibelle} />
        </Retour>
        <h1 className="bip-display text-balance">{chapitre.title}</h1>
        <Link
          href={`/${[niveau, matiere, slug].map(encodeURIComponent).join('/')}`}
          className="inline-flex min-h-11 w-fit items-center gap-2 font-extrabold underline underline-offset-4"
        >
          <Icon name="book-open" size={20} />
          Revoir le cours
        </Link>
      </div>

      {brio === undefined ? (
        <p role="alert">Impossible de charger les exercices Brio pour le moment.</p>
      ) : (
        brio.length > 0 && (
          <section aria-labelledby="brio" className="grid gap-4">
            <div>
              <h2 id="brio" className="bip-title">
                Les exercices Brio
              </h2>
              <p className="text-ink-muted">Des problèmes entiers à résoudre, avec leur corrigé.</p>
            </div>
            <ExercicesBrio exercices={brio} retour={adresse} />
          </section>
        )
      )}

      {exercices.length === 0 ? (
        !brio?.length && <EmptyState title="Pas encore d’exercices pour ce chapitre" />
      ) : (
        <section aria-labelledby="cours" className="grid gap-5">
          <div>
            <h2 id="cours" className="bip-title">
              Les exercices du cours
            </h2>
            <p className="text-ink-muted">Les questions courtes que tu croises dans la leçon.</p>
          </div>
          <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <aside
              aria-label="En série"
              className="bip-card bip-sun grid gap-3 p-5 lg:sticky lg:top-4 lg:order-last"
            >
              <p className="bip-heading">En série</p>
              {resultats && reussis > 0 ? (
                <div className="flex items-center gap-3 font-extrabold">
                  <span
                    aria-hidden="true"
                    className="h-2.5 flex-1 overflow-hidden rounded-pill border-2 border-ink"
                  >
                    <span
                      className="block h-full origin-left bg-ink"
                      style={{ transform: `scaleX(${reussis / exercices.length})` }}
                    />
                  </span>
                  {reussis} réussi{reussis > 1 ? 's' : ''} sur {exercices.length}
                </div>
              ) : (
                <p>
                  {exercices.length} exercice{exercices.length > 1 ? 's' : ''}, l’un après l’autre
                </p>
              )}
              <Link href={serie} className="bip-action bip-primary">
                {reussis === 0
                  ? 'Commencer la série'
                  : reussis < exercices.length
                    ? 'Continuer la série'
                    : 'Refaire la série'}
              </Link>
            </aside>
            <div className="grid min-w-0 gap-6">
              {resultats === null && (
                <p role="alert">Impossible de charger tes résultats pour le moment.</p>
              )}
              {sections.map(([id, items]) => (
                <section key={id} aria-labelledby={`section-${id}`}>
                  <h3 id={`section-${id}`} className="bip-heading mb-1">
                    {items[0].sectionTitle}
                  </h3>
                  <ul>
                    {items.map((e) => (
                      <li key={e.id} className="border-b border-line">
                        <Link
                          href={`${serie}?${new URLSearchParams({ exercice: e.id })}`}
                          className="flex min-h-14 items-center gap-3 py-2 hover:underline"
                        >
                          <Pastille
                            etat={e.exerciceId ? resultats?.get(e.exerciceId) : undefined}
                          />
                          <span className="min-w-0 flex-1 break-words">
                            <RichTextRenderer text={e.prompt} />
                          </span>
                          <span className="shrink-0 text-sm font-extrabold text-ink-muted">
                            {libelle(
                              e.type,
                              e.exerciceId ? resultats?.get(e.exerciceId) : undefined
                            )}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </section>
      )}
    </PageMain>
  )
}

function libelle(type: string, etat?: EtatExercice) {
  return etat ? ETATS[etat].label : TYPES[type]
}

function Pastille({ etat }: { etat?: EtatExercice }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${etat ? ETATS[etat].tint : 'border-ink'}`}
    >
      {etat && <Icon name={ETATS[etat].icon} weight="bold" size={14} />}
    </span>
  )
}
