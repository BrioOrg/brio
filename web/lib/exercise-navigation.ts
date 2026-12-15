import type { WrittenExercise } from './exercices-rediges'
import { writtenExerciseLessonHref } from './exercices-rediges'

/** Return contexts are local, source-specific list addresses, never arbitrary redirect URLs. */
export function exerciseReturnHref(exercise: WrittenExercise, candidate: unknown): string {
  const course = writtenExerciseLessonHref(exercise)
  const fallback = course === '/explorer' ? '/explorer/exercices' : `${course}?onglet=exercices`
  if (typeof candidate !== 'string' || !candidate.startsWith('/') || candidate.startsWith('//')) {
    return fallback
  }
  try {
    const url = new URL(candidate, 'https://brio.invalid')
    if (url.origin !== 'https://brio.invalid' || url.hash) return fallback
    const library = exercise.coursId ? '/ma-classe/exercices' : '/explorer/exercices'
    const allowed =
      url.pathname === course
        ? ['onglet']
        : url.pathname === library
          ? exercise.coursId
            ? ['matiere', 'classe']
            : ['matiere', 'niveau']
          : []
    if (allowed.length === 0) return fallback
    for (const [key, value] of url.searchParams) {
      if (!allowed.includes(key) || url.searchParams.getAll(key).length !== 1) return fallback
      if (!/^[\p{L}\p{N}_-]{1,100}$/u.test(value)) return fallback
    }
    if (url.pathname === course && url.searchParams.get('onglet') !== 'exercices') return fallback
    return `${url.pathname}${url.search}`
  } catch {
    return fallback
  }
}
