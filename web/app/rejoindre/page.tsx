import { AuthCard } from '@/components/auth-card'
import type { Metadata } from 'next'
import { RejoindreForm } from '@/components/rejoindre-form'

export const metadata: Metadata = {
  title: 'Rejoindre ma classe — brio',
}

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
