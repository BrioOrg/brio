import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  addedLines,
  aiguiller,
  changedLines,
  plagesAMuter,
  removedLines,
  routeOf,
} from '../lib/aiguillage.mjs'

const TASKS = {
  taches: [
    {
      id: 'eleve-ouvrir-chapitre',
      chaude: true,
      via: ['/[niveau]/[matiere]'],
      arrivee: '/[niveau]/[matiere]/[slug]',
    },
    { id: 'prof-cours', chaude: false, arrivee: '/prof/cours' },
  ],
}
const run = (paths, added = {}) =>
  aiguiller(
    paths.map((p) => (typeof p === 'string' ? { path: p, status: 'M' } : p)),
    new Map(Object.entries(added)),
    TASKS
  )
const ids = (r) => r.agents.filter((a) => a.retenu).map((a) => a.id)
const ctl = (r, id) => r.controles.find((c) => c.id === id).retenu

test('a web component change wakes the UI guardians, not contracts, pedagogy nor the backend build', () => {
  const r = run(['web/components/cours-card.tsx'])
  assert.deepEqual(ids(r), ['V1', 'V3', 'V6', 'U1', 'U7', 'S2'])
  assert.equal(ctl(r, 'backend'), false)
  assert.equal(ctl(r, 'web'), true)
  assert.match(r.agents.find((a) => a.id === 'V2').raisons[0], /aucun DTO/)
})

test('identite in the backend wakes V5, the saboteur and the backend build', () => {
  const r = run(['backend/src/main/java/fr/brio/identite/domain/Compte.java'])
  for (const id of ['V1', 'V5', 'S3']) assert.ok(ids(r).includes(id), id)
  assert.equal(ctl(r, 'backend'), true)
  assert.equal(ctl(r, 'web'), false)
})

test('an added line about XP wakes V5 outside the sensitive paths', () => {
  const r = run(['web/components/badge.tsx'], {
    'web/components/badge.tsx': ['  <span>{xp} XP</span>'],
  })
  const v5 = r.agents.find((a) => a.id === 'V5')
  assert.equal(v5.retenu, true)
  assert.match(v5.raisons.join(), /XP/)
})

test('signals in test files do not wake V5', () => {
  const r = run(['web/__tests__/badge.test.tsx'], {
    'web/__tests__/badge.test.tsx': ["it('shows 10 XP')"],
  })
  assert.equal(r.agents.find((a) => a.id === 'V5').retenu, false)
})

test('a page of a hot route wakes U6 and names the touched task for S2', () => {
  const r = run(['web/app/(eleve)/[niveau]/[matiere]/page.tsx'])
  assert.ok(ids(r).includes('U6'))
  assert.deepEqual(r.taches, ['eleve-ouvrir-chapitre'])
})

test('the root layout serves every hot route', () => {
  assert.ok(ids(run(['web/app/layout.tsx'])).includes('U6'))
  assert.ok(!ids(run(['web/app/prof/cours/page.tsx'])).includes('U6'))
})

test('docs only: a light V1 read and the mesh safeguards, nothing heavy', () => {
  const r = run(['docs/mesh/JOURNAL.md', 'docs/adr/0051-x.md'])
  assert.deepEqual(ids(r), ['V1'])
  assert.deepEqual(
    r.controles.filter((c) => c.retenu).map((c) => c.id),
    ['garde-fous']
  )
})

test('an unclassified file is read by V1 out of caution', () => {
  const r = run(['deploy/Caddyfile'])
  assert.deepEqual(ids(r), ['V1'])
  assert.deepEqual(r.nonClasses, ['deploy/Caddyfile'])
})

test('chapters wake pedagogy, the content check and e2e (the fake backend serves them)', () => {
  const r = run(['content/chapitres/5e/maths/proportionnalite.md'])
  assert.deepEqual(ids(r), ['V1', 'V4'])
  assert.equal(ctl(r, 'contenu'), true)
  assert.equal(ctl(r, 'e2e'), true)
})

test('the fake backend wakes contracts and the full e2e suite', () => {
  const r = run(['web/e2e/fake-backend.mjs'])
  assert.ok(ids(r).includes('V2'))
  assert.match(r.controles.find((c) => c.id === 'e2e').raison, /suite complète/)
})

test('a deleted test is named to V3', () => {
  const r = run([{ path: 'web/__tests__/x.test.ts', status: 'D' }])
  assert.match(r.agents.find((a) => a.id === 'V3').raisons[0], /test supprimé/)
})

test('routeOf drops route groups and the file name', () => {
  assert.equal(routeOf('web/app/(eleve)/[niveau]/page.tsx'), '/[niveau]')
  assert.equal(routeOf('web/app/layout.tsx'), '/')
  assert.equal(routeOf('web/components/x.tsx'), null)
})

test('addedLines reads a unified diff', () => {
  const m = addedLines(
    'diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1,2 @@\n-old\n+new\n+other\n+++ b/y\n+z\n'
  )
  assert.deepEqual(m.get('x'), ['new', 'other'])
  assert.deepEqual(m.get('y'), ['z'])
})

test('a Tailwind class is not analytics (tracking-tight, replay of #439)', () => {
  const r = run(['web/app/(app)/explorer/page.tsx'], {
    'web/app/(app)/explorer/page.tsx': ['<span className="tracking-tight">'],
  })
  assert.equal(r.agents.find((a) => a.id === 'V5').retenu, false)
})

test('a test-only change under web/components wakes V1 and V3, not the UI guardians', () => {
  const r = run(['web/components/__tests__/cours-card.test.tsx'])
  assert.deepEqual(ids(r), ['V1', 'V3'])
})

test('any web/lib change wakes V2, even a removed schema field (review #449)', () => {
  const r = run([{ path: 'web/lib/api.ts', status: 'M' }])
  assert.equal(r.agents.find((a) => a.id === 'V2').retenu, true)
})

test('tasks.json wakes U6 only when a hot task line changes', () => {
  const t = 'mesh/routes/tasks.json'
  assert.ok(!ids(run([t], { [t]: ['"horsNavigation": ["/x"]'] })).includes('U6'))
  assert.ok(ids(run([t], { [t]: ['{ "id": "x", "chaude": true }'] })).includes('U6'))
})

test('the mesh tooling never wakes V5 on its own regexes', () => {
  const f = 'scripts/mesh/lib/aiguillage.mjs'
  const r = run([f], { [f]: ["[/\\bxp\\b/i, 'affiche de l’XP'],"] })
  assert.equal(r.agents.find((a) => a.id === 'V5').retenu, false)
})

test('changing the AI model in application.properties wakes V5 (review #449)', () => {
  const f = 'backend/src/main/resources/application.properties'
  const r = run([f], { [f]: ['brio.ia.model=claude-x'] })
  assert.equal(r.agents.find((a) => a.id === 'V5').retenu, true)
  assert.equal(ctl(r, 'backend'), true)
})

test('the eval harness under src/test/.../ia wakes V5', () => {
  const r = run(['backend/src/test/java/fr/brio/ia/eval/TuteurEvalRunnerTest.java'])
  assert.ok(ids(r).includes('V5'))
})

test('the class chat room wakes V5 and the saboteur (replay of 0743174)', () => {
  const r = run(['web/components/messagerie/salon-de-classe.tsx'])
  for (const id of ['V5', 'S3']) assert.ok(ids(r).includes(id), id)
})

test('the middleware wakes V5, S3, V3 and S2', () => {
  const r = run(['web/middleware.ts'])
  for (const id of ['V5', 'S3', 'V3', 'S2']) assert.ok(ids(r).includes(id), id)
})

test('test support and build config wake V3', () => {
  assert.ok(
    ids(run(['backend/src/test/java/fr/brio/TestcontainersConfiguration.java'])).includes('V3')
  )
  assert.ok(ids(run(['backend/pom.xml'])).includes('V3'))
  assert.ok(ids(run(['web/next.config.ts'])).includes('V3'))
})

test('a lockfile change runs web, packages and the full e2e suite', () => {
  const r = run(['pnpm-lock.yaml'])
  for (const id of ['web', 'packages', 'e2e']) assert.equal(ctl(r, id), true, id)
  assert.ok(ids(r).includes('V1'))
})

test('a progress badge wakes V5 even without a keyword', () => {
  const r = run(['web/components/streak-badge.tsx'], {
    'web/components/streak-badge.tsx': ['<span>{n} j</span>'],
  })
  assert.ok(ids(r).includes('V5'))
})

test('a loading.tsx above a hot route wakes U6', () => {
  assert.ok(ids(run(['web/app/(app)/[niveau]/loading.tsx'])).includes('U6'))
})

// ── Texte seul et mutation (#456) ─────────────────────────────────────────────────────────
const runDiff = (files, added, removed) =>
  aiguiller(
    files.map((p) => ({ path: p, status: 'M' })),
    new Map(Object.entries(added)),
    TASKS,
    new Map(Object.entries(removed))
  )

test('a label-only change skips V2, V3, U6, S3, mutation and the full e2e suite', () => {
  const f = 'web/lib/espace-eleve.ts'
  const r = runDiff(
    [f],
    { [f]: ["  retour: 'Revenir aux cours de ta classe',"] },
    {
      [f]: ["  retour: 'Revenir à tes cours',"],
    }
  )
  assert.deepEqual(r.texteSeul, [f])
  for (const id of ['V2', 'V3', 'U6', 'S3']) assert.ok(!ids(r).includes(id), id)
  assert.equal(ctl(r, 'mutation-web'), false)
  assert.match(r.controles.find((c) => c.id === 'e2e').raison, /ciblés/)
  assert.ok(ids(r).includes('V1'))
})

test('JSX text and comments reflowed by Prettier stay text only', () => {
  const f = 'web/components/chapitre-interactif/aide-scene.tsx'
  const r = runDiff(
    [f],
    { [f]: ['// le tuteur et l’entraide', '  <p>', '    Voir les cours de ta classe', '  </p>'] },
    { [f]: ['// le tuteur et les questions', '  <p>Voir les cours du prof</p>'] }
  )
  assert.deepEqual(r.texteSeul, [f])
})

test('a removed condition is logic, not text (replay of #452 page.tsx)', () => {
  const f = 'web/app/(app)/page.tsx'
  const r = runDiff(
    [f],
    { [f]: ["{classe ? `Devoirs à rendre · ${classe}` : 'Devoirs à rendre'}"] },
    {
      [f]: [
        "{uneSeule ? (classe ? `Pour ta classe · ${classe}` : 'Pour ta classe') : 'Pour tes classes'}",
      ],
    }
  )
  assert.deepEqual(r.texteSeul, [])
})

test('a route, a number, a comparison or a return value is never text', () => {
  const f = 'web/lib/x.ts'
  const same = (a, b) => runDiff([f], { [f]: [a] }, { [f]: [b] }).texteSeul.length === 1
  assert.equal(same("href: '/ma-classe/cours'", "href: '/ma-classe'"), false)
  assert.equal(same('const max = 3', 'const max = 4'), false)
  assert.equal(same('if (n > 1 && ok) {', 'if (n > 2 && ok) {'), false)
  assert.equal(same('return a', 'return b'), false)
  assert.equal(same('const re = /Pour t(a|es) classe/', 'const re = /Devoirs/'), false)
})

test('a logic change in web/lib keeps mutation on that file only', () => {
  const a = 'web/lib/progression.ts'
  const b = 'web/lib/libelles.ts'
  const r = runDiff(
    [a, b],
    { [a]: ['  return n + 1'], [b]: ["  t: 'Cours de ta classe',"] },
    {
      [a]: ['  return n'],
      [b]: ["  t: 'Cours du prof',"],
    }
  )
  const m = r.controles.find((c) => c.id === 'mutation-web')
  assert.equal(m.retenu, true)
  assert.deepEqual(m.fichiers, [a])
  assert.ok(ids(r).includes('V3'))
})

test('an added file is never text only (nothing to compare)', () => {
  const f = 'web/lib/nouveau.ts'
  const r = aiguiller(
    [{ path: f, status: 'A' }],
    new Map([[f, ["export const t = 'Bonjour à toi'"]]]),
    TASKS
  )
  assert.deepEqual(r.texteSeul, [])
  assert.equal(ctl(r, 'mutation-web'), true)
})

test('removedLines reads a unified diff without taking the --- header', () => {
  const m = removedLines(
    'diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1,2 +1 @@\n-old\n-older\n+new\n'
  )
  assert.deepEqual(m.get('x'), ['old', 'older'])
})

test('a one-word label is text, a lowercase key is not', () => {
  const f = 'web/lib/app-sections.ts'
  const same = (a, b) => runDiff([f], { [f]: [a] }, { [f]: [b] }).texteSeul.length === 1
  assert.equal(same("    label: 'Signalements d’entraide',", "    label: 'Signalements',"), true)
  assert.equal(same("    id: 'entraide',", "    id: 'signalements',"), false)
})

const mutation = (path, status, patch) =>
  aiguiller(
    [{ path, status }],
    addedLines(patch),
    TASKS,
    removedLines(patch),
    changedLines(patch)
  ).controles.find((c) => c.id === 'mutation-web')

test('changedLines numbers added lines in the new file, with or without context', () => {
  const head = 'diff --git a/x b/x\n--- a/x\n+++ b/x\n'
  const lines = (patch) => changedLines(head + patch).get('x')
  assert.deepEqual(lines('@@ -2 +2,2 @@\n-old\n+a\n+b\n'), [
    { n: 2, texte: 'a' },
    { n: 3, texte: 'b' },
  ])
  assert.deepEqual(lines('@@ -1,3 +1,3 @@\n same\n-old\n+new\n same\n'), [{ n: 2, texte: 'new' }])
})

test('changedLines keeps the neighbours of a bare removal', () => {
  const lines = (patch) =>
    changedLines('--- a/x\n+++ b/x\n' + patch)
      .get('x')
      .map((l) => l.n)
  // Git writes « +4,0 »: what was removed stood after line 4.
  assert.deepEqual(lines('@@ -5,2 +4,0 @@\n-if (x) return\n-y()\n'), [4, 5])
  assert.deepEqual(lines('@@ -4,3 +4,2 @@\n a\n-b\n c\n'), [4, 5])
  assert.deepEqual(lines('@@ -1 +0,0 @@\n-a\n'), [1])
})

test('changedLines does not take a removed or added line for a file header', () => {
  const m = changedLines(
    '--- a/x\n+++ b/x\n@@ -3 +3 @@\n--- i\n+++ i\n@@ -9 +9 @@\n-a\n+b\n--- a/y\n+++ b/y\n@@ -1 +1 @@\n-a\n+b\n'
  )
  assert.deepEqual([...m.keys()], ['x', 'y'])
  assert.deepEqual(
    m.get('x').map((l) => l.n),
    [3, 9]
  )
})

test('plagesAMuter joins neighbours and leaves labels and comments out', () => {
  const rows = [
    '  {',
    "    type: 'conjugaison',",
    "    label: 'Machine à conjuguer',",
    '    // un commentaire',
    "  'atelier-phrases': 'Atelier de phrases',",
    "    return x ? 'Un verbe' : null",
    "    icone: '',",
  ]
  assert.deepEqual(plagesAMuter(rows.map((texte, i) => ({ n: i + 10, texte }))), [
    [10, 11],
    [15, 16],
  ])
})

test('a modified file is mutated on its changed lines only, an added one whole', () => {
  const f = 'web/lib/progression.ts'
  const patch = `--- a/${f}\n+++ b/${f}\n@@ -7 +7 @@\n-  return n\n+  return n + 1\n@@ -20,0 +21,2 @@\n+  if (a) b()\n+  c()\n`
  const m = mutation(f, 'M', patch)
  assert.deepEqual(m.mutate, [`${f}:7-7`, `${f}:21-22`])
  assert.deepEqual(m.fichiers, [f])
  assert.ok(m.cmd.endsWith(`--mutate "${f}:7-7,${f}:21-22"`))
  assert.deepEqual(mutation(f, 'A', patch).mutate, [f])
})

test('new labels beside no logic start no mutation run', () => {
  const f = 'web/lib/libelles.ts'
  const m = mutation(
    f,
    'M',
    `--- a/${f}\n+++ b/${f}\n@@ -3,0 +4 @@\n+  note: 'Ta première note',\n`
  )
  assert.equal(m.retenu, false)
  assert.deepEqual(m.mutate, [])
})

test('without line numbers, the whole file is mutated', () => {
  const m = run(['web/lib/progression.ts']).controles.find((c) => c.id === 'mutation-web')
  assert.deepEqual(m.mutate, ['web/lib/progression.ts'])
})
