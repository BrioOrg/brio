'use client'

import type { ReactNode } from 'react'

import { Icon } from './icon'

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'muted'

type OptionRowProps = {
  label: ReactNode
  marker: string
  state?: OptionState
  onClick?: () => void
}

const ROW: Record<OptionState, string> = {
  idle: 'border-ink bg-surface-page shadow-pop hover:bg-accent-soft cursor-pointer',
  selected: 'border-ink bg-accent-soft shadow-pop cursor-pointer',
  correct: 'border-success bg-surface-result-correct [box-shadow:0_3px_0_var(--color-success)]',
  wrong:
    'border-feedback-incorrect bg-surface-result-incorrect [box-shadow:0_3px_0_var(--color-feedback-incorrect-edge)]',
  muted: 'border-line bg-surface-page opacity-60',
}

const HEX: Record<OptionState, string> = {
  idle: 'border-2 border-line text-ink-muted',
  selected: 'bg-accent text-surface-page',
  correct: 'bg-success text-surface-page',
  wrong: 'bg-feedback-incorrect text-surface-page',
  muted: 'border-2 border-line text-ink-muted',
}

function TrailingIcon({ state }: { state: OptionState }) {
  if (state === 'correct')
    return <Icon name="check" weight="bold" size={18} className="text-success shrink-0" />
  if (state === 'wrong')
    return <Icon name="x" weight="bold" size={18} className="text-feedback-incorrect shrink-0" />
  if (state === 'selected') return <Icon name="check" size={18} className="text-accent shrink-0" />
  return null
}

export function OptionRow({ label, marker, state = 'idle', onClick }: OptionRowProps) {
  const interactive = state === 'idle' || state === 'selected'

  return (
    <button
      type="button"
      onClick={interactive ? onClick : undefined}
      disabled={!interactive}
      data-option-state={state}
      aria-pressed={state === 'selected' ? true : undefined}
      className={[
        'flex w-full items-center gap-3 rounded-lg border-2 p-3.5 text-left font-prose text-base text-ink transition-[transform,box-shadow,border-color,background-color] duration-[var(--duration-base)] ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page disabled:cursor-default',
        ROW[state],
      ].join(' ')}
    >
      {/* Round marker */}
      <span
        data-pastille
        className={[
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-prose text-sm font-extrabold',
          HEX[state],
        ].join(' ')}
        aria-hidden="true"
      >
        {marker}
      </span>

      <span className="flex-1 font-semibold">
        <span className="sr-only">Option {marker}: </span>
        {label}
        {state !== 'idle' && <span className="sr-only">, {state}</span>}
      </span>

      <TrailingIcon state={state} />
    </button>
  )
}
