/**
 * Exact fractions for the probability simulator (ADR 0053). Weights are small integers (at most 9
 * per outcome, two steps), so plain numbers never overflow. Always reduced, denominator positive.
 */
export type Fraction = { readonly num: number; readonly den: number }

function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) [x, y] = [y, x % y]
  return x
}

export function fraction(num: number, den: number): Fraction {
  if (den === 0) throw new RangeError('Dénominateur nul')
  if (num === 0) return ZERO
  const sign = den < 0 ? -1 : 1
  const g = gcd(num, den)
  return { num: (sign * num) / g, den: (sign * den) / g }
}

export const ZERO: Fraction = { num: 0, den: 1 }
export const ONE: Fraction = { num: 1, den: 1 }

export function add(a: Fraction, b: Fraction): Fraction {
  return fraction(a.num * b.den + b.num * a.den, a.den * b.den)
}

export function mul(a: Fraction, b: Fraction): Fraction {
  return fraction(a.num * b.num, a.den * b.den)
}

export function sum(fractions: Iterable<Fraction>): Fraction {
  let total = ZERO
  for (const f of fractions) total = add(total, f)
  return total
}

export function toNumber(f: Fraction): number {
  return f.num / f.den
}

/** `\dfrac{1}{6}`, or the integer alone (`0`, `1`). */
export function toLatex(f: Fraction): string {
  return f.den === 1 ? String(f.num) : `\\dfrac{${f.num}}{${f.den}}`
}

/** `1/6`: what a probability tree (ADR 0040) reads, and what a screen reader says. */
export function toText(f: Fraction): string {
  return f.den === 1 ? String(f.num) : `${f.num}/${f.den}`
}
