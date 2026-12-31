'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import {
  findSentence,
  frameGroup,
  judge,
  moveTile,
  observeMove,
  plainText,
  removeTile,
  replaceTile,
  restoreTile,
  startBench,
  tileText,
  visibleTiles,
  WORKSHOP_SENTENCES,
  type Bench,
  type Removal,
  type WorkshopSentence,
} from '@brio/content'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { SelectInput } from '@/components/ui/select-input'

import { NameGroups } from './name-groups'
import { PillChoice, ToolSection, typo, type Presentation } from '@/components/outils/tool-parts'
import { TransformSentence } from './transform-sentence'
import { useTileDrag } from './use-tile-drag'
import { useToolMotion } from '@/components/outils/use-tool-motion'

type Level = WorkshopSentence['level']
const LEVELS: readonly Level[] = ['6e', '5e', '4e']

const STATUS: Record<Removal, { label: string; icon: string; tone: string }> = {
  free: { label: 'La phrase se dit.', icon: 'check', tone: 'text-success' },
  changed: { label: 'La phrase se dit, mais son sens change.', icon: 'info', tone: 'text-info' },
  broken: {
    label: 'La phrase ne se dit pas.',
    icon: 'warning-circle',
    tone: 'text-feedback-incorrect',
  },
}

/** What the student has seen of a group, one line per test. */
type Test = 'remove' | 'move' | 'replace' | 'frame'
type Observations = Readonly<Record<string, string>>

/**
 * The sentence workshop (ADR 0066): the groups of a sentence, and the tests that tell what each one
 * does. The results come from `@brio/content`, written by hand in its bank; nothing is sent or
 * stored.
 */
export function SentenceWorkshop({
  initialSentence,
  initialLevel = '6e',
  presentation = 'explorer',
}: {
  initialSentence?: string
  initialLevel?: Level
  presentation?: Presentation
}) {
  const [sentence, setSentence] = useState<WorkshopSentence>(
    () =>
      findSentence(initialSentence) ??
      WORKSHOP_SENTENCES.find((s) => s.level === initialLevel) ??
      WORKSHOP_SENTENCES[0]
  )
  const explorer = presentation === 'explorer'
  const inLevel = WORKSHOP_SENTENCES.filter((s) => s.level === sentence.level)

  const picker = (
    <div className="grid grid-cols-1 gap-4">
      <PillChoice
        label="Niveau"
        value={sentence.level}
        options={LEVELS.map((level) => ({ value: level, label: level }))}
        onChange={(level) => setSentence(WORKSHOP_SENTENCES.find((s) => s.level === level)!)}
      />
      <div className="flex flex-wrap items-end gap-3">
        <SelectInput
          label="Phrase"
          value={sentence.id}
          onChange={(e) => {
            const chosen = findSentence(e.target.value)
            if (chosen) setSentence(chosen)
          }}
          className="w-full min-w-0 sm:w-auto sm:flex-1"
        >
          {inLevel.map((s) => (
            <option key={s.id} value={s.id}>
              {plainText(s)}
            </option>
          ))}
        </SelectInput>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setSentence(inLevel[(inLevel.indexOf(sentence) + 1) % inLevel.length])}
        >
          Phrase suivante
        </Button>
      </div>
    </div>
  )

  // A new sentence starts everything again: the bench, what was seen, the names given.
  const work = <Work key={sentence.id} sentence={sentence} presentation={presentation} />

  if (!explorer) {
    return (
      <div className="grid grid-cols-1 gap-6 rounded-xl border-2 border-line bg-surface-panel p-4 sm:p-5">
        {work}
        <ToolSection title="Essayer une autre phrase" presentation={presentation}>
          {picker}
        </ToolSection>
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-5">
      <ToolSection title="Choisis une phrase" presentation={presentation}>
        {picker}
      </ToolSection>
      {work}
    </div>
  )
}

function Work({
  sentence,
  presentation,
}: {
  sentence: WorkshopSentence
  presentation: Presentation
}) {
  const { groups } = sentence
  const [bench, setBench] = useState<Bench>(() => startBench(sentence))
  const [selected, setSelected] = useState<number | null>(null)
  /** What the last test says, when the state of the bench does not say it. */
  const [note, setNote] = useState<string | null>(null)
  const [framed, setFramed] = useState<string | null>(null)
  const [seen, setSeen] = useState<Observations>({})
  const { finish, slideFrom } = useToolMotion(presentation === 'explorer')

  const tiles = visibleTiles(sentence, bench)
  const verdict = judge(sentence, bench)
  const aside = groups
    .map((_, i) => i)
    .filter((i) => bench.removed.includes(i) || bench.replaced.includes(i))

  // Tiles slide from their former place. Positions are read before and after each change.
  const elements = useRef(new Map<number, HTMLButtonElement>())
  const before = useRef(new Map<number, { x: number; y: number }>())
  const readPlaces = () => {
    before.current = new Map(
      [...elements.current].map(([i, el]) => [i, { x: el.offsetLeft, y: el.offsetTop }])
    )
  }
  useLayoutEffect(() => {
    for (const [i, el] of elements.current) {
      const old = before.current.get(i)
      if (!old) continue
      const x = old.x - el.offsetLeft
      const y = old.y - el.offsetTop
      if (x !== 0 || y !== 0) slideFrom(el, x, y)
    }
    before.current = new Map()
  }, [bench, slideFrom])

  const observe = (index: number, test: Test, text: string) =>
    setSeen((s) => ({ ...s, [`${index}-${test}`]: text }))

  function change(next: Bench, said: string | null = null) {
    readPlaces()
    setBench(next)
    setNote(said)
    setFramed(null)
  }

  function move(index: number, to: number) {
    const next = moveTile(sentence, bench, index, to)
    if (next === bench) return
    const result = observeMove(sentence, bench, next, index)
    if (result === 'moves') observe(index, 'move', 'se déplace')
    if (result === 'stays') observe(index, 'move', 'ne quitte pas sa place')
    change(next)
  }

  function remove(index: number) {
    const { removal } = groups[index]
    observe(
      index,
      'remove',
      {
        free: 'se supprime',
        changed: 'se supprime, mais le sens change',
        broken: 'ne se supprime pas',
      }[removal]
    )
    change(removeTile(bench, index))
    setSelected(null)
  }

  function replace(index: number) {
    const { text, pronoun } = groups[index]
    if (!pronoun) {
      observe(index, 'replace', 'aucun pronom ici')
      setFramed(null)
      setNote(
        groups[index].role === 'verb'
          ? 'Un pronom ne remplace pas ce groupe.'
          : `Aucun pronom courant ne remplace « ${text} » dans cette phrase.`
      )
      return
    }
    observe(index, 'replace', `devient « ${pronoun.word} »`)
    change(
      replaceTile(sentence, bench, index),
      pronoun.verb
        ? `« ${text} » devient « ${pronoun.word} », et le pronom se place avant le verbe.`
        : `« ${text} » devient « ${pronoun.word} ».`
    )
    if (pronoun.verb) setSelected(null)
  }

  function frame(index: number) {
    const result = frameGroup(sentence, index)
    setFramed(result?.text ?? null)
    if (!result) {
      observe(index, 'frame', 'ne s’encadre pas')
      setNote('« C’est… qui » et « C’est… que » ne vont pas avec ce groupe.')
      return
    }
    observe(index, 'frame', `« C’est… ${result.word} »`)
    setNote(
      result.word === 'qui'
        ? 'Ce groupe s’encadre par « C’est… qui ».'
        : 'Ce groupe s’encadre par « C’est… que » : « qui » ne marche pas.'
    )
  }

  const drag = useTileDrag(
    () =>
      tiles.flatMap((index) => {
        const el = elements.current.get(index)
        return el ? [{ index, el }] : []
      }),
    move
  )

  const rank = selected === null ? -1 : tiles.indexOf(selected)
  const none = selected === null || rank < 0
  const changed = aside.length > 0 || bench.order.some((i, at) => i !== at)
  const status = STATUS[verdict.status]
  const messages = framed || note ? [note ?? ''] : verdict.messages
  const lines = groups.flatMap((g, i) => {
    const facts = (['remove', 'move', 'replace', 'frame'] as const).flatMap(
      (t) => seen[`${i}-${t}`] ?? []
    )
    return facts.length > 0 ? [{ text: g.text, facts }] : []
  })

  return (
    // Budget rule 4: any press ends the running animations before it acts.
    <div
      className="grid min-w-0 grid-cols-1 gap-5"
      onPointerDownCapture={finish}
      onKeyDownCapture={finish}
    >
      <ToolSection
        title="Teste les groupes"
        lead="Touche un groupe, puis choisis un test. Tu peux aussi le faire glisser."
        presentation={presentation}
      >
        <div role="group" aria-label="Groupes de la phrase" className="flex flex-wrap gap-2 py-2">
          {tiles.map((i) => (
            <button
              key={i}
              ref={(el) => {
                if (el) elements.current.set(i, el)
                else elements.current.delete(i)
              }}
              type="button"
              aria-pressed={selected === i}
              onClick={() => {
                if (!drag.swallowClick()) setSelected(selected === i ? null : i)
              }}
              {...drag.handlers(i)}
              className={`relative min-h-12 max-w-full cursor-grab touch-pan-y rounded-lg border-2 px-4 py-2 text-left font-display text-xl font-black select-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:cursor-grabbing ${
                selected === i
                  ? 'border-ink bg-ink text-surface-page'
                  : 'border-ink bg-surface-page text-ink'
              }`}
            >
              {tileText(sentence, bench, i)}
            </button>
          ))}
        </div>

        <div role="group" aria-label="Tests" className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            aria-label="Déplacer vers la gauche"
            disabled={none || rank === 0}
            onClick={() => move(selected!, rank - 1)}
          >
            <Icon name="arrow-left" size={20} weight="bold" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            aria-label="Déplacer vers la droite"
            disabled={none || rank === tiles.length - 1}
            onClick={() => move(selected!, rank + 1)}
          >
            <Icon name="arrow-right" size={20} weight="bold" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={none || tiles.length === 1}
            onClick={() => remove(selected!)}
          >
            Supprimer
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={none || bench.replaced.includes(selected!)}
            onClick={() => replace(selected!)}
          >
            Remplacer par un pronom
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={none}
            onClick={() => frame(selected!)}
          >
            Encadrer par « C’est… »
          </Button>
        </div>

        {(aside.length > 0 || changed) && (
          <div role="group" aria-label="Revenir en arrière" className="flex flex-wrap gap-2">
            {aside.map((i) => (
              <Button
                key={i}
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => change(restoreTile(bench, i))}
              >
                <Icon name="plus" size={16} weight="bold" />
                Remettre « {groups[i].text} »
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                change(startBench(sentence))
                setSelected(null)
              }}
            >
              <Icon name="arrow-counter-clockwise" size={16} />
              Phrase de départ
            </Button>
          </div>
        )}

        <div
          role="status"
          className="grid gap-2 rounded-lg border-2 border-line bg-surface-page p-4 text-ink"
        >
          <p className="font-display text-xl font-black break-words">
            {typo(framed ?? verdict.text)}
          </p>
          {!framed && (
            <p className="flex items-center gap-2 font-bold">
              <Icon
                name={status.icon}
                size={20}
                weight="bold"
                className={`shrink-0 ${status.tone}`}
              />
              {status.label}
            </p>
          )}
          {messages.filter(Boolean).map((m) => (
            <p key={m} className="text-sm">
              {typo(m)}
            </p>
          ))}
        </div>
      </ToolSection>

      <ToolSection title="Ce que tu as observé" presentation={presentation}>
        {lines.length === 0 ? (
          <p className="text-sm text-ink-muted">Tes tests s’écriront ici, groupe par groupe.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 text-ink sm:grid-cols-2 lg:grid-cols-4">
            {lines.map(({ text, facts }) => (
              <li key={text}>
                <strong className="font-bold">« {text} »</strong>
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {facts.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </ToolSection>
      <ToolSection
        title="Nomme les groupes"
        lead="Sers-toi de tes tests pour trouver la fonction de chacun."
        presentation={presentation}
      >
        <NameGroups sentence={sentence} />
      </ToolSection>

      <ToolSection
        title="Transforme la phrase"
        lead="Les mots nouveaux ou changés sont surlignés."
        presentation={presentation}
      >
        <TransformSentence sentence={sentence} />
      </ToolSection>
    </div>
  )
}
