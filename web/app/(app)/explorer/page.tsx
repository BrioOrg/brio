import { cookies } from 'next/headers'
import type { Metadata } from 'next'
import { getCatalogue, getNiveauDeLEleve } from '@/lib/api'
import Link from 'next/link'
import { BipFeature, BipLevel } from '@/components/ui/bip'
import { subjectCharacter } from '@/lib/matiere-style'
import { Icon } from '@/components/ui/icon'
import { EmptyState } from '@/components/ui/empty-state'

export const metadata: Metadata = {
  title: 'Bibliothèque — Brio',
}

export const dynamic = 'force-dynamic'

export default async function ExplorerPage() {
  const cookieStore = await cookies()

  // No session check here: the middleware has already sent a visitor without a live one to login.
  const [catalogue, niveauEleve] = await Promise.all([
    getCatalogue().catch(() => []),
    // Any failure simply highlights no level.
    getNiveauDeLEleve(cookieStore.toString()).catch(() => null),
  ])

  const monNiveau = catalogue.find((n) => n.niveauCode === niveauEleve)
  // The student's level comes first; the others keep the catalogue's order.
  const niveaux = monNiveau ? [monNiveau, ...catalogue.filter((n) => n !== monNiveau)] : catalogue

  return (
    <main className="bip-main bip-width flex flex-col gap-7 pt-7 pb-12 md:pt-10">
      <div>
        <h1 className="bip-display">Bibliothèque</h1>
        <p className="mt-2 text-ink-muted">Cours et exercices du collège</p>
      </div>

      {monNiveau && monNiveau.matieres.length > 0 && (
        <section aria-label="Les matières de ton niveau" className="grid gap-4">
          {monNiveau.matieres.map(({ matiereCode, matiereLibelle, chapitres }) => (
            <BipFeature
              key={matiereCode}
              href={`/${monNiveau.niveauCode}/${matiereCode}`}
              title={
                <>
                  {matiereLibelle}{' '}
                  <BipLevel code={monNiveau.niveauCode} label={monNiveau.niveauLibelle} />
                </>
              }
              detail={`${chapitres.length} chapitre${chapitres.length > 1 ? 's' : ''} à découvrir`}
              character={subjectCharacter(matiereCode)}
              action="Voir les chapitres"
            />
          ))}
        </section>
      )}

      <section aria-label="Les niveaux">
        <h2 className="bip-heading">Par niveau</h2>
        {niveaux.length === 0 ? (
          <EmptyState
            icon="book-open"
            title="Le catalogue arrive bientôt"
            description="Les niveaux et leurs matières apparaîtront ici dès qu'ils seront disponibles."
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-3 sm:gap-5">
            {niveaux.map(({ niveauCode, niveauLibelle, matieres }) => {
              const current = niveauCode === monNiveau?.niveauCode
              return (
                <li key={niveauCode}>
                  <Link
                    href={`/${niveauCode}`}
                    className={`bip-card bip-level flex h-full items-center justify-between gap-2 px-5 py-4 sm:py-6 lg:px-7 ${current ? 'bip-sun' : niveauCode === '3e' ? 'bip-mint' : 'bip-sky'}`}
                  >
                    <strong className="bip-heading">
                      <BipLevel code={niveauCode} label={niveauLibelle} />
                    </strong>
                    {current && <span className="font-black">Ton niveau</span>}
                    <span className="sr-only">
                      {matieres.length} matière{matieres.length > 1 ? 's' : ''}
                    </span>
                    <Icon name="arrow-right" weight="bold" size={18} className="shrink-0" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-label="S’entraîner" className="grid gap-3 border-b border-line pb-4">
        <Resource href="/entrainement" icon="barbell" title="Exercices">
          Choisis une matière pour t’entraîner
        </Resource>
        <Resource href="/annales" icon="article" title="Annales">
          Choisis un sujet
        </Resource>
      </section>
      <section aria-labelledby="outils-heading">
        <h2 id="outils-heading" className="bip-heading">
          Les outils
        </h2>
        <p className="text-ink-muted">Des outils pour essayer, tracer et vérifier par toi-même.</p>
        <h3 className="bip-label mt-5 mb-2">Mathématiques</h3>
        <ul aria-label="Mathématiques" className="grid grid-cols-2 gap-3 sm:gap-6">
          <li className="col-span-2 sm:col-span-1">
            <Resource href="/explorer/calculatrice" icon="function" title="Calculatrice graphique">
              Trace des courbes et bouge des curseurs pour voir ce qui change.
            </Resource>
          </li>
          <li className="col-span-2 sm:col-span-1">
            <Resource
              href="/explorer/probabilites"
              icon="math-operations"
              title="Simulateur de probabilités"
            >
              Répète une expérience et compare tes résultats aux probabilités attendues.
            </Resource>
          </li>
        </ul>
        <h3 className="bip-label mt-5 mb-2">Français</h3>
        <ul aria-label="Français" className="grid grid-cols-2 gap-3 sm:gap-6">
          <li className="col-span-2 sm:col-span-1">
            <Resource href="/explorer/phrases" icon="puzzle-piece" title="Atelier de phrases">
              Déplace, supprime et remplace les groupes d’une phrase pour trouver leur fonction.
            </Resource>
          </li>
          <li className="col-span-2 sm:col-span-1">
            <Resource href="/explorer/conjugaison" icon="gear-six" title="Machine à conjuguer">
              Choisis un verbe et un temps, et regarde comment la forme se construit.
            </Resource>
          </li>
        </ul>
        <h3 className="bip-label mt-5 mb-2">Histoire-géographie</h3>
        <ul aria-label="Histoire-géographie" className="grid grid-cols-2 gap-3 sm:gap-6">
          <li className="col-span-2 sm:col-span-1">
            <Resource href="/explorer/planisphere" icon="globe" title="Le planisphère">
              Mets la Terre à plat de quatre façons et compare la taille des continents.
            </Resource>
          </li>
          <li className="col-span-2 sm:col-span-1">
            <Resource href="/explorer/frise" icon="hourglass" title="La frise du temps">
              Trouve le siècle d’une année et compte le temps entre deux dates.
            </Resource>
          </li>
        </ul>
      </section>
    </main>
  )
}

function Resource({
  href,
  icon,
  title,
  children,
}: {
  href: string
  icon: string
  title: string
  children: React.ReactNode
}) {
  return (
    <Link href={href} className="bip-row flex h-full items-center gap-4 py-3">
      <span className="bip-stamp">
        <Icon name={icon} size={22} />
      </span>
      <span className="grid flex-1 gap-1">
        <strong className="bip-label">{title}</strong>
        <span className="text-sm text-ink-muted">{children}</span>
      </span>
      <Icon name="caret-right" size={18} className="shrink-0" />
    </Link>
  )
}
