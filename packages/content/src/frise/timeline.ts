// The course block `timeline` (ADR 0068): periods and events on an axis drawn to scale.
// Rules shared by check-content and the teacher editor, with French messages for the author.

import type { Tone } from '../tone'
import { formatYear, isYear, linear } from './dates'

export type TimelinePeriod = { name: string; from: number; to: number; tone: Tone }
/** `about` marks a date historians only know roughly; `mark` replaces the number on the axis. */
export type TimelineEvent = { name: string; year: number; about?: boolean; mark?: string }

export type TimelineSpec = {
  title?: string
  from: number
  to: number
  /** Years between two graduations. */
  step: number
  periods?: readonly TimelinePeriod[]
  events?: readonly TimelineEvent[]
  caption?: string
}

/** Where a year stands on the axis, from 0 to 1. */
export function yearPosition(spec: { from: number; to: number }, year: number): number {
  return (linear(year) - linear(spec.from)) / (linear(spec.to) - linear(spec.from))
}

/** The graduated years: the round ones, « 1 » standing for the birth of Jesus Christ. */
export function timelineTicks({ from, to, step }: TimelineSpec): number[] {
  const years: number[] = []
  for (let y = Math.ceil(from / step) * step; y <= to; y += step) years.push(y === 0 ? 1 : y)
  return years
}

export const eventMark = (event: { mark?: string }, rank: number) => event.mark ?? String(rank + 1)
export const eventDate = (e: { year: number; about?: boolean }) =>
  e.about ? `vers ${formatYear(e.year)}` : formatYear(e.year)

export type TimelineIssue = { path: string; message: string }

export function checkTimeline(block: Record<string, unknown>): TimelineIssue[] {
  const issues: TimelineIssue[] = []
  const { from, to, step } = block
  if (!isYear(from) || !isYear(to) || from >= to) {
    return [{ path: 'from', message: 'La frise commence avant de finir ; l’année 0 n’existe pas.' }]
  }
  if (typeof step !== 'number' || !Number.isInteger(step) || step < 1) {
    issues.push({ path: 'step', message: 'Choisis l’écart entre deux graduations.' })
  } else if ((to - from) / step > 12) {
    issues.push({ path: 'step', message: 'Trop de graduations : 12 au plus, pour rester lisible.' })
  }
  const list = (key: string) =>
    (Array.isArray(block[key]) ? block[key] : []) as Record<string, unknown>[]
  const named = (item: Record<string, unknown>, path: string) => {
    if (typeof item.name !== 'string' || item.name.trim() === '') {
      issues.push({ path: `${path}.name`, message: 'Donne un nom à cet élément.' })
    }
  }
  const inside = (y: unknown): y is number => isYear(y) && y >= from && y <= to

  const periods = list('periods')
  periods.forEach((p, i) => {
    named(p, `periods[${i}]`)
    if (!inside(p.from) || !inside(p.to) || p.from >= p.to) {
      issues.push({ path: `periods[${i}].from`, message: 'Cette période sort de la frise.' })
    } else if (i > 0 && isYear(periods[i - 1].to) && p.from < (periods[i - 1].to as number)) {
      issues.push({ path: `periods[${i}].from`, message: 'Les périodes se suivent dans l’ordre.' })
    }
  })
  const events = list('events')
  events.forEach((e, i) => {
    named(e, `events[${i}]`)
    if (!inside(e.year)) {
      issues.push({ path: `events[${i}].year`, message: 'Cette date sort de la frise.' })
    }
  })
  if (periods.length + events.length === 0) {
    issues.push({ path: 'events', message: 'Ajoute une période ou un évènement.' })
  }
  return issues
}
