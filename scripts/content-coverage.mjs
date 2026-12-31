#!/usr/bin/env node
/**
 * How far a subject's chapters cover the official programme, and what a finished chapter must
 * still fix. Complements check-content (is a file valid?) and check-competencies (do the codes
 * exist?): this one asks whether the catalogue teaches everything, with enough graded practice.
 *
 *   node scripts/content-coverage.mjs                 one line per level
 *   node scripts/content-coverage.mjs 3e              every code of the level, then its chapters
 *   node scripts/content-coverage.mjs 3e --strict     same, exit 1 while something is missing
 *   node scripts/content-coverage.mjs --chapitre <slug>   one chapter; exit 1 on a problem
 *   node scripts/content-coverage.mjs --aveugle <slug>    its exercises as a student receives them,
 *                                                     to solve again without seeing the answers
 *
 * Maths by default; add `--matiere francais` for another subject.
 *
 * Zero dependencies.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const LEVELS = ['6e', '5e', '4e', '3e']
/** Same list as backend TypesCorrigeables: the types a submission can grade. */
const GRADABLE = new Set([
  'multiple-choice',
  'short-answer',
  'numeric',
  'fill-blank',
  'pick-words',
  'typed-blank',
  'rewrite',
])
/** Types the student checks alone: known, but never graded. */
const SELF_CHECKED = new Set(['paper', 'writing'])
/** AUTHORING.md, « Volume minimum d'exercices ». */
const MIN_EXERCISES = 3
const MAX_PAPER = 2
/** ADR 0022: a chapter is complete from 80 % of ALL its exercises, ungradable ones included. */
const COMPLETION = 0.8
/** Below this many single-answer QCMs, the position of the right choice says nothing. */
const MIN_QCM_FOR_POSITION = 4
/** What a student receives: never an answer, nor an explanation that states it. */
const SERVED_FIELDS = ['id', 'exerciseType', 'prompt', 'source', 'template', 'bank', 'passage', 'unit', 'statement', 'program']

const pct = (n) => `${Math.round(n * 100)} %`

export function exercisesOf(chapter) {
  return chapter.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'exercise'))
}

const isGradable = (ex) => GRADABLE.has(ex.exerciseType)

/** Problems of one chapter that no other check reports. */
export function chapterProblems(chapter, activeCodes) {
  const exercises = exercisesOf(chapter)
  const problems = []

  const dead = exercises.filter((e) => !isGradable(e) && !SELF_CHECKED.has(e.exerciseType))
  for (const e of dead) problems.push(`${e.id} : type « ${e.exerciseType} » jamais corrigé`)

  const paper = exercises.filter((e) => SELF_CHECKED.has(e.exerciseType)).length
  if (paper > MAX_PAPER) problems.push(`${paper} exercices sans correction (${MAX_PAPER} au plus)`)

  const share = exercises.length ? exercises.filter(isGradable).length / exercises.length : 0
  if (share < COMPLETION) {
    problems.push(`impossible à terminer : ${pct(share)} d'exercices corrigés, il en faut 80 %`)
  }

  const positions = exercises
    .filter((e) => e.exerciseType === 'multiple-choice' && !e.multiple)
    .map((e) => e.choices.findIndex((c) => c.correct))
  if (positions.length >= MIN_QCM_FOR_POSITION) {
    for (const p of new Set(positions)) {
      const n = positions.filter((q) => q === p).length
      if (n / positions.length > 0.6) {
        problems.push(`la bonne réponse est en position ${p + 1} dans ${n} QCM sur ${positions.length}`)
      }
    }
  }

  for (const e of exercises.filter(isGradable)) {
    if (!e.explanation) problems.push(`${e.id} : pas d'explication`)
    for (const code of e.competencies ?? []) {
      const entry = activeCodes.get(code)
      if (entry && !entry.niveaux.includes(chapter.level)) {
        problems.push(`${e.id} : ${code} n'est pas un code de ${chapter.level}`)
      }
    }
  }
  return problems
}

/** code → { count, chapters } over published and draft chapters of the level. */
export function coverage(chapters, codes) {
  const result = new Map(codes.map((c) => [c, { count: 0, chapters: new Set() }]))
  for (const chapter of chapters) {
    for (const e of exercisesOf(chapter).filter(isGradable)) {
      for (const code of e.competencies ?? []) {
        const row = result.get(code)
        if (!row) continue
        row.count += 1
        row.chapters.add(chapter.id)
      }
    }
  }
  return result
}

/** An exercise stripped of its answers, choices sorted by text so their order says nothing. */
export function blind(exercise) {
  const out = {}
  for (const f of SERVED_FIELDS) if (exercise[f] !== undefined) out[f] = exercise[f]
  if (exercise.choices) {
    out.multiple = exercise.multiple === true
    out.choices = exercise.choices
      .map(({ text }) => text)
      .sort((a, b) => a.localeCompare(b, 'fr'))
  }
  return out
}

function main(args) {
  const root = new URL('../content/', import.meta.url)
  const read = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
  const usage = (message) => {
    console.error(`✗ ${message}`)
    return 2
  }
  let subject = 'mathematiques'
  const subjectAt = args.indexOf('--matiere')
  if (subjectAt !== -1) {
    subject = args[subjectAt + 1]
    args = args.toSpliced(subjectAt, 2)
  }
  if (!subject || !existsSync(new URL(`referentiel/${subject}-college.json`, root))) {
    return usage(`Matière inconnue : ${subject}`)
  }
  const active = new Map(
    read(`referentiel/${subject}-college.json`)
      .competences.filter((c) => !c.deprecatedSince)
      .map((c) => [c.code, c]),
  )
  const chaptersOf = (level) => {
    const dir = `chapitres/${level}/${subject}/`
    if (!existsSync(new URL(dir, root))) return []
    return readdirSync(new URL(dir, root))
      .filter((f) => f.endsWith('.json') && f !== '_index.json')
      .map((f) => read(dir + f))
  }
  const codesOf = (level) =>
    [...active.values()].filter((c) => c.niveaux.includes(level)).map((c) => c.code)

  for (const flag of ['--chapitre', '--aveugle']) {
    const at = args.indexOf(flag)
    if (at === -1) continue
    const slug = args[at + 1]
    const chapter = LEVELS.flatMap(chaptersOf).find((c) => c.id === slug)
    if (!chapter) return usage(`Chapitre inconnu : ${slug}`)
    if (flag === '--aveugle') {
      const context = chapter.sections.map((s) => ({
        section: s.title,
        // The figures and tables a question may refer to, in reading order with the exercises.
        blocks: s.blocks
          .filter((b) => ['exercise', 'figure', 'table', 'chart', 'code', 'tree', 'solid', 'map', 'timeline', 'extract', 'image'].includes(b.type))
          .map((b) => (b.type === 'exercise' ? blind(b) : b)),
      }))
      console.log(JSON.stringify(context, null, 2))
      return 0
    }
    const problems = chapterProblems(chapter, active)
    const codes = [...new Set(exercisesOf(chapter).flatMap((e) => e.competencies ?? []))]
    for (const [code, { count }] of coverage([chapter], codes)) {
      console.log(`${count < MIN_EXERCISES ? '~' : '✓'} ${String(count).padStart(2)}  ${code}`)
    }
    for (const p of problems) console.log(`✗ ${p}`)
    if (!problems.length) console.log(`✓ ${slug} : rien à signaler`)
    return problems.length ? 1 : 0
  }

  const level = args.find((a) => !a.startsWith('--'))
  if (level && !LEVELS.includes(level)) return usage(`Niveau inconnu : ${level}`)

  let missing = 0
  for (const l of level ? [level] : LEVELS) {
    const chapters = chaptersOf(l)
    const rows = [...coverage(chapters, codesOf(l))]
    const done = rows.filter(([, r]) => r.count >= MIN_EXERCISES).length
    const absent = rows.filter(([, r]) => r.count === 0).length
    const faulty = chapters
      .map((c) => [c.id, chapterProblems(c, active)])
      .filter(([, p]) => p.length)
    missing += rows.length - done + faulty.length
    console.log(
      `${l} : ${done}/${rows.length} compétences couvertes (${absent} absentes, ` +
        `${rows.length - done - absent} avec moins de ${MIN_EXERCISES} exercices), ` +
        `${chapters.length} chapitre(s), dont ${faulty.length} à corriger`,
    )
    if (!level) continue
    for (const [code, r] of rows) {
      const mark = r.count >= MIN_EXERCISES ? '✓' : r.count ? '~' : '✗'
      console.log(`  ${mark} ${String(r.count).padStart(2)}  ${code}  ${[...r.chapters].join(', ')}`)
    }
    for (const [id, problems] of faulty) {
      console.log(`  ${id}`)
      for (const p of problems) console.log(`    ✗ ${p}`)
    }
  }
  return args.includes('--strict') && missing ? 1 : 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2))
