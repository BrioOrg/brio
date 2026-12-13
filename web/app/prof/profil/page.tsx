import { ProfHead } from '@/components/prof/prof-head'
import { TeacherPreferences } from '@/components/prof/teacher-preferences'

export const metadata = { title: 'Mon profil — Brio' }

export default function Page() {
  return (
    <>
      <ProfHead
        title="Mon profil"
        detail="Espace enseignant"
        back={{ href: '/prof', label: 'Ma bibliothèque' }}
      />
      <main className="bip-width py-6">
        <TeacherPreferences />
      </main>
    </>
  )
}
