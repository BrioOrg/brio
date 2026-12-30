import type { BipCharacter } from '@/components/ui/bip'
import type { Catalogue, CoursVisible } from '@/lib/api'

export type MatiereRepere = { code: string; libelle: string }

const STYLES: Record<string, { tint: string; icon: string; label: string }> = {
  mathematiques: { tint: 'bip-sky', icon: 'math-operations', label: 'Mathématiques' },
  francais: { tint: 'bip-rose', icon: 'book-open', label: 'Français' },
  histoire: { tint: 'bip-apricot', icon: 'compass', label: 'Histoire' },
  'histoire-geographie': { tint: 'bip-apricot', icon: 'compass', label: 'Histoire-géographie' },
  anglais: { tint: 'bip-lemon', icon: 'chat-circle', label: 'Anglais' },
  'physique-chimie': { tint: 'bip-mint', icon: 'lightning', label: 'Physique-chimie' },
  svt: { tint: 'bip-mint', icon: 'sun', label: 'SVT' },
  technologie: { tint: 'bip-sun', icon: 'gear-six', label: 'Technologie' },
}

/** Stable subject identity, independent of list order or homework completion. */
export function styleMatiere(code?: string) {
  return (
    (code && STYLES[code]) || {
      tint: 'bg-surface-raised text-ink',
      icon: 'book-open',
      label: 'Matière non précisée',
    }
  )
}

const CHARACTERS: Record<string, BipCharacter> = {
  mathematiques: 'calc',
  francais: 'plume',
  'histoire-geographie': 'globe',
}

/** The Bip character of a subject; the book stands for any subject without its own. */
export function subjectCharacter(code?: string): BipCharacter {
  return (code && CHARACTERS[code]) || 'book'
}

/** The subject in a catalogue chapter's path (`/6e/francais/<slug>`); a teacher course has none. */
export function subjectOfPath(path?: string): string | undefined {
  return path?.match(/^\/[3-6]e\/([^/]+)\/[^/]+$/)?.[1]
}

/** Resolve only sources actually present in the catalogue or the student's visible library. */
export function matieresDesSources(
  catalogue: Catalogue,
  cours: CoursVisible[]
): Record<string, MatiereRepere> {
  const labels = new Map(
    catalogue.flatMap((n) => n.matieres.map((m) => [m.matiereCode, m.matiereLibelle] as const))
  )
  return Object.fromEntries([
    ...catalogue.flatMap((n) =>
      n.matieres.flatMap((m) =>
        m.chapitres.map((c) => [
          `chapitre:${c.slug}`,
          { code: m.matiereCode, libelle: m.matiereLibelle },
        ])
      )
    ),
    ...cours.map((c) => [
      `cours:${c.id}`,
      {
        code: c.matiereCode,
        libelle: labels.get(c.matiereCode) ?? styleMatiere(c.matiereCode).label,
      },
    ]),
  ])
}
