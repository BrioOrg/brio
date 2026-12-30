import { describe, expect, it } from 'vitest'

import { LANDMARKS, landmarkQuestion } from '../quiz'

const cycle = (values: number[]) => {
  let i = 0
  return () => values[i++ % values.length]
}

describe('world map questions', () => {
  it('offers four different landmarks of one kind, the answer among them', () => {
    for (let i = 0; i < 200; i++) {
      const { landmark, choices } = landmarkQuestion(cycle([(i * 0.37) % 1, (i * 0.61) % 1]))
      expect(new Set(choices.map((c) => c.id)).size).toBe(4)
      expect(choices).toContain(landmark)
      expect(choices.every((c) => c.kind === landmark.kind)).toBe(true)
    }
  })

  it('never asks the same landmark twice in a row', () => {
    for (const { id } of LANDMARKS) {
      for (const x of [0, 0.3, 0.7, 0.99]) {
        expect(landmarkQuestion(() => x, id).landmark.id).not.toBe(id)
      }
    }
  })
})
