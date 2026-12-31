// Years, centuries and millennia (ADR 0068, 0069). A year before Jesus Christ is negative: −52 is
// 52 av. J.-C. There is no year 0: 1 av. J.-C. comes just before 1 apr. J.-C.

const NUMERALS: [number, string][] = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
]

export function toRoman(n: number): string {
  let rest = n
  return NUMERALS.reduce((out, [value, letters]) => {
    const times = Math.floor(rest / value)
    rest -= times * value
    return out + letters.repeat(times)
  }, '')
}

export const isYear = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value !== 0

/** Years counted without a gap: 1 av. J.-C. is −1 and 1 apr. J.-C. is 0. */
export const linear = (year: number) => (year > 0 ? year - 1 : year)

/** How many years separate two dates; crossing the birth of Jesus Christ counts one year less. */
export const yearsBetween = (a: number, b: number) => Math.abs(linear(a) - linear(b))

const rank = (year: number, span: number) => Math.ceil(Math.abs(year) / span)
export const centuryOf = (year: number) => rank(year, 100)
export const millenniumOf = (year: number) => rank(year, 1000)

/** « XVIIIᵉ siècle », « Iᵉʳ siècle av. J.-C. »: `suffix` goes up in the page. */
export function centuryParts(year: number) {
  const n = centuryOf(year)
  return { numeral: toRoman(n), suffix: n === 1 ? 'er' : 'e', era: year < 0 ? ' av. J.-C.' : '' }
}

/** First and last year of the century a year belongs to, in the order of time. */
export function centuryBounds(year: number): [number, number] {
  const n = centuryOf(year)
  return year < 0 ? [-n * 100, -(n - 1) * 100 - 1] : [(n - 1) * 100 + 1, n * 100]
}

/** « 52 av. J.-C. », « 476 », « 10 000 av. J.-C. »: a year has no space below 10 000. */
export function formatYear(year: number): string {
  const n = Math.abs(year)
  const digits = n < 10_000 ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f')
  return year < 0 ? `${digits} av. J.-C.` : digits
}

/** The five periods French historians use, with the dates of the 6e programme. */
export const PERIODS = [
  { id: 'prehistoire', label: 'Préhistoire', from: null, to: -3300 },
  { id: 'antiquite', label: 'Antiquité', from: -3300, to: 476 },
  { id: 'moyen-age', label: 'Moyen Âge', from: 476, to: 1492 },
  { id: 'temps-modernes', label: 'Temps modernes', from: 1492, to: 1789 },
  { id: 'contemporaine', label: 'Époque contemporaine', from: 1789, to: null },
] as const

export const periodOf = (year: number) =>
  PERIODS.find((p) => (p.from === null || year >= p.from) && (p.to === null || year < p.to))!
