'use client'

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

import { duration, ease } from '@/lib/motion-tokens'
import { faceLabel, faceShort, type Objet, type Tirage } from '@/lib/probabilites/experience'

/**
 * The Explorer's stage (ADR 0053): the object drawn, playing each single trial. Budget of
 * docs/design/MOTION.md: only transform and opacity move, no overshoot, nothing loops while idle,
 * reduced motion shows the result at once, and any press ends every running animation at its end
 * state (`terminer`). The result is always written under the object: the motion carries nothing
 * the end state does not say.
 */

type Controls = { complete(): void; finished: Promise<unknown> }
type Animate = (
  el: Element,
  keyframes: Record<string, number | number[]>,
  options: { duration: number; ease: number[]; times?: number[] }
) => Controls

let animateCharge: Animate | null = null
function chargerAnimate() {
  if (animateCharge) return
  void import('@/components/chapitre-interactif/motion-animate').then((m) => {
    animateCharge = m.animate as unknown as Animate
  })
}

function mouvementReduit() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Tailwind sees each class whole: one entry per urn colour, in the order of COULEURS_URNE. */
const FOND_URNE = ['fill-courbe-6', 'fill-courbe-1', 'fill-courbe-2', 'fill-courbe-5'] as const
const FOND_ROUE = [
  'fill-courbe-1',
  'fill-courbe-2',
  'fill-courbe-3',
  'fill-courbe-4',
  'fill-courbe-5',
  'fill-courbe-6',
] as const

export type SceneHandle = { terminer(): void }

export const Scene = forwardRef<
  SceneHandle,
  { objet: Objet; dernier: Tirage | null; lances: number; epreuves: 1 | 2 }
>(function Scene({ objet, dernier, lances, epreuves }, ref) {
  const objets = useRef<(HTMLDivElement | null)[]>([])
  /** Where each wheel stands (degrees), so the next spin starts from there. */
  const roues = useRef<number[]>([0, 0])
  const enCours = useRef(new Set<Controls>())

  useImperativeHandle(ref, () => ({
    terminer() {
      for (const c of enCours.current) c.complete()
      enCours.current.clear()
    },
  }))

  useEffect(chargerAnimate, [])

  // One single trial, one animation per object drawn.
  useEffect(() => {
    if (lances === 0 || !dernier || !animateCharge || mouvementReduit()) return
    const animate = animateCharge
    dernier.faces.forEach((face, etape) => {
      const el = objets.current[etape]
      if (!el) return
      const suivre = (c: Controls) => {
        enCours.current.add(c)
        void c.finished.then(() => enCours.current.delete(c))
      }
      const long = { duration: duration.finale / 1000, ease: [...ease['out-quint'].bezier] }
      switch (objet.kind) {
        case 'piece':
          suivre(animate(el, { scaleY: [1, -1, 1, -1, 1, -1, 1], y: [0, -40, -48, -40, 0] }, long))
          break
        case 'de':
          suivre(animate(el, { rotate: [0, 720], y: [0, -28, 0, -8, 0] }, long))
          break
        case 'urne': {
          // The second ball waits, hidden, until the first is out: moments are chained.
          const attente = etape === 0 ? [] : [0]
          suivre(
            animate(
              el,
              { y: [...attente.map(() => 72), 72, 0], opacity: [...attente, 0, 1] },
              {
                duration: ((etape + 1) * duration.sheet) / 1000,
                ease: [...ease['out-quint'].bezier],
                ...(etape === 0 ? {} : { times: [0, 0.5, 1] }),
              }
            )
          )
          break
        }
        case 'roue': {
          const roue = el.querySelector('[data-roue]')
          if (!roue) return
          // Three turns and more, clockwise, from where the wheel stood to the sector drawn.
          const arrivee = angleRoue(objet.poids, face)
          let depart = roues.current[etape] ?? 0
          while (arrivee - depart < 3 * 360) depart -= 360
          suivre(animate(roue, { rotate: [depart, arrivee] }, long))
          break
        }
      }
    })
    // Only a new single trial plays: not a batch, not a change of object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lances])

  // The wheels always come to rest on the last sector drawn, batch or single trial.
  useEffect(() => {
    if (objet.kind !== 'roue' || !dernier) return
    dernier.faces.forEach((face, etape) => {
      roues.current[etape] = angleRoue(objet.poids, face)
    })
  }, [objet, dernier])

  const faces = dernier?.faces ?? []
  const nombre = epreuves === 2 ? 2 : 1

  return (
    <div className="flex min-h-56 flex-col items-center justify-end gap-3 py-4">
      <div className="flex items-end justify-center gap-8">
        {Array.from({ length: nombre }, (_, etape) => {
          const face = faces[etape]
          return (
            <div key={etape} className="flex flex-col items-center gap-2">
              {nombre === 2 && (
                <span className="text-xs font-bold text-ink-muted">
                  {etape === 0 ? '1er' : '2e'} {objet.kind === 'urne' ? 'tirage' : 'lancer'}
                </span>
              )}
              <div
                ref={(el) => {
                  objets.current[etape] = el
                }}
              >
                {objet.kind === 'piece' && <Piece face={face} />}
                {objet.kind === 'de' && <De face={face} />}
                {objet.kind === 'urne' && <Boule face={face} />}
                {objet.kind === 'roue' && (
                  <Roue
                    poids={objet.poids}
                    rotation={face === undefined ? 0 : angleRoue(objet.poids, face)}
                  />
                )}
              </div>
              <p className="min-h-6 font-display text-lg font-black text-ink">
                {face === undefined ? (
                  <span className="text-ink-muted">?</span>
                ) : (
                  faceLabel(objet.kind, face)
                )}
              </p>
            </div>
          )
        })}
      </div>
      {objet.kind === 'urne' && <Urne poids={objet.poids} />}
    </div>
  )
})

/** The rotation that brings the middle of sector `face` under the pointer, at the top. */
function angleRoue(poids: readonly number[], face: number): number {
  const total = poids.reduce((s, p) => s + p, 0)
  const avant = poids.slice(0, face).reduce((s, p) => s + p, 0)
  const milieu = ((avant + poids[face] / 2) / total) * 360
  return (360 - milieu) % 360
}

function Piece({ face }: { face: number | undefined }) {
  return (
    <svg viewBox="0 0 120 120" width={120} height={120} aria-hidden="true">
      <circle cx={60} cy={60} r={54} className="fill-xp stroke-ink" strokeWidth={4} />
      <circle
        cx={60}
        cy={60}
        r={42}
        className="fill-none stroke-ink"
        strokeWidth={2}
        strokeDasharray="4 5"
      />
      <text
        x={60}
        y={62}
        textAnchor="middle"
        dominantBaseline="middle"
        className="fill-on-tint font-display text-4xl font-black"
      >
        {face === undefined ? '?' : faceShort('piece', face)}
      </text>
    </svg>
  )
}

const POINTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 26],
    [72, 26],
    [28, 50],
    [72, 50],
    [28, 74],
    [72, 74],
  ],
}

function De({ face }: { face: number | undefined }) {
  return (
    <svg viewBox="0 0 100 100" width={104} height={104} aria-hidden="true">
      <rect
        x={4}
        y={4}
        width={92}
        height={92}
        rx={18}
        className="fill-surface-page stroke-ink"
        strokeWidth={4}
      />
      {face === undefined ? (
        <text
          x={50}
          y={52}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-ink-muted font-display text-4xl font-black"
        >
          ?
        </text>
      ) : (
        POINTS[face + 1].map(([cx, cy]) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={8} className="fill-ink" />
        ))
      )}
    </svg>
  )
}

/** The urn and what is in it: one dot per ball, by colour. */
function Urne({ poids }: { poids: readonly number[] }) {
  const boules = poids.flatMap((p, couleur) => Array.from({ length: p }, () => couleur))
  const parLigne = 6
  return (
    <svg viewBox="0 0 140 110" width={140} height={110} aria-hidden="true">
      <path
        d="M22 10 H118 M28 10 C 14 40, 12 96, 40 104 H100 C 128 96, 126 40, 112 10"
        className="fill-surface-raised stroke-ink"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {boules.map((couleur, k) => {
        const ligne = Math.floor(k / parLigne)
        const col = k % parLigne
        return (
          <circle
            key={k}
            cx={35 + col * 14 + (ligne % 2) * 7}
            cy={94 - ligne * 13}
            r={6}
            className={`${FOND_URNE[couleur]} stroke-ink`}
            strokeWidth={1.5}
          />
        )
      })}
    </svg>
  )
}

function Boule({ face }: { face: number | undefined }) {
  return (
    <svg viewBox="0 0 80 80" width={72} height={72} aria-hidden="true">
      <circle
        cx={40}
        cy={40}
        r={34}
        className={`${face === undefined ? 'fill-surface-raised' : FOND_URNE[face]} stroke-ink`}
        strokeWidth={4}
        strokeDasharray={face === undefined ? '6 6' : undefined}
      />
      {face !== undefined && (
        <>
          <circle cx={40} cy={40} r={15} className="fill-surface-page" />
          <text
            x={40}
            y={42}
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-ink font-display text-lg font-black"
          >
            {faceShort('urne', face)}
          </text>
        </>
      )}
    </svg>
  )
}

function Roue({ poids, rotation }: { poids: readonly number[]; rotation: number }) {
  const total = poids.reduce((s, p) => s + p, 0)
  const r = 70
  let depart = 0
  const secteurs = poids.map((p, i) => {
    const angle = total === 0 ? 0 : (p / total) * 360
    const s = { i, debut: depart, fin: depart + angle }
    depart += angle
    return s
  })
  const point = (a: number, rayon: number) => {
    const rad = ((a - 90) * Math.PI) / 180
    return [80 + rayon * Math.cos(rad), 80 + rayon * Math.sin(rad)] as const
  }
  return (
    <svg viewBox="0 0 160 172" width={160} height={172} aria-hidden="true">
      <g data-roue style={{ transformOrigin: '80px 80px', transform: `rotate(${rotation}deg)` }}>
        {secteurs.map(({ i, debut, fin }) => {
          if (fin - debut <= 0) return null
          if (fin - debut >= 360) {
            return (
              <circle
                key={i}
                cx={80}
                cy={80}
                r={r}
                className={`${FOND_ROUE[i]} stroke-ink`}
                strokeWidth={3}
              />
            )
          }
          const [x1, y1] = point(debut, r)
          const [x2, y2] = point(fin, r)
          const grand = fin - debut > 180 ? 1 : 0
          return (
            <path
              key={i}
              d={`M80 80 L${x1} ${y1} A${r} ${r} 0 ${grand} 1 ${x2} ${y2} Z`}
              className={`${FOND_ROUE[i]} stroke-ink`}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          )
        })}
        {secteurs.map(({ i, debut, fin }) => {
          if (fin - debut < 18) return null
          const [x, y] = point((debut + fin) / 2, r * 0.62)
          return (
            <g key={`l${i}`}>
              <circle cx={x} cy={y} r={11} className="fill-surface-page" />
              <text
                x={x}
                y={y + 1}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-ink font-display text-sm font-black"
              >
                {faceLabel('roue', i)}
              </text>
            </g>
          )
        })}
        <circle cx={80} cy={80} r={7} className="fill-ink" />
      </g>
      <path d="M80 18 L70 0 H90 Z" className="fill-ink" />
    </svg>
  )
}
