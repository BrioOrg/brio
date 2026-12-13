'use client'

import { useId } from 'react'

import type { Issue, Raccourci } from '@/lib/probabilites/experience'
import { toNumber, type Fraction } from '@/lib/probabilites/fraction'

import { FractionExacte, nombre, pourcent } from './resultats'

/**
 * The event the student follows: the outcomes that make it happen, ticked one by one or picked
 * from a shortcut. Its exact probability is the sum of theirs; its frequency, what was observed.
 */
export function Evenement({
  issues,
  evenement,
  raccourcis,
  probabilite,
  succes,
  total,
  onBasculer,
  onChoisir,
}: {
  issues: readonly Issue[]
  evenement: ReadonlySet<string>
  raccourcis: readonly Raccourci[]
  probabilite: Fraction
  succes: number
  total: number
  onBasculer: (id: string) => void
  onChoisir: (ids: readonly string[]) => void
}) {
  const titre = useId()
  const egal = (ids: readonly string[]) =>
    ids.length === evenement.size && ids.every((id) => evenement.has(id))

  return (
    <section aria-labelledby={titre} className="grid gap-3">
      <div>
        <h2 id={titre} className="font-display text-lg font-black text-ink">
          L’événement E
        </h2>
        <p className="text-sm text-ink-muted">Coche les issues qui réalisent E.</p>
      </div>

      <div role="group" aria-label="Issues de E" className="flex flex-wrap gap-2">
        {issues.map((issue) => {
          const dans = evenement.has(issue.id)
          return (
            <button
              key={issue.id}
              type="button"
              aria-pressed={dans}
              onClick={() => onBasculer(issue.id)}
              className={`min-h-11 min-w-11 cursor-pointer rounded-pill border-2 px-3 font-extrabold tabular-nums transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:translate-y-[var(--depth-arcade)] ${
                dans
                  ? 'border-ink bg-ink text-surface-page'
                  : 'border-line bg-surface-page text-ink hover:border-ink'
              }`}
            >
              {issue.label}
            </button>
          )
        })}
      </div>

      {raccourcis.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-ink-muted">Raccourcis :</span>
          {raccourcis.map((r) => (
            <button
              key={r.label}
              type="button"
              aria-pressed={egal(r.ids)}
              onClick={() => onChoisir(r.ids)}
              className="cursor-pointer rounded-pill border-2 border-dashed border-line px-3 py-1 font-bold text-ink hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-pressed:border-solid aria-pressed:border-ink"
            >
              {r.label}
            </button>
          ))}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border-2 border-line bg-surface-page p-3">
          <dt className="text-xs font-bold text-ink-muted">Probabilité de E</dt>
          <dd className="mt-1 flex items-baseline gap-2 text-lg font-black text-ink">
            <FractionExacte valeur={probabilite} />
            <span className="text-sm font-bold text-ink-muted">
              {pourcent.format(toNumber(probabilite))}
            </span>
          </dd>
        </div>
        <div className="rounded-lg border-2 border-line bg-surface-page p-3">
          <dt className="text-xs font-bold text-ink-muted">Fréquence observée de E</dt>
          <dd className="mt-1 text-lg font-black text-ink tabular-nums">
            {total === 0 ? '—' : pourcent.format(succes / total)}
            {total > 0 && (
              <span className="ml-2 text-sm font-bold text-ink-muted">
                {nombre.format(succes)} sur {nombre.format(total)}
              </span>
            )}
          </dd>
        </div>
      </dl>
      {evenement.size === 0 && (
        <p className="text-sm text-ink-muted">
          Aucune issue cochée : E est impossible, sa probabilité est 0.
        </p>
      )}
    </section>
  )
}
