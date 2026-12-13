import Link from 'next/link'

import { Icon } from './icon'

export type Tint = 'bip-rose' | 'bip-sky' | 'bip-mint' | 'bip-sun' | 'bip-apricot' | 'bip-lemon'

const TINTS: Tint[] = ['bip-rose', 'bip-sky', 'bip-mint', 'bip-sun', 'bip-apricot', 'bip-lemon']

/** The tint of the n-th row of a list, so neighbours never share one. */
export function tintAt(index: number): Tint {
  return TINTS[index % TINTS.length]
}

/** The square tinted icon at the head of a row. */
export function Stamp({ icon, tint = 'bip-rose' }: { icon: string; tint?: Tint }) {
  return (
    <span
      aria-hidden="true"
      className={`${tint} grid size-10 shrink-0 place-items-center rounded-md border-2 border-on-tint`}
    >
      <Icon name={icon} size={20} />
    </span>
  )
}

/** One line of a list: stamp, title, detail, chevron. The list draws the separators. */
export function RowLink({
  href,
  icon,
  tint,
  title,
  detail,
  trailing,
}: {
  href: string
  icon: string
  tint?: Tint
  title: React.ReactNode
  detail?: React.ReactNode
  trailing?: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-16 items-center gap-4 rounded-sm py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <Stamp icon={icon} tint={tint} />
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-extrabold leading-tight tracking-tight text-ink group-hover:underline">
          {title}
        </span>
        {detail && <span className="mt-0.5 block text-sm text-ink-muted">{detail}</span>}
      </span>
      {trailing}
      <Icon name="caret-right" weight="bold" size={18} className="shrink-0 text-ink" />
    </Link>
  )
}
