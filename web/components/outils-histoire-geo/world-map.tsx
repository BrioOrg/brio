import {
  clipLatitudes,
  densify,
  LANDMARKS,
  PARALLELS,
  PROJECTIONS,
  projectRegion,
  WORLD_REGION_IDS,
  type Landmark,
  type Point,
  type ProjectionId,
  type WorldRegion,
} from '@brio/content'
import { useMemo } from 'react'

import { HALO_CLASS } from '@/components/figure/halo'
import { TONE_SOFT_FILL, TONE_STROKE } from '@/lib/math-tones'

const WIDTH = 400

const SHORT: Partial<Record<string, readonly string[]>> = {
  arctique: ['O. Arctique'],
  atlantique: ['Océan', 'Atlantique'],
  austral: ['Océan Austral'],
  indien: ['Océan', 'Indien'],
  pacifique: ['Océan', 'Pacifique'],
}

/** The world in one projection, fitted to the width: outlines, sea, and where a point falls. */
function worldIn(id: ProjectionId) {
  const { project, latitudes } = PROJECTIONS[id]
  const [south, north] = latitudes
  const sea = densify(
    [
      [-180, south],
      [180, south],
      [180, north],
      [-180, north],
    ],
    5
  ).map(([lon, lat]) => project(lon, lat))
  const xs = sea.map((p) => p[0])
  const ys = sea.map((p) => p[1])
  const [left, top] = [Math.min(...xs), Math.max(...ys)]
  const k = WIDTH / (Math.max(...xs) - left)
  const fit = ([x, y]: Point): Point => [(x - left) * k, (top - y) * k]
  const path = (points: readonly Point[]) =>
    points
      .map(fit)
      .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
      .join('L')
  return {
    height: (top - Math.min(...ys)) * k,
    sea: `M${path(sea)}Z`,
    regions: WORLD_REGION_IDS.map((region) => ({
      region,
      d: projectRegion(region, id)
        .map((ring) => `M${path(ring)}Z`)
        .join(''),
    })),
    line: (points: readonly Point[]) =>
      `M${path(densify(clipLatitudes(points, latitudes), 4, false).map(([lon, lat]) => project(lon, lat)))}`,
    at: ([lon, lat]: Point) => fit(project(lon, lat)),
    shows: ([, lat]: Point) => lat > south && lat < north,
    latitudes,
  }
}

export type Layers = { lines: boolean; continents: boolean; oceans: boolean }

/** A world map of the tool (ADR 0069). `asked` marks the landmark of a question, without its name. */
export function WorldMap({
  projection,
  layers,
  compared,
  asked,
  label,
}: {
  projection: ProjectionId
  layers: Layers
  compared?: readonly [WorldRegion, WorldRegion]
  asked?: Landmark
  label: string
}) {
  const world = useMemo(() => worldIn(projection), [projection])
  const [south, north] = world.latitudes
  const names = LANDMARKS.filter(
    (l) =>
      ((l.kind === 'continent' && layers.continents) || (l.kind === 'ocean' && layers.oceans)) &&
      world.shows(l.at)
  )
  const meridian: Point[] = [
    [0, south],
    [0, north],
  ]
  const parallel = (lat: number): Point[] => [
    [-180, lat],
    [180, lat],
  ]
  const askedLine =
    asked?.kind === 'line' ? (asked.id === 'greenwich' ? meridian : parallel(asked.at[1])) : null

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${Math.ceil(world.height)}`}
      role="img"
      aria-label={label}
      className="mx-auto block w-full max-w-2xl"
    >
      <path d={world.sea} className="fill-tone-1-soft" />
      {world.regions.map(({ region, d }) => {
        const tone = region === compared?.[0] ? 2 : region === compared?.[1] ? 4 : null
        return (
          <path
            key={region}
            d={d}
            strokeWidth={tone ? 1.6 : 0.6}
            className={
              tone
                ? `${TONE_SOFT_FILL[tone]} ${TONE_STROKE[tone]}`
                : 'fill-surface-raised stroke-ink-muted'
            }
          />
        )
      })}
      {layers.lines && (
        <g fill="none" className="stroke-tone-3">
          {PARALLELS.filter((p) => p.lat >= south && p.lat <= north).map((p) => (
            <path
              key={p.id}
              d={world.line(parallel(p.lat))}
              strokeWidth={p.lat === 0 ? 1.6 : 1}
              strokeDasharray={p.lat === 0 ? undefined : '4 3'}
            />
          ))}
          <path d={world.line(meridian)} strokeWidth={1.2} />
        </g>
      )}
      {names.map((l) => {
        const [x, top] = world.at(l.at)
        // A name near the pole stays inside the frame.
        const y = Math.max(top, 11)
        const lines = SHORT[l.id] ?? [l.label]
        return (
          <text
            key={l.id}
            x={x}
            y={y}
            textAnchor="middle"
            fontSize={11}
            className={`fill-ink font-display ${l.kind === 'ocean' ? 'italic' : 'font-bold'} ${HALO_CLASS}`}
          >
            {lines.map((text, i) => (
              <tspan key={text} x={x} dy={i === 0 ? 0 : 12}>
                {text}
              </tspan>
            ))}
          </text>
        )
      })}
      {askedLine && (
        <path d={world.line(askedLine)} fill="none" strokeWidth={3} className="stroke-ink" />
      )}
      {asked && <AskedMark at={world.at(asked.at)} />}
    </svg>
  )
}

function AskedMark({ at: [x, y] }: { at: Point }) {
  return (
    <g>
      <circle cx={x} cy={y} r={11} className="fill-ink stroke-surface-page" strokeWidth={2} />
      <text
        x={x}
        y={y + 5}
        textAnchor="middle"
        fontSize={14}
        className="fill-surface-page font-display font-extrabold"
      >
        ?
      </text>
    </g>
  )
}
