'use client'

import { useEffect, useRef, useState } from 'react'

import type { Point } from '@/lib/probabilites/historique'

import { nombre, pourcent } from './resultats'

const HAUTEUR = 200
const MARGE = { haut: 12, droite: 12, bas: 28, gauche: 44 }
const GRADUATIONS = [0, 0.25, 0.5, 0.75, 1]

/**
 * The event's frequency after 1, 2, … n trials, against its probability (a dashed line): the law
 * of large numbers, drawn as it happens. One series, so no legend; the reference line is named
 * where it ends. Hover or touch reads any point. The summary under it says the same in words.
 */
export function Convergence({
  points,
  probabilite,
}: {
  points: readonly Point[]
  probabilite: number
}) {
  const boite = useRef<HTMLDivElement>(null)
  const [largeur, setLargeur] = useState(0)
  const [survol, setSurvol] = useState<Point | null>(null)

  useEffect(() => {
    const el = boite.current
    if (!el) return
    const mesure = () => setLargeur(el.clientWidth)
    mesure()
    if (typeof ResizeObserver === 'undefined') return
    const obs = new ResizeObserver(mesure)
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const dernier = points.at(-1)
  const total = dernier?.n ?? 0
  const w = Math.max(0, largeur - MARGE.gauche - MARGE.droite)
  const h = HAUTEUR - MARGE.haut - MARGE.bas
  const x = (n: number) => MARGE.gauche + (total <= 1 ? 0 : ((n - 1) / (total - 1)) * w)
  const y = (f: number) => MARGE.haut + (1 - f) * h

  function lire(clientX: number) {
    const el = boite.current
    if (!el || points.length === 0) return
    const px = clientX - el.getBoundingClientRect().left - MARGE.gauche
    const n = 1 + Math.round((Math.min(Math.max(px, 0), w) / Math.max(w, 1)) * (total - 1))
    let proche = points[0]
    for (const p of points) if (Math.abs(p.n - n) < Math.abs(proche.n - n)) proche = p
    setSurvol(proche)
  }

  const resume = dernier
    ? `Après ${nombre.format(total)} essai${total > 1 ? 's' : ''}, la fréquence observée de E est ${pourcent.format(dernier.frequence)} ; sa probabilité est ${pourcent.format(probabilite)}.`
    : 'Lance des essais : la courbe montrera la fréquence de E essai après essai.'

  return (
    <figure className="grid gap-2">
      <div
        ref={boite}
        className="relative touch-pan-y"
        onPointerMove={(e) => lire(e.clientX)}
        onPointerDown={(e) => lire(e.clientX)}
        onPointerLeave={() => setSurvol(null)}
      >
        <svg
          width="100%"
          height={HAUTEUR}
          role="img"
          aria-label={`Fréquence de E selon le nombre d’essais. ${resume}`}
          className="block overflow-visible"
        >
          {largeur > 0 && (
            <>
              {GRADUATIONS.map((g) => (
                <g key={g}>
                  <line
                    x1={MARGE.gauche}
                    x2={MARGE.gauche + w}
                    y1={y(g)}
                    y2={y(g)}
                    className="stroke-line"
                    strokeWidth={1}
                  />
                  <text
                    x={MARGE.gauche - 8}
                    y={y(g)}
                    textAnchor="end"
                    dominantBaseline="middle"
                    className="fill-ink-muted text-xs tabular-nums"
                  >
                    {pourcent.format(g)}
                  </text>
                </g>
              ))}
              <text
                x={MARGE.gauche}
                y={HAUTEUR - 6}
                className="fill-ink-muted text-xs tabular-nums"
              >
                1
              </text>
              {total > 1 && (
                <text
                  x={MARGE.gauche + w}
                  y={HAUTEUR - 6}
                  textAnchor="end"
                  className="fill-ink-muted text-xs tabular-nums"
                >
                  {nombre.format(total)} essais
                </text>
              )}

              <line
                x1={MARGE.gauche}
                x2={MARGE.gauche + w}
                y1={y(probabilite)}
                y2={y(probabilite)}
                className="stroke-ink"
                strokeWidth={2}
                strokeDasharray="6 5"
              />

              {points.length > 1 && (
                <polyline
                  fill="none"
                  className="stroke-accent"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={points.map((p) => `${x(p.n)},${y(p.frequence)}`).join(' ')}
                />
              )}
              {dernier && (
                <circle
                  cx={x(dernier.n)}
                  cy={y(dernier.frequence)}
                  r={4}
                  className="fill-accent stroke-surface-panel"
                  strokeWidth={2}
                />
              )}

              {survol && (
                <g>
                  <line
                    x1={x(survol.n)}
                    x2={x(survol.n)}
                    y1={MARGE.haut}
                    y2={MARGE.haut + h}
                    className="stroke-ink-muted"
                    strokeWidth={1}
                  />
                  <circle
                    cx={x(survol.n)}
                    cy={y(survol.frequence)}
                    r={5}
                    className="fill-surface-panel stroke-accent"
                    strokeWidth={2}
                  />
                </g>
              )}
            </>
          )}
        </svg>
        {survol && largeur > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 rounded-md border-2 border-ink bg-surface-page px-2 py-1 text-xs font-bold whitespace-nowrap text-ink shadow-pop tabular-nums"
            style={{
              left: Math.min(Math.max(x(survol.n) + 8, 0), largeur - 150),
            }}
          >
            {nombre.format(survol.n)} essai{survol.n > 1 ? 's' : ''} :{' '}
            {pourcent.format(survol.frequence)}
          </div>
        )}
      </div>
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="h-0.5 w-5 rounded-full bg-accent" />
          Fréquence observée
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="w-5 border-t-2 border-dashed border-ink" />
          Probabilité
        </span>
        <span className="basis-full text-sm text-ink">{resume}</span>
      </figcaption>
    </figure>
  )
}
