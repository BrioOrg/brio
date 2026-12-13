import { BipArt, type BipCharacter } from '@/components/ui/bip'

/**
 * The frame of the pages outside the app shell (sign-in, sign-up, consent): the wordmark and a
 * character on yellow, beside the form on wide screens and above it on a phone.
 */
export function AuthCard({
  character = 'book',
  title,
  children,
  footer,
}: {
  character?: BipCharacter
  title: React.ReactNode
  children: React.ReactNode
  /** Links below the card (another way in). */
  footer?: React.ReactNode
}) {
  return (
    <main className="bip-shell flex min-h-screen items-center justify-center bg-surface-page px-4 py-8 sm:py-12">
      <div className="w-full max-w-3xl">
        <div className="overflow-hidden rounded-xl border-2 border-ink sm:grid sm:grid-cols-[2fr_3fr]">
          <div className="bip-sun flex items-center justify-between gap-4 border-b-2 border-on-tint px-6 py-3 sm:flex-col sm:justify-center sm:border-b-0 sm:border-r-2 sm:p-8">
            <span className="bip-logo" aria-hidden="true">
              brio<span>.</span>
            </span>
            <BipArt name={character} className="w-24 sm:w-44" />
          </div>
          <div className="px-5 py-6 sm:p-9">
            <h1 className="bip-title text-ink">{title}</h1>
            <div className="mt-4">{children}</div>
          </div>
        </div>
        {footer && (
          <div className="mt-5 flex flex-col items-center gap-2 text-center text-sm text-ink-muted">
            {footer}
          </div>
        )}
      </div>
    </main>
  )
}

/** A text link of these pages. */
export const AUTH_LINK =
  'rounded-sm font-extrabold text-ink underline decoration-2 underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
