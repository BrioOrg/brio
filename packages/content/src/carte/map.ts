// The course block `map` (ADR 0068): places, areas and routes on a base map of the site.
//
// A map is written in longitudes and latitudes, never in pixels, so it can be checked against an
// atlas. Rules shared by check-content and the teacher editor, with French messages for the author.

import type { Tone } from '../tone'
import { MAP_BASES, type MapBaseId } from './bases'
import { PROJECTIONS, type Point } from './projections'

export type MapSide = 'right' | 'left' | 'above' | 'below'
/** `point` is a dot with its name; `text` is a name alone: a sea, a river, a mountain range. */
export type MapPlace = { name: string; at: Point; side?: MapSide; kind?: 'point' | 'text' }
export type MapArea = { name: string; ring: readonly Point[]; tone: Tone; mark?: string }
export type MapRoute = { name: string; path: readonly Point[]; tone: Tone; mark?: string }

export type MapSpec = {
  base: MapBaseId
  alt: string
  caption?: string
  /** The equator, the tropics, the polar circles and the Greenwich meridian (world only). */
  parallels?: boolean
  places?: readonly MapPlace[]
  areas?: readonly MapArea[]
  routes?: readonly MapRoute[]
  /** false on a map a question asks to read: the names of the areas and routes are not written. */
  legend?: boolean
}

export const MAP_WIDTH = 400

const EDGE = PROJECTIONS['equal-earth'].project(180, 0)[0]
const TOP = PROJECTIONS['equal-earth'].project(0, 90)[1]

/** The size of a base map, and where a longitude and a latitude fall on it. */
export function mapFrame(id: MapBaseId) {
  const { projection, frame } = MAP_BASES[id]
  if (projection === 'equal-earth') {
    const k = MAP_WIDTH / (2 * EDGE)
    return {
      height: 2 * TOP * k,
      place: ([lon, lat]: Point): Point => {
        const [x, y] = PROJECTIONS['equal-earth'].project(lon, lat)
        return [(x + EDGE) * k, (TOP - y) * k]
      },
    }
  }
  const [west, south, east, north] = frame
  const k = MAP_WIDTH / (east - west)
  const ky = k / Math.cos((((south + north) / 2) * Math.PI) / 180)
  return {
    height: (north - south) * ky,
    place: ([lon, lat]: Point): Point => [(lon - west) * k, (north - lat) * ky],
  }
}

/** The opposite of `place`, on a flat base: where the teacher clicked. */
export function mapPosition(id: MapBaseId, [x, y]: Point): Point {
  const { projection, frame } = MAP_BASES[id]
  const [west, south, east, north] = frame
  const { height, place } = mapFrame(id)
  const round = (n: number) => Math.round(n * 100) / 100
  if (projection === 'plate') {
    return [
      round(west + (x / MAP_WIDTH) * (east - west)),
      round(north - (y / height) * (north - south)),
    ]
  }
  // Equal Earth: every latitude is a straight line, so search it first, then scale the longitude.
  let [low, high] = [-90, 90]
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2
    if (place([0, mid])[1] > y) low = mid
    else high = mid
  }
  const lat = (low + high) / 2
  const right = place([180, lat])[0]
  const lon = ((x - MAP_WIDTH / 2) / (right - MAP_WIDTH / 2)) * 180
  return [round(Math.max(-180, Math.min(180, lon))), round(lat)]
}

/** What is written on an area or a route: its own mark, or its rank in the legend. */
export const markOf = (item: { mark?: string }, rank: number) => item.mark ?? String(rank + 1)

export type MapIssue = { path: string; message: string }

const isPoint = (value: unknown): value is Point =>
  Array.isArray(value) && value.length === 2 && value.every((n) => Number.isFinite(n))

export function checkMap(block: Record<string, unknown>): MapIssue[] {
  const issues: MapIssue[] = []
  const base = block.base as MapBaseId
  if (typeof base !== 'string' || !Object.hasOwn(MAP_BASES, base)) {
    return [{ path: 'base', message: 'Choisis un fond de carte.' }]
  }
  const [west, south, east, north] = MAP_BASES[base].frame
  const list = (key: string) => (Array.isArray(block[key]) ? block[key] : []) as MapEntry[]
  type MapEntry = { name?: unknown; at?: unknown; ring?: unknown; path?: unknown; mark?: unknown }
  const inside = ([lon, lat]: Point) => lon >= west && lon <= east && lat >= south && lat <= north

  if (typeof block.alt !== 'string' || block.alt.trim() === '') {
    issues.push({ path: 'alt', message: 'Décris la carte pour les élèves qui ne la voient pas.' })
  }
  if (block.parallels && base !== 'monde') {
    issues.push({ path: 'parallels', message: 'Les grands parallèles ne vont que sur le monde.' })
  }
  if (!block.parallels && ['places', 'areas', 'routes'].every((k) => list(k).length === 0)) {
    issues.push({ path: 'places', message: 'Place au moins un lieu sur la carte.' })
  }
  list('places').forEach((p, i) => {
    if (typeof p.name !== 'string' || p.name.trim() === '') {
      issues.push({ path: `places[${i}].name`, message: 'Donne un nom à ce lieu.' })
    }
    if (!isPoint(p.at) || !inside(p.at)) {
      issues.push({ path: `places[${i}].at`, message: 'Ce lieu est en dehors de la carte.' })
    }
  })
  for (const [key, field, least] of [
    ['areas', 'ring', 3],
    ['routes', 'path', 2],
  ] as const) {
    list(key).forEach((a, i) => {
      const points = a[field]
      if (typeof a.name !== 'string' || a.name.trim() === '') {
        issues.push({ path: `${key}[${i}].name`, message: 'Donne un nom à cet élément.' })
      }
      if (!Array.isArray(points) || points.length < least || !points.every(isPoint)) {
        issues.push({ path: `${key}[${i}].${field}`, message: `Il faut au moins ${least} points.` })
      } else if (!points.some(inside)) {
        issues.push({ path: `${key}[${i}].${field}`, message: 'Il est en dehors de la carte.' })
      }
    })
  }
  const marks = [...list('areas'), ...list('routes')].map((a, i) =>
    markOf({ mark: typeof a.mark === 'string' ? a.mark : undefined }, i)
  )
  if (new Set(marks).size < marks.length) {
    issues.push({ path: 'areas', message: 'Deux éléments portent le même repère.' })
  }
  return issues
}
