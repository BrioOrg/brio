// Paris time, so the date a student reads doesn't depend on their device's time zone.
const DATE_ECHEANCE = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Paris',
})

/** A homework's due date as a student reads it ("3 octobre"); the raw value if unparseable. */
export function formatEcheance(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? iso : DATE_ECHEANCE.format(date)
}

const DECALAGE_PARIS = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Europe/Paris',
  timeZoneName: 'longOffset',
})

/**
 * 23:59 in Paris on a calendar day (`YYYY-MM-DD`, as an `<input type="date">` gives it), as an ISO
 * instant: a homework is due by the end of the day the teacher picks (ADR 0056 §4). `null` when the
 * day is not a date.
 */
export function finDeJourParis(jour: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(jour)
  if (!m) return null
  const utc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59)
  if (Number.isNaN(utc)) return null
  // Paris's offset at that moment, e.g. "GMT+01:00" in winter, "GMT+02:00" in summer.
  const nom = DECALAGE_PARIS.formatToParts(utc).find((p) => p.type === 'timeZoneName')?.value ?? ''
  const d = /GMT([+-])(\d{2}):(\d{2})/.exec(nom)
  const minutes = d ? (d[1] === '-' ? -1 : 1) * (Number(d[2]) * 60 + Number(d[3])) : 0
  return new Date(utc - minutes * 60_000).toISOString()
}

/** Today's calendar day in Paris (`YYYY-MM-DD`), the earliest due date a form offers. */
export function aujourdhuiParis(maintenant = Date.now()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(maintenant)
}
