import { AuthCard, AUTH_LINK } from '@/components/auth-card'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Compte activé — brio',
}

export default function ConsentementSuccesPage() {
  return (
    <AuthCard
      title={'Compte activé\u00a0!'}
      footer={
        <p>
          Votre enfant peut maintenant se{' '}
          <Link href="/connexion" className={AUTH_LINK}>
            connecter
          </Link>
          .
        </p>
      }
    >
      <p className="text-sm text-ink-muted">
        Merci — votre autorisation a bien été enregistrée. Le compte de votre enfant est maintenant
        actif sur brio.
      </p>
      <p className="mt-3 text-sm text-ink-muted">
        Vous avez reçu un e-mail avec un lien pour retirer votre autorisation à tout moment si vous
        le souhaitez.
      </p>
    </AuthCard>
  )
}
