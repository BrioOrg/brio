'use client'

import type { AppSection } from '@/lib/app-sections'
import { AppTopBar } from './app-top-bar'
import { BottomNav } from './bottom-nav'
import { ShellContext } from './shell-context'
import { HeaderActions } from './site-header'

export function StudentShell({
  children,
  sections,
  upcoming,
}: {
  children: React.ReactNode
  sections: AppSection[]
  upcoming: React.ComponentProps<typeof BottomNav>['upcoming']
}) {
  return (
    <ShellContext.Provider value={true}>
      <div className="bip-shell min-h-screen">
        <AppTopBar sections={sections} actions={<HeaderActions compact />} />
        <div className="min-w-0 pb-20 sm:pb-8 [body:has([data-plein-ecran])_&]:pb-0">
          {children}
        </div>
        <BottomNav sections={sections} upcoming={upcoming} />
      </div>
    </ShellContext.Provider>
  )
}
