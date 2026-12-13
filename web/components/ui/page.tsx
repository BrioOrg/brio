/** The column every page of a space sits in, under the top bar. */
export function PageMain({
  children,
  narrow = false,
  className = '',
}: {
  children: React.ReactNode
  /** A reading or form column rather than the full width. */
  narrow?: boolean
  className?: string
}) {
  return (
    <main className="bip-width py-6 sm:py-8">
      <div className={`flex flex-col gap-6 ${narrow ? 'mx-auto max-w-2xl' : ''} ${className}`}>
        {children}
      </div>
    </main>
  )
}

/** A page's title, with its one-line context and its main action. */
export function PageTitle({
  title,
  detail,
  action,
}: {
  title: React.ReactNode
  detail?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="bip-display text-ink">{title}</h1>
        {detail && <p className="mt-2 text-sm text-ink-muted">{detail}</p>}
      </div>
      {action}
    </header>
  )
}

/** The heading of a block inside a page. */
export const BLOCK_TITLE = 'bip-heading mb-3 text-ink'

/** Pill tabs: links or toggle buttons; the current one is printed on yellow. */
export const PILL_TAB =
  'inline-flex min-h-10 items-center rounded-pill border-2 border-line px-4 text-sm font-extrabold text-ink hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-[current=page]:border-on-tint aria-[current=page]:bg-sun aria-[current=page]:text-on-tint aria-pressed:border-on-tint aria-pressed:bg-sun aria-pressed:text-on-tint'
