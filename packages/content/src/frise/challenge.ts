import { centuryBounds, centuryOf, formatYear, toRoman } from './dates'

// The questions and the explanations of the timeline tool (ADR 0069). Pure: `rng` is given.

/** How the century of a year is found, one sentence per step. */
export function centuryRule(year: number): string[] {
  const n = Math.abs(year)
  const century = centuryOf(year)
  const [first, last] = centuryBounds(year)
  const steps =
    n % 100 === 0
      ? [
          `${formatYear(n)} se termine par 00 : on enlève ces deux zéros, et on n’ajoute rien.`,
          `Il reste ${century}.`,
        ]
      : n < 100
        ? ['Avant l’an 100, on est dans le premier siècle.']
        : [
            `On enlève les deux derniers chiffres de ${formatYear(n)} : il reste ${century - 1}.`,
            `On ajoute 1 : ${century - 1} + 1 = ${century}.`,
          ]
  if (year < 0) {
    steps.push('Avant Jésus-Christ, la règle est la même, mais les années se comptent à rebours.')
  }
  return [...steps, `Ce siècle va de ${formatYear(first)} à ${formatYear(last)}.`]
}

/** How the years between two dates are counted. */
export function gapRule(a: number, b: number): string {
  const [first, last] = a < b ? [a, b] : [b, a]
  if (first < 0 && last > 0) {
    return `On ajoute ${-first} et ${last}, puis on enlève 1, car l’année 0 n’existe pas.`
  }
  const [big, small] = [Math.abs(first), Math.abs(last)].sort((x, y) => y - x)
  return `Les deux dates sont du même côté de la naissance de Jésus-Christ : ${big} − ${small}.`
}

export type CenturyQuestion = { year: number; answer: number; choices: number[] }

/** A year and four centuries, among them the usual slips: the first digits alone, one too many. */
export function centuryQuestion(rng: () => number, previous?: number): CenturyQuestion {
  let year: number
  do {
    const n = 101 + Math.floor(rng() * 1920)
    // One time in five, a round year: 1800 ends the 18th century.
    const round = rng() < 0.2 ? Math.ceil(n / 100) * 100 : n
    year = rng() < 0.35 ? -round : round
  } while (year === previous)
  const answer = centuryOf(year)
  const choices = [answer - 1, answer, answer + 1, answer + 2].map((c) => (c < 1 ? answer + 3 : c))
  return { year, answer, choices: choices.sort((a, b) => a - b) }
}

export const centuryChoice = (century: number) =>
  `${toRoman(century)}${century === 1 ? 'er' : 'e'} siècle`
