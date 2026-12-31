import {
  densify,
  MAP_WIDTH,
  mapFrame,
  markOf,
  PARALLELS,
  type MapPlace,
  type MapSpec,
  type Point,
  type Tone,
} from '@brio/content'
import { useId } from 'react'

import { RichTextRenderer } from '@/components/blocs/rich-text'
import { HALO_CLASS } from '@/components/figure/halo'
import { TONE_SOFT_FILL, TONE_STROKE } from '@/lib/math-tones'

const line = (points: readonly Point[]) =>
  points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')

/** Where a name goes, away from its dot. */
const SIDES = {
  right: { dx: 6, dy: 5, anchor: 'start' },
  left: { dx: -6, dy: 5, anchor: 'end' },
  above: { dx: 0, dy: -7, anchor: 'middle' },
  below: { dx: 0, dy: 17, anchor: 'middle' },
} as const

function Place({ place, at: [x, y] }: { place: MapPlace; at: Point }) {
  const text = place.kind === 'text'
  const { dx, dy, anchor } = SIDES[place.side ?? 'right']
  return (
    <g>
      {!text && <circle cx={x} cy={y} r={3.5} className="fill-ink stroke-surface-page" />}
      <text
        x={text ? x : x + dx}
        y={text ? y : y + dy}
        textAnchor={text ? 'middle' : anchor}
        fontSize={14}
        className={`fill-ink font-display ${text ? 'italic' : 'font-bold'} ${HALO_CLASS}`}
      >
        {place.name}
      </text>
    </g>
  )
}

/** The mark of an area or a route: on the map, and again in front of its name in the legend. */
function Mark({ x, y, mark, tone }: { x: number; y: number; mark: string; tone: Tone }) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={10}
        strokeWidth={2}
        className={`fill-surface-page ${TONE_STROKE[tone]}`}
      />
      <text
        x={x}
        y={y + 5}
        textAnchor="middle"
        fontSize={14}
        className="fill-ink font-display font-extrabold"
      >
        {mark}
      </text>
    </g>
  )
}

function middle(points: readonly Point[]): Point {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]
}

/**
 * A map (ADR 0068): coastlines and rivers come from a file of the site, the rest from the block. The
 * colour helps to spot an area; its mark, repeated in the legend, is what carries the meaning.
 */
export function Carte({ id, spec }: { id?: string; spec: MapSpec }) {
  const key = useId()
  const { height, place } = mapFrame(spec.base)
  const base = `/cartes/${spec.base}.svg`
  const areas = spec.areas ?? []
  const routes = spec.routes ?? []
  const marked = [...areas, ...routes].map((item, i) => ({ ...item, mark: markOf(item, i) }))
  const areaPoints = areas.map((a) => densify(a.ring).map(place))
  const routePoints = routes.map((r) => densify(r.path, 4, false).map(place))
  const edge = densify(
    [
      [-180, -90],
      [180, -90],
      [180, 90],
      [-180, 90],
    ],
    5
  ).map(place)

  return (
    <figure id={id} className="my-1 text-ink">
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${Math.ceil(height)}`}
        role="img"
        aria-label={spec.alt}
        className="mx-auto block w-full max-w-xl rounded-md"
      >
        <defs>
          {routes.map((r, i) => (
            <marker
              key={i}
              id={`${key}-${i}`}
              viewBox="0 0 8 8"
              refX={6}
              refY={4}
              markerWidth={5}
              markerHeight={5}
              orient="auto"
            >
              <path d="M1 1L7 4L1 7" fill="none" strokeWidth={2} className={TONE_STROKE[r.tone]} />
            </marker>
          ))}
        </defs>
        {spec.base === 'monde' ? (
          <path d={`M${line(edge)}Z`} className="fill-tone-1-soft" />
        ) : (
          <rect width={MAP_WIDTH} height={height} className="fill-tone-1-soft" />
        )}
        <use
          href={`${base}#terre`}
          className="fill-surface-raised stroke-ink-muted"
          strokeWidth={0.6}
        />
        <use href={`${base}#fleuves`} fill="none" className="stroke-tone-1" strokeWidth={1.4} />
        {areaPoints.map((points, i) => (
          <path
            key={i}
            d={`M${line(points)}Z`}
            strokeWidth={1.8}
            strokeLinejoin="round"
            fillOpacity={0.75}
            className={`${TONE_STROKE[areas[i].tone]} ${TONE_SOFT_FILL[areas[i].tone]}`}
          />
        ))}
        {spec.parallels && (
          <g>
            {PARALLELS.map((p) => (
              <path
                key={p.id}
                d={`M${line([place([-180, p.lat]), place([180, p.lat])])}`}
                strokeWidth={p.lat === 0 ? 1.6 : 1}
                strokeDasharray={p.lat === 0 ? undefined : '4 3'}
                className="stroke-tone-3"
              />
            ))}
            <path
              d={`M${line([place([0, -90]), place([0, 90])])}`}
              strokeWidth={1.2}
              className="stroke-tone-3"
            />
          </g>
        )}
        {routePoints.map((points, i) => (
          <path
            key={i}
            d={`M${line(points)}`}
            fill="none"
            strokeWidth={2.4}
            strokeLinejoin="round"
            markerEnd={`url(#${key}-${i})`}
            className={TONE_STROKE[routes[i].tone]}
          />
        ))}
        {(spec.places ?? []).map((p, i) => (
          <Place key={i} place={p} at={place(p.at)} />
        ))}
        {marked.map(({ mark, tone }, i) => {
          const route = routePoints[i - areas.length]
          const [x, y] = route ? route[Math.floor(route.length / 2)] : middle(areaPoints[i])
          return <Mark key={i} x={x} y={y} mark={mark} tone={tone} />
        })}
      </svg>
      {marked.length > 0 && spec.legend !== false && (
        <ul
          aria-label="Légende"
          className="mx-auto mt-2 flex max-w-xl flex-wrap gap-x-5 gap-y-1.5 font-prose text-sm"
        >
          {marked.map(({ name, mark, tone }, i) => (
            <li key={i} className="flex items-center gap-2">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0">
                <Mark x={12} y={12} mark={mark} tone={tone} />
              </svg>
              {name}
            </li>
          ))}
        </ul>
      )}
      {spec.caption && (
        <figcaption className="mt-2 text-center font-prose text-sm text-ink-muted">
          <RichTextRenderer text={spec.caption} />
        </figcaption>
      )}
    </figure>
  )
}
