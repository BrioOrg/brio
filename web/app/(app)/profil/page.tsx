import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import Link from 'next/link'

import type { MaClasse, MaitriseInfo, ProgressionInfo, SerieInfo } from '@brio/api-client'

import { TITRE_DE_BLOC } from '@/components/carte-lien'
import { SiteHeader } from '@/components/site-header'
import { Icon } from '@/components/ui/icon'
import { PageMain, PageTitle } from '@/components/ui/page'
import { Panel } from '@/components/ui/panel'
import { ProgressBar } from '@/components/ui/progress-bar'
import { getCatalogue } from '@/lib/api'
import {
  lireClasses,
  lireLibelles,
  lireMaitrise,
  lireMoi,
  lireProgression,
  lireSerie,
} from '@/lib/espace-eleve'

export const metadata: Metadata = {
  title: 'Profil — Brio',
}

export const dynamic = 'force-dynamic'

const NIVEAU_MAITRISE_MAX = 4

/**
 * Who the student is on Brio and where they stand. Everything comes from the backend, and a block
 * with nothing to show disappears. Paramètres stays in the burger menu; this page links to it. An
 * account that is not a student only gets that link.
 */
export default async function ProfilPage() {
  const cookie = (await cookies()).toString()
  const moi = await lireMoi(cookie)
  const eleve = moi?.role === 'eleve'

  const [classes, progression, serie, maitrises, libelles, catalogue] = eleve
    ? await Promise.all([
        lireClasses(cookie),
        lireProgression(cookie),
        lireSerie(cookie),
        lireMaitrise(cookie),
        lireLibelles(cookie),
        getCatalogue().catch(() => []),
      ])
    : [null, null, null, null, new Map<string, string>(), []]

  const niveau =
    catalogue.find((n) => n.niveauCode === moi?.niveau)?.niveauLibelle ?? moi?.niveau ?? null

  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <SiteHeader crumbs={[{ label: 'Profil' }]} />

      <PageMain>
        <PageTitle
          title="Profil"
          action={
            <Link href="/parametres" className="bip-action">
              Thème et réglages du compte
              <Icon name="arrow-right" size={18} />
            </Link>
          }
        />

        <div className="grid items-start gap-8 lg:grid-cols-[3fr_2fr]">
          <div className="flex flex-col gap-8">
            {moi?.pseudonyme && (
              <QuiTuEs pseudonyme={moi.pseudonyme} niveau={niveau} classes={classes ?? []} />
            )}
            {progression && <TesPoints progression={progression} serie={serie} />}
          </div>
          <TaMaitrise maitrises={maitrises ?? []} libelles={libelles} />
        </div>
      </PageMain>
    </div>
  )
}

function QuiTuEs({
  pseudonyme,
  niveau,
  classes,
}: {
  pseudonyme: string
  niveau: string | null
  classes: MaClasse[]
}) {
  const nomsDeClasse = classes.filter((c) => c.nomAffiche)
  return (
    <section aria-labelledby="qui-tu-es-heading">
      <h2 id="qui-tu-es-heading" className={TITRE_DE_BLOC}>
        Qui tu es sur Brio
      </h2>
      <div className="flex gap-4">
        <span
          aria-hidden="true"
          className="bip-rose grid size-16 shrink-0 place-items-center rounded-full border-2 border-on-tint font-display text-2xl font-extrabold"
        >
          {pseudonyme.charAt(0).toUpperCase()}
        </span>
        <div className="flex flex-col gap-3">
          <dl className="flex flex-col gap-3">
            <div>
              <dt className="text-sm text-ink-muted">Partout sur Brio</dt>
              <dd className="font-display text-xl font-extrabold text-ink">
                {[pseudonyme, niveau].filter(Boolean).join(' · ')}
              </dd>
            </div>
            {nomsDeClasse.map((c) => (
              <div key={c.id}>
                <dt className="text-sm text-ink-muted">Dans ta classe {c.libelle}</dt>
                <dd className="font-display text-xl font-extrabold text-ink">{c.nomAffiche}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-ink-muted">Les deux ne sont jamais affichés ensemble.</p>
        </div>
      </div>
    </section>
  )
}

function TesPoints({
  progression,
  serie,
}: {
  progression: ProgressionInfo
  serie: SerieInfo | null
}) {
  const jours = serie?.joursConsecutifs ?? 0
  return (
    <section aria-labelledby="tes-points-heading">
      <h2 id="tes-points-heading" className={TITRE_DE_BLOC}>
        Tes points
      </h2>
      <ul className="grid grid-cols-2 gap-3">
        <li className="bip-mint rounded-lg border-2 border-on-tint p-4">
          <p className="font-display text-3xl font-extrabold">{progression.xpTotal} XP</p>
          <p className="text-sm">Niveau {progression.niveau}</p>
        </li>
        {/* Never "0 jour": the streak only shows once there is one to celebrate. */}
        {jours > 0 && (
          <li className="bip-sun rounded-lg border-2 border-on-tint p-4">
            <p className="flex items-center gap-1 font-display text-3xl font-extrabold">
              <Icon name="flame" weight="bold" size={24} />
              {jours}
            </p>
            <p className="text-sm">{jours > 1 ? 'jours de suite' : 'jour de suite'}</p>
          </li>
        )}
      </ul>
    </section>
  )
}

function TaMaitrise({
  maitrises,
  libelles,
}: {
  maitrises: MaitriseInfo[]
  libelles: Map<string, string>
}) {
  const lignes = maitrises
    .flatMap((m) => {
      const intitule = libelles.get(m.competenceCode)
      return intitule ? [{ ...m, intitule }] : []
    })
    .sort((a, b) => a.intitule.localeCompare(b.intitule, 'fr'))
  if (lignes.length === 0) return null

  return (
    <section aria-labelledby="ta-maitrise-heading">
      <h2 id="ta-maitrise-heading" className={TITRE_DE_BLOC}>
        Ta maîtrise
      </h2>
      <ul className="flex flex-col gap-3">
        {lignes.map((m) => (
          <li key={m.competenceCode}>
            <Panel className="flex flex-col gap-2">
              <p className="font-prose text-sm font-semibold text-ink">{m.intitule}</p>
              {m.niveau == null ? (
                <p className="font-prose text-sm text-ink-muted">En cours d&rsquo;évaluation</p>
              ) : (
                <ProgressBar value={m.niveau} max={NIVEAU_MAITRISE_MAX} />
              )}
            </Panel>
          </li>
        ))}
      </ul>
    </section>
  )
}
