import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'

import { BipArt, type BipCharacter } from '@/components/ui/bip'
import { EmptyState } from '@/components/ui/empty-state'
import { Icon } from '@/components/ui/icon'
import { PageMain, PageTitle } from '@/components/ui/page'
import { getCatalogue, getNiveauDeLEleve, type Catalogue } from '@/lib/api'
import { avancement, getParcoursServeur } from '@/lib/entrainement'
import { styleMatiere } from '@/lib/matiere-style'

export const metadata: Metadata = { title: 'S’entraîner — Brio' }
export const dynamic = 'force-dynamic'

export default async function EntrainementPage() {
  const cookie = (await cookies()).toString()
  const [catalogue, niveau] = await Promise.all([
    getCatalogue(),
    getNiveauDeLEleve(cookie).catch(() => null),
  ])
  const enCours = niveau ? await chapitreEnCours(catalogue, niveau, cookie) : null
  const matieres = [
    ...new Map(
      catalogue.flatMap((n) => n.matieres.map((m) => [m.matiereCode, m.matiereLibelle] as const))
    ),
  ].sort((a, b) => a[1].localeCompare(b[1], 'fr'))

  return (
    <PageMain className="gap-8">
      <PageTitle title="S’entraîner" />

      {enCours && (
        <section
          aria-labelledby="reprendre"
          className="bip-card bip-sun flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:p-7"
        >
          <BipArt name="book" className="w-24 sm:w-40" />
          <div className="grid min-w-0 flex-1 basis-56 gap-1">
            <p className="font-extrabold">Reprends ton entraînement</p>
            <h2 id="reprendre" className="bip-title">
              {enCours.titre}
            </h2>
            <p>{enCours.detail}</p>
          </div>
          <Link href={enCours.href} className="bip-action bip-primary">
            Continuer <Icon name="arrow-right" size={18} />
          </Link>
        </section>
      )}

      <section aria-labelledby="matieres" className="grid gap-4">
        <h2 id="matieres" className="bip-heading">
          Choisis une matière
        </h2>
        {matieres.length === 0 ? (
          <EmptyState title="Les matières arrivent bientôt" />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {matieres.map(([code, libelle]) => {
              const propose =
                catalogue.find(
                  (n) => n.niveauCode === niveau && n.matieres.some((m) => m.matiereCode === code)
                ) ?? catalogue.find((n) => n.matieres.some((m) => m.matiereCode === code))
              return (
                <li key={code}>
                  <Porte
                    href={`/entrainement/${propose?.niveauCode}/${code}`}
                    title={libelle}
                    tint={styleMatiere(code).tint}
                    character={code === 'mathematiques' ? 'calc' : 'book'}
                  >
                    Exercices du cours et exercices Brio, chapitre par chapitre
                  </Porte>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="autrement" className="grid gap-4">
        <h2 id="autrement" className="bip-heading">
          Ou entraîne-toi autrement
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Porte
            href="/ma-classe/exercices"
            title="Les exercices de ta classe"
            tint="bip-mint"
            character="book"
          >
            Ceux que tes profs ont ajoutés à leurs cours
          </Porte>
          <Porte href="/annales" title="Les annales" tint="bip-rose" character="tomato">
            Choisis un sujet
          </Porte>
        </div>
      </section>
    </PageMain>
  )
}

function Porte({
  href,
  title,
  tint,
  character,
  children,
}: {
  href: string
  title: string
  tint: string
  character: BipCharacter
  children: React.ReactNode
}) {
  return (
    <Link href={href} className={`bip-card flex h-full items-center gap-4 p-5 ${tint}`}>
      <span className="grid min-w-0 flex-1 gap-1">
        <strong className="bip-heading">{title}</strong>
        <span>{children}</span>
      </span>
      <BipArt name={character} className="w-20 sm:w-28" />
    </Link>
  )
}

/** The furthest chapter of the student's level with some exercises solved and some left. */
async function chapitreEnCours(catalogue: Catalogue, niveau: string, cookie: string) {
  const matieres = catalogue.find((n) => n.niveauCode === niveau)?.matieres ?? []
  for (const { matiereCode, chapitres } of matieres) {
    const parcours = await getParcoursServeur(niveau, matiereCode, cookie).catch(() => [])
    const etape = parcours.findLast(
      ({ exercicesReussis = 0, exercicesTotal = 0 }) =>
        exercicesReussis > 0 && exercicesReussis < exercicesTotal
    )
    const chapitre = chapitres.find(({ slug }) => slug === etape?.chapitreId)
    if (chapitre) {
      return {
        titre: chapitre.titre,
        detail: avancement(etape),
        href: `/entrainement/${niveau}/${matiereCode}/${chapitre.slug}`,
      }
    }
  }
  return null
}
