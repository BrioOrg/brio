'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

import { cocherDevoir, listerMesDevoirs, type DevoirEleveVue } from '@brio/api-client'

import { DeposerCopie } from '@/components/deposer-copie'
import { Icon } from '@/components/ui/icon'
import { MatiereBadge } from '@/components/ui/matiere-badge'
import { ProgressBar } from '@/components/ui/progress-bar'
import { styleMatiere, type MatiereRepere } from '@/lib/matiere-style'
import { apiBaseUrl } from '@/lib/api-base-url'
import { formatEcheance } from '@/lib/echeance'
import { GROUPES, grouperParEcheance } from '@/lib/groupes-echeance'
import { lienDevoir } from '@/lib/lien-devoir'

// Les devoirs d'une classe côté élève (onglet « À faire » de Ma classe, ADR 0056 §7) : groupés par
// échéance, chaque groupe avec sa barre « faits / devoirs du groupe », puis les terminés repliés. Un
// retard n'est jamais puni (ADR 0020). « Fait » vient du serveur : dérivé par Brio, ou coché par
// l'élève (coche privée, que l'enseignant ne voit pas) — jamais de valeur fabriquée.

// The link to the homework's content, the same for a course and a chapter (#370). `inline-flex`
// with `min-h-6` keeps the target at least 24 px tall.
const LIEN_CONTENU =
  'mt-2 inline-flex min-h-6 items-center font-display text-sm font-extrabold text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'

export function DevoirsEleve({
  classeId,
  cheminsChapitres,
  matieresSources = {},
}: {
  classeId: string
  cheminsChapitres: Record<string, string>
  matieresSources?: Record<string, MatiereRepere>
}) {
  const [devoirs, setDevoirs] = useState<DevoirEleveVue[] | null>(null)
  const [deconnecte, setDeconnecte] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [erreurCoche, setErreurCoche] = useState<{ id: string; message: string } | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const res = await listerMesDevoirs(apiBaseUrl())
        if (res == null) setDeconnecte(true)
        else setDevoirs(res)
      } catch {
        setErreur('Impossible de charger tes devoirs pour le moment.')
      }
    })()
  }, [])

  // The tick is shown at once, and put back if the server refuses it.
  async function cocher(devoir: DevoirEleveVue, coche: boolean) {
    const remplacer = (d: DevoirEleveVue) =>
      setDevoirs((liste) => liste?.map((x) => (x.id === d.id ? d : x)) ?? liste)
    remplacer({ ...devoir, fait: coche, faitPar: coche ? 'coche' : null })
    setErreurCoche(null)
    try {
      await cocherDevoir(apiBaseUrl(), devoir.id, coche)
    } catch {
      remplacer(devoir)
      setErreurCoche({ id: devoir.id, message: 'Ta coche n’a pas été enregistrée. Réessaie.' })
    }
  }

  const deLaClasse = (devoirs ?? []).filter((d) => d.classeId === classeId)
  const corrections = deLaClasse.filter((d) => d.corrige)
  const { groupes, termines } = grouperParEcheance(
    deLaClasse.filter((d) => !d.corrige),
    Date.now()
  )
  const aFaire = GROUPES.filter(({ id }) => groupes[id].length > 0)
  const carte = (d: DevoirEleveVue) => (
    <CarteDevoir
      key={d.id}
      devoir={d}
      lien={lienDevoir(d, cheminsChapitres)}
      matiere={
        d.sourceRef
          ? matieresSources[
              `${['papier', 'exercice'].includes(d.sourceType) ? 'cours' : d.sourceType}:${d.sourceRef}`
            ]
          : undefined
      }
      onCocher={(coche) => void cocher(d, coche)}
      erreurCoche={erreurCoche?.id === d.id ? erreurCoche.message : null}
    />
  )

  return (
    <div>
      {deconnecte && <p className="text-ink-muted">Connecte-toi pour voir tes devoirs.</p>}
      {erreur && <p className="text-danger">{erreur}</p>}
      {!devoirs && !deconnecte && !erreur && <p className="text-ink-muted">Chargement…</p>}

      {devoirs && !deconnecte && deLaClasse.length === 0 && (
        <p className="text-ink-muted">Aucun devoir pour l’instant. 🎉</p>
      )}

      {corrections.length > 0 && (
        <a
          href="#corrections-disponibles"
          className="mb-4 flex min-h-11 items-center gap-3 rounded-lg border border-line bg-accent-soft px-4 py-3 font-prose text-sm font-extrabold text-accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Icon name="chalkboard-teacher" size={20} />
          Corrections disponibles
          <span className="ml-auto">{corrections.length}</span>
          <Icon name="arrow-down" size={16} />
        </a>
      )}

      {aFaire.length > 0 && (
        <section>
          <h2 className="bip-heading mb-3 text-ink">À faire</h2>
          <div className="flex flex-col gap-6">
            {aFaire.map(({ id, titre }) => {
              const liste = groupes[id]
              const faits = liste.filter((d) => d.fait).length
              return (
                <section key={id} aria-labelledby={`groupe-${id}`}>
                  <div className="mb-3 flex flex-col gap-2">
                    <h3
                      id={`groupe-${id}`}
                      className="font-display text-base font-extrabold text-ink"
                    >
                      {titre}
                    </h3>
                    {/* A late homework that gets done moves to Terminés: this bar would only
                        ever read 0, so « En retard » has none. */}
                    {id !== 'en-retard' && <ProgressBar value={faits} max={liste.length} />}
                  </div>
                  <ul className="flex flex-col gap-3">{liste.map(carte)}</ul>
                </section>
              )
            })}
          </div>
        </section>
      )}

      {corrections.length > 0 && (
        <section
          id="corrections-disponibles"
          tabIndex={-1}
          aria-labelledby="corrections-heading"
          className={aFaire.length > 0 ? 'mt-6' : undefined}
        >
          <h2 id="corrections-heading" className="bip-heading mb-3 text-ink">
            Corrections disponibles
          </h2>
          <ul className="flex flex-col gap-3">{corrections.map(carte)}</ul>
        </section>
      )}

      {termines.length > 0 && (
        <details className={aFaire.length > 0 || corrections.length > 0 ? 'mt-6' : undefined}>
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <h2 className="bip-heading text-ink">Terminés</h2>
            <span className="font-display text-sm font-extrabold text-ink-muted">
              {termines.length}
            </span>
          </summary>
          <ul className="mt-3 flex flex-col gap-3">{termines.map(carte)}</ul>
        </details>
      )}
    </div>
  )
}

function CarteDevoir({
  devoir,
  lien,
  matiere,
  onCocher,
  erreurCoche,
}: {
  devoir: DevoirEleveVue
  /** The URL of the course or chapter this homework points to, `null` when it cannot be told. */
  lien: string | null
  matiere?: MatiereRepere
  onCocher: (coche: boolean) => void
  erreurCoche: string | null
}) {
  const style = styleMatiere(matiere?.code)
  const auto = devoir.faitPar === 'auto'
  const idCoche = `fait-${devoir.id}`
  return (
    <li
      className={`overflow-hidden rounded-xl border-2 bg-surface-panel ${
        devoir.fait ? 'border-line' : 'border-ink'
      }`}
    >
      <div aria-hidden="true" className={`${style.tint} h-2`} />
      <div className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <MatiereBadge matiere={matiere} />
          {(devoir.corrige || devoir.statutRendu === 'en_cours') && (
            <span className="font-prose text-xs font-semibold text-ink-muted">
              {devoir.corrige ? 'Corrigé' : 'En cours'}
            </span>
          )}
        </div>
        <div className="break-words font-display text-lg font-extrabold text-ink">
          {devoir.titre}
        </div>
        <div className="mt-0.5 text-xs text-ink-muted">
          {devoir.enseignant && <p>De {devoir.enseignant}</p>}
          <p>À rendre le {formatEcheance(devoir.echeanceAt)}</p>
          <Contenu devoir={devoir} />
        </div>
        {devoir.consigne?.trim() && (
          <p className="mt-2 whitespace-pre-line break-words font-prose text-sm text-ink">
            {devoir.consigne}
          </p>
        )}
        {lien && (
          <Link href={lien} className={LIEN_CONTENU}>
            {devoir.sourceType === 'cours'
              ? 'Ouvrir le cours'
              : devoir.sourceType === 'chapitre'
                ? 'Ouvrir le chapitre'
                : 'Ouvrir l’exercice'}
          </Link>
        )}
        <div className="mt-2">
          <label
            htmlFor={idCoche}
            className={`inline-flex min-h-11 items-center gap-2 font-prose text-sm font-extrabold text-ink ${
              auto ? '' : 'cursor-pointer'
            }`}
          >
            <input
              id={idCoche}
              type="checkbox"
              className="h-5 w-5 accent-accent"
              checked={devoir.fait}
              disabled={auto}
              aria-describedby={auto ? `${idCoche}-auto` : undefined}
              onChange={(e) => onCocher(e.target.checked)}
            />
            Fait
          </label>
          {/* Derived by the server: the student cannot untick what they did in Brio. */}
          {auto && (
            <span id={`${idCoche}-auto`} className="ml-2 font-prose text-xs text-ink-muted">
              Brio l’a vu
            </span>
          )}
          {erreurCoche && (
            <p role="alert" className="font-prose text-xs text-danger">
              {erreurCoche}
            </p>
          )}
        </div>
        {devoir.corrige && (devoir.note != null || devoir.appreciation?.trim()) && (
          <section
            aria-label={`Correction de ${devoir.titre}`}
            className="mt-3 rounded-lg border border-line bg-accent-soft p-3"
          >
            <h3 className="font-prose text-sm font-extrabold text-ink">Retour du professeur</h3>
            {devoir.note != null && (
              <p className="mt-1 font-prose text-sm text-ink">
                Note : {new Intl.NumberFormat('fr-FR').format(devoir.note)}
              </p>
            )}
            {devoir.appreciation && (
              <p className="mt-1 whitespace-pre-line break-words font-prose text-sm text-ink">
                {devoir.appreciation}
              </p>
            )}
          </section>
        )}
        {!devoir.corrige &&
          devoir.statutRendu !== 'rendu' &&
          ['cours', 'chapitre'].includes(devoir.sourceType) && (
            <DeposerCopie devoirId={devoir.id} />
          )}
      </div>
    </li>
  )
}

/** What there is to do, from what the server says: exercises, or sections to read. */
function Contenu({ devoir }: { devoir: DevoirEleveVue }) {
  if (devoir.nature === 'consigne' || devoir.nature === 'rendu') return null
  if (devoir.nature === 'lecture') {
    const n = devoir.sectionCles.length
    return (
      <p>{n > 1 ? `${n} sections à lire` : n === 1 ? '1 section à lire' : 'Le cours à lire'}</p>
    )
  }
  return (
    <p>
      {devoir.nombreExercices} exercice{devoir.nombreExercices > 1 ? 's' : ''}
    </p>
  )
}
