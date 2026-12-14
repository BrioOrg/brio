'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

import { listerMesDevoirs, type DevoirEleveVue } from '@brio/api-client'

import { DeposerCopie } from '@/components/deposer-copie'
import { Icon } from '@/components/ui/icon'
import { MatiereBadge } from '@/components/ui/matiere-badge'
import { styleMatiere, type MatiereRepere } from '@/lib/matiere-style'
import { apiBaseUrl } from '@/lib/api-base-url'
import { formatEcheance } from '@/lib/echeance'
import { lienDevoir } from '@/lib/lien-devoir'

// Les devoirs d'une classe côté élève (F4, onglet « À faire » de Ma classe). On sépare « à faire »
// et « terminés » ; un retard n'est jamais puni (aucune sanction affichée). Les statuts viennent du
// serveur (rendu dérivé des soumissions) — jamais de valeur fabriquée.

// The link to the homework's content, the same for a course and a chapter (#370). `inline-flex`
// with `min-h-6` keeps the target at least 24 px tall.
const LIEN_CONTENU =
  'mt-2 inline-flex min-h-6 items-center font-display text-sm font-extrabold text-accent-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'

const STATUT_LABEL: Record<string, string> = {
  non_commence: 'À faire',
  en_cours: 'En cours',
  rendu: 'Rendu',
}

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

  const deLaClasse = (devoirs ?? []).filter((d) => d.classeId === classeId)
  const estTermine = (d: DevoirEleveVue) => d.corrige || d.statutRendu === 'rendu'
  const dateEcheance = (d: DevoirEleveVue) => {
    const date = Date.parse(d.echeanceAt)
    return Number.isNaN(date) ? Number.MAX_SAFE_INTEGER : date
  }
  const aFaire = deLaClasse
    .filter((d) => !estTermine(d))
    .sort((a, b) => dateEcheance(a) - dateEcheance(b))
  const corrections = deLaClasse.filter((d) => d.corrige)
  const termines = deLaClasse.filter((d) => estTermine(d) && !d.corrige)
  const carte = (d: DevoirEleveVue, enCours: boolean) => (
    <CarteDevoir
      key={d.id}
      devoir={d}
      aFaire={enCours}
      lien={lienDevoir(d, cheminsChapitres)}
      matiere={
        matieresSources[
          `${['papier', 'exercice'].includes(d.sourceType) ? 'cours' : d.sourceType}:${d.sourceRef}`
        ]
      }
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
          <ul className="flex flex-col gap-3">{aFaire.map((d) => carte(d, true))}</ul>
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
          <ul className="flex flex-col gap-3">{corrections.map((d) => carte(d, false))}</ul>
        </section>
      )}

      {termines.length > 0 && (
        <section className={aFaire.length > 0 || corrections.length > 0 ? 'mt-6' : undefined}>
          <h2 className="bip-heading mb-3 text-ink">Terminés</h2>
          <ul className="flex flex-col gap-3">{termines.map((d) => carte(d, false))}</ul>
        </section>
      )}
    </div>
  )
}

function CarteDevoir({
  devoir,
  aFaire,
  lien,
  matiere,
}: {
  devoir: DevoirEleveVue
  aFaire: boolean
  /** The URL of the course or chapter this homework points to, `null` when it cannot be told. */
  lien: string | null
  matiere?: MatiereRepere
}) {
  const style = styleMatiere(matiere?.code)
  return (
    <li
      className={`overflow-hidden rounded-xl border-2 bg-surface-panel ${
        aFaire ? 'border-ink' : 'border-line'
      }`}
    >
      <div aria-hidden="true" className={`${style.tint} h-2`} />
      <div className="p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <MatiereBadge matiere={matiere} />
          <span className="font-prose text-xs font-semibold text-ink-muted">
            {devoir.corrige ? 'Corrigé' : (STATUT_LABEL[devoir.statutRendu] ?? devoir.statutRendu)}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="break-words font-display text-lg font-extrabold text-ink">
              {devoir.titre}
            </div>
            <div className="mt-0.5 text-xs text-ink-muted">
              <p>À rendre le {formatEcheance(devoir.echeanceAt)}</p>
              <p>
                {devoir.nombreExercices} exercice{devoir.nombreExercices > 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>
        {lien && (
          <Link href={lien} className={LIEN_CONTENU}>
            {devoir.sourceType === 'cours'
              ? 'Ouvrir le cours'
              : devoir.sourceType === 'chapitre'
                ? 'Ouvrir le chapitre'
                : 'Ouvrir l’exercice'}
          </Link>
        )}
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
        {aFaire && ['cours', 'chapitre'].includes(devoir.sourceType) && (
          <DeposerCopie devoirId={devoir.id} />
        )}
      </div>
    </li>
  )
}
