'use client'

import {
  findVerb,
  hasTense,
  plainText,
  TENSE_IDS,
  TENSES,
  WORKSHOP_SENTENCES,
  type TenseId,
} from '@brio/content'

import { marqueChamp, useChamp } from '@/components/prof/problemes-du-bloc'
import type { Bloc } from '@/lib/cours-editeur'

// The settings of the two French tools placed in a course (ADR 0066).

type Props = {
  bloc: Bloc
  onModifier: (patch: Record<string, unknown>) => void
  onFocusBloc?: () => void
}

const FIELD = `w-full rounded-md border border-line bg-surface-page px-2 py-1 font-prose text-sm text-ink focus:border-accent focus:outline-none ${marqueChamp}`
const PANEL = 'flex flex-col gap-3 rounded-xl border-2 border-line bg-surface-panel p-4'

const text = (value: unknown) => (typeof value === 'string' ? value : '')

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1">
      <span className="font-display text-sm font-bold text-ink">{label}</span>
      {children}
    </label>
  )
}

function Instruction({ bloc, onModifier, onFocusBloc }: Props) {
  const { champ } = useChamp()
  return (
    <Field label="Consigne (facultative)">
      <textarea
        className={FIELD}
        value={text(bloc.consigne)}
        onChange={(e) => onModifier({ consigne: e.target.value })}
        onFocus={onFocusBloc}
        {...champ('consigne')}
      />
    </Field>
  )
}

export function ConjugaisonEditeur(props: Props) {
  const { bloc, onModifier, onFocusBloc } = props
  const { champ } = useChamp()
  const verb = findVerb(text(bloc.verb))
  // With no known verb yet, every tense is offered.
  const tenses = TENSE_IDS.filter((t) => !verb || hasTense(verb, t))
  const options = (list: readonly TenseId[]) =>
    list.map((t) => (
      <option key={t} value={t}>
        {TENSES[t].label}
      </option>
    ))

  return (
    <div className={PANEL}>
      <Field label="Verbe à l’infinitif">
        <input
          className={FIELD}
          value={text(bloc.verb)}
          onChange={(e) => onModifier({ verb: e.target.value })}
          onFocus={onFocusBloc}
          autoCapitalize="none"
          {...champ('verb')}
        />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Field label="Temps">
          <select
            className={FIELD}
            value={text(bloc.tense)}
            onChange={(e) => onModifier({ tense: e.target.value })}
            onFocus={onFocusBloc}
            {...champ('tense')}
          >
            {options(tenses)}
          </select>
        </Field>
        <Field label="Comparer avec (facultatif)">
          <select
            className={FIELD}
            value={text(bloc.compare)}
            onChange={(e) => onModifier({ compare: e.target.value || undefined })}
            onFocus={onFocusBloc}
            {...champ('compare')}
          >
            <option value="">Aucun autre temps</option>
            {options(tenses.filter((t) => t !== bloc.tense || t === bloc.compare))}
          </select>
        </Field>
      </div>
      <Instruction {...props} />
    </div>
  )
}

export function AtelierPhrasesEditeur(props: Props) {
  const { bloc, onModifier, onFocusBloc } = props
  const { champ } = useChamp()
  return (
    <div className={PANEL}>
      <Field label="Phrase de départ">
        <select
          className={FIELD}
          value={text(bloc.sentence)}
          onChange={(e) => onModifier({ sentence: e.target.value })}
          onFocus={onFocusBloc}
          {...champ('sentence')}
        >
          <option value="" disabled>
            Choisis une phrase
          </option>
          {(['6e', '5e', '4e'] as const).map((level) => (
            <optgroup key={level} label={level}>
              {WORKSHOP_SENTENCES.filter((s) => s.level === level).map((s) => (
                <option key={s.id} value={s.id}>
                  {plainText(s)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <Instruction {...props} />
    </div>
  )
}
