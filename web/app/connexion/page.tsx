import { AuthCard, AUTH_LINK } from '@/components/auth-card'
import type { Metadata } from 'next'
import Link from 'next/link'
import { LoginForm } from '@/components/login-form'
import { Icon } from '@/components/ui/icon'

export const metadata: Metadata = {
  title: 'Connexion — brio',
}

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; inscrit?: string }>
}) {
  const { from, inscrit } = await searchParams
  // Guard against open-redirect: only allow relative paths on this origin.
  const redirectTo = from && from.startsWith('/') && !from.startsWith('//') ? from : '/'

  return (
    <AuthCard
      title={'Content de te revoir\u00a0!'}
      footer={
        <p>
          Nouveau sur brio ?{' '}
          <Link href="/commencer" className={AUTH_LINK}>
            Créer un compte
          </Link>
        </p>
      }
    >
      <p className="mb-5 text-sm text-ink-muted">
        Connecte-toi : on retrouve ta classe et ta progression.
      </p>

      {/* Set by the teacher signup form, which redirects here instead of logging in. */}
      {inscrit === '1' && (
        <p
          role="status"
          className="mb-4 flex items-start gap-2 rounded-md border-2 border-success bg-surface-result-correct px-3 py-2.5 text-sm text-ink"
        >
          <Icon name="check" weight="bold" size={18} className="mt-0.5 shrink-0" />
          <span>Votre compte est créé. Connectez-vous avec votre e-mail.</span>
        </p>
      )}

      <LoginForm redirectTo={redirectTo} />
    </AuthCard>
  )
}
