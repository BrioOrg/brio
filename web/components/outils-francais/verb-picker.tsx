'use client'

import { useState } from 'react'
import { findVerb, foldVerb, suggestVerbs, type Verb } from '@brio/content'

import { Button } from '@/components/ui/button'
import { TextInput } from '@/components/ui/text-input'

import { PILL, PILL_OFF, PILL_ON } from '@/components/outils/tool-parts'

const COMMON = ['être', 'avoir', 'aller', 'faire', 'venir', 'prendre', 'finir', 'manger']

/** Said for a verb the machine does not know: it never guesses one. */
export function unknownVerb(text: string): string {
  if (/^(?:se |s['’])/i.test(text.trim())) {
    return 'La machine ne conjugue pas encore les verbes pronominaux, comme « se laver ».'
  }
  return `Je ne connais pas le verbe « ${text.trim()} ». Vérifie que tu l’as écrit à l’infinitif.`
}

/** The verb to conjugate: typed, with suggestions, or picked among the most useful ones. */
export function VerbPicker({
  verb,
  label = 'Verbe à l’infinitif',
  common = true,
  onChange,
}: {
  verb: Verb
  label?: string
  common?: boolean
  onChange: (verb: Verb) => void
}) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string>()
  const suggestions = suggestVerbs(text)

  function choose(chosen: Verb) {
    onChange(chosen)
    setText('')
    setError(undefined)
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (text.trim() === '') return
    const found = findVerb(text)
    if (found) choose(found)
    else setError(unknownVerb(text))
  }

  return (
    <div className="grid gap-3">
      <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
        <TextInput
          label={label}
          value={text}
          placeholder={verb.infinitive}
          error={error}
          onChange={(e) => {
            setText(e.target.value)
            setError(undefined)
          }}
          maxLength={30}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 sm:max-w-sm"
        />
        <Button type="submit" variant="secondary" className={error ? 'self-center' : ''}>
          Conjuguer
        </Button>
      </form>
      <p role="status" className="sr-only">
        {text.trim() !== '' &&
          (suggestions.length === 0
            ? 'Aucun verbe proposé'
            : `${suggestions.length} verbe${suggestions.length > 1 ? 's' : ''} proposé${suggestions.length > 1 ? 's' : ''}`)}
      </p>
      {(suggestions.length > 0 || common) && (
        <div
          role="group"
          aria-label={suggestions.length > 0 ? 'Verbes proposés' : 'Verbes à connaitre'}
          className="flex flex-wrap gap-2"
        >
          {(suggestions.length > 0
            ? suggestions
            : COMMON.flatMap((name) => findVerb(name) ?? [])
          ).map((v) => {
            const chosen = foldVerb(v.infinitive) === foldVerb(verb.infinitive)
            return (
              <button
                key={v.infinitive}
                type="button"
                aria-pressed={chosen}
                onClick={() => choose(v)}
                className={`${PILL} ${chosen ? PILL_ON : PILL_OFF}`}
              >
                {v.infinitive}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
