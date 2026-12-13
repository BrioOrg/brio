import Link from 'next/link'

import { Icon } from '@/components/ui/icon'
import { PageTitle } from '@/components/ui/page'

/** The head of a teacher page: the way back, the title, its context and its main action. */
export function ProfHead({
  title,
  detail,
  action,
  back,
}: {
  title: React.ReactNode
  detail?: React.ReactNode
  action?: React.ReactNode
  back?: { href: string; label: string; ariaLabel?: string }
}) {
  return (
    <div className="bip-width flex flex-col gap-3 pt-6 sm:pt-8">
      {back && (
        <Link
          href={back.href}
          aria-label={back.ariaLabel}
          className="inline-flex min-h-8 items-center gap-1.5 self-start rounded-sm text-sm font-extrabold text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Icon name="arrow-right" size={16} className="rotate-180" aria-hidden="true" />
          {back.label}
        </Link>
      )}
      <PageTitle title={title} detail={detail} action={action} />
    </div>
  )
}
