// The two exercises a student answers by writing (ADR 0062): `typed-blank`, words typed into the
// gaps of a sentence, and `rewrite`, a whole sentence. Rules shared by check-content and the editor.

const filled = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

export type TypedIssue = { path: string; message: string }

export function checkTypedBlank(block: {
  template?: unknown
  expected?: unknown
  [key: string]: unknown
}): TypedIssue[] {
  const template = typeof block.template === 'string' ? block.template : ''
  const blanks = template.split('{}').length - 1
  if (blanks === 0) {
    return [{ path: 'template', message: 'Ajoute au moins un trou {} dans la phrase.' }]
  }
  const expected = list(block.expected)
  if (expected.length !== blanks) {
    return [{ path: 'expected', message: 'Donne une réponse pour chaque trou.' }]
  }
  return expected.flatMap((answers, i) =>
    list(answers).length > 0 && list(answers).every(filled)
      ? []
      : [{ path: `expected[${i}]`, message: `Donne la réponse du trou ${i + 1}.` }]
  )
}

export function checkRewrite(block: {
  source?: unknown
  expected?: unknown
  [key: string]: unknown
}): TypedIssue[] {
  if (!filled(block.source)) {
    return [{ path: 'source', message: 'Écris la phrase à transformer.' }]
  }
  const expected = list(block.expected)
  if (expected.length === 0 || !expected.every(filled)) {
    return [{ path: 'expected', message: 'Écris la phrase transformée.' }]
  }
  const source = block.source.trim()
  if (expected.some((e) => e.trim() === source)) {
    return [
      { path: 'expected', message: 'La phrase transformée est la même que la phrase de départ.' },
    ]
  }
  return []
}

/**
 * The words of a rewritten sentence, in the order the server counts them (RewriteEvaluator): split on
 * spaces alone, so a lone punctuation mark has a rank too and never gets a verdict.
 */
export function typedWords(text: string): string[] {
  return text.trim().split(/\s+/)
}
