'use client'

import { useEffect, useId, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { unbroken } from '@/lib/unbroken'

import { PILL, PILL_OFF, PILL_ON, typo } from './tool-parts'

/** One question of a tool: its prompt, its choices, and why the answer is what it is. */
export type QuizQuestion = {
  key: string
  prompt: React.ReactNode
  choices: readonly { id: string; label: string }[]
  answer: string
  explanation: readonly string[]
}

/**
 * A challenge with choices. No score and no count: a wrong answer opens the explanation, and the
 * student stops when they like (ADR 0069).
 */
export function ToolQuiz({
  question,
  onNext,
  children,
}: {
  question: QuizQuestion | null
  onNext: () => void
  children?: React.ReactNode
}) {
  if (!question) {
    return (
      <div>
        <Button type="button" onClick={onNext}>
          Commencer le défi
        </Button>
      </div>
    )
  }
  return (
    <div className="grid gap-4">
      {children}
      <Question key={question.key} question={question} onNext={onNext} />
    </div>
  )
}

function Question({ question, onNext }: { question: QuizQuestion; onNext: () => void }) {
  const [tried, setTried] = useState<string[]>([])
  const next = useRef<HTMLButtonElement>(null)
  const prompt = useRef<HTMLParagraphElement>(null)
  const id = useId()
  const right = tried.includes(question.answer)

  // The focus follows the exchange: the new question, then « Question suivante ».
  useEffect(() => prompt.current?.focus({ preventScroll: true }), [])
  useEffect(() => {
    if (right) next.current?.focus()
  }, [right])

  return (
    <div className="grid gap-4">
      <p ref={prompt} id={id} tabIndex={-1} className="font-bold text-ink focus:outline-none">
        {question.prompt}
      </p>
      <div role="group" aria-labelledby={id} className="flex flex-wrap gap-2">
        {question.choices.map((c) => {
          const wrong = tried.includes(c.id) && c.id !== question.answer
          return (
            <button
              key={c.id}
              type="button"
              disabled={right || wrong}
              onClick={() => setTried([...tried, c.id])}
              className={`${PILL} ${right && c.id === question.answer ? PILL_ON : PILL_OFF} ${wrong ? 'line-through' : ''}`}
            >
              {c.label}
            </button>
          )
        })}
      </div>
      <div role="status" className="grid gap-1 text-ink empty:hidden">
        {right && (
          <p className="flex items-center gap-2 font-bold">
            <Icon name="check" weight="bold" size={20} className="shrink-0 text-success" />
            {typo('Bien vu !')}
          </p>
        )}
        {!right && tried.length > 0 && (
          <p className="font-bold">Presque. Lis l’explication, puis essaie encore.</p>
        )}
        {tried.length > 0 &&
          question.explanation.map((line) => (
            <p key={line} className="text-sm">
              {unbroken(typo(line))}
            </p>
          ))}
      </div>
      {right && (
        <div>
          <Button ref={next} type="button" onClick={onNext}>
            Question suivante
          </Button>
        </div>
      )}
    </div>
  )
}
