'use client'

import * as Tabs from '@radix-ui/react-tabs'
import Link from 'next/link'
import { createContext, useContext, useState } from 'react'

import { useModeChapitre } from '@/components/chapitre-interactif/mode-context'
import { Icon } from '@/components/ui/icon'
import type { WrittenExerciseLesson } from '@/lib/exercices-rediges'
import { LessonWrittenExercises } from './lesson-written-exercises'

type LessonTab = 'cours' | 'exercices'
const LessonTabsContext = createContext<{
  tab: LessonTab
  setTab: (tab: LessonTab) => void
} | null>(null)

export function LessonTabsProvider({
  initialTab,
  children,
}: {
  initialTab: LessonTab
  children: React.ReactNode
}) {
  const [tab, setTab] = useState(initialTab)
  return (
    <LessonTabsContext.Provider value={{ tab, setTab }}>
      <div className="contents group/lesson" data-lesson-tab={tab}>
        {children}
      </div>
    </LessonTabsContext.Provider>
  )
}

const TAB =
  'min-h-11 rounded-pill border-2 border-line px-5 font-display font-extrabold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent data-[state=active]:border-on-tint data-[state=active]:bg-sun data-[state=active]:text-on-tint'

/** Course content stays mounted so changing tabs preserves answers and the reading position. */
export function LessonCourseTabs({
  lesson,
  title,
  initialTab = 'cours',
  enabled = true,
  children,
}: {
  lesson: WrittenExerciseLesson
  title: string
  initialTab?: 'cours' | 'exercices'
  enabled?: boolean
  children: React.ReactNode
}) {
  const [localTab, setLocalTab] = useState(initialTab)
  const shared = useContext(LessonTabsContext)
  const tab = shared?.tab ?? localTab
  const setTab = shared?.setTab ?? setLocalTab
  const mode = useModeChapitre()

  function changeTab(value: string) {
    const next = value === 'exercices' ? 'exercices' : 'cours'
    if (next === 'exercices' && mode?.mode === 'interactif') mode.basculer()
    setTab(next)
    const address = new URL(window.location.href)
    if (next === 'exercices') {
      address.searchParams.set('onglet', 'exercices')
      address.searchParams.delete('diapo')
    } else address.searchParams.delete('onglet')
    window.history.replaceState(window.history.state, '', address)
  }

  if (!enabled) return children

  return (
    <Tabs.Root value={tab} onValueChange={changeTab} className="contents">
      <Tabs.List aria-label="Contenu du cours" className="mb-5 flex flex-wrap gap-2">
        <Tabs.Trigger value="cours" className={TAB}>
          Cours
        </Tabs.Trigger>
        <Tabs.Trigger value="exercices" className={TAB}>
          Exercices
        </Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content
        value="cours"
        forceMount
        hidden={tab !== 'cours'}
        className="contents data-[state=inactive]:hidden"
      >
        {children}
      </Tabs.Content>
      <Tabs.Content value="exercices" className="space-y-5">
        <h1 className="bip-title text-ink">{title}</h1>
        <h2 className="bip-heading text-ink">Exercices</h2>
        {'slug' in lesson && (
          <Link
            href={`/entrainement/${lesson.niveau}/${lesson.matiere}/${lesson.slug}`}
            className="bip-card bip-sun flex min-h-14 items-center gap-4 p-4"
          >
            <Icon name="barbell" size={24} />
            <span className="min-w-0 flex-1 font-display text-lg font-extrabold">
              S’entraîner sur ce chapitre
            </span>
            <Icon name="arrow-right" size={20} />
          </Link>
        )}
        <LessonWrittenExercises lesson={lesson} />
      </Tabs.Content>
    </Tabs.Root>
  )
}
