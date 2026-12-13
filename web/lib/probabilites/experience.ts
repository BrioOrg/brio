import { fraction, mul, sum, ZERO, type Fraction } from './fraction'

/**
 * The probability simulator's model (ADR 0053): a random object, repeated once or twice, its
 * outcomes with their exact probabilities, and drawing from it. No framework import, no storage:
 * the draws live in the page.
 */

export type ObjetKind = 'piece' | 'de' | 'urne' | 'roue'

/** An object is a list of integer weights, one per face, ball colour or sector. */
export type Objet = { readonly kind: ObjetKind; readonly poids: readonly number[] }

export type Lecture = 'couple' | 'somme'

export type Experience = {
  readonly objet: Objet
  readonly epreuves: 1 | 2
  /** Urn only, two steps: whether the first ball goes back before the second draw. */
  readonly remise: boolean
  /** Two dice only: read the pair or the sum. */
  readonly lecture: Lecture
}

/** The bounds the settings keep to. */
export const LIMITES = {
  poidsMax: 9,
  urne: { couleursMin: 2, couleursMax: 4 },
  roue: { secteursMin: 2, secteursMax: 6 },
} as const

export const COULEURS_URNE = ['Rouge', 'Bleue', 'Orange', 'Violette'] as const
const INITIALES_URNE = ['R', 'B', 'O', 'V'] as const
const LETTRES_ROUE = ['A', 'B', 'C', 'D', 'E', 'F'] as const

export const OBJETS: Record<ObjetKind, { label: string; equilibre: Objet }> = {
  piece: { label: 'Pièce', equilibre: { kind: 'piece', poids: [1, 1] } },
  de: { label: 'Dé', equilibre: { kind: 'de', poids: [1, 1, 1, 1, 1, 1] } },
  urne: { label: 'Urne', equilibre: { kind: 'urne', poids: [3, 2] } },
  roue: { label: 'Roue', equilibre: { kind: 'roue', poids: [1, 1, 1, 1] } },
}

export const OBJET_KINDS: readonly ObjetKind[] = ['piece', 'de', 'urne', 'roue']

export function experienceDe(objet: Objet): Experience {
  return { objet, epreuves: 1, remise: true, lecture: objet.kind === 'de' ? 'somme' : 'couple' }
}

/** The name of one face: `Pile`, `4`, `Rouge`, `A`. */
export function faceLabel(kind: ObjetKind, index: number): string {
  switch (kind) {
    case 'piece':
      return index === 0 ? 'Pile' : 'Face'
    case 'de':
      return String(index + 1)
    case 'urne':
      return COULEURS_URNE[index]
    case 'roue':
      return LETTRES_ROUE[index]
  }
}

/** A short name, for the pair `(R ; B)` and for the letter on a ball. */
export function faceShort(kind: ObjetKind, index: number): string {
  switch (kind) {
    case 'piece':
      return index === 0 ? 'P' : 'F'
    case 'urne':
      return INITIALES_URNE[index]
    default:
      return faceLabel(kind, index)
  }
}

/** Whether every face has the same weight: « équilibré(e) ». */
export function estEquilibre(objet: Objet): boolean {
  return objet.poids.every((p) => p === objet.poids[0])
}

/** Why an experiment cannot be drawn, or null when it can. */
export function invalidite(exp: Experience): string | null {
  const total = exp.objet.poids.reduce((s, p) => s + p, 0)
  if (total === 0) {
    return exp.objet.kind === 'urne'
      ? 'L’urne est vide : ajoute au moins une boule.'
      : 'Toutes les issues ont un poids nul : donne un poids à au moins une issue.'
  }
  if (exp.objet.kind === 'urne' && exp.epreuves === 2 && !exp.remise && total < 2) {
    return 'Sans remise, il faut au moins deux boules pour en tirer deux.'
  }
  return null
}

const NARROW_NBSP = ' '

/** One cell of the results: an outcome as the student reads it, and its exact probability. */
export type Issue = {
  readonly id: string
  readonly label: string
  readonly probabilite: Fraction
  /** The elementary outcomes it gathers (one, unless two dice are read by their sum). */
  readonly cles: readonly number[]
}

function faceProbabilities(poids: readonly number[]): Fraction[] {
  const total = poids.reduce((s, p) => s + p, 0)
  return poids.map((p) => (total === 0 ? ZERO : fraction(p, total)))
}

/** The probability of each face at the second step, knowing the first one. */
export function secondeEtape(exp: Experience, premiere: number): Fraction[] {
  const { kind, poids } = exp.objet
  if (kind === 'urne' && !exp.remise) {
    return faceProbabilities(poids.map((p, i) => (i === premiere ? p - 1 : p)))
  }
  return faceProbabilities(poids)
}

/**
 * Every elementary outcome with its probability: index `i` for one step, `i × n + j` for two,
 * where `n` is the number of faces.
 */
export function loi(exp: Experience): Fraction[] {
  const premiere = faceProbabilities(exp.objet.poids)
  if (exp.epreuves === 1) return premiere
  const n = premiere.length
  const out: Fraction[] = []
  for (let i = 0; i < n; i++) {
    const suite = premiere[i].num === 0 ? premiere.map(() => ZERO) : secondeEtape(exp, i)
    for (let j = 0; j < n; j++) out.push(mul(premiere[i], suite[j]))
  }
  return out
}

/** The outcomes shown in the results, in order. */
export function issues(exp: Experience): Issue[] {
  const { kind } = exp.objet
  const n = exp.objet.poids.length
  const p = loi(exp)
  if (exp.epreuves === 1) {
    return p.map((probabilite, i) => ({
      id: String(i),
      label: faceLabel(kind, i),
      probabilite,
      cles: [i],
    }))
  }
  if (kind === 'de' && exp.lecture === 'somme') {
    const parSomme = new Map<number, number[]>()
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const s = i + j + 2
        parSomme.set(s, [...(parSomme.get(s) ?? []), i * n + j])
      }
    return [...parSomme.entries()].map(([s, cles]) => ({
      id: `s${s}`,
      label: String(s),
      probabilite: sum(cles.map((k) => p[k])),
      cles,
    }))
  }
  const out: Issue[] = []
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const k = i * n + j
      out.push({
        id: `${i}-${j}`,
        label: `(${faceShort(kind, i)}${NARROW_NBSP}; ${faceShort(kind, j)})`,
        probabilite: p[k],
        cles: [k],
      })
    }
  return out
}

/** The probability of an event: the sum of its outcomes'. */
export function probabiliteEvenement(liste: readonly Issue[], evenement: ReadonlySet<string>) {
  return sum(liste.filter((i) => evenement.has(i.id)).map((i) => i.probabilite))
}

/** A ready-made event: a name and the outcomes that make it happen. */
export type Raccourci = { readonly label: string; readonly ids: readonly string[] }

function idsOu(liste: readonly Issue[], test: (issue: Issue, index: number) => boolean) {
  return liste.filter(test).map((i) => i.id)
}

/** Events worth a shortcut for this experiment; the student can always tick outcomes by hand. */
export function raccourcis(exp: Experience): Raccourci[] {
  const liste = issues(exp)
  const { kind } = exp.objet
  const n = exp.objet.poids.length
  if (exp.epreuves === 1) {
    if (kind === 'de') {
      return [
        { label: 'Nombre pair', ids: idsOu(liste, (_, i) => (i + 1) % 2 === 0) },
        { label: 'Supérieur à 4', ids: idsOu(liste, (_, i) => i + 1 > 4) },
        { label: 'Multiple de 3', ids: idsOu(liste, (_, i) => (i + 1) % 3 === 0) },
      ]
    }
    return []
  }
  if (kind === 'de' && exp.lecture === 'somme') {
    return [
      { label: 'Somme égale à 7', ids: ['s7'] },
      { label: 'Somme paire', ids: idsOu(liste, (i) => Number(i.label) % 2 === 0) },
      { label: 'Somme supérieure à 9', ids: idsOu(liste, (i) => Number(i.label) > 9) },
    ]
  }
  const couple = (issue: Issue) => issue.id.split('-').map(Number) as [number, number]
  const premiere = faceLabel(kind, 0)
  const raccourcisCouple: Raccourci[] = [
    {
      label: kind === 'de' ? 'Un double' : 'Deux fois la même issue',
      ids: idsOu(liste, (i) => couple(i)[0] === couple(i)[1]),
    },
    {
      label: kind === 'urne' ? `Au moins une boule ${premiere}` : `Au moins une fois ${premiere}`,
      ids: idsOu(liste, (i) => couple(i).includes(0)),
    },
  ]
  return n > 0 ? raccourcisCouple : []
}

/** The event selected when an experiment starts: its first outcome. */
export function evenementInitial(exp: Experience): Set<string> {
  const liste = issues(exp)
  const premier = liste.find((i) => i.probabilite.num > 0) ?? liste[0]
  return new Set(premier ? [premier.id] : [])
}

export type Rng = () => number

function tirerFace(poids: readonly number[], rng: Rng): number {
  const total = poids.reduce((s, p) => s + p, 0)
  let r = Math.floor(rng() * total)
  for (let i = 0; i < poids.length; i++) {
    if (r < poids[i]) return i
    r -= poids[i]
  }
  return poids.length - 1
}

/** One trial: the faces drawn at each step, and the elementary outcome they make. */
export type Tirage = { readonly faces: readonly number[]; readonly cle: number }

export function tirer(exp: Experience, rng: Rng = Math.random): Tirage {
  const { kind, poids } = exp.objet
  const i = tirerFace(poids, rng)
  if (exp.epreuves === 1) return { faces: [i], cle: i }
  const reste = kind === 'urne' && !exp.remise ? poids.map((p, k) => (k === i ? p - 1 : p)) : poids
  const j = tirerFace(reste, rng)
  return { faces: [i, j], cle: i * poids.length + j }
}

/** A seeded generator (mulberry32), for tests and reproducible runs. */
export function rngGraine(graine: number): Rng {
  let a = graine >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
