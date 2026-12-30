import { Fragment, type ReactNode } from 'react'
import {
  checkConjugation,
  checkWorkshop,
  type ConjugationSpec,
  type WorkshopSpec,
  type FigureSpec,
  type ChartSpec,
  type CalculSpec,
  type MapSpec,
  type TimelineSpec,
  type ExtractLink,
  type ExtractSpec,
  type PictureLink,
  type PictureSpec,
  type SentenceSpec,
  type SolidSpec,
  type TreeSpec,
} from '@brio/content'

import { ExerciceWidget, PaperExercise, type CourseSection } from '@/components/exercice-widget'
import { CalculRenderer } from '@/components/calcul-renderer'
import { CalculatriceBloc } from '@/components/calculatrice/calculatrice-bloc'
import { ConjugationMachine } from '@/components/outils-francais/conjugation-machine'
import { SentenceWorkshop } from '@/components/outils-francais/sentence-workshop'
import { ProbabilitySimulator } from '@/components/probabilites/probability-simulator'
import { ChartRenderer } from '@/components/chart-renderer'
import { FigureRenderer } from '@/components/figure-renderer'
import { SolidRenderer } from '@/components/solid-renderer'
import { TreeRenderer } from '@/components/tree-renderer'
import { FigureParametree } from '@/components/figure-parametree'
import { CitationChip } from '@/components/ui/chat/citation-chip'
import { Icon } from '@/components/ui/icon'
import { Extrait } from '@/components/extrait'
import { Carte } from '@/components/carte'
import { Frise } from '@/components/frise'
import { PhraseAnalysee } from '@/components/phrase-analysee'
import { ImageLegendee, ImageLiee } from '@/components/image-legendee'
import { TexteLie } from '@/components/texte-lie'
import { Etapes } from '@/components/chapitre-interactif/etapes'
import { RichTextRenderer } from '@/components/blocs/rich-text'
import { EcrireTexte } from '@/components/ecrire-texte'
import { SharedBlock } from '@/components/blocs/shared-block'
import { lireBlocCalculatrice } from '@/lib/calculatrice-bloc'
import { renderKatex } from '@/lib/katex'
import { ProbabilityBlockSchema } from '@/lib/probability-block'

type Choice = { id: string; text: string }

export type Block = {
  id: string
  type: string
  estimatedDurationMinutes?: number
  // exercise-specific fields
  exerciceId?: string
  exerciseType?: string
  prompt?: string
  choices?: Choice[]
  multiple?: boolean
  unit?: string
  explanation?: string
  statement?: string
  solution?: string
  template?: string
  bank?: string[]
  passage?: string
  source?: string
  // other block fields
  [key: string]: unknown
}

export type DocumentsLies = ReadonlyMap<string, Block>

/** Texts and pictures of a document, by block id: what a question's `about` opens (ADR 0059, 0065). */
export function extraitsDe(sections: readonly { blocks: readonly Block[] }[]): DocumentsLies {
  return new Map(
    sections.flatMap((s) =>
      s.blocks
        .filter((b) => b.type === 'extract' || b.type === 'image')
        .map((b) => [b.id, b] as const)
    )
  )
}

export function BlockRenderer({
  block,
  apercu,
  courseSection,
  extraits,
}: {
  block: Block
  extraits?: DocumentsLies
  apercu: boolean
  courseSection?: CourseSection
}) {
  switch (block.type) {
    case 'prose':
    case 'formula':
    case 'code':
    case 'list':
      return <SharedBlock id={block.id} block={block} />

    case 'heading':
      return (
        <Heading id={block.id} level={(block.level as number) ?? 1} text={block.text as string} />
      )

    case 'callout':
      return <Callout id={block.id} block={block} />

    case 'image':
      return <ImageLegendee id={block.id} spec={block as unknown as PictureSpec} />

    case 'figure': {
      // A figure with sliders (ADR 0038) needs the client; every other one stays on the server.
      const spec = block.spec as FigureSpec
      const Figure = (spec.parameters ?? []).length > 0 ? FigureParametree : FigureRenderer
      return (
        <div id={block.id}>
          <Figure
            spec={spec}
            alt={block.alt as string}
            caption={block.caption as string | undefined}
            blockId={block.id}
            sansLienCalculatrice={apercu}
          />
        </div>
      )
    }

    case 'extract':
      return <Extrait id={block.id} spec={block as unknown as ExtractSpec} />

    case 'sentence':
      return <PhraseAnalysee id={block.id} spec={block as unknown as SentenceSpec} />

    case 'map':
      return <Carte id={block.id} spec={block as unknown as MapSpec} />

    case 'timeline':
      return <Frise id={block.id} spec={block as unknown as TimelineSpec} />

    case 'chart':
      return (
        <div id={block.id}>
          <ChartRenderer
            spec={block as unknown as ChartSpec}
            alt={block.alt as string}
            title={block.title as string | undefined}
            caption={block.caption as string | undefined}
          />
        </div>
      )

    case 'tree':
      return (
        <div id={block.id}>
          <TreeRenderer
            spec={block as unknown as TreeSpec}
            alt={block.alt as string}
            title={block.title as string | undefined}
            caption={block.caption as string | undefined}
          />
        </div>
      )

    case 'solid':
      return (
        <div id={block.id}>
          <SolidRenderer
            spec={block as unknown as SolidSpec}
            alt={block.alt as string}
            caption={block.caption as string | undefined}
          />
        </div>
      )

    case 'exercise':
      return (
        <LinkedToText
          link={block.about as ExtractLink | PictureLink | undefined}
          extraits={extraits}
        >
          <ExerciseBlock
            id={block.id}
            block={block}
            apercu={apercu}
            courseSection={courseSection}
          />
        </LinkedToText>
      )

    case 'steps':
      return <StepsBlock id={block.id} block={block} />

    case 'calcul':
      return <CalculRenderer id={block.id} spec={block as unknown as CalculSpec} />

    case 'calculatrice': {
      // A compact graphing calculator (ADR 0049 §6), the only client part of the block.
      const bloc = lireBlocCalculatrice(block)
      return bloc ? <CalculatriceBloc bloc={bloc} /> : null
    }

    case 'simulateur-probabilites': {
      const result = ProbabilityBlockSchema.safeParse(block)
      if (!result.success) return null
      const { consigne, experiment } = result.data
      return (
        <Outil id={block.id} consigne={consigne}>
          <ProbabilitySimulator initialExperiment={experiment} />
        </Outil>
      )
    }

    case 'conjugaison': {
      // A block written before a verb left the list, or by hand, shows nothing rather than a guess.
      if (checkConjugation(block).length > 0) return null
      const { verb, tense, compare, consigne } = block as unknown as ConjugationSpec
      return (
        <Outil id={block.id} consigne={consigne}>
          <ConjugationMachine
            key={`${verb}-${tense}-${compare}`}
            initialVerb={verb}
            initialTense={tense}
            initialCompare={compare}
            presentation="course"
          />
        </Outil>
      )
    }

    case 'atelier-phrases': {
      if (checkWorkshop(block).length > 0) return null
      const { sentence, consigne } = block as unknown as WorkshopSpec
      return (
        <Outil id={block.id} consigne={consigne}>
          <SentenceWorkshop key={sentence} initialSentence={sentence} presentation="course" />
        </Outil>
      )
    }

    case 'objectives':
      return <ObjectivesBlock id={block.id} block={block} />

    case 'table':
      return <TableBlock id={block.id} block={block} />

    case 'reference':
      return <ReferenceBlock id={block.id} block={block} />

    default:
      return null
  }
}

function TableBlock({ id, block }: { id: string; block: Block }) {
  const headers = (Array.isArray(block.headers) ? block.headers : []).filter(
    (h): h is string => typeof h === 'string'
  )
  const rows = (Array.isArray(block.rows) ? block.rows : []).filter((r): r is string[] =>
    Array.isArray(r)
  )
  const caption = typeof block.caption === 'string' ? block.caption : undefined
  if (rows.length === 0) return null

  return (
    // Focusable so a wide table can be scrolled with the keyboard in every browser (WCAG 2.1.1).
    <div
      id={id}
      role="group"
      aria-label="Tableau"
      tabIndex={0}
      className="overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <table className="w-full border-collapse font-prose text-base text-ink">
        {caption && (
          <caption className="mb-1.5 text-left font-prose text-xs text-ink-muted">
            <RichTextRenderer text={caption} />
          </caption>
        )}
        {headers.length > 0 && (
          <thead>
            <tr>
              {headers.map((cell, i) => (
                <th
                  key={i}
                  scope="col"
                  className="border border-line bg-surface-raised px-3 py-2 text-left font-display text-sm font-extrabold text-ink"
                >
                  <RichTextRenderer text={cell} />
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => (
                <td key={c} className="border border-line px-3 py-2 align-top">
                  <RichTextRenderer text={typeof cell === 'string' ? cell : ''} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ReferenceBlock({ id, block }: { id: string; block: Block }) {
  const scope = block.scope as string
  const title = typeof block.title === 'string' ? block.title : ''
  const source = typeof block.source === 'string' ? block.source : undefined
  const consultedOn = typeof block.consultedOn === 'string' ? block.consultedOn : undefined
  if (!title.trim()) return null

  let href: string | undefined
  let external = false
  if (scope === 'external') {
    href = typeof block.url === 'string' ? block.url : undefined
    external = true
  } else if (scope === 'internal') {
    const target = (block.target ?? {}) as {
      level?: string
      subject?: string
      slug?: string
      anchor?: string
    }
    if (target.level && target.subject && target.slug) {
      href = `/${target.level}/${target.subject}/${target.slug}${
        target.anchor ? `#${target.anchor}` : ''
      }`
    }
  }

  // Sans cible résoluble (brouillon incomplet), on n'affiche pas de lien mort : juste le libellé.
  const meta = [source, consultedOn && `consulté le ${consultedOn}`].filter(Boolean).join(' · ')

  return (
    <div id={id}>
      {href ? (
        <CitationChip href={href} external={external}>
          {title}
        </CitationChip>
      ) : (
        <CitationChip>{title}</CitationChip>
      )}
      {meta && <p className="mt-1 font-prose text-xs text-ink-muted">{meta}</p>}
    </div>
  )
}

function ObjectivesBlock({ id, block }: { id: string; block: Block }) {
  const title = block.title as string | undefined
  // Objectifs en texte libre écrits par l'enseignant. (Les compétences codées du référentiel,
  // block.competencies, sont un affichage séparé qui viendra avec les libellés du référentiel.)
  const items = (Array.isArray(block.items) ? block.items : []).filter(
    (it): it is string => typeof it === 'string' && it.trim().length > 0
  )
  if (items.length === 0) return null
  return (
    <div id={id} className="rounded-lg border border-accent-edge bg-accent-soft p-4">
      <p className="mb-2 font-display text-lg font-extrabold text-accent-ink">
        {title && title.trim() ? title : 'Ce que tu vas savoir faire'}
      </p>
      <ul className="flex flex-col gap-1.5">
        {items.map((item, i) => (
          <li
            key={i}
            className="flex items-start gap-2 font-prose text-base leading-relaxed text-ink"
          >
            <span className="mt-1 shrink-0 text-accent-ink" aria-hidden="true">
              <Icon name="check" size={15} weight="bold" />
            </span>
            <span className="min-w-0">
              <RichTextRenderer text={item} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function StepsBlock({ id, block }: { id: string; block: Block }) {
  const title = block.title as string | undefined
  const steps = (Array.isArray(block.steps) ? block.steps : []) as {
    text: string
    formula?: string
  }[]
  return (
    <div id={id} className="rounded-xl border-2 border-line bg-surface-panel p-4">
      <p className="mb-3 font-display text-lg font-extrabold text-accent-ink">
        {title && title.trim() ? <RichTextRenderer text={title} /> : 'Exemple'}
      </p>
      <Etapes
        blockId={id}
        etapes={steps.map((step, i) => (
          <Fragment key={i}>
            <p className="font-prose text-base leading-relaxed text-ink">
              <RichTextRenderer text={step.text} />
            </p>
            {step.formula && <StepFormula latex={step.formula} />}
          </Fragment>
        ))}
      />
    </div>
  )
}

function StepFormula({ latex }: { latex: string }) {
  const html = renderKatex(latex, true)
  return (
    <div
      className="mt-1 overflow-x-auto py-1 text-ink"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

function LinkedToText({
  link,
  extraits,
  children,
}: {
  link?: ExtractLink | PictureLink
  extraits?: DocumentsLies
  children: ReactNode
}) {
  if (!link) return children
  const bloc = extraits?.get('image' in link ? link.image : link.extract)
  if (!bloc) return children
  return (
    <div>
      {'image' in link ? (
        <ImageLiee spec={bloc as unknown as PictureSpec} />
      ) : (
        <TexteLie spec={bloc as unknown as ExtractSpec} link={link} />
      )}
      {children}
    </div>
  )
}

export const CORRIGES_AUTOMATIQUEMENT = new Set([
  'multiple-choice',
  'numeric',
  'short-answer',
  'fill-blank',
  'pick-words',
  'typed-blank',
  'rewrite',
])

function ExerciseBlock({
  id,
  block,
  apercu,
  courseSection,
}: {
  id: string
  block: Block
  apercu: boolean
  courseSection?: CourseSection
}) {
  const {
    exerciceId,
    exerciseType,
    prompt,
    choices,
    multiple,
    unit,
    explanation,
    statement,
    solution,
    template,
    bank,
    passage,
    source,
  } = block

  if (
    prompt &&
    exerciseType &&
    CORRIGES_AUTOMATIQUEMENT.has(exerciseType) &&
    (exerciceId || apercu)
  ) {
    return (
      <ExerciceWidget
        id={id}
        {...(exerciceId ? { exerciceId } : { apercu: true as const })}
        exerciseType={exerciseType}
        prompt={prompt}
        choices={choices}
        multiple={multiple}
        unit={unit}
        explanation={explanation}
        courseSection={courseSection}
        template={template}
        bank={bank}
        passage={passage}
        source={source}
      />
    )
  }

  // "Sur feuille" — self-assessed, no backend grading.
  if (exerciseType === 'paper' && prompt && solution) {
    return <PaperExercise id={id} prompt={prompt} statement={statement} solution={solution} />
  }

  // A text the student writes and checks alone (ADR 0063).
  if (exerciseType === 'writing' && prompt && solution && Array.isArray(block.checklist)) {
    return (
      <EcrireTexte
        id={id}
        prompt={prompt}
        statement={statement}
        steps={Array.isArray(block.steps) ? (block.steps as string[]) : undefined}
        checklist={block.checklist as string[]}
        solution={solution}
      />
    )
  }

  // Fallback for unsupported exercise types (ordering, free-text): read-only card.
  return (
    <div id={id} className="rounded-xl border-2 border-line bg-surface-panel p-5">
      <p className="mb-2 font-display text-lg font-extrabold text-ink-muted">Exercice</p>
      <p className="font-prose text-base text-ink">
        {prompt && <RichTextRenderer text={prompt} />}
      </p>
      {explanation && (
        <details className="mt-3">
          <summary className="cursor-pointer select-none font-prose text-sm text-accent-ink">
            Voir l&rsquo;explication
          </summary>
          <p className="mt-2 font-prose text-sm text-ink-muted">
            <RichTextRenderer text={explanation} />
          </p>
        </details>
      )}
    </div>
  )
}

/** A tool in a course: the teacher's instruction above it. The tool itself is not printed. */
function Outil({ id, consigne, children }: { id: string; consigne?: string; children: ReactNode }) {
  return (
    <div id={id} className="my-1 flex flex-col gap-3">
      {consigne?.trim() && (
        <p className="font-prose text-base leading-relaxed text-ink">
          <RichTextRenderer text={consigne} />
        </p>
      )}
      <div className="print:hidden">{children}</div>
    </div>
  )
}

function Heading({ id, level, text }: { id: string; level: number; text: string }) {
  const base = 'font-display font-extrabold tracking-tight text-ink'
  if (level === 1)
    return (
      <h3 id={id} className={`text-lg ${base}`}>
        {text}
      </h3>
    )
  if (level === 2)
    return (
      <h4 id={id} className={`text-base ${base}`}>
        {text}
      </h4>
    )
  return (
    <h5 id={id} className={`text-sm ${base}`}>
      {text}
    </h5>
  )
}

// Callout variants map to semantic token families — never raw colours.
// Each kind owns a distinct colour so the five read apart at a glance (#209):
// definition = accent (green), note = info (blue), example = concept (violet),
// tip = warning (amber), warning = danger (red).
const CALLOUT: Record<string, { icon: string; accent: string; surface: string; border: string }> = {
  note: { icon: 'info', accent: 'text-info', surface: 'bg-info/10', border: 'border-info/30' },
  tip: {
    icon: 'lightning',
    accent: 'text-warning',
    surface: 'bg-warning/10',
    border: 'border-warning/30',
  },
  warning: {
    icon: 'warning-circle',
    accent: 'text-danger',
    surface: 'bg-danger/10',
    border: 'border-danger/30',
  },
  definition: {
    icon: 'book-open',
    accent: 'text-accent',
    surface: 'bg-accent-soft',
    border: 'border-accent/40',
  },
  example: {
    icon: 'sparkle',
    accent: 'text-concept',
    surface: 'bg-concept/10',
    border: 'border-concept/40',
  },
}

const CALLOUT_LABEL: Record<string, string> = {
  note: 'À noter',
  tip: 'Astuce',
  warning: 'Attention',
  definition: 'Définition',
  example: 'Exemple',
}

function Callout({ id, block }: { id: string; block: Block }) {
  const variant = (block.variant as string) ?? 'note'
  const c = CALLOUT[variant] ?? CALLOUT.note

  return (
    <div id={id} className={`rounded-lg border ${c.border} ${c.surface} p-4`}>
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 shrink-0 ${c.accent}`} aria-hidden="true">
          <Icon name={c.icon} size={18} weight="bold" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`mb-1 font-display text-lg font-extrabold ${c.accent}`}>
            {block.title != null ? (
              <RichTextRenderer text={block.title as string} />
            ) : (
              (CALLOUT_LABEL[variant] ?? 'À noter')
            )}
          </p>
          <p className="font-prose text-base leading-relaxed text-ink">
            <RichTextRenderer text={block.text as string} />
          </p>
        </div>
      </div>
    </div>
  )
}
