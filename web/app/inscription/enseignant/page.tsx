import { subjectOptions } from '@/lib/teacher-subjects'
import { AuthCard, AUTH_LINK } from '@/components/auth-card'
import type { Metadata } from 'next'
import Link from 'next/link'
import { InscriptionEnseignantForm } from '@/components/inscription-enseignant-form'
import { listerEtablissements } from '@/lib/enrollment'

export const metadata: Metadata = {
  title: 'Créer mon compte enseignant — brio',
}

// The établissements come from the backend at request time, never at build time.
export const dynamic = 'force-dynamic'

export default async function InscriptionEnseignantPage() {
  // An unreachable backend shows the same "no établissement" notice as an empty list.
  const [etablissements, subjects] = await Promise.all([
    listerEtablissements().catch(() => []),
    subjectOptions().catch(() => []),
  ])

  return (
    <AuthCard
      character="calc"
      title="Créez votre compte enseignant"
      footer={
        <p>
          Déjà un compte&nbsp;?{' '}
          <Link href="/connexion?from=/prof" className={AUTH_LINK}>
            Se connecter
          </Link>
        </p>
      }
    >
      <p className="mb-5 text-sm text-ink-muted">
        Votre e-mail vous servira à vous connecter. Vous pourrez ajouter d’autres établissements
        ensuite.
      </p>

      <InscriptionEnseignantForm etablissements={etablissements} subjects={subjects} />
    </AuthCard>
  )
}
