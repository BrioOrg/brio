// Map projections (ADR 0068, 0069): from a longitude and a latitude, in degrees, to a flat point.
// Pure formulas on a sphere of radius 1; y grows northwards. No dependency.

export type ProjectionId = 'equal-earth' | 'mercator' | 'peters' | 'lambert'
export type Point = readonly [number, number]

const RAD = Math.PI / 180

// Equal Earth: Šavrič, Patterson and Jenny, 2018.
const [A1, A2, A3, A4] = [1.340264, -0.081106, 0.000893, 0.003796]

function equalEarth(lon: number, lat: number): Point {
  const t = Math.asin((Math.sqrt(3) / 2) * Math.sin(lat * RAD))
  const t2 = t * t
  const t6 = t2 ** 3
  const x =
    (2 * Math.sqrt(3) * lon * RAD * Math.cos(t)) /
    (3 * (9 * A4 * t6 * t2 + 7 * A3 * t6 + 3 * A2 * t2 + A1))
  return [x, t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))]
}

// Lambert conformal conic, with the standard parallels of the maps of France (44° and 49°).
const [P1, P2] = [44 * RAD, 49 * RAD]
const half = (lat: number) => Math.tan(Math.PI / 4 + lat / 2)
const N = Math.log(Math.cos(P1) / Math.cos(P2)) / Math.log(half(P2) / half(P1))
const F = (Math.cos(P1) * half(P1) ** N) / N

function lambert(lon: number, lat: number): Point {
  const r = F / half(lat * RAD) ** N
  return [r * Math.sin(N * lon * RAD), -r * Math.cos(N * lon * RAD)]
}

export type Projection = {
  id: ProjectionId
  label: string
  /** The latitudes it can draw: Mercator never reaches the poles, Lambert opens out southwards. */
  latitudes: readonly [number, number]
  project: (lon: number, lat: number) => Point
}

export const PROJECTIONS: Record<ProjectionId, Projection> = {
  'equal-earth': {
    id: 'equal-earth',
    label: 'Equal Earth',
    latitudes: [-90, 90],
    project: equalEarth,
  },
  mercator: {
    id: 'mercator',
    label: 'Mercator',
    latitudes: [-80, 84],
    project: (lon, lat) => [lon * RAD, Math.log(half(lat * RAD))],
  },
  peters: {
    id: 'peters',
    label: 'Peters',
    latitudes: [-90, 90],
    project: (lon, lat) => [lon * RAD * Math.SQRT1_2, Math.sin(lat * RAD) * Math.SQRT2],
  },
  lambert: {
    id: 'lambert',
    label: 'Lambert',
    latitudes: [0, 90],
    project: lambert,
  },
}

export const PROJECTION_IDS = Object.keys(PROJECTIONS) as ProjectionId[]

/** The tropics and the polar circles, rounded as in textbooks. */
export const PARALLELS = [
  { id: 'cercle-arctique', label: 'Cercle polaire arctique', lat: 66.5 },
  { id: 'cancer', label: 'Tropique du Cancer', lat: 23.5 },
  { id: 'equateur', label: 'Équateur', lat: 0 },
  { id: 'capricorne', label: 'Tropique du Capricorne', lat: -23.5 },
  { id: 'cercle-antarctique', label: 'Cercle polaire antarctique', lat: -66.5 },
] as const

/** Cuts a ring at two latitudes (Sutherland-Hodgman), so a projection only gets what it can draw. */
export function clipLatitudes(ring: readonly Point[], [south, north]: readonly [number, number]) {
  let points = [...ring]
  for (const [limit, keep] of [
    [south, (lat: number) => lat >= south],
    [north, (lat: number) => lat <= north],
  ] as const) {
    points = points.flatMap((p, i) => {
      const previous = points[(i + points.length - 1) % points.length]
      const cut: Point[] =
        keep(p[1]) === keep(previous[1])
          ? []
          : [
              [
                previous[0] + ((p[0] - previous[0]) * (limit - previous[1])) / (p[1] - previous[1]),
                limit,
              ],
            ]
      return keep(p[1]) ? [...cut, p] : cut
    })
  }
  return points
}

/** Adds points along the long edges: a straight line on the globe is a curve on most maps. */
export function densify(points: readonly Point[], step = 4, closed = true): Point[] {
  return points.flatMap((p, i) => {
    if (!closed && i === points.length - 1) return [p]
    const next = points[(i + 1) % points.length]
    const n = Math.max(1, Math.ceil(Math.hypot(next[0] - p[0], next[1] - p[1]) / step))
    return Array.from({ length: n }, (_, k): Point => [
      p[0] + ((next[0] - p[0]) * k) / n,
      p[1] + ((next[1] - p[1]) * k) / n,
    ])
  })
}

/** Area of a flat polygon, without sign. */
export function flatArea(points: readonly Point[]): number {
  let sum = 0
  points.forEach(([x, y], i) => {
    const [u, v] = points[(i + 1) % points.length]
    sum += x * v - u * y
  })
  return Math.abs(sum) / 2
}
