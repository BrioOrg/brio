'use client'

import {
  centuryBounds,
  centuryChoice,
  centuryParts,
  centuryQuestion,
  centuryRule,
  formatYear,
  gapRule,
  millenniumOf,
  PERIODS,
  periodOf,
  toRoman,
  yearsBetween,
  type CenturyQuestion,
  type TimelineSpec,
  type Tone,
} from '@brio/content'
import { useState } from 'react'

import { Frise } from '@/components/frise'
import { ToolQuiz } from '@/components/outils/quiz'
import { PillChoice, ToolSection, typo } from '@/components/outils/tool-parts'
import { TextInput } from '@/components/ui/text-input'
import { unbroken } from '@/lib/unbroken'

type Era = 'before' | 'after'
type Typed = { digits: string; era: Era }

const OLDEST = 10_000
const start = (year: number): Typed => ({
  digits: String(Math.abs(year)),
  era: year < 0 ? 'before' : 'after',
})

/** The year a student typed, or what is wrong with it. */
function read({ digits, era }: Typed, today: number): { year: number } | { error: string } {
  if (!/^\d+$/.test(digits.trim())) return { error: 'Écris une année en chiffres.' }
  const n = Number(digits)
  if (n === 0) {
    return { error: 'L’année 0 n’existe pas : on passe de 1 av. J.-C. à 1 apr. J.-C.' }
  }
  if (era === 'before' && n > OLDEST) return { error: 'La frise commence en 10 000 av. J.-C.' }
  if (era === 'after' && n > today) return { error: `La frise s’arrête en ${today}.` }
  return { year: era === 'before' ? -n : n }
}

function YearField({
  label,
  value,
  error,
  onChange,
}: {
  label: string
  value: Typed
  error?: string
  onChange: (value: Typed) => void
}) {
  return (
    <div className="grid content-start gap-2">
      <TextInput
        label={label}
        inputMode="numeric"
        maxLength={6}
        autoComplete="off"
        value={value.digits}
        error={error}
        onChange={(e) => onChange({ ...value, digits: e.target.value })}
      />
      <PillChoice
        label={`${label} : avant ou après Jésus-Christ`}
        value={value.era}
        onChange={(era) => onChange({ ...value, era })}
        options={[
          { value: 'before', label: 'av. J.-C.' },
          { value: 'after', label: 'apr. J.-C.' },
        ]}
      />
    </div>
  )
}

/** « XVIIIᵉ siècle », the ending raised as it is written by hand. */
function Century({ year }: { year: number }) {
  const { numeral, suffix, era } = centuryParts(year)
  return (
    <>
      {numeral}
      <sup>{suffix}</sup> siècle{era}
    </>
  )
}

/** The whole of History, or a longer axis when the year is older than writing. */
function friezeFor(year: number, today: number): TimelineSpec {
  const from = year < -3500 ? -OLDEST : -3500
  return {
    from,
    to: today,
    step: from === -3500 ? 500 : 1000,
    periods: PERIODS.map((p, i) => ({
      // The axis only shows the last centuries of a period that lasted millions of years.
      name: p.from === null ? 'Fin de la Préhistoire' : p.label,
      from: p.from ?? from,
      to: p.to ?? today,
      tone: ((i % 4) + 1) as Tone,
    })),
    events: [{ name: 'l’année choisie', year, mark: '★' }],
  }
}

/** The timeline tool (ADR 0069). Everything is computed by `@brio/content`; nothing is stored. */
export function TimeLine({ today, rng = Math.random }: { today: number; rng?: () => number }) {
  const [typed, setTyped] = useState(start(1789))
  const [a, setA] = useState(start(-52))
  const [b, setB] = useState(start(476))
  const [question, setQuestion] = useState<CenturyQuestion | null>(null)
  const [asked, setAsked] = useState(0)

  const chosen = read(typed, today)
  const [first, second] = [read(a, today), read(b, today)]
  // A year being retyped keeps the last valid answer on screen rather than emptying the page.
  const [year, setYear] = useState(1789)
  if ('year' in chosen && chosen.year !== year) setYear(chosen.year)
  const [from, to] = centuryBounds(year)
  const millennium = millenniumOf(year)

  return (
    <div className="grid gap-5">
      <ToolSection
        title="Dans quel siècle ?"
        lead="Écris une année : la frise la place, et te montre comment trouver son siècle."
        presentation="explorer"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <YearField
            label="Année"
            value={typed}
            error={'error' in chosen ? chosen.error : undefined}
            onChange={setTyped}
          />
          <div role="status" className="grid content-start gap-1 text-ink">
            <p className="font-display text-3xl font-black">
              <Century year={year} />
            </p>
            <p>
              {toRoman(millennium)}
              <sup>{millennium === 1 ? 'er' : 'e'}</sup> millénaire
              {year < 0 ? ' av. J.-C.' : ''}, {periodOf(year).label}
            </p>
            <p className="text-sm text-ink-muted">
              De {formatYear(from)} à {formatYear(to)}
            </p>
          </div>
        </div>
        <ol className="grid list-decimal gap-1 pl-5 text-ink">
          {centuryRule(year).map((step) => (
            <li key={step}>{unbroken(typo(step))}</li>
          ))}
        </ol>
        <Frise spec={friezeFor(year, today)} />
        <p className="text-sm text-ink-muted">
          Les limites entre les périodes sont des choix d’historiens : on en discute encore.
        </p>
      </ToolSection>

      <ToolSection title="Combien d’années entre deux dates ?" presentation="explorer">
        <div className="grid gap-5 sm:grid-cols-2">
          <YearField
            label="Première date"
            value={a}
            error={'error' in first ? first.error : undefined}
            onChange={setA}
          />
          <YearField
            label="Deuxième date"
            value={b}
            error={'error' in second ? second.error : undefined}
            onChange={setB}
          />
        </div>
        <div role="status" className="grid gap-1 text-ink">
          {'year' in first && 'year' in second && (
            <>
              <p className="font-display text-2xl font-black">
                {yearsBetween(first.year, second.year).toLocaleString('fr-FR')}{' '}
                {yearsBetween(first.year, second.year) > 1 ? 'ans' : 'an'}
              </p>
              <p>{unbroken(gapRule(first.year, second.year))}</p>
            </>
          )}
        </div>
      </ToolSection>

      <ToolSection
        title="Le défi"
        lead="Une année est tirée au hasard. À toi de trouver son siècle."
        presentation="explorer"
      >
        <ToolQuiz
          question={
            question && {
              key: String(asked),
              prompt: unbroken(typo(`Dans quel siècle est l’année ${formatYear(question.year)} ?`)),
              choices: question.choices.map((c) => ({
                id: String(c),
                label: `${centuryChoice(c)}${question.year < 0 ? ' av. J.-C.' : ''}`,
              })),
              answer: String(question.answer),
              // The bounds give the answer away: they come with the rule, not before a try.
              explanation: centuryRule(question.year),
            }
          }
          onNext={() => {
            setQuestion(centuryQuestion(rng, question?.year))
            setAsked(asked + 1)
          }}
        />
      </ToolSection>
    </div>
  )
}
