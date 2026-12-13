import { csrfHeaders, ensureCsrfToken, signalerSessionExpiree } from '@brio/api-client'
import { z } from 'zod'
import { CatalogueSchema, type Catalogue } from './api'
import { apiBaseUrl } from './api-base-url'

export async function getTeacherCatalogue(): Promise<Catalogue> {
  const response = await fetch(`${apiBaseUrl()}/api/catalogue?enseignant=true`)
  if (!response.ok) throw new Error('Teacher catalogue unavailable')
  return CatalogueSchema.parse(await response.json())
}

export type SubjectOption = { matiereCode: string; matiereLibelle: string }

export async function subjectOptions(): Promise<SubjectOption[]> {
  const catalogue = await getTeacherCatalogue()
  const subjects = new Map<string, SubjectOption>()
  for (const level of catalogue) {
    for (const { matiereCode, matiereLibelle } of level.matieres) {
      subjects.set(matiereCode, { matiereCode, matiereLibelle })
    }
  }
  return [...subjects.values()].sort((a, b) =>
    a.matiereLibelle.localeCompare(b.matiereLibelle, 'fr')
  )
}

async function requestSubjects(matieres?: string[]): Promise<string[]> {
  const base = apiBaseUrl()
  const response = await fetch(`${base}/api/prof/matieres`, {
    credentials: 'include',
    cache: 'no-store',
    ...(matieres !== undefined && {
      method: 'PUT',
      headers: { ...csrfHeaders(await ensureCsrfToken(base)), 'Content-Type': 'application/json' },
      body: JSON.stringify({ matieres }),
    }),
  })
  if (!response.ok) {
    if (response.status === 401) signalerSessionExpiree()
    throw new Error('Teacher subjects unavailable')
  }
  return z.array(z.string()).parse(await response.json())
}

export function getTeacherSubjects(): Promise<string[]> {
  return requestSubjects()
}

export function saveTeacherSubjects(matieres: string[]): Promise<string[]> {
  return requestSubjects(matieres)
}
