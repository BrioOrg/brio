import type { Catalogue } from '@/lib/api'

// Where a homework opens (#370). Pure functions, shared by the server home page and the client
// Ma classe list.
//
// `scripts/mesh/lib/route-graph.mjs` reads route links statically from the source, and only sees
// template literals that start with `/`. The course link must stay one: a path held in a variable
// or built by concatenation is invisible to it, and the hot task `eleve-ouvrir-devoir-cours`
// (1 click from the home page) would then fail. A chapter link is `${chemins[slug]}?…` on purpose:
// the edge the graph sees for it is the `/${niveauCode}/${matiereCode}/${slug}` literal of
// `cheminsChapitres`.

/** The fields of a homework that say what it points to. */
type SourceDevoir = { id: string; sourceType: string; sourceRef?: string | null }

/** A chapter homework only knows its slug: its URL comes from the catalogue (slug → path). */
export function cheminsChapitres(catalogue: Catalogue): Record<string, string> {
  return Object.fromEntries(
    catalogue.flatMap(({ niveauCode, matieres }) =>
      matieres.flatMap(({ matiereCode, chapitres }) =>
        chapitres.map(({ slug }) => [slug, `/${niveauCode}/${matiereCode}/${slug}`])
      )
    )
  )
}

/**
 * The page a homework opens, carrying its id so the page can show the homework banner. `null`
 * when it cannot be told: a free instruction (no target, ADR 0056), a chapter missing from the
 * catalogue, or an unknown source type.
 */
export function lienDevoir(d: SourceDevoir, chemins: Record<string, string>): string | null {
  const ref = d.sourceRef
  if (!ref) return null
  if (d.sourceType === 'redige') {
    return `/exercices-rediges/${encodeURIComponent(ref)}?devoir=${encodeURIComponent(d.id)}`
  }
  if (['cours', 'papier', 'exercice'].includes(d.sourceType)) {
    return `/cours/${encodeURIComponent(ref)}?devoir=${encodeURIComponent(d.id)}`
  }
  if (d.sourceType === 'chapitre' && Object.hasOwn(chemins, ref)) {
    return `${chemins[ref]}?devoir=${encodeURIComponent(d.id)}`
  }
  return null
}
