#!/usr/bin/env node
/**
 * Validates chapter content files for two categories of problems:
 *
 * 1. richText delimiter balance — **bold**, *italic*, ==highlight==, $...$ inline math.
 *    An unclosed delimiter renders as raw markup for students.
 *
 * 2. Figure spec correctness — structural and geometric:
 *    - All segment/polygon/angleMark/lengthMark references name a defined point.
 *    - No duplicate point names within a figure, and no blank one: hide a construction point
 *      with dot: false / showName: false instead (#214).
 *    - Every polygon has ≥ 3 non-collinear vertices.
 *    - Every angleMark with right:true measures 90° ± 0.5° at the given coordinates.
 *    - Every lengthMark references a segment that exists.
 *    - Segments sharing the same tick count have equal Euclidean length ± 1e-6 relative.
 *    - Every circle's center and through point (if given) are defined.
 *    - arcs (ADR 0013 amendment #227): by points, center/from/to are defined, from is not the
 *      center, to is at the same distance from the center as from (± 1e-6 relative), and from
 *      and to are on different rays (a whole turn is a circle); by angles, radius > 0 and
 *      0 < endAngle − startAngle < 360. Never both forms at once.
 *    - numberLines: from < to, step > 0, labelEvery > 0 and a multiple of step.
 *    - polylines: every point is defined.
 *    - axes (repère, ADR 0013 amendment #214): on each axis from < to, from ≤ 0 ≤ to,
 *      step > 0, labelEvery a multiple of step; no coordinateSpace or numberLines alongside.
 *      Each axis has its own scale, so angleMarks, lengthMarks, circles and arcs are only allowed
 *      when both spans are equal: otherwise the drawing would not show what CI measured.
 *    - solids (perspective cavalière, ADR 0013 amendment #215): positive dimensions, reduction
 *      in ]0, 1], angle in ]0°, 180°[ and not 90°, a convex non-degenerate prism base, names in
 *      the right number (front face then back face), unique, not blank and not shared with a
 *      point; no solid in a repère or next to a number line. An assemblage (amendment #226):
 *      a rectangular plan coté of whole heights ≥ 0, with at least one cube.
 *    - transformations, vectors, lines and rays (ADR 0041; rules shared with the editor in
 *      packages/content/src/transformations.ts): named points exist, two points defining a
 *      direction are distinct, no identity (null vector, angle 0, ratio 1) nor ratio 0, rotation
 *      angle within ]−360°, 360°[, image names (A′) free, a symmetry axis drawn as a line or
 *      segment, no construction marks in a repère with unequal scales. Image points count as
 *      defined points for the other primitives.
 *
 *    - functions, readings, parameters (ADR 0038): the rules of
 *      packages/content/src/function-rules.ts, shared with the teacher editor — axes present,
 *      expressions that parse (x and the parameters only), a domain inside the x axis, a curve
 *      that enters the window, readings that can be drawn, sliders whose value is a notch.
 *
 * 3. Chart blocks (ADR 0030): exactly one series; 2 to 12 categories (6 for a pie), labels not
 *    blank and not duplicated; finite values, none negative in a bar, all positive in a pie;
 *    yMax not below the largest value; yStep positive and at most 20 graduations; no axis
 *    field (xLabel, yLabel, yMax, yStep, showValues) on a pie.
 *
 * 3b. Tree blocks (ADR 0040): at least one branch; depth ≤ 3, ≤ 6 branches per node, ≤ 12
 *    leaves; sibling labels not blank and not duplicated; probabilities written 3/5, 0,4, 25 %,
 *    an integer, ? or LaTeX between $, none above 1; numeric siblings summing exactly to 1
 *    (rationals), given ones never above 1; products only with a number on every branch; an
 *    outcome on leaves only; highlightPath leading to a leaf. Siblings with only some probabilities
 *    given are a warning, printed without failing.
 *
 * 3 bis. Solid blocks (ADR 0039): positive dimensions; a convex prism or pyramid base of 3 to 12
 *    vertices; the right number of names, none blank or repeated (sphere points included); the
 *    sphere fields only on a ball, latitudes and longitudes in range, at most 12 parallels or
 *    meridians; a section on a plane the kind has, strictly inside the solid. The rules live in
 *    packages/content/src/solid-rules.ts, shared with the teacher editor.
 *
 * 4. Scratch programmes (ADR 0031): a code block with language "scratch" must parse with the
 *    renderer's own parser (packages/content/src/scratch.ts), every faulty line reported. The
 *    `code` of a code block is never rich text, so it is not checked for delimiters: `*` is
 *    Scratch's multiplication sign there. An exercise that carries a `program` field
 *    ({ ref, inputs? }, #232) is evaluated with the renderer's own evaluator
 *    (packages/content/src/scratch-eval.ts): what the sprite says must match the answer the
 *    exercise expects, so a wrong computation in the content is a CI error.
 *
 * 4b. Worked calculations (ADR 0042): 2 to 12 lines, none blank; each line splits on its
 *    relation (balanced groups; one relation per equation line; a chain line holds none but a
 *    leading one); a focus is found in its line; an operation only on an equation line after
 *    the first, balanced, without relation; a note short and not blank. KaTeX itself runs in
 *    the web's tests (web/lib/__tests__/calcul-catalogue.test.ts): this script has no dependency.
 *
 * 4c. Calculator blocks (ADR 0049 §6): every expression is read by the calculator's own engine
 *    (packages/content/src/grapheur), together, as the student's calculator reads them, and its
 *    French message is printed at the block path; at most 8 expressions; a window neither empty
 *    nor inverted; an instruction of at most 280 characters. Rules in
 *    packages/content/src/calculatrice-rules.ts, shared with the teacher editor. The expressions
 *    are calculator lines, not rich text: their `*` is a product.
 *
 * 4d. Text extracts (ADR 0059): a source, no empty passage, every explained word present in the
 *    text; a question's `about` names an extract of the chapter and passages it has.
 *
 * 4e. Pictures (ADR 0065): a WebP file under web/public/images, credited, of the stated size and at
 *    most 300 kB; a question's `about.image` names a picture of the chapter.
 *
 * 5. Chapter id uniqueness — a chapter's `id` is its slug and must be unique across
 *    content/chapitres and content/annales (ADR 0011, #218): ingestion keys chapters
 *    on `id` alone.
 *
 * 6. Block ids (ADR 0032 §3) — a slide of the interactive mode is addressed by the id of its
 *    first block, so within one chapter block ids are unique, and none is `debut` or `fin`
 *    (reserved for the opening and closing slides; read from packages/content/src/deck.ts).
 *
 * 7. Maths tones (ADR 0037) — every `\tone{n}{…}` and figure `tone` is 1 to 4 (error). More than
 *    3 distinct tones in one block is a warning: the colour stops meaning anything. A tone in a
 *    figure that no formula of the section uses is fine (the object may be named only there).
 *    Rules read from packages/content/src/tone.ts, shared with the teacher editor.
 *
 * Scanned: content/ (excluding referentiel) + docs/schema/examples/.
 * No dependencies; it imports the Scratch parser, the reserved slide ids and the chart rules as
 * TypeScript (packages/content), so it
 * runs with Node's type stripping: `pnpm check:content` (node --experimental-strip-types). Exits non-zero on any problem.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { register } from 'node:module'
import { join, relative } from 'node:path'

let parseRichText
let parseScratch
let evaluateScratch
let strictScratchNumber
let RESERVED_DIAPO_IDS
let checkChart
let checkTones
let checkCalcul
let checkTree
let checkSolidRules
let checkFigureGeometry
let expandTransformations
let checkFunctionPlot
let checkCalculatrice
let checkExtract
let checkExtractLink
let checkPicture
let pictureUrl
let checkPickWords
let checkSentence
let checkConjugation
let checkWorkshop
let checkMap
let checkTimeline
let checkTypedBlank
let checkRewrite
// packages/content imports its own modules without an extension, as the bundlers expect; Node's
// type stripping does not guess one, so add `.ts` to the relative imports it cannot resolve.
register(
  'data:text/javascript,' +
    encodeURIComponent(
      'export async function resolve(specifier, context, next) {' +
        '  try { return await next(specifier, context) } catch (e) {' +
        "    if (specifier.startsWith('.') && !/\\.[cm]?[jt]s$/.test(specifier)) return next(specifier + '.ts', context);" +
        '    throw e } }',
    ),
)
try {
  ;({ parseRichText } = await import('../packages/content/src/rich-text.ts'))
  ;({ parseScratch } = await import('../packages/content/src/scratch.ts'))
  ;({
    evaluateScratch,
    strictNumber: strictScratchNumber,
  } = await import(
    '../packages/content/src/scratch-eval.ts'
  ))
  ;({ RESERVED_DIAPO_IDS } = await import('../packages/content/src/deck.ts'))
  ;({ checkChart } = await import('../packages/content/src/chart-rules.ts'))
  ;({ checkTones } = await import('../packages/content/src/tone.ts'))
  ;({ checkCalcul } = await import('../packages/content/src/calcul.ts'))
  ;({ checkTree } = await import('../packages/content/src/tree-rules.ts'))
  ;({ checkSolid: checkSolidRules } = await import('../packages/content/src/solid-rules.ts'))
  ;({ checkFigureGeometry, expandTransformations } = await import(
    '../packages/content/src/transformations.ts'
  ))
  ;({ checkFunctionPlot } = await import('../packages/content/src/function-rules.ts'))
  ;({ checkCalculatrice } = await import('../packages/content/src/calculatrice-rules.ts'))
  ;({ checkPicture, pictureUrl } = await import('../packages/content/src/picture.ts'))
  ;({ checkExtract, checkExtractLink } = await import('../packages/content/src/extract.ts'))
  ;({ checkPickWords } = await import('../packages/content/src/words.ts'))
  ;({ checkSentence } = await import('../packages/content/src/sentence.ts'))
  ;({ checkConjugation } = await import('../packages/content/src/conjugaison/spec.ts'))
  ;({ checkWorkshop } = await import('../packages/content/src/atelier/spec.ts'))
  ;({ checkMap } = await import('../packages/content/src/carte/map.ts'))
  ;({ checkTimeline } = await import('../packages/content/src/frise/timeline.ts'))
  ;({ checkTypedBlank, checkRewrite } = await import('../packages/content/src/typed.ts'))
} catch (e) {
  console.error(
    '✗ check-content loads packages/content as TypeScript: run `pnpm check:content`\n' +
      '  (node --experimental-strip-types scripts/check-content.mjs).\n  ' +
      e.message,
  )
  process.exit(1)
}

// --- Geometry helpers (duplicated from packages/content to keep zero dependencies) ---

function vecLen(v) {
  return Math.hypot(v.x, v.y)
}

function angleDegrees(vertex, from, to) {
  const arm1 = { x: from.x - vertex.x, y: from.y - vertex.y }
  const arm2 = { x: to.x - vertex.x, y: to.y - vertex.y }
  const l1 = vecLen(arm1)
  const l2 = vecLen(arm2)
  if (l1 < 1e-12 || l2 < 1e-12) return NaN
  const dot = arm1.x * arm2.x + arm1.y * arm2.y
  const cosA = Math.max(-1, Math.min(1, dot / (l1 * l2)))
  return (Math.acos(cosA) * 180) / Math.PI
}

function euclidean(p1, p2) {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y)
}

function isCollinear(pts) {
  if (pts.length < 3) return true
  const dx = pts[1].x - pts[0].x
  const dy = pts[1].y - pts[0].y
  for (let i = 2; i < pts.length; i++) {
    const cross = (pts[i].x - pts[0].x) * dy - (pts[i].y - pts[0].y) * dx
    if (Math.abs(cross) > 1e-9) return false
  }
  return true
}

function findSegment(name, segments) {
  return segments.find((s) => s.from + s.to === name || s.to + s.from === name)
}

const repoRoot = new URL('..', import.meta.url).pathname

const errors = []
const warnings = []

function fail(file, path, message) {
  errors.push(`${relative(repoRoot, file)} (${path}): ${message}`)
}

function warn(file, path, message) {
  warnings.push(`${relative(repoRoot, file)} (${path}): ${message}`)
}

/**
 * Checks that **,  *, == and $ delimiters are balanced in a richText string.
 * Escapes (\*, \$ and \=) are stripped before counting.
 */
function checkDelimiters(value, file, path) {
  // A highlight is asked of the parser itself: `a == b` is not one, and it cannot span a formula.
  const unclosed = parseRichText(value.replace(/\\=/g, '')).some(
    (token) => token.kind === 'text' && /==[^\s=]/.test(token.value),
  )
  if (unclosed) {
    fail(file, path, `unclosed == delimiter in: ${JSON.stringify(value)}`)
    return
  }

  // Strip escape sequences so they don't affect counts
  let s = value.replace(/\\\$/g, '').replace(/\\\*/g, '')

  // 1. Check $ balance
  const dollarCount = (s.match(/\$/g) ?? []).length
  if (dollarCount % 2 !== 0) {
    fail(file, path, `unbalanced $ delimiter (${dollarCount} found) in: ${JSON.stringify(value)}`)
    return
  }

  // 2. Remove balanced math spans, then check ** balance
  s = s.replace(/\$[^$]*\$/g, '')
  const boldMarkerCount = (s.match(/\*\*/g) ?? []).length
  if (boldMarkerCount % 2 !== 0) {
    fail(
      file,
      path,
      `unbalanced ** delimiter (${boldMarkerCount} markers found) in: ${JSON.stringify(value)}`,
    )
    return
  }

  // 3. Remove balanced bold spans, then check * balance
  s = s.replace(/\*\*[\s\S]*?\*\*/g, '')
  const italicCount = (s.match(/\*/g) ?? []).length
  if (italicCount % 2 !== 0) {
    fail(
      file,
      path,
      `unbalanced * delimiter (${italicCount} found) in: ${JSON.stringify(value)}`,
    )
  }
}

function walkStrings(node, file, path) {
  if (typeof node === 'string') {
    // Only check strings that contain potential richText markup
    if (/[*$]|==/.test(node)) {
      checkDelimiters(node, file, path)
    }
  } else if (Array.isArray(node)) {
    node.forEach((item, i) => walkStrings(item, file, `${path}[${i}]`))
  } else if (node !== null && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      // A code block's text is shown as written, never as rich text (ADR 0031).
      if (node.type === 'code' && key === 'code') continue
      // An exercise's `program` link (#232) holds an id and Scratch inputs, not rich text.
      if (node.type === 'exercise' && key === 'program') continue
      // A calculator block's expressions are calculator lines (ADR 0049), where `*` is a product.
      if (node.type === 'calculatrice' && key === 'expressions') continue
      walkStrings(value, file, path ? `${path}.${key}` : key)
    }
  }
}

// --- Figure validation ---

function checkFigureBlock(block, file, blockPath) {
  const spec = block.spec
  if (!spec || typeof spec !== 'object') {
    fail(file, blockPath + '.spec', 'figure block is missing a spec object')
    return
  }

  const points = spec.points ?? []
  const segments = spec.segments ?? []

  // Build point map
  const pointMap = new Map()
  const seenNames = new Set()
  for (let i = 0; i < points.length; i++) {
    const p = points[i]
    if (p.name.trim() === '') {
      fail(
        file,
        `${blockPath}.spec.points[${i}]`,
        'blank point name: give it a real name and hide it with "dot": false, "showName": false',
      )
    }
    if (seenNames.has(p.name)) {
      fail(file, `${blockPath}.spec.points[${i}]`, `duplicate point name "${p.name}"`)
    }
    seenNames.add(p.name)
    pointMap.set(p.name, { x: p.x, y: p.y })
  }

  // ADR 0041: images (A′) are points other primitives may name. A faulty transformation is
  // reported by checkFigureGeometry below; its images are then simply not known.
  for (const issue of checkFigureGeometry(spec)) {
    fail(file, `${blockPath}.spec.${issue.path}`, figureGeometryMessage(issue))
  }
  try {
    for (const p of expandTransformations(spec).points) {
      if (!pointMap.has(p.name)) pointMap.set(p.name, { x: p.x, y: p.y })
    }
  } catch {
    // Already reported.
  }

  function requirePt(name, path) {
    if (!pointMap.has(name)) {
      fail(file, path, `point "${name}" is not defined in spec.points`)
      return null
    }
    return pointMap.get(name)
  }

  // Segments
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    const p = `${blockPath}.spec.segments[${i}]`
    requirePt(seg.from, p + '.from')
    requirePt(seg.to, p + '.to')
  }

  // Polygons
  for (let i = 0; i < (spec.polygons ?? []).length; i++) {
    const poly = spec.polygons[i]
    const p = `${blockPath}.spec.polygons[${i}]`
    if (poly.vertices.length < 3) {
      fail(file, p, 'polygon must have at least 3 vertices')
      continue
    }
    const pts = []
    let ok = true
    for (const name of poly.vertices) {
      const pt = requirePt(name, p + '.vertices')
      if (!pt) { ok = false; break }
      pts.push(pt)
    }
    if (ok && isCollinear(pts)) {
      fail(file, p, `polygon vertices [${poly.vertices.join(', ')}] are collinear (degenerate)`)
    }
  }

  // Circles
  for (let i = 0; i < (spec.circles ?? []).length; i++) {
    const c = spec.circles[i]
    const p = `${blockPath}.spec.circles[${i}]`
    requirePt(c.center, p + '.center')
    if (c.through !== undefined) requirePt(c.through, p + '.through')
    if (c.through === undefined && c.radius === undefined) {
      fail(file, p, 'circle must have either "through" or "radius"')
    }
    if (c.through !== undefined && c.radius !== undefined) {
      fail(file, p, 'circle must not have both "through" and "radius"')
    }
  }

  // Arcs
  for (let i = 0; i < (spec.arcs ?? []).length; i++) {
    checkArc(spec.arcs[i], requirePt, file, `${blockPath}.spec.arcs[${i}]`)
  }

  // Angle marks
  for (let i = 0; i < (spec.angleMarks ?? []).length; i++) {
    const am = spec.angleMarks[i]
    const p = `${blockPath}.spec.angleMarks[${i}]`
    const vertex = requirePt(am.vertex, p + '.vertex')
    const fromPt = requirePt(am.from, p + '.from')
    const toPt = requirePt(am.to, p + '.to')
    if (!vertex || !fromPt || !toPt) continue

    if (am.right) {
      const angle = angleDegrees(vertex, fromPt, toPt)
      if (isNaN(angle)) {
        fail(file, p, `right angle at "${am.vertex}": degenerate arm (zero length)`)
      } else if (Math.abs(angle - 90) > 0.5) {
        fail(
          file,
          p,
          `right angle at "${am.vertex}" (from "${am.from}" to "${am.to}") measures ${angle.toFixed(4)}°, expected 90° ± 0.5°`,
        )
      }
    }
  }

  // Length marks
  const tickGroups = new Map() // ticks → [length, ...]
  for (let i = 0; i < (spec.lengthMarks ?? []).length; i++) {
    const lm = spec.lengthMarks[i]
    const p = `${blockPath}.spec.lengthMarks[${i}]`
    const rawSeg = findSegment(lm.segment, segments)
    if (!rawSeg) {
      fail(file, p, `segment "${lm.segment}" not found in spec.segments`)
      continue
    }
    const p1 = pointMap.get(rawSeg.from)
    const p2 = pointMap.get(rawSeg.to)
    if (!p1 || !p2) continue
    const length = euclidean(p1, p2)
    if (!tickGroups.has(lm.ticks)) tickGroups.set(lm.ticks, [])
    tickGroups.get(lm.ticks).push({ length, segment: lm.segment, path: p })
  }

  for (const [ticks, group] of tickGroups) {
    if (group.length < 2) continue
    const ref = group[0].length
    for (let j = 1; j < group.length; j++) {
      const { length, segment, path } = group[j]
      const rel = ref > 1e-12 ? Math.abs(length - ref) / ref : Math.abs(length - ref)
      if (rel > 1e-6) {
        fail(
          file,
          path,
          `lengthMark ticks=${ticks}: segment "${segment}" has length ${length.toFixed(6)} but other segments in this group have length ${ref.toFixed(6)} — they are declared equal but are not`,
        )
      }
    }
  }

  // Polylines
  for (let i = 0; i < (spec.polylines ?? []).length; i++) {
    const p = `${blockPath}.spec.polylines[${i}]`
    for (const name of spec.polylines[i].points) requirePt(name, p + '.points')
  }

  if (spec.axes) checkAxes(spec, file, `${blockPath}.spec.axes`)

  // Functions, readings and sliders (ADR 0038): shared rules, French messages.
  for (const issue of checkFunctionPlot(spec)) fail(file, `${blockPath}.spec.${issue.path}`, issue.message)

  const solidNames = new Set()
  for (let i = 0; i < (spec.solids ?? []).length; i++) {
    checkSolid(spec.solids[i], seenNames, solidNames, file, `${blockPath}.spec.solids[${i}]`)
  }
  if ((spec.solids ?? []).length > 0 && (spec.axes || (spec.numberLines ?? []).length > 0)) {
    fail(file, `${blockPath}.spec.solids`, 'a solid cannot share a figure with axes or numberLines')
  }

  // Number lines
  for (let i = 0; i < (spec.numberLines ?? []).length; i++) {
    const nl = spec.numberLines[i]
    const p = `${blockPath}.spec.numberLines[${i}]`
    if (nl.from >= nl.to) fail(file, p, `numberLine: from (${nl.from}) must be less than to (${nl.to})`)
    if (nl.step <= 0) fail(file, p, `numberLine: step must be > 0, got ${nl.step}`)
    if (nl.labelEvery !== undefined) {
      if (nl.labelEvery <= 0) {
        fail(file, p, `numberLine: labelEvery must be > 0, got ${nl.labelEvery}`)
      } else {
        const ratio = nl.labelEvery / nl.step
        if (Math.abs(ratio - Math.round(ratio)) > 1e-9) {
          fail(file, p, `numberLine: labelEvery (${nl.labelEvery}) must be a positive multiple of step (${nl.step})`)
        }
      }
    }
  }
}

function figureGeometryMessage(issue) {
  switch (issue.code) {
    case 'UNKNOWN_POINT':
      return `point "${issue.name}" is not defined in spec.points (nor an image)`
    case 'SAME_POINTS':
      return `"${issue.names[0]}" and "${issue.names[1]}" are the same point: they define no direction`
    case 'EMPTY_SOURCE':
      return 'a transformation needs at least one source point'
    case 'DUPLICATE_SOURCE':
      return `source point "${issue.name}" is listed twice`
    case 'IDENTITY':
      return `this ${issue.kind} leaves every point in place: there is no image to draw`
    case 'ZERO_RATIO':
      return 'a homothety of ratio 0 sends every point to its centre'
    case 'ANGLE_RANGE':
      return `rotation angle ${issue.angle}° must lie strictly between −360° and 360°`
    case 'IMAGE_NAME_TAKEN':
      return `image "${issue.name}" would take the name of an existing point`
    case 'CONSTRUCTION_NOT_IN_SOURCE':
      return `construction point "${issue.name}" is not in the source`
    case 'AXIS_NOT_DRAWN':
      return `the axis (${issue.names.join('')}) is not drawn: add a line or a segment through these points`
    case 'UNEQUAL_SCALES':
      return 'construction marks need equal scales on both axes (right angles, equal lengths)'
    case 'BLANK_LABEL':
      return 'blank label: remove it or write one'
    default:
      return issue.code
  }
}

// A convex polygon turns the same way at every vertex; collinear neighbours are degenerate.
function isStrictlyConvex(pts) {
  let sign = 0
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    const c = pts[(i + 2) % pts.length]
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
    if (Math.abs(cross) < 1e-9) return false
    if (sign === 0) sign = Math.sign(cross)
    else if (Math.sign(cross) !== sign) return false
  }
  return true
}

function checkSolid(solid, pointNames, solidNames, file, path) {
  const dims = { pave: ['width', 'height', 'depth'], cube: ['edge'], prisme: ['depth'], cylindre: ['radius', 'height'] }
  for (const key of dims[solid.kind] ?? []) {
    if (!(solid[key] > 0)) fail(file, path, `solid ${solid.kind}: ${key} must be > 0, got ${solid[key]}`)
  }
  if (solid.reduction !== undefined && !(solid.reduction > 0 && solid.reduction <= 1)) {
    fail(file, path, `solid: reduction must be in ]0, 1], got ${solid.reduction}`)
  }
  if (solid.angle !== undefined && !(solid.angle > 0 && solid.angle < 180 && solid.angle !== 90)) {
    fail(file, path, `solid: angle must be in ]0, 180[ and not 90 (receding edges would be vertical), got ${solid.angle}`)
  }
  if (solid.kind === 'assemblage') {
    const rows = solid.heights ?? []
    const width = rows[0]?.length ?? 0
    if (rows.length === 0 || width === 0) fail(file, path + '.heights', 'assemblage: the plan coté has no cell')
    if (rows.some((row) => row.length !== width)) {
      fail(file, path + '.heights', `assemblage: every row of the plan coté must have ${width} cells`)
    }
    const cells = rows.flat()
    if (cells.some((h) => !Number.isInteger(h) || h < 0)) {
      fail(file, path + '.heights', 'assemblage: each height is a whole number of cubes ≥ 0')
    }
    if (!cells.some((h) => h > 0)) fail(file, path + '.heights', 'assemblage: the plan coté has no cube')
  }
  let vertexCount = 0
  if (solid.kind === 'pave' || solid.kind === 'cube') vertexCount = 8
  if (solid.kind === 'prisme') {
    const base = solid.base ?? []
    vertexCount = 2 * base.length
    if (base.length < 3 || !isStrictlyConvex(base)) {
      fail(file, path + '.base', 'prism base must be a convex polygon with no three consecutive collinear vertices')
    }
  }
  if (solid.names === undefined) return
  if (solid.kind === 'cylindre' || solid.kind === 'assemblage') {
    fail(file, path + '.names', `a ${solid.kind === 'cylindre' ? 'cylinder' : 'cube assemblage'} has no vertices to name`)
    return
  }
  if (solid.names.length !== vertexCount) {
    fail(file, path + '.names', `solid ${solid.kind} has ${vertexCount} vertices (front face then back face), got ${solid.names.length} names`)
  }
  for (const name of solid.names) {
    if (name.trim() === '') fail(file, path + '.names', 'blank vertex name: omit names to draw none')
    if (solidNames.has(name)) fail(file, path + '.names', `duplicate vertex name "${name}" in this figure`)
    if (pointNames.has(name)) fail(file, path + '.names', `vertex name "${name}" is also a point name`)
    solidNames.add(name)
  }
}

function checkArc(arc, requirePt, file, path) {
  const byPoints = arc.from !== undefined || arc.to !== undefined
  const byAngles = arc.radius !== undefined || arc.startAngle !== undefined || arc.endAngle !== undefined
  const center = requirePt(arc.center, path + '.center')
  if (byPoints && byAngles) {
    fail(file, path, 'arc: give either "from" and "to", or "radius", "startAngle" and "endAngle", not both')
    return
  }
  if (byPoints) {
    const from = requirePt(arc.from, path + '.from')
    const to = requirePt(arc.to, path + '.to')
    if (!center || !from || !to) return
    const r = euclidean(center, from)
    if (r < 1e-12) {
      fail(file, path, `arc: "from" (${arc.from}) is the center`)
      return
    }
    const d = euclidean(center, to)
    if (Math.abs(d - r) / r > 1e-6) {
      fail(
        file,
        path,
        `arc: "${arc.from}" and "${arc.to}" must be at the same distance from "${arc.center}", got ${r.toFixed(6)} and ${d.toFixed(6)}`,
      )
    }
    const cross = (from.x - center.x) * (to.y - center.y) - (from.y - center.y) * (to.x - center.x)
    const dot = (from.x - center.x) * (to.x - center.x) + (from.y - center.y) * (to.y - center.y)
    if (Math.abs(cross) < 1e-9 * r * r && dot > 0) {
      fail(file, path, `arc: "${arc.from}" and "${arc.to}" are on the same ray, which makes a whole circle: use circles`)
    }
    return
  }
  if (!(arc.radius > 0)) fail(file, path, `arc: radius must be > 0, got ${arc.radius}`)
  const sweep = arc.endAngle - arc.startAngle
  if (!(sweep > 0 && sweep < 360)) {
    fail(
      file,
      path,
      `arc: endAngle (${arc.endAngle}) must be greater than startAngle (${arc.startAngle}) by less than 360 (counter-clockwise, degrees)`,
    )
  }
}

function checkAxes(spec, file, path) {
  for (const name of ['x', 'y']) {
    const axis = spec.axes[name]
    const p = `${path}.${name}`
    if (axis.from >= axis.to) fail(file, p, `axis: from (${axis.from}) must be less than to (${axis.to})`)
    if (axis.from > 0 || axis.to < 0) {
      fail(file, p, `axis: 0 must lie between from (${axis.from}) and to (${axis.to}) — the axes cross at the origin`)
    }
    if (axis.step <= 0) fail(file, p, `axis: step must be > 0, got ${axis.step}`)
    if (axis.labelEvery !== undefined && axis.step > 0) {
      const ratio = axis.labelEvery / axis.step
      if (axis.labelEvery <= 0 || Math.abs(ratio - Math.round(ratio)) > 1e-9) {
        fail(file, p, `axis: labelEvery (${axis.labelEvery}) must be a positive multiple of step (${axis.step})`)
      }
    }
  }
  if (spec.coordinateSpace) {
    fail(file, path, 'axes define the visible area: remove coordinateSpace')
  }
  if ((spec.numberLines ?? []).length > 0) {
    fail(file, path, 'a repère already draws its horizontal axis: remove numberLines')
  }
  const xSpan = spec.axes.x.to - spec.axes.x.from
  const ySpan = spec.axes.y.to - spec.axes.y.from
  if (Math.abs(xSpan - ySpan) > 1e-9) {
    for (const key of ['angleMarks', 'lengthMarks', 'circles', 'arcs']) {
      if ((spec[key] ?? []).length > 0) {
        fail(
          file,
          path,
          `${key} need the same scale on both axes, but the spans differ (x: ${xSpan}, y: ${ySpan})`,
        )
      }
    }
  }
}

// The rules live in packages/content/src/chart-rules.ts, shared with the teacher editor (#229);
// only their English wording is here.
function chartMessage(issue) {
  switch (issue.code) {
    case 'SERIES_COUNT':
      return `a chart has exactly one series for now, found ${issue.count}`
    case 'CATEGORY_COUNT':
      return `a ${issue.kind} chart needs 2 to ${issue.max} categories, found ${issue.count}`
    case 'BLANK_LABEL':
      return 'blank category label'
    case 'DUPLICATE_LABEL':
      return `duplicate category "${issue.label}"`
    case 'NON_FINITE_VALUE':
      return 'value is not a finite number'
    case 'NON_POSITIVE_PIE':
      return 'a pie sector must have a positive value'
    case 'NEGATIVE_BAR':
      return 'a bar cannot be negative (use a line for values below 0)'
    case 'PIE_AXIS_FIELD':
      return 'a pie has no axis'
    case 'YMAX_BELOW_LARGEST':
      return `yMax ${issue.yMax} is below the largest value ${issue.largest}`
    case 'YSTEP_NOT_POSITIVE':
      return 'yStep must be positive'
    case 'TOO_MANY_GRADUATIONS':
      return `${issue.graduations} graduations; at most ${issue.max}`
    default:
      return issue.code
  }
}

function checkChartBlock(block, file, path) {
  for (const issue of checkChart(block)) fail(file, `${path}.${issue.path}`, chartMessage(issue))
}

// --- Worked calculations (ADR 0042) ---
// The rules live in packages/content/src/calcul.ts, shared with the teacher editor.

function calculMessage(issue) {
  switch (issue.code) {
    case 'LINE_COUNT':
      return `a calculation has ${issue.min} to ${issue.max} lines, found ${issue.count}`
    case 'BLANK_LINE':
      return 'blank line'
    case 'UNBALANCED':
      return 'unbalanced braces, \\left…\\right or \\begin…\\end'
    case 'NO_RELATION':
      return 'an equation line needs a relation (=, <, \\leq…) outside any group'
    case 'SEVERAL_RELATIONS':
      return 'one relation per line: split the line in two'
    case 'RELATION_INSIDE':
      return 'a line of a chain of equalities is the next expression ("=" is implied); it may only start with a relation'
    case 'EMPTY_MEMBER':
      return 'a member of the relation is empty'
    case 'BLANK_NOTE':
      return 'blank note'
    case 'NOTE_TOO_LONG':
      return `note of ${issue.length} characters; at most ${issue.max} (a longer one belongs in the prose)`
    case 'FOCUS_NOT_FOUND':
      return `focus ${JSON.stringify(issue.focus)} is not in the line (or cuts a number or a command)`
    case 'OP_IN_EGALITES':
      return 'an operation on both members only makes sense in equation mode'
    case 'OP_ON_FIRST_LINE':
      return 'the first line has no operation: an operation leads to its line from the one before'
    case 'OP_INVALID':
      return 'an operation is LaTeX without relation, e.g. "-13" or "\\div 4"'
    default:
      return issue.code
  }
}

function checkCalculBlock(block, file, path) {
  for (const issue of checkCalcul(block)) fail(file, `${path}.${issue.path}`, calculMessage(issue))
}

// --- Calculator blocks (ADR 0049 §6) ---
// The rules and their French messages live in packages/content/src/calculatrice-rules.ts, shared
// with the teacher editor: an expression's message is the calculator's own.

function checkCalculatriceBlock(block, file, path) {
  for (const issue of checkCalculatrice(block)) fail(file, `${path}.${issue.path}`, issue.message)
}

// The rules live in packages/content/src/tree-rules.ts, shared with the teacher editor (ADR 0040);
// only their English wording is here.
function treeMessage(issue) {
  switch (issue.code) {
    case 'NO_BRANCH':
      return 'a tree needs at least one branch'
    case 'TOO_DEEP':
      return `a tree is at most ${issue.max} levels deep`
    case 'TOO_MANY_CHILDREN':
      return `${issue.count} branches from one node; at most ${issue.max}`
    case 'TOO_MANY_LEAVES':
      return `${issue.count} leaves; at most ${issue.max}`
    case 'BLANK_LABEL':
      return 'blank branch label'
    case 'DUPLICATE_LABEL':
      return `two sibling branches are labelled "${issue.label}"`
    case 'INVALID_PROBABILITY':
      return issue.reason === 'decimal-point'
        ? `probability "${issue.value}" uses a decimal point; write a decimal comma`
        : issue.reason === 'zero-denominator'
          ? `probability "${issue.value}" has a zero denominator`
          : `probability "${issue.value}" is not 3/5, 0,4, 25 %, an integer, ? or $LaTeX$`
    case 'PROBABILITY_ABOVE_ONE':
      return `probability "${issue.value}" is above 1`
    case 'SUM_NOT_ONE':
      return `sibling probabilities sum to ${issue.sum}, not 1`
    case 'SUM_ABOVE_ONE':
      return `the given sibling probabilities already sum to ${issue.sum}, above 1`
    case 'PARTIAL_PROBABILITIES':
      return `only ${issue.given} of ${issue.count} sibling branches carry a probability`
    case 'OUTCOME_ON_BRANCH':
      return 'only a leaf has an outcome'
    case 'PRODUCT_NEEDS_PROBABILITIES':
      return 'products need a numeric probability on every branch'
    case 'HIGHLIGHT_NOT_A_PATH':
      return 'highlightPath does not lead from the root to a leaf'
    default:
      return issue.code
  }
}

function checkTreeBlock(block, file, path) {
  for (const issue of checkTree(block)) {
    const where = `${relative(repoRoot, file)} (${path}.${issue.path})`
    if (issue.severity === 'warning') warnings.push(`${where}: ${treeMessage(issue)}`)
    else fail(file, `${path}.${issue.path}`, treeMessage(issue))
  }
}

// --- Solid blocks (ADR 0039): rules in packages/content/src/solid-rules.ts ---

function solidMessage(issue) {
  switch (issue.code) {
    case 'UNKNOWN_KIND':
      return `unknown solid kind "${issue.kind}"`
    case 'DIMENSION_NOT_POSITIVE':
      return `${issue.field} must be > 0`
    case 'BASE_SIZE':
      return `a base has 3 to ${issue.max} vertices, found ${issue.count}`
    case 'BASE_NOT_CONVEX':
      return 'the base must be a convex polygon with no three consecutive collinear vertices'
    case 'NAMES_COUNT':
      return `a ${issue.kind} takes ${issue.expected} names, found ${issue.count}`
    case 'BLANK_NAME':
      return 'blank name: omit names to draw none'
    case 'DUPLICATE_NAME':
      return `duplicate name "${issue.name}"`
    case 'SECTION_PLANE':
      return issue.kind === 'boule'
        ? 'a ball section is parallel to the equator: remove parallelTo'
        : `a ${issue.kind} has no section parallel to "${issue.plane}"`
    case 'SECTION_OUT_OF_RANGE':
      return `the section must lie strictly inside the solid: ${issue.minIncluded ? '' : 'more than '}${issue.min} ${issue.minIncluded ? '≤' : '<'} at < ${issue.max}, got ${issue.at}`
    case 'SPHERE_ONLY_FIELD':
      return `${issue.field} is for a ball only`
    case 'LATITUDE_OUT_OF_RANGE':
      return `latitude out of range, got ${issue.value}`
    case 'LONGITUDE_OUT_OF_RANGE':
      return `longitude must be between −180 and 180, got ${issue.value}`
    case 'TOO_MANY_LINES':
      return `${issue.count} lines; at most ${issue.max}`
    default:
      return issue.code
  }
}

function checkSolidBlock(block, file, path) {
  for (const issue of checkSolidRules(block)) fail(file, `${path}.${issue.path}`, solidMessage(issue))
}

// --- Scratch programmes (ADR 0031) ---

function checkScratchBlock(block, file, path) {
  const result = parseScratch(block.code)
  if (result.ok) return
  for (const { line, message } of result.errors) {
    fail(file, `${path}.code (line ${line})`, message)
  }
}

// --- "Prévoir la valeur" exercises (ADR 0031 amendment, #232) ---
//
// An exercise opts in to evaluation with a `program` field: { ref, inputs? }. `ref` is the id
// of a Scratch `code` block anywhere in the chapter; `inputs` feeds its `demander` blocks.
// check-content runs the renderer's own evaluator on that programme and compares what the
// sprite says (the last « dire ») to the answer the exercise expects, so a wrong computation
// in the content is a CI error. Linking is explicit, not positional: a reference crosses
// sections ("le programme du début"), survives a block being reordered, and never catches an
// exercise that merely follows a programme but asks something else (a distance, a shape, a
// transformation). Motion programmes (avancer/tourner) say nothing, so they are not evaluated
// this way in v1.

// The numeric answer an exercise expects, with its tolerance — or null when it carries none
// a programme can be checked against.
function expectedScratchAnswer(ex) {
  if (ex.exerciseType === 'numeric' && typeof ex.answer === 'number') {
    return { value: ex.answer, tolerance: typeof ex.tolerance === 'number' ? ex.tolerance : 0 }
  }
  if (ex.exerciseType === 'multiple-choice' && Array.isArray(ex.choices)) {
    const correct = ex.choices.filter((c) => c && c.correct)
    if (correct.length === 1) {
      // Strict: an empty or non-numeric choice is not 0.
      const n = strictScratchNumber(String(correct[0].text ?? ''))
      if (n !== null && Number.isFinite(n)) return { value: n, tolerance: 0 }
    }
  }
  return null
}

// Float noise: 1,1 * 3 is 3.3000000000000003 — the same value for a reader.
const SCRATCH_EPSILON = 1e-9

// A decimal written with a comma is a number for Brio but not for Scratch, which reads « 2,5 » as
// text: 0 in a calculation, a text in a comparison. A checked programme, and its inputs, must
// therefore write decimals with a point, or the CI would validate what Scratch does not do.
function commaDecimals(node, found = []) {
  if (Array.isArray(node)) node.forEach((n) => commaDecimals(n, found))
  else if (node !== null && typeof node === 'object') {
    if (node.kind === 'number' && typeof node.text === 'string' && node.text.includes(',')) {
      found.push(node.text)
    }
    for (const value of Object.values(node)) commaDecimals(value, found)
  }
  return found
}
const COMMA_DECIMAL = /^\s*-?\d+,\d+\s*$/

function checkScratchExercises(doc, file) {
  const programs = new Map()
  for (const section of doc.sections ?? []) {
    for (const block of section.blocks ?? []) {
      if (block.type === 'code' && block.language === 'scratch') programs.set(block.id, block)
    }
  }
  for (const section of doc.sections ?? []) {
    for (let i = 0; i < (section.blocks ?? []).length; i++) {
      const block = section.blocks[i]
      if (block.type !== 'exercise' || block.program === undefined) continue
      const path = `sections[id=${section.id}].blocks[${i}].program`
      const link = block.program
      if (typeof link !== 'object' || link === null || typeof link.ref !== 'string') {
        fail(file, path, 'program must be an object with a string "ref" (the Scratch block id)')
        continue
      }
      if (
        link.inputs !== undefined &&
        (!Array.isArray(link.inputs) ||
          link.inputs.some((v) => typeof v !== 'string' && typeof v !== 'number'))
      ) {
        fail(file, path + '.inputs', 'inputs must be an array of strings or numbers')
        continue
      }
      const program = programs.get(link.ref)
      if (!program) {
        fail(file, path + '.ref', `no Scratch programme with id "${link.ref}" in this chapter`)
        continue
      }
      const parsed = parseScratch(program.code)
      // A parse error on the programme is already reported by checkScratchBlock; don't repeat it.
      if (!parsed.ok) continue
      const expected = expectedScratchAnswer(block)
      if (!expected) {
        fail(
          file,
          path,
          'an exercise linked to a programme must be numeric, or multiple-choice with a single ' +
            'numeric correct answer, so the computed value can be compared',
        )
        continue
      }
      const commas = commaDecimals(parsed.script)
      const commaInputs = (link.inputs ?? []).filter((v) => typeof v === 'string' && COMMA_DECIMAL.test(v))
      if (commas.length > 0 || commaInputs.length > 0) {
        fail(
          file,
          path,
          `programme "${link.ref}" writes a decimal with a comma (${[...commas, ...commaInputs].join(', ')}): ` +
            'Scratch reads it as text, so write it with a point (2.5) or use whole numbers',
        )
        continue
      }
      const result = evaluateScratch(parsed.script, { inputs: link.inputs ?? [] })
      if (!result.ok) {
        fail(
          file,
          path,
          `programme "${link.ref}" cannot be evaluated: ${result.error.message} (line ${result.error.line})`,
        )
        continue
      }
      if (result.says.length === 0) {
        fail(
          file,
          path + '.ref',
          `programme "${link.ref}" says nothing (no « dire »), so there is no value to check`,
        )
        continue
      }
      const said = result.says[result.says.length - 1]
      const computed = strictScratchNumber(said)
      if (computed === null || !Number.isFinite(computed)) {
        fail(
          file,
          path,
          `programme "${link.ref}" makes the sprite say « ${said} », not a number, so it cannot be ` +
            'compared with the expected answer',
        )
        continue
      }
      const inputCount = (link.inputs ?? []).length
      if (result.inputsUsed < inputCount) {
        fail(
          file,
          path + '.inputs',
          `programme "${link.ref}" uses ${result.inputsUsed} of the ${inputCount} inputs given ` +
            '(one per « demander »): wrong programme, or inputs to remove',
        )
        continue
      }
      if (Math.abs(computed - expected.value) > expected.tolerance + SCRATCH_EPSILON) {
        fail(
          file,
          path,
          `programme "${link.ref}" makes the sprite say ${computed}, but the exercise expects ${expected.value}` +
            (expected.tolerance ? ` (± ${expected.tolerance})` : ''),
        )
        continue
      }
      // A wrong choice of a multiple-choice that equals the computed value would be marked wrong
      // while the programme says it.
      if (block.exerciseType === 'multiple-choice') {
        for (const choice of block.choices.filter((c) => c && !c.correct)) {
          const n = strictScratchNumber(String(choice.text ?? ''))
          if (n !== null && Math.abs(n - computed) <= SCRATCH_EPSILON) {
            fail(
              file,
              path,
              `programme "${link.ref}" says ${computed}, which is also the wrong choice « ${choice.text} »`,
            )
          }
        }
      }
    }
  }
}

// --- Text extracts (ADR 0059) ---
// Rules and French messages live in packages/content/src/extract.ts, shared with the editor.

// --- Pictures (ADR 0065) ---

function pictureFile(asset) {
  const url = pictureUrl(asset)
  const path = url && join(repoRoot, 'web/public', url)
  return path && existsSync(path) ? readFileSync(path) : null
}

function checkExtracts(doc, file) {
  const extracts = new Map()
  const pictures = new Set()
  for (const section of doc.sections ?? [])
    for (const block of section.blocks ?? [])
      if (block.type === 'extract') extracts.set(block.id, (block.passages ?? []).length)
      else if (block.type === 'image') pictures.add(block.id)
  for (const section of doc.sections ?? []) {
    for (let i = 0; i < (section.blocks ?? []).length; i++) {
      const block = section.blocks[i]
      const path = `sections[id=${section.id}].blocks[${i}]`
      const link =
        block.type === 'exercise' ? checkExtractLink(block.about, extracts, pictures) : null
      const issues = block.type === 'extract' ? checkExtract(block) : link ? [link] : []
      // The schema's example names a picture that is not on the site.
      if (block.type === 'image' && file.startsWith(join(repoRoot, 'content')))
        issues.push(...checkPicture(block, pictureFile(block.asset)))
      if (block.exerciseType === 'pick-words') issues.push(...checkPickWords(block))
      if (block.exerciseType === 'typed-blank') issues.push(...checkTypedBlank(block))
      if (block.exerciseType === 'rewrite') issues.push(...checkRewrite(block))
      if (block.type === 'sentence') issues.push(...checkSentence(block))
      if (block.type === 'conjugaison') issues.push(...checkConjugation(block))
      if (block.type === 'atelier-phrases') issues.push(...checkWorkshop(block))
      if (block.type === 'map') issues.push(...checkMap(block))
      if (block.type === 'timeline') issues.push(...checkTimeline(block))
      for (const issue of issues) fail(file, `${path}.${issue.path}`, issue.message)
    }
  }
}

function checkFigures(doc, file) {
  for (const section of doc.sections ?? []) {
    for (let i = 0; i < (section.blocks ?? []).length; i++) {
      const block = section.blocks[i]
      const path = `sections[id=${section.id}].blocks[${i}]`
      if (block.type === 'figure') checkFigureBlock(block, file, path)
      else if (block.type === 'chart') checkChartBlock(block, file, path)
      else if (block.type === 'calcul') checkCalculBlock(block, file, path)
      else if (block.type === 'calculatrice') checkCalculatriceBlock(block, file, path)
      else if (block.type === 'tree') checkTreeBlock(block, file, path)
      else if (block.type === 'solid') checkSolidBlock(block, file, path)
      else if (block.type === 'code' && block.language === 'scratch') checkScratchBlock(block, file, path)
    }
  }
}

// --- Maths tones (ADR 0037) ---

function checkToneBlocks(doc, file) {
  for (const section of doc.sections ?? []) {
    for (let i = 0; i < (section.blocks ?? []).length; i++) {
      const path = `sections[id=${section.id}].blocks[${i}]`
      for (const issue of checkTones(section.blocks[i]).issues) {
        if (issue.code === 'UNKNOWN_TONE') {
          fail(file, `${path}.${issue.path}`, `tone "${issue.value}" does not exist: use 1, 2, 3 or 4`)
        } else {
          warn(
            file,
            path,
            `${issue.tones.length} tones in one block (${issue.tones.join(', ')}): keep at most ${issue.max}, colour is rare and meaningful`,
          )
        }
      }
    }
  }
}

// --- Block ids (ADR 0032 §3) ---

function checkBlockIds(doc, file) {
  const seen = new Set()
  for (const section of doc.sections ?? []) {
    for (let i = 0; i < (section.blocks ?? []).length; i++) {
      const id = section.blocks[i].id
      const path = `sections[id=${section.id}].blocks[${i}].id`
      if (RESERVED_DIAPO_IDS.includes(id)) {
        fail(file, path, `"${id}" is reserved for a slide of the interactive mode`)
      }
      if (seen.has(id)) fail(file, path, `block id "${id}" is used twice in this chapter`)
      seen.add(id)
    }
  }
}

function jsonFilesUnder(dir) {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true, recursive: true })
  } catch {
    return []
  }
  return entries
    .filter((e) => e.isFile() && e.name.endsWith('.json'))
    .map((e) => join(e.parentPath, e.name))
}

// `--root <dir>` checks the JSON files under <dir> instead of the catalogue (tests use it with
// fixture chapters; CI runs without it).
const rootFlag = process.argv.indexOf('--root')
const contentFiles =
  rootFlag !== -1
    ? jsonFilesUnder(process.argv[rootFlag + 1])
    : [
        ...jsonFilesUnder(join(repoRoot, 'content')).filter((f) => !f.includes('/referentiel/')),
        ...jsonFilesUnder(join(repoRoot, 'docs/schema/examples')),
      ]

// Chapter files only: _index.json manifests and annale *.meta.json carry no chapter id.
function isChapterFile(file) {
  const rel = relative(repoRoot, file)
  return (
    (rel.startsWith('content/chapitres/') || rel.startsWith('content/annales/')) &&
    !file.endsWith('/_index.json') &&
    !file.endsWith('.meta.json')
  )
}

const writtenExerciseCatalogue = join(repoRoot, 'content/exercices-rediges/catalogue.json')

// The drawings of web/components/exercices-rediges/scenes.tsx, by name.
const writtenExerciseScenes = new Set(['jardin'])

function checkWrittenExerciseCatalogue(exercises, file) {
  if (!Array.isArray(exercises)) {
    fail(file, '', 'expected an array of written exercises')
    return
  }
  const ids = new Set()
  for (const [index, exercise] of exercises.entries()) {
    const path = `[${index}]`
    const { id, niveau, matiere, slug, enonce, corrige, scene, etapes } = exercise ?? {}
    if (typeof id !== 'string' || ids.has(id)) fail(file, path, 'missing or repeated exercise id')
    ids.add(id)
    if (![niveau, matiere, slug].every((segment) => typeof segment === 'string' && /^[a-z0-9-]+$/.test(segment))) {
      fail(file, path, 'expected a chapter level, subject and slug')
    } else {
      const chapterFile = join(repoRoot, 'content/chapitres', niveau, matiere, `${slug}.json`)
      try {
        const chapter = JSON.parse(readFileSync(chapterFile, 'utf8'))
        if (chapter.status !== 'published') fail(file, path, 'the chapter must be published')
      } catch {
        fail(file, path, `chapter not found or invalid: ${niveau}/${matiere}/${slug}`)
      }
    }
    walkStrings({ enonce, corrige }, file, path)
    if (scene !== undefined && !(typeof scene === 'string' && writtenExerciseScenes.has(scene))) {
      fail(file, path, `unknown scene: ${scene}`)
    }
    if (etapes !== undefined) {
      const text = (value) => typeof value === 'string' && value.trim() !== ''
      if (!Array.isArray(etapes) || !etapes.length || !etapes.every((e) => text(e?.texte) && text(e?.formule))) {
        fail(file, path, 'expected `etapes` to be a non-empty list of { texte, formule }')
      }
    }
  }
}

// Headings the catalogue lists chapters under (ADR 0064). A chapter without one, or with a
// misspelt one, would open a stray group in front of students.
const STRANDS = new Map([
  ['francais', ['Lire', 'Langue', 'Écrire']],
  ['histoire-geographie', ['Histoire', 'Géographie']],
])

// The text around the blanks, and the passages a student picks from or rewrites, are shown as
// written: bold there would reach the student as asterisks.
function checkPlainFields(doc, file) {
  for (const section of doc.sections ?? []) {
    for (const block of section.blocks ?? []) {
      for (const field of ['template', 'passage', 'source']) {
        if (block?.type === 'exercise' && /\*\*|==/.test(block[field] ?? '')) {
          fail(file, `${block.id}.${field}`, 'shown as plain text: no ** nor == here')
        }
      }
    }
  }
}

function checkStrand(doc, file) {
  const allowed = STRANDS.get(doc.subject)
  if (allowed && !allowed.includes(doc.strand)) {
    fail(file, 'strand', `expected one of ${allowed.join(', ')}, got ${doc.strand ?? 'nothing'}`)
  }
  if (!allowed && doc.strand !== undefined) {
    fail(file, 'strand', `${doc.subject} chapters are a single list: no strand`)
  }
}

const filesById = new Map()

let fileCount = 0
for (const file of contentFiles) {
  let doc
  try {
    doc = JSON.parse(readFileSync(file, 'utf8'))
  } catch (e) {
    errors.push(`${relative(repoRoot, file)}: invalid JSON: ${e.message}`)
    continue
  }
  try {
    if (file === writtenExerciseCatalogue) {
      checkWrittenExerciseCatalogue(doc, file)
      fileCount++
      continue
    }
    walkStrings(doc, file, '')
    checkFigures(doc, file)
    checkExtracts(doc, file)
    checkScratchExercises(doc, file)
    checkToneBlocks(doc, file)
    checkBlockIds(doc, file)
    checkPlainFields(doc, file)
    if (isChapterFile(file) && typeof doc.id === 'string') {
      checkStrand(doc, file)
      filesById.set(doc.id, [...(filesById.get(doc.id) ?? []), file])
    }
    fileCount++
  } catch (e) {
    // A check that throws is a bug in this script, not in the content: say so, don't blame JSON.
    errors.push(`${relative(repoRoot, file)}: internal error while checking: ${e.stack ?? e}`)
  }
}

for (const [id, files] of filesById) {
  if (files.length > 1) {
    errors.push(
      `chapter id "${id}" is used by ${files.length} files (ids are unique across the catalogue): ` +
        files.map((f) => relative(repoRoot, f)).join(', '),
    )
  }
}

if (warnings.length > 0) {
  console.warn(`! ${warnings.length} warning(s):`)
  for (const warning of warnings) console.warn(`  - ${warning}`)
}

if (warnings.length > 0) {
  console.warn(`! ${warnings.length} warning(s):`)
  for (const warning of warnings) console.warn(`  - ${warning}`)
}

if (errors.length > 0) {
  console.error(`✗ Content check failed (${errors.length} problem(s)):`)
  for (const error of errors) console.error(`  - ${error}`)
  process.exit(1)
}

console.log(`✓ Content checks passed in ${fileCount} file(s) (rich-text delimiters + figure specs + charts + calculations + calculators + trees + solids + Scratch programmes + maths tones + unique chapter and block ids).`)
