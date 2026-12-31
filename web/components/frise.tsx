import {
  eventDate,
  eventMark,
  formatYear,
  timelineTicks,
  yearPosition,
  type TimelineSpec,
  type Tone,
} from '@brio/content'

import { RichTextRenderer } from '@/components/blocs/rich-text'
import { unbroken } from '@/lib/unbroken'

const PERIOD: Record<Tone, string> = {
  1: 'bg-tone-1-soft border-tone-1',
  2: 'bg-tone-2-soft border-tone-2',
  3: 'bg-tone-3-soft border-tone-3',
  4: 'bg-tone-4-soft border-tone-4',
}

/** A year on the axis, short: the « av. J.-C. » of every graduation would not fit on a phone. */
const graduation = (year: number) => (year < 0 ? `−${formatYear(-year)}` : formatYear(year))

/**
 * Raises the marks that would overlap: each one goes to the lowest row where it has room. The gap is
 * a share of the width that holds on a phone, where a mark is about 8 % wide.
 */
function rows(positions: number[]): number[] {
  const last: number[] = []
  const order = positions.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0])
  const out = positions.map(() => 0)
  for (const [p, i] of order) {
    let row = last.findIndex((x) => p - x >= 0.085)
    if (row === -1) row = last.length
    last[row] = p
    out[i] = row
  }
  return out
}

/**
 * A timeline (ADR 0068): the axis is drawn to scale and carries marks only; the names and dates are
 * lists under it, which stay readable at any width and are what a screen reader reads.
 */
export function Frise({ id, spec }: { id?: string; spec: TimelineSpec }) {
  const periods = spec.periods ?? []
  const events = (spec.events ?? []).map((e, i) => ({
    ...e,
    mark: eventMark(e, i),
    at: yearPosition(spec, e.year),
  }))
  const row = rows(events.map((e) => e.at))
  const levels = events.length ? Math.max(...row) + 1 : 0
  const years = timelineTicks(spec)
  const share = (n: number) => `${(n * 100).toFixed(2)}%`

  return (
    <figure
      id={id}
      className="my-1 rounded-xl border-2 border-line bg-surface-panel p-4 text-ink sm:p-5"
    >
      {spec.title && <p className="mb-3 font-display text-base font-extrabold">{spec.title}</p>}
      <div aria-hidden="true" className="mx-4">
        <div className="relative" style={{ height: `${levels * 1.75 + 0.5}rem` }}>
          {events.map((e, i) => (
            <span
              key={i}
              className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center"
              style={{ left: share(e.at) }}
            >
              <span className="flex size-6 items-center justify-center rounded-pill border-2 border-ink bg-surface-page font-display text-xs font-extrabold">
                {e.mark}
              </span>
              <span className="w-0.5 bg-ink" style={{ height: `${row[i] * 1.75 + 0.5}rem` }} />
            </span>
          ))}
        </div>
        <div className="relative h-8 border-2 border-ink bg-surface-raised">
          {periods.map((p, i) => {
            const from = yearPosition(spec, p.from)
            return (
              <span
                key={i}
                className={`absolute inset-y-0 border-x-2 ${PERIOD[p.tone]}`}
                style={{ left: share(from), width: share(yearPosition(spec, p.to) - from) }}
              />
            )
          })}
        </div>
        <div className="relative h-7">
          {years.map((y, i) => {
            // On a phone one graduation in two carries its year when there are many.
            const optional = years.length > 6 && i % 2 === 1
            return (
              <span
                key={y}
                className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
                style={{ left: share(yearPosition(spec, y)) }}
              >
                <span className="h-1.5 w-0.5 bg-ink" />
                <span
                  className={`whitespace-nowrap font-prose text-xs text-ink-muted ${optional ? 'max-sm:invisible' : ''}`}
                >
                  {graduation(y)}
                </span>
              </span>
            )
          })}
        </div>
      </div>
      {periods.length > 0 && (
        <ul
          aria-label="Périodes"
          className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-prose text-sm"
        >
          {periods.map((p, i) => (
            <li key={i} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={`h-4 w-5 shrink-0 rounded-xs border-2 ${PERIOD[p.tone]}`}
              />
              <span>
                <strong className="font-bold">{p.name}</strong>
                <span className="text-ink-muted">
                  {' '}
                  ({unbroken(formatYear(p.from))} à {unbroken(formatYear(p.to))})
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {events.length > 0 && (
        <ul aria-label="Évènements" className="mt-3 space-y-1.5 font-prose text-sm">
          {events.map((e, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-pill border-2 border-ink font-display text-xs font-extrabold">
                {e.mark}
              </span>
              <span className="pt-0.5">
                <strong className="font-bold">{unbroken(eventDate(e))}</strong> : {e.name}
              </span>
            </li>
          ))}
        </ul>
      )}
      {spec.caption && (
        <figcaption className="mt-3 font-prose text-sm text-ink-muted">
          <RichTextRenderer text={spec.caption} />
        </figcaption>
      )}
    </figure>
  )
}
