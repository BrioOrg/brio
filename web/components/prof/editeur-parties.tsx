import { marqueChamp } from '@/components/prof/problemes-du-bloc'
import type { Bloc } from '@/lib/cours-editeur'

// Small parts shared by the map and timeline editors (ADR 0068).

export type EditeurProps = {
  bloc: Bloc
  onModifier: (patch: Record<string, unknown>) => void
  onFocusBloc?: () => void
}

export const CHAMP = `w-full min-w-0 rounded-md border border-line bg-surface-page px-2 py-1 font-prose text-sm text-ink focus:border-accent focus:outline-none ${marqueChamp}`
export const PANNEAU = 'flex flex-col gap-3 rounded-xl border-2 border-line bg-surface-panel p-4'
export const BOUTON =
  'min-h-9 rounded-md border border-line px-3 font-display text-sm font-bold text-ink hover:border-ink'

export const texte = (value: unknown) => (typeof value === 'string' ? value : '')
export const liste = <T,>(value: unknown) => (Array.isArray(value) ? value : []) as T[]

export function Champ({
  label,
  className = 'flex-1',
  children,
}: {
  label: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="font-display text-xs font-bold text-ink">{label}</span>
      {children}
    </label>
  )
}

export function Supprimer({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="size-9 shrink-0 self-end text-ink-muted hover:text-danger"
    >
      ✕
    </button>
  )
}

export const TEINTES = [
  { valeur: 1, label: 'Bleu' },
  { valeur: 2, label: 'Orange' },
  { valeur: 3, label: 'Rose' },
  { valeur: 4, label: 'Vert' },
] as const
