import { AuthCard } from '@/components/auth-card'
import type { Metadata } from 'next'
import { ChangerMotDePasseForm } from '@/components/changer-mot-de-passe-form'

export const metadata: Metadata = {
  title: 'Choisir mon mot de passe — brio',
}

// Never kept by the browser: the middleware must see every visit, the Back button's included, to
// send a student who has a password to choose back to it (ADR 0036 §5).
export const dynamic = 'force-dynamic'

// After a teacher-led reset (ADR 0036): the student has logged in with the provisional password
// and must choose their own before anything else. Outside the app shell, like /connexion: the
// backend refuses every other call until the change is made, and the middleware sends every
// other page here. Not a public route — it only makes sense with the session just opened.
export default function ChangerMotDePassePage() {
  return (
    <AuthCard title="Choisis ton mot de passe">
      <p role="note" className="rounded-md bg-accent-soft px-4 py-3 text-sm text-ink">
        <strong className="font-extrabold">Fais-le maintenant.</strong> Le mot de passe provisoire
        ne marche qu’une fois&nbsp;: si tu fermes le navigateur, il faudra redemander à ton prof.
      </p>
      <p className="mt-3 mb-5 text-sm text-ink-muted">
        Choisis le tien&nbsp;: c’est lui que tu taperas les prochaines fois. Ne le donne à personne.
      </p>

      <ChangerMotDePasseForm />
    </AuthCard>
  )
}
