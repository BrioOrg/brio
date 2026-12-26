import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'

import type { ContenuAReprendre, DevoirEleveVue, MaClasse } from '@brio/api-client'

import { ARevoir } from '@/components/a-revoir'
import { BipAction, BipArt, BipProgress, type BipCharacter } from '@/components/ui/bip'
import { subjectCharacter } from '@/lib/matiere-style'
import { Icon } from '@/components/ui/icon'
import { buildDeck } from '@brio/content'
import { getChapitreByTriplet, getCatalogue, type CatalogueNiveau } from '@/lib/api'
import { formatEcheance } from '@/lib/echeance'
import { cheminsChapitres, lienDevoir } from '@/lib/lien-devoir'
import {
  competenceARevoir,
  lireClasses,
  lireDevoirs,
  lireLibelles,
  lireMaitrise,
  lireMoi,
  lireReprendre,
  prochainsDevoirs,
} from '@/lib/espace-eleve'
import { lireLecon } from '@/lib/revoir'

export const metadata: Metadata = {
  title: 'Accueil — Brio',
}

export const dynamic = 'force-dynamic'

/**
 * The student's home: the most useful thing to do now, drawn from the other spaces. Nothing lives
 * here, each block links to where the thing is, and a block with no content disappears. Accounts
 * that are not students have none of this, so they land on Explorer.
 */
export default async function AccueilPage() {
  const cookie = (await cookies()).toString()
  const moi = await lireMoi(cookie)
  if (moi?.role !== 'eleve') redirect('/explorer')

  // The catalogue gives a chapter homework its URL, and the first steps their subjects: only load
  // it when one of them is on the page. A failure leaves the cards on their Ma classe fallback.
  const [classes, { aRendre, catalogueDevoirs }, reprendre, maitrises, libelles] =
    await Promise.all([
      lireClasses(cookie),
      // Chained on the homework, alongside the other reads: a chapter card waits for no one else.
      lireDevoirs(cookie).then(async (devoirs) => {
        const cartes = prochainsDevoirs(devoirs ?? [], 3)
        const besoin = cartes.some((d) => d.sourceType === 'chapitre')
        return {
          aRendre: cartes,
          catalogueDevoirs: besoin ? await getCatalogue().catch(() => []) : null,
        }
      }),
      lireReprendre(cookie),
      lireMaitrise(cookie),
      lireLibelles(cookie),
    ])

  const exercices =
    reprendre?.type === 'chapitre'
      ? getChapitreByTriplet(
          reprendre.niveauCode,
          reprendre.matiereCode,
          reprendre.chapitreId
        ).catch(() => null)
      : null
  const competence = competenceARevoir(maitrises ?? [], libelles, new Date())
  const lecon = competence ? await lireLecon(competence.code, moi.niveau, cookie) : null
  const aRevoir = competence && lecon ? { intitule: competence.intitule, lecon } : null
  const rienAFaire = aRendre.length === 0 && !reprendre && !aRevoir
  // The first steps depend on every read (resume, mastery, lesson), so that case still loads it after them.
  const catalogue = catalogueDevoirs ?? (rienAFaire ? await getCatalogue().catch(() => []) : [])

  const chapitre = await exercices
  const duo = aRendre.length > 0 && aRevoir
  return (
    <main className="bip-main bip-width flex flex-col gap-7 pt-7 pb-12 md:gap-10 md:pt-10">
      <div className="flex items-center justify-between gap-3">
        <h1 className="bip-display">
          {moi.pseudonyme ? `Salut ${moi.pseudonyme}` : 'Salut'}
          <svg
            aria-hidden="true"
            viewBox="0 0 42 40"
            className="bip-rays inline-block w-7 align-top sm:w-10"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
          >
            <path d="M9 16L12 5M19 20L33 8M25 30L38 28" />
          </svg>
        </h1>
        {classes?.length === 1 && (
          <span className="hidden sm:flex items-center gap-2 text-sm text-ink-muted">
            <Icon name="chalkboard" size={18} />
            {classes[0].libelle}
          </span>
        )}
      </div>
      {reprendre && <Reprendre contenu={reprendre} />}
      {(aRendre.length > 0 || aRevoir) && (
        <div className={`grid gap-7 md:gap-12 ${duo ? 'bip-pair' : ''}`}>
          {aRendre.length > 0 && (
            <PourTaClasse
              devoirs={aRendre}
              classes={classes ?? []}
              chemins={cheminsChapitres(catalogue)}
            />
          )}
          {aRevoir && <ARevoir competence={aRevoir} />}
        </div>
      )}
      {reprendre && chapitre && <Exercices contenu={reprendre} chapitre={chapitre} />}
      {rienAFaire && (
        <PremiereConnexion monNiveau={catalogue.find((n) => n.niveauCode === moi.niveau)} />
      )}
    </main>
  )
}

function PourTaClasse({
  devoirs,
  classes,
  chemins,
}: {
  devoirs: DevoirEleveVue[]
  classes: MaClasse[]
  /** Chapter slug → chapter URL, from the catalogue. */
  chemins: Record<string, string>
}) {
  const libelle = (classeId: string) => classes.find((c) => c.id === classeId)?.libelle
  // Homework from several classes: each one says its class, since the heading cannot.
  const uneSeule = new Set(devoirs.map((d) => d.classeId)).size === 1
  const classe = uneSeule ? libelle(devoirs[0].classeId) : undefined

  return (
    <section aria-labelledby="pour-ta-classe-heading">
      <h2 id="pour-ta-classe-heading" className="bip-heading">
        {uneSeule ? (classe ? `Pour ta classe · ${classe}` : 'Pour ta classe') : 'Pour tes classes'}
      </h2>
      <ul className="divide-y divide-line border-y border-line">
        {devoirs.map((d) => (
          <li key={d.id}>
            {/* Straight to the homework's content; Ma classe when it cannot be told (#370). */}
            <Link
              className="bip-row flex items-center gap-4 py-4"
              href={lienDevoir(d, chemins) ?? '/ma-classe'}
            >
              <span className="bip-stamp">
                <Icon
                  name={d.sourceType === 'chapitre' ? 'book-open' : 'pencil-simple'}
                  size={23}
                />
              </span>
              <span className="grid gap-1 flex-1">
                <strong className="bip-label">{d.titre}</strong>
                <span className="text-sm text-ink-muted">
                  {[!uneSeule && libelle(d.classeId), `À rendre le ${formatEcheance(d.echeanceAt)}`]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <Icon name="caret-right" size={18} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** The chapter or teacher course left unfinished (ADR 0050). The backend only sends a course the
 * student can still open; the link depends on its type. */
function Reprendre({ contenu }: { contenu: ContenuAReprendre }) {
  const { titre, sectionsLues, sectionsTotal } = contenu
  return (
    <section
      aria-labelledby="reprendre-heading"
      className="bip-card bip-sun bip-hero gap-4 p-5 md:gap-7 md:p-7"
    >
      <BipArt name="book" className="w-full" />
      <div className="space-y-2">
        <h2 id="reprendre-heading" className="text-sm font-black">
          Reprendre
        </h2>
        <p className="bip-title">{titre}</p>
        <BipProgress value={sectionsLues} max={sectionsTotal} />
      </div>
      <BipAction href={lienReprendre(contenu)}>Continuer</BipAction>
    </section>
  )
}

// Template literals starting with `/` on purpose: scripts/mesh/lib/route-graph.mjs reads route
// links statically from the source (see web/lib/lien-devoir.ts).
function lienReprendre(contenu: ContenuAReprendre): string {
  if (contenu.type === 'cours') return `/cours/${encodeURIComponent(contenu.coursId)}`
  return `/${contenu.niveauCode}/${contenu.matiereCode}/${contenu.chapitreId}`
}

/** Nothing to do yet: the subjects of the student's level, or every level if it is unknown. */
function PremiereConnexion({ monNiveau }: { monNiveau?: CatalogueNiveau }) {
  return (
    <section aria-labelledby="commencer-heading">
      <h2 id="commencer-heading" className="bip-heading">
        Choisis par où commencer
      </h2>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {monNiveau?.matieres.length ? (
          monNiveau.matieres.map(({ matiereCode, matiereLibelle, chapitres }) => (
            <li key={matiereCode}>
              <Raccourci
                href={`/${monNiveau.niveauCode}/${matiereCode}`}
                titre={matiereLibelle}
                detail={`${chapitres.length} chapitre${chapitres.length > 1 ? 's' : ''}`}
                art={subjectCharacter(matiereCode)}
              />
            </li>
          ))
        ) : (
          <li>
            <Raccourci href="/explorer" titre="Bibliothèque" detail="Tous les niveaux" art="book" />
          </li>
        )}
      </ul>
    </section>
  )
}

function Raccourci({
  href,
  titre,
  detail,
  art,
}: {
  href: string
  titre: string
  detail: string
  art: BipCharacter
}) {
  return (
    <Link href={href} className="bip-card flex h-full min-h-20 items-center gap-3 pr-4">
      <span className="bip-express-art self-stretch">
        <BipArt name={art} className="w-full" />
      </span>
      <span className="grid flex-1 gap-1 py-3">
        <strong className="bip-label">{titre}</strong>
        <span className="text-sm text-ink-muted">{detail}</span>
      </span>
      <Icon name="arrow-up-right" size={18} />
    </Link>
  )
}

const illustrations = new Map<string, [string, BipCharacter]>([
  ['proportionnalite-pourcentages/auto-recette', ['La recette de crêpes', 'pancakes']],
  ['proportionnalite-pourcentages/ex-taxi', ['La course en taxi', 'taxi']],
  ['proportionnalite-pourcentages/ex-solde', ['Le pull en solde', 'percent']],
  ['theoreme-de-pythagore/ex-reconnaitre-hypotenuse', ['Repérer l’hypoténuse', 'book']],
  ['theoreme-de-pythagore/ex-longueur-cotes', ['Le vocabulaire du triangle', 'tomato']],
  ['theoreme-de-pythagore/ex-etapes-demonstration', ['Les étapes du calcul', 'calc']],
])

function Exercices({
  chapitre,
  contenu,
}: {
  chapitre: Awaited<ReturnType<typeof getChapitreByTriplet>>
  contenu: ContenuAReprendre
}) {
  if (contenu.type !== 'chapitre') return null
  const slides = buildDeck(chapitre).filter((s) => s.kind === 'exercice')
  // Keep authored slide order within each group. Illustrated exercises come first.
  const cards = slides
    .flatMap((slide, index) => {
      const section = chapitre.sections.find((s) => s.id === slide.sectionId)
      // A figure can open the slide. Its exercise is always the last block.
      const exerciseId = slide.blockIds.at(-1)
      const minutes = section?.blocks.find((b) => b.id === exerciseId)?.estimatedDurationMinutes
      if (!minutes || minutes < 1 || minutes > 3) return []
      const illustration = illustrations.get(`${contenu.chapitreId}/${exerciseId}`)
      return [
        {
          id: slide.id,
          illustration,
          title: section?.title || chapitre.title,
          minutes,
          number: index + 1,
        },
      ]
    })
    .sort((a, b) => Number(!!b.illustration) - Number(!!a.illustration))
    .slice(0, 3)
  if (!cards.length) return null
  const characters: BipCharacter[] =
    contenu.matiereCode === 'mathematiques'
      ? ['book', 'calc', 'tomato']
      : [subjectCharacter(contenu.matiereCode)]
  return (
    <section aria-labelledby="express-heading">
      <h2 className="bip-heading" id="express-heading">
        Exercices express
      </h2>
      <ul className="grid gap-4 lg:grid-cols-3">
        {cards.map(({ id, illustration, title, minutes, number }, i) => (
          <li key={id}>
            <Raccourci
              href={`${lienReprendre(contenu)}?diapo=${encodeURIComponent(id)}`}
              titre={illustration?.[0] ?? title}
              detail={illustration ? `${minutes} min` : `Exercice ${number} · ${minutes} min`}
              art={illustration?.[1] ?? characters[i % characters.length]}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
