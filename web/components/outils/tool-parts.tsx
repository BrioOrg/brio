'use client'

import { useId } from 'react'

/**
 * Parts shared by the tools of French (ADR 0066) and history-geography (ADR 0069). Each tool has two presentations: the playful Bip
 * cards of the Bibliothèque, and one sober panel in a course, where nothing moves.
 */
export type Presentation = 'explorer' | 'course'

/** French spacing: « », and the marks « : ; ? ! », never end up alone on a line. */
export const typo = (text: string) =>
  text.replace(/« /g, '«\u00a0').replace(/ ([»:;?!])/g, '\u00a0$1')

/** One part of a tool: a card in the Bibliothèque, a plain block inside the panel of a course. */
export function ToolSection({
  title,
  lead,
  presentation,
  className = '',
  children,
}: {
  title: string
  lead?: string
  presentation: Presentation
  className?: string
  children: React.ReactNode
}) {
  const id = useId()
  const course = presentation === 'course'
  // In a course, the h2 is the section the tool stands in.
  const Heading = course ? 'h3' : 'h2'
  return (
    <section
      aria-labelledby={id}
      className={`grid min-w-0 grid-cols-1 content-start gap-4 ${course ? '' : 'bip-card bg-surface-panel p-4 sm:p-5'} ${className}`}
    >
      <div>
        <Heading id={id} className="font-display text-lg font-black text-ink">
          {title}
        </Heading>
        {lead && <p className="text-sm text-ink-muted">{lead}</p>}
      </div>
      {children}
    </section>
  )
}

export const PILL =
  'min-h-11 min-w-11 cursor-pointer rounded-pill border-2 px-3 font-extrabold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:border-line disabled:bg-transparent disabled:text-ink-muted'
export const PILL_OFF = 'border-line bg-surface-page text-ink hover:border-ink'
export const PILL_ON = 'border-ink bg-ink text-surface-page'

/** A choice among a few, as pills: one is pressed. */
export function PillChoice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly { value: T; label: React.ReactNode; disabled?: boolean }[]
  value: T | null
  onChange: (value: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={`${PILL} ${o.value === value ? PILL_ON : PILL_OFF}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
