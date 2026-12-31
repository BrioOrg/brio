import { describe, expect, it } from 'vitest'

import { PROJECTION_IDS, PROJECTIONS } from '../projections'
import { compareAreas, projectRegion, WORLD_REGION_IDS } from '../world-shapes'

describe('projections', () => {
  it.each(PROJECTION_IDS)('%s puts the north up and the east on the right', (id) => {
    const { project } = PROJECTIONS[id]
    expect(project(0, 60)[1]).toBeGreaterThan(project(0, 10)[1])
    expect(project(30, 40)[0]).toBeGreaterThan(project(0, 40)[0])
  })

  it('stretches the poles with Mercator: Greenland looks as big as Africa', () => {
    const { globe, map } = compareAreas('afrique', 'groenland', 'mercator')
    // 30.4 against 2.17 million km².
    expect(globe).toBeGreaterThan(13)
    expect(globe).toBeLessThan(15)
    expect(map).toBeLessThan(1.5)
  })

  it('keeps the areas with Peters and Equal Earth', () => {
    for (const id of ['peters', 'equal-earth'] as const) {
      const { globe, map } = compareAreas('afrique', 'europe', id)
      expect(map / globe).toBeCloseTo(1, 1)
    }
  })

  it('draws every region, without an infinite point', () => {
    for (const projection of PROJECTION_IDS) {
      for (const region of WORLD_REGION_IDS) {
        const points = projectRegion(region, projection).flat(2)
        expect(points.every(Number.isFinite)).toBe(true)
        // Lambert only draws the northern hemisphere, and Mercator stops before the poles.
        const hidden =
          region === 'antarctique' || (projection === 'lambert' && region === 'oceanie')
        if (!hidden) expect(points.length).toBeGreaterThan(0)
      }
    }
  })
})
