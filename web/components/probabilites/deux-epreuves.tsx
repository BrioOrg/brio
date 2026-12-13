'use client'

import type { TreeNodeSpec, TreeSpec } from '@brio/content'

import { TreeRenderer } from '@/components/tree-renderer'
import {
  faceLabel,
  faceShort,
  loi,
  secondeEtape,
  type Experience,
  type Issue,
  type Tirage,
} from '@/lib/probabilites/experience'
import { fraction, toText } from '@/lib/probabilites/fraction'

import { FractionExacte } from './resultats'

/** Up to this many faces per step, the tree stays legible; past it, the double-entry table. */
export const FACES_MAX_ARBRE = 4

const BOUTON =
  'min-h-11 cursor-pointer rounded-pill border-2 border-ink bg-surface-page px-4 text-sm font-black text-ink hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-pressed:bg-ink aria-pressed:text-surface-page'

function Bascule<T extends string | number | boolean>({
  label,
  valeur,
  options,
  onChange,
}: {
  label: string
  valeur: T
  options: readonly { valeur: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-extrabold text-ink">{label} :</span>
      {options.map((o) => (
        <button
          key={String(o.valeur)}
          type="button"
          aria-pressed={valeur === o.valeur}
          onClick={() => valeur !== o.valeur && onChange(o.valeur)}
          className={BOUTON}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** One or two steps; for two, replacement (urn) or how two dice are read. */
export function ReglagesEpreuves({
  experience,
  onChange,
}: {
  experience: Experience
  onChange: (e: Experience) => void
}) {
  const { kind } = experience.objet
  const nom = { piece: 'la pièce', de: 'le dé', urne: 'dans l’urne', roue: 'la roue' }[kind]
  return (
    <div className="grid gap-3">
      <Bascule
        label="Épreuves"
        valeur={experience.epreuves}
        options={[
          { valeur: 1 as const, label: kind === 'urne' ? 'Tirer une fois' : 'Une fois' },
          { valeur: 2 as const, label: kind === 'urne' ? 'Tirer deux fois' : 'Deux fois' },
        ]}
        onChange={(epreuves) => onChange({ ...experience, epreuves })}
      />
      {experience.epreuves === 2 && kind === 'urne' && (
        <Bascule
          label="Entre les deux tirages"
          valeur={experience.remise}
          options={[
            { valeur: true, label: 'Avec remise' },
            { valeur: false, label: 'Sans remise' },
          ]}
          onChange={(remise) => onChange({ ...experience, remise })}
        />
      )}
      {experience.epreuves === 2 && kind === 'de' && (
        <Bascule
          label="On regarde"
          valeur={experience.lecture}
          options={[
            { valeur: 'somme' as const, label: 'La somme' },
            { valeur: 'couple' as const, label: 'Le couple' },
          ]}
          onChange={(lecture) => onChange({ ...experience, lecture })}
        />
      )}
      {experience.epreuves === 2 && (
        <p className="text-sm text-ink-muted">
          Un essai, c’est lancer {kind === 'urne' ? 'deux boules' : `${nom} deux fois`} : l’issue
          est le couple des deux résultats
          {kind === 'de' && experience.lecture === 'somme' ? ', et on regarde leur somme' : ''}.
        </p>
      )}
    </div>
  )
}

/**
 * The weighted tree of a two-step experiment (ADR 0040 renderer). Impossible branches are left
 * out; outcomes of the event say « ∈ E »; the path of the last single trial is highlighted.
 */
export function Arbre({
  experience,
  issues,
  evenement,
  dernier,
}: {
  experience: Experience
  issues: readonly Issue[]
  evenement: ReadonlySet<string>
  dernier: Tirage | null
}) {
  const { kind, poids } = experience.objet
  const premiere = loi({ ...experience, epreuves: 1 })
  const dansE = new Set(issues.filter((i) => evenement.has(i.id)).flatMap((i) => i.cles))
  const n = poids.length

  const children: TreeNodeSpec[] = premiere.flatMap((p, i) => {
    if (p.num === 0) return []
    const suite = secondeEtape(experience, i)
    return [
      {
        label: faceLabel(kind, i),
        probability: toText(p),
        children: suite.flatMap((q, j) =>
          q.num === 0
            ? []
            : [
                {
                  label: faceLabel(kind, j),
                  probability: toText(q),
                  outcome: `(${faceShort(kind, i)} ; ${faceShort(kind, j)})${
                    dansE.has(i * n + j) ? ' ∈ E' : ''
                  }`,
                },
              ]
        ),
      },
    ]
  })
  const spec: TreeSpec = {
    root: { children },
    outcomes: true,
    products: true,
    highlightPath:
      dernier && dernier.faces.length === 2
        ? dernier.faces.map((f) => faceLabel(kind, f))
        : undefined,
  }
  return (
    <TreeRenderer
      spec={spec}
      title="Arbre pondéré"
      alt={`Arbre pondéré à deux niveaux : ${children.length} branches puis leurs issues.`}
    />
  )
}

/**
 * The double-entry table of two steps: the first result in rows, the second in columns. Each
 * cell gives what is read (the sum, or the pair) and its probability; cells of E are marked.
 */
export function TableauDoubleEntree({
  experience,
  evenement,
  issues,
}: {
  experience: Experience
  evenement: ReadonlySet<string>
  issues: readonly Issue[]
}) {
  const { kind, poids } = experience.objet
  const n = poids.length
  const p = loi(experience)
  const issueDe = new Map(issues.flatMap((issue) => issue.cles.map((k) => [k, issue] as const)))
  const somme = kind === 'de' && experience.lecture === 'somme'

  return (
    <div className="overflow-x-auto">
      <table className="mx-auto border-collapse text-center text-sm tabular-nums">
        <caption className="mb-2 text-left font-display text-base font-black text-ink">
          Tableau à double entrée
          <span className="block font-prose text-xs font-normal text-ink-muted">
            En ligne le premier résultat, en colonne le second.
            {somme ? ' Chaque case donne la somme.' : ''}
          </span>
        </caption>
        <thead>
          <tr>
            <th scope="col" className="p-1">
              <span className="sr-only">Premier \ second</span>
            </th>
            {poids.map((_, j) => (
              <th key={j} scope="col" className="min-w-10 p-1 font-black">
                {faceLabel(kind, j)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {poids.map((_, i) => (
            <tr key={i}>
              <th scope="row" className="p-1 pr-2 text-right font-black">
                {faceLabel(kind, i)}
              </th>
              {poids.map((__, j) => {
                const k = i * n + j
                const issue = issueDe.get(k)
                const dans = issue ? evenement.has(issue.id) : false
                const proba = p[k] ?? fraction(0, 1)
                return (
                  <td
                    key={j}
                    className={`border-2 px-1 py-1.5 ${
                      dans ? 'border-ink bg-accent-soft font-black' : 'border-line'
                    }`}
                  >
                    <span className="block">
                      {somme ? i + j + 2 : `${faceShort(kind, i)} ; ${faceShort(kind, j)}`}
                      {dans && <span className="sr-only"> (dans E)</span>}
                    </span>
                    <span className="block text-xs text-ink-muted">
                      <FractionExacte valeur={proba} compacte />
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
