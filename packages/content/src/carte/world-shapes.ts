import {
  clipLatitudes,
  densify,
  flatArea,
  PROJECTIONS,
  type Point,
  type ProjectionId,
} from './projections'
import { WORLD_RINGS, type WorldRegion } from './world'

/** The regions a student can compare. Europe stops at the Ural mountains, as in most atlases. */
export const WORLD_REGIONS: Record<WorldRegion, string> = {
  afrique: 'Afrique',
  'amerique-du-nord': 'Amérique du Nord',
  'amerique-du-sud': 'Amérique du Sud',
  antarctique: 'Antarctique',
  asie: 'Asie',
  europe: 'Europe',
  groenland: 'Groenland',
  oceanie: 'Océanie',
}
export const WORLD_REGION_IDS = Object.keys(WORLD_REGIONS) as WorldRegion[]

const pairs = (flat: readonly number[]): Point[] =>
  Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]])

/** The outlines of a region on a map, y northwards. Rings the projection cannot show are left out. */
export function projectRegion(region: WorldRegion, projection: ProjectionId): Point[][] {
  const { project, latitudes } = PROJECTIONS[projection]
  return WORLD_RINGS[region].flatMap((flat) => {
    const ring = clipLatitudes(pairs(flat), latitudes)
    return ring.length < 3 ? [] : [densify(ring).map(([lon, lat]) => project(lon, lat))]
  })
}

/** Its area on the map. Only the ratio between two areas of the same map means something. */
export function mapArea(region: WorldRegion, projection: ProjectionId): number {
  return projectRegion(region, projection).reduce((sum, ring) => sum + flatArea(ring), 0)
}

/** How many times `a` is larger than `b`: on the globe, and on a map. */
export function compareAreas(a: WorldRegion, b: WorldRegion, projection: ProjectionId) {
  return {
    // Equal Earth keeps every area in proportion, so it measures the globe.
    globe: mapArea(a, 'equal-earth') / mapArea(b, 'equal-earth'),
    map: mapArea(a, projection) / mapArea(b, projection),
  }
}
