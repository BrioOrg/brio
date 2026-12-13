import 'katex/dist/katex.min.css'

import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { CompteInfoSchema } from '@brio/api-client'
import { AppTopBar } from '@/components/app-top-bar'
import { BottomNav } from '@/components/bottom-nav'
import { LogoutButton } from '@/components/logout-button'
import { MenuBurger } from '@/components/menu-burger'
import { RoleBadge } from '@/components/role-badge'
import { ShellProvider } from '@/components/shell-context'
import { Icon } from '@/components/ui/icon'
import { apiBaseUrl } from '@/lib/api-base-url'
import { PROF_SECTIONS } from '@/lib/app-sections'

const NAV_LABEL = "Navigation de l'espace enseignant"

/**
 * Role gate for the teacher space. The middleware only checks that a session cookie
 * is present — JSESSIONID is opaque, so the role can't be read there. Here we ask the
 * backend who the caller is and let only ENSEIGNANT accounts through. This mirrors the
 * backend gate on /api/prof/** ; it exists so non-teachers see a redirect, not a broken page.
 *
 * The top bar carries the account's role (#285, from the /api/moi answer just above), the
 * way back to the student catalogue and the logout button for every teacher page. The
 * session was just verified above, so the badge and the button are rendered without asking
 * again.
 *
 * The teacher sections are navigated like the student ones (#286): tabs in the top bar on desktop
 * (≥ sm), the fixed bottom bar on mobile, with space reserved so page content clears it. The
 * teacher space follows the account's chosen theme (#284/#313) — no theme is forced here; only the
 * course editor stays light on purpose (a white document to write on).
 */
export default async function ProfLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies()
  const res = await fetch(`${apiBaseUrl()}/api/moi`, {
    headers: { cookie: cookieStore.toString() },
    cache: 'no-store',
  })

  // No live session (expired or absent): send to login, keeping the return path.
  if (!res.ok) redirect('/connexion?from=/prof')

  const moi = CompteInfoSchema.parse(await res.json())
  // Authenticated but not a teacher: the teacher space is not theirs.
  if (moi.role !== 'enseignant') redirect('/')

  return (
    <ShellProvider>
      <div className="bip-shell min-h-screen">
        <AppTopBar
          sections={PROF_SECTIONS}
          label={NAV_LABEL}
          homeHref="/prof"
          homeLabel="brio — espace enseignant"
          actions={
            <>
              <RoleBadge role={moi.role} />
              <Link
                href="/"
                className="flex items-center gap-2 rounded-pill px-2 py-1.5 text-sm font-extrabold text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page"
              >
                <Icon name="compass" size={20} />
                {/* Narrow screens keep the icon only; the label stays for screen readers. */}
                <span className="sr-only">Voir le catalogue</span>
              </Link>
              <LogoutButton labelFrom="never" />
              <MenuBurger />
            </>
          }
        />
        <div className="min-w-0 pb-20 sm:pb-8">{children}</div>
        <BottomNav sections={PROF_SECTIONS} label={NAV_LABEL} />
      </div>
    </ShellProvider>
  )
}
