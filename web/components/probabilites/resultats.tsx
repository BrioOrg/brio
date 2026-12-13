'use client'

import { renderKatex } from '@/lib/katex'
import { toLatex, toNumber, toText, type Fraction } from '@/lib/probabilites/fraction'
import type { Issue } from '@/lib/probabilites/experience'

export const nombre = new Intl.NumberFormat('fr-FR')
export const pourcent = new Intl.NumberFormat('fr-FR', {
  style: 'percent',
  maximumFractionDigits: 1,
})

/** An exact probability, set by KaTeX; a screen reader hears `1/6`. */
export function FractionExacte({ valeur, compacte = false }: { valeur: Fraction; compacte?: boolean }) {
  // In a table row, a text-style fraction keeps the rows short.
  const latex = compacte ? toLatex(valeur).replace('\\dfrac', '\\frac') : toLatex(valeur)
  return (
    <span className="inline-flex items-baseline">
      <span
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: renderKatex(latex, false) }}
      />
      <span className="sr-only">{toText(valeur)}</span>
    </span>
  )
}

/**
 * Each outcome: its count, its observed frequency and its probability, exact and in percent. The
 * bar shows the frequency; the tick on it, the probability. Outcomes of the followed event are
 * marked by a dot and their row is tinted, never by colour alone.
 */
export function Resultats({
  issues,
  effectifs,
  total,
  evenement,
  anime,
}: {
  issues: readonly Issue[]
  effectifs: readonly number[]
  total: number
  evenement: ReadonlySet<string>
  /** Bars grow with a transition (the Explorer); still in a course. */
  anime: boolean
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-80 text-left text-sm tabular-nums">
        <caption className="sr-only">Résultats par issue</caption>
        <thead className="border-b-2 border-line text-xs text-ink-muted">
          <tr>
            <th scope="col" className="px-2 py-2 font-extrabold">
              Issue
            </th>
            <th scope="col" className="px-2 py-2 text-right font-extrabold">
              Effectif
            </th>
            <th scope="col" className="w-2/5 px-2 py-2 font-extrabold">
              Fréquence observée
            </th>
            <th scope="col" className="px-2 py-2 font-extrabold">
              Probabilité
            </th>
          </tr>
        </thead>
        <tbody>
          {issues.map((issue) => {
            const effectif = issue.cles.reduce((s, k) => s + (effectifs[k] ?? 0), 0)
            const frequence = total === 0 ? null : effectif / total
            const dans = evenement.has(issue.id)
            return (
              <tr
                key={issue.id}
                className={`border-b border-line last:border-b-0 ${dans ? 'bg-accent-soft' : ''}`}
              >
                <th scope="row" className="px-2 py-2 font-extrabold whitespace-nowrap">
                  <span className="inline-flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className={`size-2 rounded-full ${dans ? 'bg-ink' : 'bg-transparent'}`}
                    />
                    {issue.label}
                    {dans && <span className="sr-only"> (dans l’événement)</span>}
                  </span>
                </th>
                <td className="px-2 py-2 text-right">{nombre.format(effectif)}</td>
                <td className="px-2 py-2">
                  <span className="flex items-center gap-2">
                    <span className="w-12 shrink-0 text-right">
                      {frequence === null ? '—' : pourcent.format(frequence)}
                    </span>
                    <Barre
                      valeur={frequence ?? 0}
                      repere={toNumber(issue.probabilite)}
                      anime={anime}
                    />
                  </span>
                </td>
                <td className="px-2 py-2 whitespace-nowrap">
                  <FractionExacte valeur={issue.probabilite} compacte />
                  <span className="ml-2 text-xs text-ink-muted">
                    {pourcent.format(toNumber(issue.probabilite))}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** The frequency as a bar that grows from the left (scaleX: transform only), the probability as a tick. */
function Barre({ valeur, repere, anime }: { valeur: number; repere: number; anime: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="relative block h-3 min-w-16 flex-1 rounded-full bg-surface-raised"
    >
      <span
        className={`absolute inset-y-0 left-0 w-full origin-left rounded-full bg-accent ${
          anime
            ? 'transition-transform duration-[var(--duration-beat)] ease-[var(--ease-standard)] motion-reduce:transition-none'
            : ''
        }`}
        style={{ transform: `scaleX(${valeur})` }}
      />
      <span
        className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-ink"
        style={{ left: `${repere * 100}%` }}
      />
    </span>
  )
}
