import { AuthCard } from '@/components/auth-card'
import type { Metadata } from 'next'
import { ConfirmButton } from './ConfirmButton'

export const metadata: Metadata = {
  title: 'Confirmation parentale — brio',
}

export default async function ConsentementPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params

  return (
    <AuthCard
      title="Autorisation parentale"
      footer={
        <p className="text-xs">
          Ce lien est à usage unique et expire dans 7 jours. En cas de question, contactez
          l&apos;établissement de votre enfant.
        </p>
      }
    >
      <p className="text-sm text-ink-muted">
        Votre enfant a créé un compte sur <strong className="font-extrabold text-ink">brio</strong>,
        une plateforme éducative destinée aux élèves de collège et de lycée.
      </p>

      <div className="mt-4 rounded-md bg-surface-raised px-4 py-4">
        <p className="text-sm font-extrabold text-ink">Ce que vous autorisez :</p>
        <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-ink-muted">
          <li>La création d&apos;un compte élève pseudonymisé.</li>
          <li>L&apos;accès aux cours et exercices de la plateforme.</li>
          <li>
            Aucun nom ni prénom de votre enfant n&apos;est stocké — son identité reste dans sa
            classe uniquement.
          </li>
        </ul>
      </div>

      <p className="mt-4 text-sm text-ink-muted">
        Vous recevrez un lien pour retirer votre autorisation à tout moment si vous changez
        d&apos;avis.
      </p>

      <div className="mt-6">
        <ConfirmButton token={token} />
      </div>
    </AuthCard>
  )
}
