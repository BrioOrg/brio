// Groups a student's homework by due date (ADR 0056 §7). Calendar days are Paris days, whatever the
// device's time zone, like formatEcheance. Pure: `maintenant` is passed in, for the tests.

export type GroupeEcheance = 'en-retard' | 'pour-demain' | 'cette-semaine' | 'plus-tard'

/** The order the groups are shown in, and their headings. */
export const GROUPES: ReadonlyArray<{ id: GroupeEcheance; titre: string }> = [
  { id: 'en-retard', titre: 'En retard' },
  { id: 'pour-demain', titre: 'Pour demain' },
  { id: 'cette-semaine', titre: 'Cette semaine' },
  { id: 'plus-tard', titre: 'Plus tard' },
]

type AvecEcheance = { echeanceAt: string; fait: boolean }

const JOUR_PARIS = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const JOUR_SEMAINE_PARIS = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Paris',
  weekday: 'short',
})
const LUNDI_A_DIMANCHE = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const UN_JOUR = 86_400_000

/** The Paris calendar day of an instant, as a day count (a UTC midnight / one day). */
function jourParis(instant: number): number {
  const [annee, mois, jour] = JOUR_PARIS.format(instant).split('-').map(Number)
  return Date.UTC(annee, mois - 1, jour) / UN_JOUR
}

/**
 * Where a homework goes. `null` means it leaves the date groups: done and past its due date, it is
 * « Terminé ». A homework still due stays in its group once done, so that the group's bar counts
 * it. « Pour demain » holds today and tomorrow (the card shows the exact date). An unreadable date
 * goes « Plus tard ».
 */
export function groupeEcheance(d: AvecEcheance, maintenant: number): GroupeEcheance | null {
  const echeance = Date.parse(d.echeanceAt)
  if (Number.isNaN(echeance)) return 'plus-tard'
  if (echeance < maintenant) return d.fait ? null : 'en-retard'
  const ecart = jourParis(echeance) - jourParis(maintenant)
  if (ecart <= 1) return 'pour-demain'
  const finDeSemaine = 6 - LUNDI_A_DIMANCHE.indexOf(JOUR_SEMAINE_PARIS.format(maintenant))
  return ecart <= finDeSemaine ? 'cette-semaine' : 'plus-tard'
}

/** The homework of each group, by due date (an unreadable date last), and the done ones apart. */
export function grouperParEcheance<T extends AvecEcheance>(
  devoirs: readonly T[],
  maintenant: number
): { groupes: Record<GroupeEcheance, T[]>; termines: T[] } {
  const groupes: Record<GroupeEcheance, T[]> = {
    'en-retard': [],
    'pour-demain': [],
    'cette-semaine': [],
    'plus-tard': [],
  }
  const termines: T[] = []
  const date = (d: T) => {
    const t = Date.parse(d.echeanceAt)
    return Number.isNaN(t) ? Number.MAX_SAFE_INTEGER : t
  }
  for (const d of [...devoirs].sort((a, b) => date(a) - date(b))) {
    const groupe = groupeEcheance(d, maintenant)
    if (groupe) groupes[groupe].push(d)
    else termines.push(d)
  }
  termines.reverse() // the most recently due first
  return { groupes, termines }
}
