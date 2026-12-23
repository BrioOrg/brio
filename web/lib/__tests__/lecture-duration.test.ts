import { describe, expect, it } from 'vitest'
import { formatLectureDuration } from '../lecture-duration'

describe('formatLectureDuration', () => {
  it.each([
    [0, '0 min'],
    [1, '5 min'],
    [37, '35 min'],
    [38, '40 min'],
    [58, '1 h'],
    [60, '1 h'],
    [63, '1 h 5 min'],
    [92, '1 h 30 min'],
    [120, '2 h'],
    [128, '2 h 10 min'],
  ] as const)('formats %s minutes as %s', (minutes, expected) => {
    expect(formatLectureDuration(minutes)).toBe(expected)
  })
})
