import Link from 'next/link'

import { Icon } from '@/components/ui/icon'
import { MatiereBadge } from '@/components/ui/matiere-badge'
import { styleMatiere } from '@/lib/matiere-style'
import type { Catalogue, CoursVisible } from '@/lib/api'

// Paris time, so the date a student reads doesn't depend on where the server runs.
const DATE_PUBLICATION = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Paris',
})

/** The selected class's library, grouped by subject on its own page. */
export function CoursDeTaClasse({
  cours,
  catalogue,
}: {
  cours: CoursVisible[]
  catalogue: Catalogue
}) {
  return (
    <section aria-labelledby="cours-classe-heading">
      <h2 id="cours-classe-heading" className="bip-heading mb-3 text-ink">
        Mes cours
      </h2>
      <CoursesBySubject cours={cours} catalogue={catalogue} />
    </section>
  )
}

function CoursesBySubject({ cours, catalogue }: { cours: CoursVisible[]; catalogue: Catalogue }) {
  const subjectLabels = new Map(
    catalogue.flatMap(({ matieres }) =>
      matieres.map(({ matiereCode, matiereLibelle }) => [matiereCode, matiereLibelle] as const)
    )
  )
  const groups = new Map<string, { label: string; courses: CoursVisible[] }>()
  const otherCourses: CoursVisible[] = []
  for (const c of cours) {
    const fallback = styleMatiere(c.matiereCode).label
    const label =
      subjectLabels.get(c.matiereCode) ??
      (fallback === 'Matière non précisée' ? undefined : fallback)
    if (!label) {
      otherCourses.push(c)
      continue
    }

    const group = groups.get(c.matiereCode)
    if (group) group.courses.push(c)
    else groups.set(c.matiereCode, { label, courses: [c] })
  }

  const sections = [...groups].sort(([, a], [, b]) => a.label.localeCompare(b.label, 'fr'))
  return (
    <div className="space-y-6">
      {sections.map(([code, group]) => (
        <div key={code}>
          <h3 className="mb-2 font-display text-lg font-extrabold text-ink">{group.label}</h3>
          <CourseGrid cours={group.courses} label={group.label} />
        </div>
      ))}
      {otherCourses.length > 0 && (
        <div>
          <h3 className="mb-2 font-display text-lg font-extrabold text-ink">Autres cours</h3>
          <CourseGrid cours={otherCourses} />
        </div>
      )}
    </div>
  )
}

function CourseGrid({ cours, label }: { cours: CoursVisible[]; label?: string }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {cours.map((c) => {
        const style = styleMatiere(c.matiereCode)
        return (
          <li key={c.id} className="min-w-0">
            <Link
              href={`/cours/${c.id}`}
              className="group flex h-full flex-col overflow-hidden rounded-xl border-2 border-line bg-surface-panel text-ink hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span aria-hidden="true" className={`${style.tint} h-2`} />
              <span className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
                <MatiereBadge matiere={{ code: c.matiereCode, libelle: label ?? style.label }} />
                <span className="break-words font-display text-lg font-extrabold">{c.titre}</span>
                <span className="mt-auto flex flex-col gap-1 font-prose text-sm text-ink-muted">
                  {c.enseignant && <span>Par {c.enseignant}</span>}
                  <span>Publié le {DATE_PUBLICATION.format(new Date(c.publieAt))}</span>
                </span>
                <span className="mt-2 flex items-center justify-between font-prose text-sm font-extrabold">
                  Ouvrir le cours <Icon name="arrow-up-right" size={20} />
                </span>
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
