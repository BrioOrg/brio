import { AuthCard, AUTH_LINK } from '@/components/auth-card'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Récupérer mon accès — brio',
}

// Never kept by the browser: the middleware must see every visit, the Back button's included, to
// send a student who has a password to choose back to it (ADR 0036 §5).
export const dynamic = 'force-dynamic'

// PL-4 (#364, ADR 0036). Static Server Component: no field, no e-mail, nothing submitted, so
// nothing can tell whether an account exists. Short sentences, the instruction first: the teacher
// resets access to the student's OWN account (identifier + a provisional password, 7 days, single
// use), then the student chooses their own password. There is no other way in — no contact
// channel exists yet (ADR 0036 §1bis, #367) — and a new account would lose the class and
// progression, so the page says to wait for the teacher. A student with no active class (signed
// up through /commencer, or class archived) has no teacher to ask: the page says so honestly,
// without inventing a channel (N3, 2026-11-17). No link to /rejoindre: that creates another account.
export default function MotDePasseOubliePage() {
  return (
    <AuthCard
      character="calc"
      title="Récupérer ton accès"
      footer={
        <p>
          <Link href="/connexion" className={`inline-flex items-center gap-1 ${AUTH_LINK}`}>
            <span aria-hidden="true">←</span>
            Revenir à la connexion
          </Link>
        </p>
      }
    >
      <p className="rounded-md bg-accent-soft px-4 py-3 text-base text-ink">
        <strong className="font-extrabold">Va voir ton prof.</strong> Il te redonne ton identifiant
        et un mot de passe provisoire. C’est pour <strong className="font-extrabold">ton</strong>{' '}
        compte. Ensuite, tu choisis ton propre mot de passe.
      </p>

      <ul className="mt-4 list-inside list-disc space-y-1 font-prose text-sm text-ink-muted">
        <li>Mot de passe oublié, identifiant oublié, ou les deux&nbsp;: c’est la même solution.</li>
        <li>Il n’y a pas d’autre solution. Si ce n’est pas possible ce soir, attends ton prof.</li>
        <li>
          <strong className="font-semibold text-ink">Ne crée pas de nouveau compte.</strong> Ta
          progression t’attend&nbsp;: tu gardes ton compte, ta classe et ta progression.
        </li>
        <li>
          Le mot de passe provisoire marche une seule fois. Il expire au bout de 7&nbsp;jours.
        </li>
        <li>Pas besoin de ton e-mail&nbsp;: brio ne t’en demande jamais.</li>
      </ul>

      {/* Décision N3 du 2026-11-17 : sans classe active, pas de prof pour réinitialiser, et
              aucun canal de contact n'existe encore (#367). La page le dit, sans en inventer un. */}
      <p className="mt-4 border-t border-line pt-4 font-prose text-sm text-ink-muted">
        <strong className="font-semibold text-ink">
          Tu t’es inscrit sans classe, ou ta classe est fermée&nbsp;?
        </strong>{' '}
        Ton accès ne peut pas encore être récupéré en ligne.
      </p>
    </AuthCard>
  )
}
