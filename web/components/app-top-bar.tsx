'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { BipLogo } from '@/components/ui/bip'
import { Icon } from '@/components/ui/icon'
import { activeSectionKey, type AppSection } from '@/lib/app-sections'

type AppTopBarProps = {
  /** The sections to list, in order: APP_SECTIONS for students, PROF_SECTIONS for teachers. */
  sections: AppSection[]
  /** Accessible name of the navigation landmark. */
  label?: string
  homeHref?: string
  homeLabel?: string
  /** The name of the space, shown next to the wordmark (the teacher space names itself, #488). */
  espace?: string
  /** The account actions, at the end of the bar. */
  actions: React.ReactNode
}

/**
 * The bar every signed-in space shares: the wordmark, the section tabs (≥ sm only; below that
 * BottomNav carries the same sections) and the account actions. Hidden while a chapter is in
 * interactive mode, which takes the whole screen (#245), and on a page marked `data-plein-ecran`.
 */
export function AppTopBar({
  sections,
  label = 'Navigation principale',
  homeHref = '/',
  homeLabel = 'brio — accueil',
  espace,
  actions,
}: AppTopBarProps) {
  return (
    <header className="border-b border-line bg-surface-page [body:has([data-chapitre-mode=interactif])_&]:hidden [body:has([data-plein-ecran])_&]:hidden">
      <div className="bip-width flex flex-wrap items-center gap-x-3 gap-y-2 py-3 [--bip-width:76rem]">
        <BipLogo href={homeHref} label={homeLabel} />
        {espace && <span className="bip-espace font-display text-xs font-black">{espace}</span>}
        {sections.length > 0 && <SectionTabs sections={sections} label={label} />}
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </div>
    </header>
  )
}

function SectionTabs({ sections, label }: { sections: AppSection[]; label: string }) {
  const path = usePathname() ?? '/'
  const active = activeSectionKey(sections, path)

  return (
    <nav aria-label={label} className="bip-tabs hidden sm:flex sm:flex-wrap sm:gap-1">
      {sections.map((section) => {
        const current = section.key === active
        return (
          <Link
            className="bip-tab"
            key={section.key}
            href={section.href}
            aria-current={current ? 'page' : undefined}
          >
            <Icon name={section.icon} size={18} />
            {section.label}
          </Link>
        )
      })}
    </nav>
  )
}
