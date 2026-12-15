'use client'

import { useContext } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { XpBadge } from '@/components/xp-badge'
import { StreakBadge } from '@/components/streak-badge'
import { SessionActions } from '@/components/session-actions'
import { MenuBurger } from '@/components/menu-burger'
import { ShellContext } from '@/components/shell-context'
import { BipLogo } from '@/components/ui/bip'

export type Crumb = { label: string; href?: string }

/**
 * The head of a page: the breadcrumb trail, the app's primary « where am I » signal on desktop (on
 * narrow screens the intermediate crumbs collapse so only the current context shows).
 *
 * Under an app shell the top bar already carries the wordmark and the account actions, so only the
 * trail is rendered. Elsewhere (the public pages) this is the whole top bar: wordmark, trail,
 * account actions when a session exists, and the burger menu. The theme choice is not here: it
 * lives on the Paramètres page (#284).
 */
export function SiteHeader({ crumbs = [] }: { crumbs?: Crumb[] }) {
  const inShell = useContext(ShellContext)

  if (inShell) {
    // The primary navigation already names top-level sections. Only show a trail when it
    // provides a path back to a parent page.
    if (crumbs.length < 2) return null
    return (
      <div className="bip-width pt-4">
        <Trail crumbs={crumbs} />
      </div>
    )
  }

  return (
    <header className="border-b border-line bg-surface-page">
      <div className="bip-width flex items-center gap-3 py-3">
        <BipLogo href="/" label="brio — accueil" />
        {crumbs.length > 0 && <Trail crumbs={crumbs} />}
        <HeaderActions />
      </div>
    </header>
  )
}

function Trail({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Fil d'ariane" className="flex min-w-0 items-center gap-1.5">
      <ol className="flex min-w-0 items-center gap-1.5">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1
          // On mobile, hide all but the last crumb to keep the bar clean.
          return (
            <li
              key={`${c.label}-${i}`}
              className={['flex min-w-0 items-center gap-1.5', last ? '' : 'hidden sm:flex'].join(
                ' '
              )}
            >
              {c.href && !last ? (
                <Link
                  href={c.href}
                  className="truncate rounded-sm text-sm font-extrabold text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {c.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? 'page' : undefined}
                  className={['truncate text-sm', last ? 'text-ink-muted' : 'text-ink'].join(' ')}
                >
                  {c.label}
                </span>
              )}
              {!last && (
                <Icon
                  name="caret-right"
                  size={14}
                  className="hidden shrink-0 text-ink-muted sm:block"
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function HeaderActions({ compact = false }: { compact?: boolean }) {
  return (
    <div className="ml-auto flex shrink-0 items-center gap-3">
      <StreakBadge />
      <XpBadge />
      <SessionActions compact={compact} />
      <MenuBurger />
    </div>
  )
}
