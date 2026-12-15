'use client'

import { useEffect, useState } from 'react'

import {
  CoursApiError,
  getTableauDeBord,
  type TableauDeBordDevoir,
  type TravailDepose,
} from '@brio/api-client'

import { WrittenExerciseReviews } from '@/components/exercices-rediges/written-exercise-reviews'
import { CorrigerCopie } from '@/components/prof/corriger-copie'
import { ProfHead } from '@/components/prof/prof-head'
import { apiBaseUrl } from '@/lib/api-base-url'

// Suivi d'un devoir (ADR 0056 §3) : les travaux déposés (copies, exercice rédigé rendu) et leur
// correction, rien d'autre. Ni statut ni score par élève : l'enseignant vérifie en classe.

export function TableauDeBordDevoirVue({ devoirId }: { devoirId: string }) {
  const [tdb, setTdb] = useState<TableauDeBordDevoir | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        setTdb(await getTableauDeBord(apiBaseUrl(), devoirId))
      } catch (e) {
        setErreur(e instanceof CoursApiError ? e.message : 'Chargement impossible.')
      }
    })()
  }, [devoirId])

  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <ProfHead
        back={{ href: '/prof/devoirs', label: 'Devoirs', ariaLabel: 'Retour aux devoirs' }}
        title={tdb?.titre ?? 'Devoir'}
      />

      <main className="bip-width py-6">
        {erreur && (
          <p className="rounded-lg border border-danger bg-surface-panel px-4 py-2 text-sm text-danger">
            {erreur}
          </p>
        )}
        {!tdb && !erreur && <p className="text-ink-muted">Chargement…</p>}

        {tdb && (
          <>
            {tdb.exerciceRevueId && <WrittenExerciseReviews exerciseId={tdb.exerciceRevueId} />}
            <section className="mt-6">
              <h2 className="bip-heading mb-3 text-ink">Travaux déposés ({tdb.travaux.length})</h2>
              <ul className="rounded-xl border-2 border-line bg-surface-panel">
                {tdb.travaux.map((t) => (
                  <TravailRow
                    allowCorrection={!tdb.exerciceRevueId}
                    key={t.eleveId}
                    devoirId={devoirId}
                    travail={t}
                  />
                ))}
                {tdb.travaux.length === 0 && (
                  <li className="px-3 py-3 text-sm text-ink-muted">
                    Aucun travail déposé pour le moment.
                  </li>
                )}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  )
}

// Un travail déposé, dépliable pour corriger la copie (F5, ADR 0028).
function TravailRow({
  devoirId,
  travail,
  allowCorrection,
}: {
  devoirId: string
  travail: TravailDepose
  allowCorrection: boolean
}) {
  const [ouvert, setOuvert] = useState(false)
  const copies =
    travail.nombreCopies === 0
      ? null
      : travail.nombreCopies === 1
        ? '1 copie'
        : `${travail.nombreCopies} copies`
  return (
    <li className="border-b border-line last:border-b-0">
      <div className="flex items-center gap-3 px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-sm text-ink">{travail.nomAffiche}</span>
        {copies && <span className="font-mono text-xs text-ink-muted">{copies}</span>}
        {travail.corrige && (
          <span className="rounded-pill bg-accent-soft px-2 py-0.5 font-display text-[11px] font-bold text-accent-ink">
            {travail.note == null ? 'Corrigé' : `Corrigé · ${travail.note}`}
          </span>
        )}
        {allowCorrection && (
          <button
            type="button"
            onClick={() => setOuvert((o) => !o)}
            aria-expanded={ouvert}
            className="rounded-pill border-2 border-ink px-2 py-0.5 font-display text-[11px] font-bold text-ink-muted hover:text-ink"
          >
            {ouvert ? 'Fermer' : 'Corriger'}
          </button>
        )}
      </div>
      {ouvert && (
        <div className="px-3 pb-3">
          <CorrigerCopie devoirId={devoirId} eleveId={travail.eleveId} />
        </div>
      )}
    </li>
  )
}
