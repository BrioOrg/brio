import type { Metadata } from 'next'
import Link from 'next/link'
import { AuthCard, AUTH_LINK } from '@/components/auth-card'
import { RowLink, type Tint } from '@/components/ui/row-link'

export const metadata: Metadata = {
  title: 'Commencer — brio',
}

// Never kept by the browser: the middleware must see every visit, the Back button's included, to
// send a student who has a password to choose back to it (ADR 0036 §5).
export const dynamic = 'force-dynamic'

type Door = {
  href: string
  icon: string
  tint: Tint
  title: string
  description: string
}

// The two ways a student starts on brio (ADR 0016 §5):
//  A — a class invitation code from their teacher (chemin A, #65)
//  B — self-signup, then a parent gives the go-ahead (chemin B, #64)
const DOORS: readonly Door[] = [
  {
    href: '/rejoindre',
    icon: 'lightning',
    tint: 'bip-sky',
    title: 'J’ai un code de classe',
    description: 'Ton prof t’a donné un code ? Entre-le pour rejoindre ta classe.',
  },
  {
    href: '/inscription',
    icon: 'smiley',
    tint: 'bip-mint',
    title: 'Je m’inscris tout seul',
    description: 'Pas de code ? Crée ton compte — un parent validera ensuite.',
  },
]

export default function CommencerPage() {
  return (
    <AuthCard
      title={'On commence\u00a0?'}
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
      <p className="text-sm text-ink-muted">Comment veux-tu rejoindre brio&nbsp;?</p>
      <ul className="mt-2">
        {DOORS.map(({ href, icon, tint, title, description }) => (
          <li key={href} className="border-b border-line">
            <RowLink href={href} icon={icon} tint={tint} title={title} detail={description} />
          </li>
        ))}
      </ul>
    </AuthCard>
  )
}
