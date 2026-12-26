type AvecRubrique = { rubrique?: string | null }

/**
 * Chapters under their headings (ADR 0064), headings in the order the subject introduces them.
 * `tous` is the whole subject: a filtered or shortened list keeps the same order.
 */
export function parRubrique<T extends AvecRubrique>(
  chapitres: T[],
  tous: AvecRubrique[] = chapitres
): { rubrique: string | null; chapitres: T[] }[] {
  return [...new Set(tous.map((c) => c.rubrique ?? null))]
    .map((rubrique) => ({
      rubrique,
      chapitres: chapitres.filter((c) => (c.rubrique ?? null) === rubrique),
    }))
    .filter((groupe) => groupe.chapitres.length > 0)
}
