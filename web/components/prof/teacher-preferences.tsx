'use client'

import { useState, useEffect } from 'react'
import { SubjectPicker } from './subject-picker'
import {
  getTeacherSubjects,
  saveTeacherSubjects,
  subjectOptions,
  type SubjectOption,
} from '@/lib/teacher-subjects'

export function TeacherPreferences() {
  const [options, setOptions] = useState<SubjectOption[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [state, setState] = useState<'loading' | 'failed' | 'idle' | 'saving' | 'saved' | 'error'>(
    'loading'
  )
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([subjectOptions(), getTeacherSubjects()])
      .then(([subjects, codes]) => {
        if (!active) return
        setOptions(subjects)
        setSelected(codes)
        setState(subjects.length ? 'idle' : 'failed')
      })
      .catch(() => {
        if (active) setState('failed')
      })
    return () => {
      active = false
    }
  }, [attempt])

  if (state === 'loading') return <p role="status">Chargement des matières…</p>
  if (state === 'failed')
    return (
      <>
        <p role="alert">Impossible de charger vos matières.</p>
        <button
          className="bip-action mt-3"
          onClick={() => {
            setState('loading')
            setAttempt(attempt + 1)
          }}
        >
          Réessayer
        </button>
      </>
    )

  return (
    <form
      className="flex max-w-2xl flex-col items-start gap-4 rounded-xl border border-line bg-surface-panel p-5"
      onSubmit={async (event) => {
        event.preventDefault()
        if (state === 'saving') return
        setState('saving')
        try {
          setSelected(await saveTeacherSubjects(selected))
          setState('saved')
        } catch {
          setState('error')
        }
      }}
    >
      <SubjectPicker
        options={options}
        selected={selected}
        disabled={state === 'saving'}
        onChange={(codes) => {
          setSelected(codes)
          setState('idle')
        }}
      />
      <button type="submit" className="bip-action bip-primary" disabled={state === 'saving'}>
        {state === 'saving' ? 'Enregistrement…' : 'Enregistrer'}
      </button>
      {state === 'error' && <p role="alert">Impossible d’enregistrer vos matières. Réessayez.</p>}
      {state === 'saved' && <p role="status">Vos matières sont enregistrées.</p>}
    </form>
  )
}
