import { AuthCard, AUTH_LINK } from '@/components/auth-card'
import type { Metadata } from 'next'
import Link from 'next/link'
import { InscriptionForm } from '@/components/inscription-form'

export const metadata: Metadata = {
  title: 'Créer mon compte — brio',
}

// Never kept by the browser: the middleware must see every visit, the Back button's included, to
// send a student who has a password to choose back to it (ADR 0036 §5).
export const dynamic = 'force-dynamic'

export default function InscriptionPage() {
  return (
    <AuthCard
      title="Crée ton compte"
      footer={
        <>
          <p>
            Déjà un compte&nbsp;?{' '}
            <Link href="/connexion" className={AUTH_LINK}>
              Se connecter
            </Link>
          </p>
          <p>
            Vous êtes enseignant&nbsp;?{' '}
            <Link href="/inscription/enseignant" className={AUTH_LINK}>
              Créer un compte enseignant
            </Link>
          </p>
        </>
      }
    >
      <p className="mb-5 text-sm text-ink-muted">
        Un e-mail sera envoyé à ton parent pour valider ton inscription.
      </p>

      <InscriptionForm />
    </AuthCard>
  )
}
