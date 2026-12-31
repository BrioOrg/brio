'use client'

import { useEffect, useId, useRef, useState } from 'react'
import {
  checkChallenge,
  makeChallenge,
  recipe,
  TENSE_IDS,
  TENSES,
  type Challenge,
  type HiddenPart,
  type TenseId,
  type Verb,
} from '@brio/content'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'

import { personLabel } from './conjugation-table'
import { typo, PillChoice } from '@/components/outils/tool-parts'

const HIDDEN_LABEL: Record<HiddenPart, string> = {
  radical: 'le radical',
  ending: 'la terminaison',
  whole: 'le verbe',
  auxiliary: 'l’auxiliaire',
  participle: 'le participe passé',
}

type Scope = 'one' | 'simple' | 'all'
const SCOPES: { value: Scope; label: string }[] = [
  { value: 'one', label: 'Le temps choisi' },
  { value: 'simple', label: 'Les temps simples' },
  { value: 'all', label: 'Tous les temps' },
]

const tensesOf = (scope: Scope, tense: TenseId): readonly TenseId[] =>
  scope === 'one'
    ? [tense]
    : scope === 'simple'
      ? TENSE_IDS.filter((t) => !('auxiliary' in TENSES[t]))
      : TENSE_IDS

/**
 * One piece hidden, one field. No score and no count: a wrong answer opens an explanation, and the
 * student stops when they like.
 */
export function ConjugationChallenge({
  verb,
  tense,
  rng = Math.random,
}: {
  verb: Verb
  tense: TenseId
  rng?: () => number
}) {
  const [scope, setScope] = useState<Scope>('one')
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [typed, setTyped] = useState('')
  const [state, setState] = useState<'open' | 'wrong' | 'right' | 'shown'>('open')
  const field = useRef<HTMLInputElement>(null)
  const next = useRef<HTMLButtonElement>(null)
  const feedback = useId()

  const done = state === 'right' || state === 'shown'

  // The focus follows the exchange: the field for a new question, « Question suivante » after it.
  useEffect(() => {
    if (challenge) field.current?.focus()
  }, [challenge])
  useEffect(() => {
    if (done) next.current?.focus()
  }, [done])

  function ask(from: Scope = scope) {
    setChallenge(makeChallenge(verb, tensesOf(from, tense), rng, challenge ?? undefined))
    setTyped('')
    setState('open')
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!challenge || done || typed.trim() === '') return
    setState(checkChallenge(challenge, typed) ? 'right' : 'wrong')
  }

  const scopes = (
    <PillChoice
      label="Temps du défi"
      value={scope}
      options={SCOPES}
      onChange={(s) => {
        setScope(s)
        if (challenge) ask(s)
      }}
    />
  )

  if (!challenge) {
    return (
      <div className="grid justify-items-start gap-4">
        {scopes}
        <Button type="button" onClick={() => ask()}>
          Commencer le défi
        </Button>
      </div>
    )
  }

  const { form, hidden } = challenge
  const whole = `${form.pronoun}${form.text}`
  // « nous sommes … »: only the instruction can say whether « nous » is feminine.
  const agrees = form.words.length > 1 && verb.auxiliary === 'être' && !verb.impersonal
  const person = personLabel(form.person, challenge.feminine)

  return (
    <div className="grid gap-4">
      {scopes}
      <form onSubmit={submit} className="grid gap-4">
        <div>
          <p className="font-bold text-ink">
            Écris {HIDDEN_LABEL[hidden]} de « {verb.infinitive} ».
          </p>
          <p className="text-sm text-ink-muted">
            {TENSES[form.tense].label}
            {form.pronoun === '' && `, à la personne de « ${person} »`}
            {agrees && `, sujet ${challenge.feminine ? 'féminin' : 'masculin'}`}
          </p>
        </div>
        <p className="flex flex-wrap items-center gap-1 font-display text-2xl font-black text-ink">
          <span className="whitespace-pre">
            {form.pronoun}
            {challenge.before}
          </span>
          <input
            ref={field}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value)
              if (state === 'wrong') setState('open')
            }}
            readOnly={done}
            aria-label={`${HIDDEN_LABEL[hidden]}, ${form.pronoun}${challenge.before}…${challenge.after}`}
            aria-describedby={feedback}
            aria-invalid={state === 'wrong' || undefined}
            maxLength={40}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="w-36 rounded-md border-2 border-ink bg-surface-page px-3 py-2 text-center text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:w-48"
          />
          <span className="whitespace-pre">{challenge.after}</span>
        </p>
        <div id={feedback} role="status" className="grid gap-1 text-ink empty:hidden">
          {state === 'right' && (
            <p className="flex items-center gap-2 font-bold">
              <Icon name="check" weight="bold" size={20} className="shrink-0 text-success" />
              Bien vu ! {whole}
            </p>
          )}
          {state === 'shown' && <p className="font-bold">On écrit : {whole}</p>}
          {state === 'wrong' && (
            <p className="font-bold">Presque. Regarde comment ce temps se forme, puis réessaie.</p>
          )}
          {(state === 'wrong' || state === 'shown') && (
            <p className="text-sm">{typo(recipe(verb, form.tense))}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {done ? (
            <Button ref={next} type="button" onClick={() => ask()}>
              Question suivante
            </Button>
          ) : (
            <>
              <Button type="submit">Vérifier</Button>
              {state === 'wrong' && (
                <Button type="button" variant="ghost" onClick={() => setState('shown')}>
                  Voir la réponse
                </Button>
              )}
            </>
          )}
        </div>
      </form>
    </div>
  )
}
