import { PARALLELS, type Point } from './projections'

// The landmarks a 6e student names on a world map (programme of 2026), and the questions of the
// world map tool (ADR 0069). Pure: `rng` is given.

export type Landmark = {
  id: string
  kind: 'line' | 'continent' | 'ocean'
  label: string
  /** Where its mark stands: on land for a continent, at sea for an ocean. */
  at: Point
}

export const LANDMARKS: readonly Landmark[] = [
  ...PARALLELS.map((p): Landmark => ({ ...p, kind: 'line', at: [-150, p.lat] })),
  { id: 'greenwich', kind: 'line', label: 'Méridien de Greenwich', at: [0, -30] },
  { id: 'afrique', kind: 'continent', label: 'Afrique', at: [20, 8] },
  { id: 'amerique', kind: 'continent', label: 'Amérique', at: [-100, 42] },
  { id: 'antarctique', kind: 'continent', label: 'Antarctique', at: [90, -78] },
  { id: 'asie', kind: 'continent', label: 'Asie', at: [95, 45] },
  { id: 'europe', kind: 'continent', label: 'Europe', at: [22, 51] },
  { id: 'oceanie', kind: 'continent', label: 'Océanie', at: [134, -25] },
  { id: 'arctique', kind: 'ocean', label: 'Océan Arctique', at: [0, 83] },
  { id: 'atlantique', kind: 'ocean', label: 'Océan Atlantique', at: [-38, 27] },
  { id: 'austral', kind: 'ocean', label: 'Océan Austral', at: [-120, -62] },
  { id: 'indien', kind: 'ocean', label: 'Océan Indien', at: [78, -20] },
  { id: 'pacifique', kind: 'ocean', label: 'Océan Pacifique', at: [-145, 8] },
]

export type LandmarkQuestion = { landmark: Landmark; choices: Landmark[] }

/** A landmark to name, among four of the same kind, listed in alphabetical order. */
export function landmarkQuestion(rng: () => number, previous?: string): LandmarkQuestion {
  const pool = LANDMARKS.filter((l) => l.id !== previous)
  const landmark = pool[Math.floor(rng() * pool.length)]
  const others = LANDMARKS.filter((l) => l.kind === landmark.kind && l !== landmark)
  while (others.length > 3) others.splice(Math.floor(rng() * others.length), 1)
  const choices = [landmark, ...others].sort((a, b) => a.label.localeCompare(b.label, 'fr'))
  return { landmark, choices }
}
