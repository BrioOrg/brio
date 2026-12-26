// check-content on exercise fields shown as plain text: the real script on fixture chapters
// (`--root`), so markup a student would see as asterisks is proven to fail the CI.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SCRIPT = new URL('../../../../scripts/check-content.mjs', import.meta.url).pathname

function check(block: Record<string, unknown>): { ok: boolean; output: string } {
  const dir = mkdtempSync(join(tmpdir(), 'check-content-'))
  try {
    writeFileSync(
      join(dir, 'chapitre.json'),
      JSON.stringify({ id: 'fixture', sections: [{ id: 's1', blocks: [block] }] })
    )
    const run = spawnSync(
      process.execPath,
      [
        '--experimental-strip-types',
        '--disable-warning=ExperimentalWarning',
        SCRIPT,
        '--root',
        dir,
      ],
      { encoding: 'utf8' }
    )
    return { ok: run.status === 0, output: run.stdout + run.stderr }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const exercice = (extra: Record<string, unknown>) => ({
  id: 'ex-a',
  type: 'exercise',
  prompt: 'Complète avec un mot **juste**.',
  ...extra,
})

describe('check-content — plain-text exercise fields', () => {
  it.each(['template', 'passage', 'source'])('refuses bold in `%s`', (field) => {
    const { ok, output } = check(exercice({ [field]: 'Samir relit **les messages**.' }))
    expect(ok).toBe(false)
    expect(output).toContain(`ex-a.${field}`)
  })

  it('accepts bold in the prompt and plain text in the template', () => {
    expect(check(exercice({ template: 'Samir {} relit.' })).ok).toBe(true)
  })
})
