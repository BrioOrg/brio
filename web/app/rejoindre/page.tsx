import { AuthCard } from '@/components/auth-card'
import type { Metadata } from 'next'
import { RejoindreForm } from '@/components/rejoindre-form'

export const metadata: Metadata = {
  title: 'Rejoindre ma classe — brio',
}

// Never kept by the browser: the middleware must see every visit, the Back button's included, to
// send a student who has a password to choose back to it (ADR 0036 §5).
export const dynamic = 'force-dynamic'

export default function RejoindrePage() {
  return (
    <AuthCard character="calc" title="Rejoins ta classe">
      <p className="mb-5 text-sm text-ink-muted">
        Entre le code donné par ton prof, choisis ton prénom et un mot de passe.
      </p>

      <RejoindreForm />
    </AuthCard>
  )
}
