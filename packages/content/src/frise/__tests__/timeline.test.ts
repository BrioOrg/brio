import { describe, expect, it } from 'vitest'

import { checkTimeline, timelineTicks, yearPosition } from '../timeline'

const valid = { from: -1000, to: 500, step: 500, events: [{ name: 'Marathon', year: -490 }] }

describe('timeline block', () => {
  it('places the years to scale', () => {
    expect(yearPosition({ from: -100, to: 101 }, 1)).toBeCloseTo(0.5)
    expect(yearPosition({ from: 0 + 1000, to: 2000 }, 1500)).toBe(0.5)
  })

  it('graduates the round years, and writes 1 where 0 would stand', () => {
    expect(timelineTicks(valid)).toEqual([-1000, -500, 1, 500])
  })

  it('accepts a frieze that holds', () => {
    expect(checkTimeline(valid)).toEqual([])
  })

  it.each([
    ['a frieze that ends before it starts', { from: 500, to: -500 }, 'from'],
    ['the year 0', { from: 0 }, 'from'],
    ['too many graduations', { step: 10 }, 'step'],
    ['an event outside', { events: [{ name: 'Valmy', year: 1792 }] }, 'events[0].year'],
    ['an event without a name', { events: [{ name: ' ', year: -490 }] }, 'events[0].name'],
    ['nothing to show', { events: [] }, 'events'],
    [
      'periods that overlap',
      {
        periods: [
          { name: 'A', from: -900, to: -200, tone: 1 },
          { name: 'B', from: -300, to: 100, tone: 2 },
        ],
      },
      'periods[1].from',
    ],
  ])('refuses %s', (_, patch, path) => {
    expect(checkTimeline({ ...valid, ...patch }).map((i) => i.path)).toContain(path)
  })
})
