import { experienceDe, type Experience } from '@/lib/probabilites/experience'

/** The experiments a course block can start from (#467). The Explorer offers more (ADR 0053). */
export const PROBABILITY_EXPERIMENT_IDS = ['coin', 'die', 'urn'] as const

export type ProbabilityExperiment = (typeof PROBABILITY_EXPERIMENT_IDS)[number]

type Preset = { label: string; description: string; experience: Experience }

export const PROBABILITY_EXPERIMENTS: Record<ProbabilityExperiment, Preset> = {
  coin: {
    label: 'Pièce équilibrée',
    description: 'Pile et face ont autant de chances de sortir.',
    experience: experienceDe({ kind: 'piece', poids: [1, 1] }),
  },
  die: {
    label: 'Dé à six faces',
    description: 'Les six faces du dé ont autant de chances de sortir.',
    experience: experienceDe({ kind: 'de', poids: [1, 1, 1, 1, 1, 1] }),
  },
  urn: {
    label: 'Urne avec remise',
    description:
      'L’urne contient 3 boules rouges et 2 bleues. Chaque boule tirée est remise dans l’urne.',
    experience: experienceDe({ kind: 'urne', poids: [3, 2] }),
  },
}
