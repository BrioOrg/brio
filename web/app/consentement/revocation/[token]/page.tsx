import { AuthCard } from '@/components/auth-card'
import type { Metadata } from 'next'
import { RevokeButton } from './RevokeButton'

export const metadata: Metadata = {
  title: "Retrait d'autorisation — brio",
}

export default async function RevocationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params

  return (
    <AuthCard
      character="calc"
      title="Retrait de l’autorisation"
      footer={
        <p className="text-xs">
          En cas de question, contactez l&apos;établissement de votre enfant.
        </p>
      }
    >
      <p className="text-sm text-ink-muted">
        En confirmant ci-dessous, vous retirez votre autorisation parentale pour le compte brio de
        votre enfant. Son compte sera suspendu immédiatement.
      </p>

      <div className="mt-4 rounded-md bg-surface-result-incorrect px-4 py-4">
        <p className="text-sm text-ink">
          Le retrait de l&apos;autorisation ne supprime pas le compte ni le travail de votre enfant.
          Contactez l&apos;établissement pour réactiver le compte si vous le souhaitez.
        </p>
      </div>

      <div className="mt-6">
        <RevokeButton token={token} />
      </div>
    </AuthCard>
  )
}
