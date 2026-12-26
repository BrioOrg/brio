import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Retour } from '@/components/entrainement/retour'
import { BipLevel } from '@/components/ui/bip'
import { EmptyState } from '@/components/ui/empty-state'
import { Icon } from '@/components/ui/icon'
import { PageMain, PageTitle, PILL_TAB } from '@/components/ui/page'
import { getCatalogue } from '@/lib/api'
import { avancement, ENTRAINEMENT, getParcoursServeur } from '@/lib/entrainement'
import { parRubrique } from '@/lib/rubriques'
import { listCatalogueExercises } from '@/lib/exercise-library'

export const metadata: Metadata = { title: 'S’entraîner — Brio' }
export const dynamic = 'force-dynamic'

export default async function EntrainementMatierePage({
  params,
}: {
  params: Promise<{ niveau: string; matiere: string }>
}) {
  const { niveau, matiere } = await params
  const cookie = (await cookies()).toString()
  const catalogue = await getCatalogue()
  const niveaux = catalogue.filter((n) => n.matieres.some((m) => m.matiereCode === matiere))
  const choix = niveaux
    .find((n) => n.niveauCode === niveau)
    ?.matieres.find((m) => m.matiereCode === matiere)
  if (!choix) notFound()

  // Either can fail on its own: the chapters stay reachable without counts.
  const [parcours, brio] = await Promise.all([
    getParcoursServeur(niveau, matiere, cookie).catch(() => null),
    listCatalogueExercises(niveau, matiere, cookie).catch(() => null),
  ])
  const chapitres = choix.chapitres
    .map((chapitre, index) => {
      const etape = parcours?.find((p) => p.chapitreId === chapitre.slug)
      return {
        ...chapitre,
        // `ordre` starts at 0 and skips drafts: it sorts, it is not a number to show.
        numero: index + 1,
        etape,
        brio: brio?.filter((e) => e.slug === chapitre.slug).length ?? 0,
        reussis: etape?.exercicesReussis ?? 0,
        fini: !!etape?.exercicesTotal && etape.exercicesReussis === etape.exercicesTotal,
      }
    })
    .filter(({ etape, brio }) => etape?.exercicesTotal !== 0 || brio > 0)

  return (
    <PageMain>
      <Retour href={ENTRAINEMENT}>S’entraîner</Retour>
      <PageTitle title={choix.matiereLibelle} />
      <nav aria-label="Niveau des exercices" className="flex flex-wrap gap-2">
        {niveaux.map((n) => (
          <Link
            key={n.niveauCode}
            href={`/entrainement/${n.niveauCode}/${matiere}`}
            aria-current={n.niveauCode === niveau ? 'page' : undefined}
            className={PILL_TAB}
          >
            <BipLevel code={n.niveauCode} label={n.niveauLibelle} />
          </Link>
        ))}
      </nav>
      <section aria-labelledby="chapitres">
        <h2 id="chapitres" className="bip-heading mb-2">
          Par chapitre
        </h2>
        {chapitres.length === 0 ? (
          <EmptyState
            icon="pencil-simple"
            title="Pas encore d’exercices pour cette matière à ce niveau"
            description="Choisis un autre niveau pour t’entraîner."
          />
        ) : (
          parRubrique(chapitres).map((groupe) => (
            <div key={groupe.rubrique}>
              {groupe.rubrique && (
                <h3 className="mt-6 mb-2 text-lg font-extrabold">{groupe.rubrique}</h3>
              )}
              <ol className="grid sm:gap-x-10 lg:grid-cols-2">
                {groupe.chapitres.map((c) => (
                  <li key={c.slug} className="min-w-0 border-b border-line">
                    <Link
                      href={`/entrainement/${niveau}/${matiere}/${c.slug}`}
                      className="bip-row flex h-full min-h-16 items-center gap-3 py-3"
                    >
                      <span
                        aria-hidden="true"
                        className={`grid h-10 w-10 shrink-0 place-items-center rounded-md border-2 font-extrabold ${
                          c.fini
                            ? 'border-on-tint bg-mint text-on-tint'
                            : c.reussis > 0
                              ? 'border-on-tint bg-sun text-on-tint'
                              : 'border-ink'
                        }`}
                      >
                        {c.fini ? <Icon name="check" weight="bold" size={20} /> : c.numero}
                      </span>
                      <span className="grid min-w-0 flex-1">
                        <strong className="text-lg font-extrabold leading-snug">{c.titre}</strong>
                        <span className="text-sm text-ink-muted">{avancement(c.etape)}</span>
                      </span>
                      {c.brio > 0 && (
                        <span className="shrink-0 rounded-pill border-2 border-on-tint bg-apricot px-3 py-1 text-sm font-extrabold text-on-tint">
                          + {c.brio}{' '}
                          <span className="max-sm:sr-only">exercice{c.brio > 1 ? 's' : ''}</span>{' '}
                          Brio
                        </span>
                      )}
                      <Icon name="caret-right" size={18} className="shrink-0" />
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          ))
        )}
      </section>
    </PageMain>
  )
}
