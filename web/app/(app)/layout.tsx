import { cookies } from 'next/headers'

import { lireReglageCommunaute } from '@brio/api-client'

import { AvisReinitialisation } from '@/components/avis-reinitialisation'
import { StudentShell } from '@/components/student-shell'
import { ExamenBanner } from '@/components/examen-banner'
import { ProfShell } from '@/components/prof-shell'
import { ProgressionProvider } from '@/components/progression-context'

import { apiBaseUrl } from '@/lib/api-base-url'
import { navigationEleve } from '@/lib/app-sections'
import { lireMoi } from '@/lib/espace-eleve'

/**
 * App-shell layout for the catalogue/parcours section. Carries the section navigation: tabs in the
 * top bar on desktop (≥ sm), the fixed bottom bar on mobile, with space reserved so page content
 * clears it. Auth, onboarding and consentement flows live outside this group and get no shell.
 *
 * The shell depends on who is asking (#488): a teacher keeps the teacher shell, whose Bibliothèque
 * tab covers these pages, rather than the student navigation, whose Accueil only sends a non-student
 * back to the Bibliothèque. Everyone else (students, visitors, an account that cannot be read) gets
 * the student shell.
 *
 * Wraps the shell in ProgressionProvider so the top-bar XP badge (rendered by
 * each page's SiteHeader) and the exercise widget share one live XP state.
 *
 * The Communauté setting is read at request time and handed down as data, so one image serves every
 * environment (ADR 0024 §5, ADR 0035 §10).
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const cookie = (await cookies()).toString()
  const [communauteActive, moi] = await Promise.all([
    lireReglageCommunaute(apiBaseUrl()),
    lireMoi(cookie),
  ])

  const contenu = (
    <>
      <ExamenBanner />
      {/* After a teacher-led reset: told once the student chose their password (ADR 0036 §8). */}
      <AvisReinitialisation />
      {children}
    </>
  )

  if (moi?.role === 'enseignant') {
    return (
      <ProgressionProvider>
        <ProfShell role={moi.role}>{contenu}</ProfShell>
      </ProgressionProvider>
    )
  }

  const { sections, upcoming } = navigationEleve(communauteActive)
  return (
    <ProgressionProvider>
      <StudentShell sections={sections} upcoming={upcoming}>
        {contenu}
      </StudentShell>
    </ProgressionProvider>
  )
}
