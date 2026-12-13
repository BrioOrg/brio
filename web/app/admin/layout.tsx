import { cookies } from 'next/headers'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'

import { CompteInfoSchema } from '@brio/api-client'
import { AppTopBar } from '@/components/app-top-bar'
import { LogoutButton } from '@/components/logout-button'
import { RoleBadge } from '@/components/role-badge'
import { ShellProvider } from '@/components/shell-context'
import { Icon } from '@/components/ui/icon'
import { apiBaseUrl } from '@/lib/api-base-url'

/**
 * Role gate for the Brio administration space (suivi #338). As in the teacher layout, the
 * middleware only proves a session cookie is present — the role lives behind it — so we ask the
 * backend who the caller is and let only `admin_brio` through. This mirrors the backend gate on
 * `/api/admin/**`; it exists so other roles see a redirect, not a broken page.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies()
  const res = await fetch(`${apiBaseUrl()}/api/moi`, {
    headers: { cookie: cookieStore.toString() },
    cache: 'no-store',
  })

  if (!res.ok) redirect('/connexion?from=/admin/communaute')

  const moi = CompteInfoSchema.parse(await res.json())
  if (moi.role !== 'admin_brio') redirect('/')

  return (
    <ShellProvider>
      <div className="bip-shell min-h-screen bg-surface-page">
        <AppTopBar
          sections={[]}
          homeHref="/admin/communaute"
          homeLabel="brio — administration"
          actions={
            <>
              <RoleBadge role={moi.role} />
              <Link
                href="/"
                className="flex items-center gap-2 rounded-pill px-2 py-1.5 text-sm font-extrabold text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page"
              >
                <Icon name="compass" size={20} />
                <span className="sr-only sm:not-sr-only">Voir le catalogue</span>
              </Link>
              <LogoutButton />
            </>
          }
        />
        {children}
      </div>
    </ShellProvider>
  )
}
