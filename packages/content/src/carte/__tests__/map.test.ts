import { describe, expect, it } from 'vitest'

import { MAP_BASE_IDS, MAP_BASES } from '../bases'
import { checkMap, mapFrame, mapPosition, MAP_WIDTH } from '../map'

const valid = { base: 'grece', alt: 'La Grèce', places: [{ name: 'Athènes', at: [23.7, 38] }] }

describe('map block', () => {
  it.each(MAP_BASE_IDS)('puts a click on « %s » back where it was drawn', (id) => {
    const [west, south, east, north] = MAP_BASES[id].frame
    const at: [number, number] = [west + (east - west) * 0.3, south + (north - south) * 0.6]
    const [x, y] = mapFrame(id).place(at)
    expect(x).toBeGreaterThan(0)
    expect(x).toBeLessThan(MAP_WIDTH)
    const [lon, lat] = mapPosition(id, [x, y])
    expect(lon).toBeCloseTo(at[0], 1)
    expect(lat).toBeCloseTo(at[1], 1)
  })

  it('accepts a map that holds, and the bare world with its parallels', () => {
    expect(checkMap(valid)).toEqual([])
    expect(checkMap({ base: 'monde', alt: 'Le monde', parallels: true })).toEqual([])
  })

  it.each([
    ['an unknown base', { base: 'constructor' }, 'base'],
    ['a map without a description', { alt: '' }, 'alt'],
    ['a place outside', { places: [{ name: 'Lima', at: [-77, -12] }] }, 'places[0].at'],
    ['a place without a name', { places: [{ name: '', at: [23, 38] }] }, 'places[0].name'],
    ['an empty map', { places: [] }, 'places'],
    ['parallels on a regional map', { parallels: true }, 'parallels'],
    [
      'an area of two points',
      {
        areas: [
          {
            name: 'Attique',
            ring: [
              [23, 38],
              [24, 38],
            ],
            tone: 1,
          },
        ],
      },
      'areas[0].ring',
    ],
    [
      'two areas with one mark',
      {
        areas: ['A', 'A'].map((mark) => ({
          name: 'x',
          mark,
          tone: 1,
          ring: [
            [23, 38],
            [24, 38],
            [24, 39],
          ],
        })),
      },
      'areas',
    ],
  ])('refuses %s', (_, patch, path) => {
    expect(checkMap({ ...valid, ...patch }).map((i) => i.path)).toContain(path)
  })
})
