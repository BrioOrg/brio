import type { ReactNode } from 'react'

import { AppTopBar } from '@/components/app-top-bar'
import { BottomNav } from '@/components/bottom-nav'
import { LogoutButton } from '@/components/logout-button'
import { MenuBurger } from '@/components/menu-burger'
import { RoleBadge } from '@/components/role-badge'
import { ShellProvider } from '@/components/shell-context'
import { PROF_SECTIONS } from '@/lib/app-sections'

const NAV_LABEL = "Navigation de l'espace enseignant"

/**
 * The teacher's shell, wherever they are (#488): in their own space (/prof) and in the Bibliothèque
 * and the pages it leads to, which they share with students. A teacher is never handed the student
 * navigation, whose Accueil would only send them back to the Bibliothèque.
 *
 * The shell marks itself `data-espace="enseignant"`, so its bars take the teacher's printed tint
 * (bip.css), and the top bar names the space next to the wordmark. The pages inside keep the colours
 * students see.
 *
 * The role badge shows the account's role as the backend returned it (#285); the caller passes it
 * from the /api/moi answer it already holds.
 */
export function ProfShell({ role, children }: { role: string; children: ReactNode }) {
  return (
    <ShellProvider>
      <div className="bip-shell min-h-screen" data-espace="enseignant">
        <AppTopBar
          sections={PROF_SECTIONS}
          label={NAV_LABEL}
          homeHref="/prof"
          homeLabel="brio — espace enseignant"
          espace="Espace enseignant"
          actions={
            <>
              <RoleBadge role={role} />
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
