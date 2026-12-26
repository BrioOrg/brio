import { z } from 'zod'
import { BLOCS, type Bloc } from './cours-editeur'
import { requestExercise, type WrittenExerciseDraft } from './exercices-rediges'

const endpoint = '/api/prof/bibliotheque'
export type WrittenBlock = Omit<WrittenExerciseDraft, 'coursId' | 'titre' | 'echeance'> & {
  type: 'written'
}
export type ExerciseBlock = (Bloc & { type: 'exercise' }) | WrittenBlock
const resource = z.object({
  id: z.string().uuid(),
  titre: z.string(),
  niveauCode: z.string(),
  matiereCode: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  block: z
    .discriminatedUnion('type', [
      z
        .object({ type: z.literal('exercise'), id: z.string(), exerciseType: z.string() })
        .passthrough(),
      z
        .object({
          type: z.literal('written'),
          enonce: z.string(),
          corrige: z.string(),
          modeCorrection: z.enum(['enseignant', 'ia', 'automatique']),
        })
        .passthrough(),
    ])
    .transform((b) => b as ExerciseBlock),
})
export type LibraryExercise = z.infer<typeof resource>
export type ExerciseInput = Pick<LibraryExercise, 'titre' | 'niveauCode' | 'matiereCode' | 'block'>
export function listExercises() {
  return requestExercise(endpoint, resource.array())
}
export function saveExercise(body: ExerciseInput, id?: string) {
  return requestExercise(id ? endpoint + '/' + id : endpoint, resource, {
    method: id ? 'PUT' : 'POST',
    body,
  })
}
export function archiveExercise(id: string) {
  return requestExercise(endpoint + '/' + id, z.void(), { method: 'DELETE' })
}
// « writing » is read by nobody but its author: what a teacher assigns is « Réponse rédigée ».
export const formats = BLOCS.filter((b) => b.type === 'exercise' && b.exerciseType !== 'writing')
export function formatName(block: ExerciseBlock) {
  return block.type === 'written'
    ? 'Réponse rédigée'
    : (formats.find((f) => f.exerciseType === block.exerciseType)?.label ?? 'Exercice')
}

export type LibraryItem = {
  titre?: string
  niveauCode?: string
  matiereCode?: string
  updatedAt?: string
  createdAt?: string
}
export const initialFilters = {
  query: '',
  level: '',
  subject: '',
  period: '',
  from: '',
  to: '',
  sort: 'updatedAt',
}
export type Filters = typeof initialFilters
function normalize(value = '') {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}
function midnight(date: string) {
  return new Date(date + 'T00:00:00')
}
export function filterItems<T extends LibraryItem>(items: T[], f: Filters, now = new Date()) {
  const term = normalize(f.query)
  let start: Date | undefined, end: Date | undefined
  if (f.period === 'custom') {
    if (f.from) start = midnight(f.from)
    if (f.to) {
      end = midnight(f.to)
      end.setDate(end.getDate() + 1)
    }
  } else if (f.period) {
    start = new Date(now)
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - Number(f.period) + 1)
    end = new Date(now)
    end.setHours(24, 0, 0, 0)
  }
  const date = (item: T) =>
    Date.parse((f.sort === 'createdAt' ? item.createdAt : item.updatedAt) ?? '') || 0
  return items
    .filter((item) => {
      if (
        (f.level && item.niveauCode !== f.level) ||
        (f.subject && item.matiereCode !== f.subject) ||
        !normalize(item.titre).includes(term)
      )
        return false
      const modified = Date.parse(item.updatedAt ?? '')
      return (!start || modified >= +start) && (!end || modified < +end)
    })
    .sort((a, b) =>
      f.sort === 'title'
        ? (a.titre ?? '').localeCompare(b.titre ?? '', 'fr', { numeric: true })
        : date(b) - date(a)
    )
}
