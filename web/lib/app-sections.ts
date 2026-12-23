/**
 * The sections of each space (student, teacher), shared by its two navigations:
 * the mobile bottom bar (BottomNav) and the desktop top bar (AppTopBar).
 *
 * A section is plain data, with no function, so a Server Component layout can
 * hand a list of them to the client-side AppTopBar as props.
 */
export type AppSection = {
  key: string
  label: string
  icon: string
  href: string
  /** Route prefixes that belong to this section ("/" is every route). */
  routes: string[]
  /** Routes that belong to this section only when matched exactly; they beat any prefix. */
  exactRoutes?: string[]
  /** Route prefixes excluded from `routes` (pages that belong to no section). */
  exceptRoutes?: string[]
}

function under(prefix: string, pathname: string): boolean {
  return prefix === '/' || pathname === prefix || pathname.startsWith(`${prefix}/`)
}

/**
 * The key of the section the current route belongs to, or undefined when it
 * belongs to none. An exact route wins outright. Otherwise, when several sections
 * claim the route, the most specific (longest) prefix wins, so a catch-all "/"
 * section yields to the others.
 */
export function activeSectionKey(sections: AppSection[], pathname: string): string | undefined {
  const exact = sections.find((section) => section.exactRoutes?.includes(pathname))
  if (exact) return exact.key

  let best: { key: string; length: number } | undefined
  for (const section of sections) {
    if (section.exceptRoutes?.some((prefix) => under(prefix, pathname))) continue
    for (const prefix of section.routes) {
      if (under(prefix, pathname) && (!best || prefix.length > best.length)) {
        best = { key: section.key, length: prefix.length }
      }
    }
  }
  return best?.key
}

// The catalogue shared by every account (the Bibliothèque, served at /explorer). It is the fallback
// of both navigations: the catalogue's semantic URLs (/{niveau}/…, ADR 0011) have dynamic first
// segments, so any app-shell route no other section claims belongs to it.
const BIBLIOTHEQUE_SECTION: AppSection = {
  key: 'explorer',
  label: 'Bibliothèque',
  icon: 'compass',
  href: '/explorer',
  routes: ['/'],
  exceptRoutes: ['/parametres'],
}

// Accueil is "/" and nothing under it. The Bibliothèque is the fallback — except Paramètres, which
// is no section (it is reached from the burger menu). S'entraîner holds the exercises and the annales
// (ADR 0057); a subject opened from the annales is a catalogue URL, so it stays in the Bibliothèque.
// The student bottom bar holds at most 6 slots (sections + upcoming tabs, ADR 0046): any new
// student section needs a new ADR.
export const APP_SECTIONS: AppSection[] = [
  { key: 'accueil', label: 'Accueil', icon: 'sparkle', href: '/', routes: [], exactRoutes: ['/'] },
  {
    key: 'ma-classe',
    label: 'Ma classe',
    icon: 'chalkboard',
    href: '/ma-classe',
    routes: ['/ma-classe', '/devoirs', '/cours'],
  },
  BIBLIOTHEQUE_SECTION,
  {
    key: 'entrainement',
    label: 'S’entraîner',
    icon: 'barbell',
    href: '/entrainement',
    routes: ['/entrainement', '/exercices-rediges', '/annales'],
  },
  { key: 'profil', label: 'Profil', icon: 'user', href: '/profil', routes: ['/profil'] },
]

/**
 * A bottom-bar tab for a space that is not open: rendered disabled, never a link.
 * Only the student bar has them; the desktop sidebar lists none.
 */
export type UpcomingTab = {
  key: string
  label: string
  icon: string
  /** The section this tab sits just before; without one, it comes after every section. */
  before?: string
}

export const APP_UPCOMING_TABS: UpcomingTab[] = [
  { key: 'communaute', label: 'Communauté', icon: 'chat-circle', before: 'profil' },
]

const COMMUNAUTE_SECTION: AppSection = {
  key: 'communaute',
  label: 'Communauté',
  icon: 'chat-circle',
  href: '/communaute',
  routes: ['/communaute'],
}

/**
 * The student navigation for this environment. The Communauté is a real section only when its
 * server setting is on (ADR 0035 §10); otherwise it stays a disabled tab, so there is no dead link.
 */
export function navigationEleve(communauteActive: boolean): {
  sections: AppSection[]
  upcoming: UpcomingTab[]
} {
  if (!communauteActive) return { sections: APP_SECTIONS, upcoming: APP_UPCOMING_TABS }
  const profil = APP_SECTIONS.findIndex((section) => section.key === 'profil')
  return {
    sections: [...APP_SECTIONS.slice(0, profil), COMMUNAUTE_SECTION, ...APP_SECTIONS.slice(profil)],
    upcoming: APP_UPCOMING_TABS.filter((tab) => tab.key !== COMMUNAUTE_SECTION.key),
  }
}

// The teacher space (/prof), one section per page that exists there, plus the Bibliothèque: a
// teacher browsing the catalogue keeps this navigation (#488), so they are never dropped into the
// student one, whose Accueil sends them straight back. "/prof" is the teacher home (Mes
// ressources, their own courses and exercises, #490), and a course editor (/prof/cours/{id})
// belongs to it too; the other sections claim longer prefixes, so they win over it and over the
// Bibliothèque's "/".
export const PROF_SECTIONS: AppSection[] = [
  { key: 'cours', label: 'Mes ressources', icon: 'book-open', href: '/prof', routes: ['/prof'] },
  {
    key: 'classes',
    label: 'Mes classes',
    icon: 'chalkboard',
    href: '/prof/classes',
    routes: ['/prof/classes'],
  },
  {
    key: 'devoirs',
    label: 'Devoirs',
    icon: 'check',
    href: '/prof/devoirs',
    routes: ['/prof/devoirs'],
  },
  BIBLIOTHEQUE_SECTION,
  {
    key: 'signalements',
    label: 'Signalements',
    icon: 'flag',
    href: '/prof/signalements',
    routes: ['/prof/signalements'],
  },
  {
    key: 'signalements-salon',
    label: 'Signalements du salon',
    icon: 'chat-circle',
    href: '/prof/signalements-salon',
    routes: ['/prof/signalements-salon'],
  },
]
