'use client'

import { useEffect, useState } from 'react'

import {
  CoursApiError,
  getTableauDeBord,
  type LigneEleve,
  type TableauDeBordDevoir,
} from '@brio/api-client'

import { WrittenExerciseReviews } from '@/components/exercices-rediges/written-exercise-reviews'
import { CorrigerCopie } from '@/components/prof/corriger-copie'
import { ProfHead } from '@/components/prof/prof-head'
import type { Tint } from '@/components/ui/row-link'
import { apiBaseUrl } from '@/lib/api-base-url'

// Tableau de bord d'un devoir (F4) : qui a rendu / en cours / pas commencé, et la réussite par
// compétence — les chiffres viennent tous du serveur (dérivés des soumissions), jamais fabriqués.

const STATUT_LABEL: Record<string, string> = {
  non_commence: 'Pas commencé',
  en_cours: 'En cours',
  rendu: 'Rendu',
}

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
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Tuile tint="bip-mint" valeur={tdb.nbRendu} label="rendus" />
              <Tuile tint="bip-sun" valeur={tdb.nbEnCours} label="en cours" />
              <Tuile tint="bip-sky" valeur={tdb.nbNonCommence} label="pas commencé" />
              <Tuile
                tint="bip-rose"
                valeur={tdb.moyenne == null ? '—' : `${Math.round(tdb.moyenne * 100)} %`}
                label="réussite moyenne"
              />
            </section>

            {tdb.exerciceRevueId && <WrittenExerciseReviews exerciseId={tdb.exerciceRevueId} />}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section>
                <h2 className="bip-heading mb-3 text-ink">Les élèves ({tdb.total})</h2>
                <ul className="rounded-xl border-2 border-line bg-surface-panel">
                  {tdb.eleves.map((el) => (
                    <LigneEleveRow
                      allowCorrection={!tdb.exerciceRevueId}
                      key={el.eleveId}
                      devoirId={devoirId}
                      el={el}
                    />
                  ))}
                  {tdb.eleves.length === 0 && (
                    <li className="px-3 py-3 text-sm text-ink-muted">
                      Aucun élève dans cette classe.
                    </li>
                  )}
                </ul>
              </section>

              <section>
                <h2 className="bip-heading mb-3 text-ink">Réussite par compétence</h2>
                {tdb.parCompetence.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    Pas encore de données — dès que des élèves répondent, la réussite par compétence
                    apparaît ici.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-3">
                    {tdb.parCompetence.map((c) => (
                      <li key={c.code}>
                        <div className="mb-1 flex justify-between text-[13px] text-ink-soft">
                          <span className="truncate">{c.code}</span>
                          <span className="font-mono">{Math.round(c.tauxReussite * 100)} %</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-pill bg-surface-panel">
                          <div
                            className="h-full rounded-pill bg-accent"
                            style={{ width: `${Math.round(c.tauxReussite * 100)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  )
}

function Tuile({ valeur, label, tint }: { valeur: number | string; label: string; tint: Tint }) {
  return (
    <div className={`${tint} rounded-lg border-2 border-on-tint px-4 py-3`}>
      <div className="font-display text-3xl font-extrabold tabular-nums">{valeur}</div>
      <div className="mt-0.5 text-sm">{label}</div>
    </div>
  )
}

// Une ligne élève du tableau de bord, dépliable pour corriger sa copie (F5, ADR 0028).
function LigneEleveRow({
  devoirId,
  el,
  allowCorrection,
}: {
  devoirId: string
  el: LigneEleve
  allowCorrection: boolean
}) {
  const [ouvert, setOuvert] = useState(false)
  return (
    <li className="border-b border-line last:border-b-0">
      <div className="flex items-center gap-3 px-3 py-2">
        <span className="min-w-0 flex-1 truncate text-sm text-ink">{el.nomAffiche}</span>
        <span
          className={`rounded-pill px-2 py-0.5 font-display text-[11px] font-bold ${
            el.statut === 'rendu'
              ? 'bg-accent-soft text-accent-ink'
              : 'bg-surface-page text-ink-muted'
          }`}
        >
          {STATUT_LABEL[el.statut] ?? el.statut}
        </span>
        <span className="w-12 text-right font-mono text-xs text-ink-muted">
          {el.score == null ? '—' : `${Math.round(el.score * 100)} %`}
        </span>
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
          <CorrigerCopie devoirId={devoirId} eleveId={el.eleveId} />
        </div>
      )}
    </li>
  )
}
