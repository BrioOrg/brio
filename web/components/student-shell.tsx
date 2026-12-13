'use client'
import Link from 'next/link'
import { usePathname, useParams } from 'next/navigation'
import { activeSectionKey, type AppSection } from '@/lib/app-sections'
import { SectionSidebar } from './section-sidebar'
import { BottomNav } from './bottom-nav'
import { Icon } from './ui/icon'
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
  const path = usePathname()
  const { niveau, matiere, slug } = useParams()
  const subject = Boolean(niveau && matiere && !slug)
  const bip = path === '/' || path === '/explorer' || subject
  const active = activeSectionKey(sections, path)
  return (
    <div className={bip ? 'bip bip-shell min-h-screen' : 'sm:flex'}>
      {bip ? (
        <header className="border-b border-line">
          <div className="bip-width flex flex-wrap items-center justify-between gap-2 py-3">
            <Link href="/" aria-label="brio — accueil" className="bip-logo">
              brio<span>.</span>
            </Link>
            <nav aria-label="Navigation principale" className="bip-tabs hidden sm:flex">
              {sections.map((s) => (
                <Link
                  className="bip-tab"
                  key={s.key}
                  href={s.href}
                  aria-current={s.key === active ? (subject ? 'location' : 'page') : undefined}
                >
                  <Icon name={s.icon} size={18} />
                  {s.label}
                </Link>
              ))}
            </nav>
            <HeaderActions compact />
          </div>
        </header>
      ) : (
        <SectionSidebar sections={sections} />
      )}
      <div className="min-w-0 flex-1 pb-16 sm:pb-0">{children}</div>
      <BottomNav sections={sections} upcoming={upcoming} />
    </div>
  )
}
