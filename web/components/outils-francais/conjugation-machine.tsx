'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  conjugate,
  findVerb,
  hasTense,
  PERSONS,
  personsOf,
  recipe,
  TENSE_IDS,
  TENSES,
  verbNotes,
  type Person,
  type TenseId,
  type Verb,
} from '@brio/content'

import { SelectInput } from '@/components/ui/select-input'

import { ConjugationChallenge } from './conjugation-challenge'
import { ConjugationTable, personLabel, type Column } from './conjugation-table'
import {
  PILL,
  PILL_OFF,
  PILL_ON,
  PillChoice,
  ToolSection,
  typo,
  type Presentation,
} from '@/components/outils/tool-parts'
import { useToolMotion } from '@/components/outils/use-tool-motion'
import { FormPieces } from './verb-form'
import { VerbPicker } from './verb-picker'

const MOODS = [...new Set(TENSE_IDS.map((t) => TENSES[t].mood))]

type Comparison =
  { kind: 'none' } | { kind: 'tense'; tense: TenseId } | { kind: 'verb'; verb: Verb }

/** The tense shown when a verb or a voice does not have the one that was chosen. */
const available = (verb: Verb, tense: TenseId, passive: boolean): TenseId =>
  hasTense(verb, tense, passive) ? tense : 'present'

export function TenseSelect({
  label,
  verb,
  passive = false,
  value,
  except,
  onChange,
}: {
  label: string
  verb: Verb
  passive?: boolean
  value: TenseId
  except?: TenseId
  onChange: (tense: TenseId) => void
}) {
  return (
    <SelectInput
      label={label}
      value={value}
      onChange={(e) => {
        const tense = TENSE_IDS.find((t) => t === e.target.value)
        if (tense) onChange(tense)
      }}
    >
      {MOODS.map((mood) => {
        const tenses = TENSE_IDS.filter(
          (t) => TENSES[t].mood === mood && t !== except && hasTense(verb, t, passive)
        )
        if (tenses.length === 0) return null
        return (
          <optgroup key={mood} label={mood}>
            {tenses.map((t) => (
              <option key={t} value={t}>
                {TENSES[t].label}
              </option>
            ))}
          </optgroup>
        )
      })}
    </SelectInput>
  )
}

/**
 * The conjugation machine (ADR 0066): a verb, a tense, a person, and the form comes out in pieces.
 * Everything shown is computed by `@brio/content`; nothing is sent or stored.
 */
export function ConjugationMachine({
  initialVerb = 'venir',
  initialTense = 'imparfait',
  initialCompare,
  presentation = 'explorer',
  rng,
}: {
  initialVerb?: string
  initialTense?: TenseId
  initialCompare?: TenseId
  presentation?: Presentation
  rng?: () => number
}) {
  const [verb, setVerb] = useState<Verb>(() => findVerb(initialVerb) ?? findVerb('venir')!)
  const [wantedTense, setTense] = useState<TenseId>(initialTense)
  const [wantedPerson, setPerson] = useState<Person>(3)
  const [feminine, setFeminine] = useState(false)
  const [wantsPassive, setPassive] = useState(false)
  const [comparison, setComparison] = useState<Comparison>(
    initialCompare ? { kind: 'tense', tense: initialCompare } : { kind: 'none' }
  )

  // What the student chose is kept while they go through verbs that do not have it.
  const passive = wantsPassive && verb.passive
  const tense = available(verb, wantedTense, passive)
  const persons = personsOf(verb, tense)
  const person = persons.includes(wantedPerson) ? wantedPerson : persons[0]
  const options = useMemo(() => ({ feminine, passive }), [feminine, passive])
  const form = conjugate(verb, tense, person, options)!

  const explorer = presentation === 'explorer'
  const { finish, rise } = useToolMotion(explorer)
  const pieces = useRef<HTMLUListElement>(null)
  const shown = useRef(form.pronoun + form.text)
  const written = form.pronoun + form.text
  useEffect(() => {
    if (shown.current === written) return
    shown.current = written
    if (pieces.current) rise(pieces.current.children)
  }, [written, rise])

  const columns: Column[] = [[verb, tense, options]]
  if (comparison.kind === 'tense') {
    if (hasTense(verb, comparison.tense, passive) && comparison.tense !== tense) {
      columns.push([verb, comparison.tense, options])
    }
  } else if (comparison.kind === 'verb') {
    const other = comparison.verb
    const voice = passive && other.passive
    if (hasTense(other, tense, voice)) columns.push([other, tense, { feminine, passive: voice }])
  }

  function compare(kind: Comparison['kind']) {
    if (kind === 'none') setComparison({ kind })
    else if (kind === 'verb') {
      setComparison({ kind, verb: findVerb(verb.infinitive === 'finir' ? 'partir' : 'finir')! })
    } else setComparison({ kind, tense: otherTense(verb, tense, passive) })
  }

  const heading = `« ${verb.infinitive} », ${TENSES[tense].label}`

  const settings = (
    <div className="grid gap-4">
      <TenseSelect
        label="Temps"
        verb={verb}
        passive={passive}
        value={tense}
        onChange={(next) => {
          setTense(next)
          // The two columns never show the same tense: the machine picks another neighbour.
          if (comparison.kind === 'tense' && comparison.tense === next) {
            setComparison({ kind: 'tense', tense: tense })
          }
        }}
      />
      <div className="grid gap-2">
        <span className="text-sm font-extrabold text-ink">Personne</span>
        <PillChoice
          label="Personne"
          value={person}
          onChange={setPerson}
          options={PERSONS.map((p) => ({
            value: p,
            label: personLabel(p, feminine && !verb.impersonal),
            disabled: !persons.includes(p),
          }))}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={feminine}
          onClick={() => setFeminine(!feminine)}
          className={`${PILL} ${feminine ? PILL_ON : PILL_OFF}`}
        >
          Sujet féminin
        </button>
        <button
          type="button"
          aria-pressed={passive}
          disabled={!verb.passive}
          onClick={() => setPassive(!passive)}
          className={`${PILL} ${passive ? PILL_ON : PILL_OFF}`}
        >
          Voix passive
        </button>
      </div>
      {!verb.passive && (
        <p className="text-sm text-ink-muted">
          {typo(`« ${verb.infinitive} » s’emploie sans COD, ou presque jamais à la voix passive.`)}
        </p>
      )}
    </div>
  )

  const stage = (
    <div className="grid gap-5">
      <p
        role="status"
        className="text-center font-display text-2xl font-black break-words text-ink sm:text-3xl"
      >
        {written}
        {TENSES[tense].mood === 'impératif' && ' !'}
      </p>
      <FormPieces form={form} piecesRef={pieces} />
      <div className="grid gap-2 border-t border-line pt-3 text-sm text-ink">
        <p>{typo(recipe(verb, tense, passive))}</p>
        {verbNotes(verb).map((note) => (
          <p key={note} className="text-ink-muted">
            {typo(note)}
          </p>
        ))}
      </div>
    </div>
  )

  const table = (
    <>
      <PillChoice
        label="Comparer"
        value={comparison.kind}
        onChange={compare}
        options={[
          { value: 'none', label: 'Ce temps seul' },
          { value: 'tense', label: 'Avec un autre temps' },
          { value: 'verb', label: 'Avec un autre verbe' },
        ]}
      />
      {comparison.kind === 'tense' && (
        <div className="sm:max-w-sm">
          <TenseSelect
            label="Deuxième temps"
            verb={verb}
            passive={passive}
            except={tense}
            value={columns.length > 1 ? comparison.tense : otherTense(verb, tense, passive)}
            onChange={(next) => setComparison({ kind: 'tense', tense: next })}
          />
        </div>
      )}
      {comparison.kind === 'verb' && (
        <VerbPicker
          verb={comparison.verb}
          label="Deuxième verbe"
          common={false}
          onChange={(v) => setComparison({ kind: 'verb', verb: v })}
        />
      )}
      {comparison.kind === 'verb' && columns.length === 1 && (
        <p className="text-sm text-ink-muted">
          « {comparison.verb.infinitive} » ne se conjugue pas à ce temps.
        </p>
      )}
      <ConjugationTable
        columns={columns}
        person={person}
        feminine={feminine && !columns.every(([v]) => v.impersonal)}
      />
    </>
  )

  if (!explorer) {
    return (
      <div className="grid gap-6 rounded-xl border-2 border-line bg-surface-panel p-4 sm:p-5">
        <VerbPicker verb={verb} common={false} onChange={setVerb} />
        <ToolSection title={heading} presentation={presentation}>
          {stage}
          {settings}
        </ToolSection>
        <ToolSection title="Toutes les personnes" presentation={presentation}>
          {table}
        </ToolSection>
      </div>
    )
  }

  return (
    // Budget rule 4: any press ends the running animations before it acts.
    <div className="grid gap-5" onPointerDownCapture={finish} onKeyDownCapture={finish}>
      <ToolSection title="Choisis un verbe" presentation={presentation}>
        <VerbPicker verb={verb} onChange={setVerb} />
      </ToolSection>
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <ToolSection title={heading} presentation={presentation}>
          {stage}
        </ToolSection>
        <ToolSection title="Régler la machine" presentation={presentation}>
          {settings}
        </ToolSection>
      </div>
      <ToolSection title="Toutes les personnes" presentation={presentation}>
        {table}
      </ToolSection>
      <ToolSection
        title="Le défi"
        lead="La machine cache un morceau du verbe. À toi de l’écrire."
        presentation={presentation}
      >
        <ConjugationChallenge key={verb.infinitive} verb={verb} tense={tense} rng={rng} />
      </ToolSection>
    </div>
  )
}

/** The tense most worth putting beside another: the pair students mix up. */
function otherTense(verb: Verb, tense: TenseId, passive: boolean): TenseId {
  const neighbour: Partial<Record<TenseId, TenseId>> = {
    futur: 'conditionnel-present',
    'conditionnel-present': 'futur',
    present: 'subjonctif-present',
    'subjonctif-present': 'present',
    imparfait: 'conditionnel-present',
    'passe-compose': 'plus-que-parfait',
    'plus-que-parfait': 'passe-compose',
    'passe-simple': 'imparfait',
  }
  const wanted = neighbour[tense]
  if (wanted && hasTense(verb, wanted, passive)) return wanted
  return TENSE_IDS.find((t) => t !== tense && hasTense(verb, t, passive))!
}
