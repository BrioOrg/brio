/**
 * The trials drawn so far (ADR 0053): every elementary outcome in order, so the convergence of
 * any event can be redrawn when the student changes the event, and the count of each outcome.
 * Append-only: a newer history shares its buffer with the older ones, which read only their
 * own length. Nothing leaves the page.
 */

/** Past this many trials, nothing more is drawn: the graph has long settled. */
export const ESSAIS_MAX = 100_000

export type Historique = {
  readonly cles: Uint16Array
  readonly n: number
  readonly effectifs: readonly number[]
}

export function historiqueVide(nombreDeCles: number): Historique {
  return { cles: new Uint16Array(1024), n: 0, effectifs: Array(nombreDeCles).fill(0) }
}

/** The history with these trials appended, as many as fit under ESSAIS_MAX. */
export function ajouter(h: Historique, nouvelles: readonly number[]): Historique {
  const place = Math.min(nouvelles.length, ESSAIS_MAX - h.n)
  if (place <= 0) return h
  let cles = h.cles
  if (h.n + place > cles.length) {
    let taille = cles.length
    while (taille < h.n + place) taille *= 2
    cles = new Uint16Array(Math.min(taille, ESSAIS_MAX))
    cles.set(h.cles.subarray(0, h.n))
  }
  const effectifs = [...h.effectifs]
  for (let k = 0; k < place; k++) {
    cles[h.n + k] = nouvelles[k]
    effectifs[nouvelles[k]]++
  }
  return { cles, n: h.n + place, effectifs }
}

export type Point = { readonly n: number; readonly frequence: number }

/**
 * The event's observed frequency after 1, 2, … n trials, sampled at no more than `points`
 * evenly spaced trial counts (always the first and the last).
 */
export function trajectoire(h: Historique, evenement: ReadonlySet<number>, points = 240): Point[] {
  if (h.n === 0) return []
  const pas = Math.max(1, Math.ceil(h.n / points))
  const out: Point[] = []
  let succes = 0
  for (let k = 0; k < h.n; k++) {
    if (evenement.has(h.cles[k])) succes++
    const n = k + 1
    if (n === 1 || n % pas === 0 || n === h.n) out.push({ n, frequence: succes / n })
  }
  return out
}

/** How many trials made the event happen. */
export function succes(h: Historique, evenement: ReadonlySet<number>): number {
  let total = 0
  for (const cle of evenement) total += h.effectifs[cle] ?? 0
  return total
}
