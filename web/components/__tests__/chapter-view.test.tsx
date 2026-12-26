import { render, fireEvent, within } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

vi.mock('@brio/api-client', () => ({ createApiClient: vi.fn() }))
vi.mock('@/lib/api', () => ({ soumettre: vi.fn() }))

import { soumettre } from '@/lib/api'
import { ChapterView, type ChapitreResponse } from '../chapter-view'

function makeChapter(blocks: object[]): ChapitreResponse {
  return {
    id: 'test',
    title: 'Test',
    sections: [{ id: 's1', title: 'Section', kind: 'lesson', blocks: blocks as never }],
  }
}

describe('ChapterView — richText rendering', () => {
  it('renders ==highlight== as <mark>, no equals signs visible', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([{ id: 'p0', type: 'prose', text: "L'==hypoténuse== est longue." }])}
      />
    )
    expect(container.querySelector('mark')?.textContent).toBe('hypoténuse')
    expect(container.textContent).not.toContain('==')
  })

  it('renders a list block with its anchor and rich-text items', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([{ id: 'l1', type: 'list', items: ['**un**', 'deux'] }])}
      />
    )
    expect(container.querySelector('ul#l1')).not.toBeNull()
    expect(container.querySelectorAll('ul#l1 > li')).toHaveLength(2)
    expect(container.querySelector('li strong')?.textContent).toBe('un')
  })

  it('renders **bold** as <strong>, no asterisks visible', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([
          { id: 'p1', type: 'prose', text: 'Le **triangle rectangle** est défini.' },
        ])}
      />
    )
    expect(container.querySelector('strong')?.textContent).toBe('triangle rectangle')
    expect(container.textContent).not.toContain('**')
  })

  it('renders *italic* as <em>, no asterisks visible', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([
          { id: 'p2', type: 'prose', text: "L'*hypoténuse* est le côté le plus long." },
        ])}
      />
    )
    expect(container.querySelector('em')?.textContent).toBe('hypoténuse')
    expect(container.textContent).not.toContain('*hypoténuse*')
  })

  it('renders $...$ as KaTeX in a prose block', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([{ id: 'p3', type: 'prose', text: 'La formule $a^2 + b^2 = c^2$.' }])}
      />
    )
    expect(container.querySelector('.katex')).not.toBeNull()
    expect(container.textContent).not.toContain('$')
  })

  it('renders richText in callout.text', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([
          { id: 'c1', type: 'callout', variant: 'note', text: 'Un **terme** important.' },
        ])}
      />
    )
    expect(container.querySelector('strong')?.textContent).toBe('terme')
  })

  it('renders richText in callout.title', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([
          {
            id: 'c2',
            type: 'callout',
            variant: 'definition',
            title: '**Définition** clé',
            text: 'Le corps du callout.',
          },
        ])}
      />
    )
    expect(container.querySelector('strong')?.textContent).toBe('Définition')
  })
})

describe('ChapterView — formula blocks', () => {
  it('renders a block formula via KaTeX, not as raw LaTeX source', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([
          { id: 'f1', type: 'formula', latex: 'a^2 + b^2 = c^2', display: 'block' },
        ])}
      />
    )
    // KaTeX renders both visual HTML and MathML
    expect(container.querySelector('.katex-html')).not.toBeNull()
    expect(container.querySelector('math')).not.toBeNull()
    // The old <pre> renderer must be gone
    expect(container.querySelector('pre')).toBeNull()
  })

  it('renders an inline formula via KaTeX', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([{ id: 'f2', type: 'formula', latex: 'x = 5', display: 'inline' }])}
      />
    )
    expect(container.querySelector('.katex')).not.toBeNull()
  })

  it('degrades gracefully for malformed LaTeX — katex-error present, page does not crash', () => {
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([
          { id: 'f3', type: 'formula', latex: '\\invalid{', display: 'block' },
        ])}
      />
    )
    expect(container.querySelector('.katex-error')).not.toBeNull()
  })
})

describe('ChapterView — table block', () => {
  it('renders headers, rows and caption with richText in cells', () => {
    const { container, getByText } = render(
      <ChapterView
        chapitre={makeChapter([
          {
            id: 't1',
            type: 'table',
            headers: ['Grandeur', 'Symbole'],
            rows: [
              ['Longueur', '$L$'],
              ['Masse', 'm'],
            ],
            caption: 'Unités **usuelles**',
          },
        ])}
      />
    )
    expect(container.querySelectorAll('thead th')).toHaveLength(2)
    expect(container.querySelectorAll('tbody tr')).toHaveLength(2)
    getByText('Longueur')
    // richText: the caption bold and the math cell both render
    expect(container.querySelector('caption strong')?.textContent).toBe('usuelles')
    expect(container.querySelector('.katex')).not.toBeNull()
  })

  it('renders a chart block as an image named by its alt text', () => {
    const { getByRole } = render(
      <ChapterView
        chapitre={makeChapter([
          {
            id: 'ch1',
            type: 'chart',
            kind: 'pie',
            alt: 'Sport préféré : Football 8, Basket 5',
            series: [
              {
                label: 'Effectif',
                data: [
                  { label: 'Football', value: 8 },
                  { label: 'Basket', value: 5 },
                ],
              },
            ],
          },
        ])}
      />
    )
    expect(getByRole('img', { name: 'Sport préféré : Football 8, Basket 5' })).toBeDefined()
  })

  it('renders a scratch code block as blocks, with the source for screen readers', () => {
    const code = 'mettre a à 7\nmettre a à (a * 2)\ndire (a)'
    const { getByRole, container } = render(
      <ChapterView
        chapitre={makeChapter([{ id: 'c1', type: 'code', language: 'scratch', code }])}
      />
    )
    const figure = getByRole('figure', { name: 'Programme Scratch' })
    expect(figure.querySelector('pre')?.textContent).toBe(code)
    expect(container.querySelector('.bg-scratch-variables')).not.toBeNull()
  })

  it('falls back to plain text when a scratch programme does not parse', () => {
    const code = 'mettre a à (a × 2)'
    const { container } = render(
      <ChapterView
        chapitre={makeChapter([{ id: 'c2', type: 'code', language: 'scratch', code }])}
      />
    )
    expect(container.querySelector('#c2 code')?.textContent).toBe(code)
    expect(container.querySelector('[class*="bg-scratch"]')).toBeNull()
  })

  it('renders a headerless table (no thead)', () => {
    const { container } = render(
      <ChapterView chapitre={makeChapter([{ id: 't2', type: 'table', rows: [['a', 'b']] }])} />
    )
    expect(container.querySelector('thead')).toBeNull()
    expect(container.querySelectorAll('tbody td')).toHaveLength(2)
  })
})

describe('ChapterView — reference block', () => {
  it('renders an external reference as a new-tab https link', () => {
    const { getByRole } = render(
      <ChapterView
        chapitre={makeChapter([
          {
            id: 'r1',
            type: 'reference',
            scope: 'external',
            title: 'Sésamath',
            url: 'https://example.org/cours',
            source: 'Sésamath',
            consultedOn: '2026-09-01',
          },
        ])}
      />
    )
    const link = getByRole('link', { name: /Sésamath/ })
    expect(link).toHaveAttribute('href', 'https://example.org/cours')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('renders an internal reference as a semantic-URL link with anchor', () => {
    const { getByRole } = render(
      <ChapterView
        chapitre={makeChapter([
          {
            id: 'r2',
            type: 'reference',
            scope: 'internal',
            title: 'Voir Pythagore',
            target: { level: '6e', subject: 'mathematiques', slug: 'pythagore', anchor: 'enonce' },
          },
        ])}
      />
    )
    expect(getByRole('link', { name: /Voir Pythagore/ })).toHaveAttribute(
      'href',
      '/6e/mathematiques/pythagore#enonce'
    )
  })

  it('renders no dead link when an internal target is incomplete', () => {
    const { container, getByText } = render(
      <ChapterView
        chapitre={makeChapter([
          { id: 'r3', type: 'reference', scope: 'internal', title: 'Cible à définir', target: {} },
        ])}
      />
    )
    expect(container.querySelector('a')).toBeNull()
    getByText('Cible à définir')
  })
})

describe('ChapterView — aperçu enseignant', () => {
  const qcmBrouillon = {
    id: 'q1',
    type: 'exercise',
    exerciseType: 'multiple-choice',
    prompt: 'Quel côté est l’hypoténuse ?',
    multiple: false,
    choices: [
      { id: 'a', text: 'Le côté [RS]' },
      { id: 'b', text: 'Le côté [RT]' },
    ],
  }

  it('affiche les propositions d’un QCM sans exerciceId, « Vérifier » désactivé', () => {
    const { getByRole, getByText } = render(
      <ChapterView chapitre={makeChapter([qcmBrouillon])} apercu />
    )
    expect(getByRole('button', { name: /Le côté \[RS\]/ })).toBeInTheDocument()
    expect(getByRole('button', { name: /Le côté \[RT\]/ })).toBeInTheDocument()
    expect(getByRole('button', { name: 'Vérifier' })).toBeDisabled()
    expect(getByText('La correction sera active une fois le cours publié.')).toBeInTheDocument()
  })

  it('affiche les trous et les étiquettes d’un texte à trous', () => {
    const { getByRole, getByLabelText } = render(
      <ChapterView
        chapitre={makeChapter([
          {
            id: 't1',
            type: 'exercise',
            exerciseType: 'fill-blank',
            prompt: 'Complète.',
            template: 'Le {} dort.',
            bank: ['chat', 'chien'],
          },
        ])}
        apercu
      />
    )
    // By role: a name on a plain span is not announced by screen readers.
    expect(getByRole('img', { name: 'Trou 1 à remplir' })).toBeInTheDocument()
    expect(getByRole('button', { name: 'chat' })).toBeInTheDocument()
    expect(getByRole('button', { name: 'chien' })).toBeInTheDocument()
  })

  it('should let the keyboard reach a table, so that a wide one can be scrolled', () => {
    const { getByRole } = render(
      <ChapterView
        chapitre={makeChapter([
          { id: 'tab', type: 'table', headers: ['Verbe', 'tu'], rows: [['chanter', 'chante']] },
        ])}
      />
    )
    const zone = getByRole('group', { name: 'Tableau' })
    expect(zone).toHaveAttribute('tabindex', '0')
    expect(zone).toContainElement(getByRole('table'))
  })

  it('hors aperçu, un QCM sans exerciceId reste une carte sans propositions', () => {
    const { queryByRole } = render(<ChapterView chapitre={makeChapter([qcmBrouillon])} />)
    expect(queryByRole('button', { name: /Le côté \[RS\]/ })).not.toBeInTheDocument()
    expect(queryByRole('button', { name: 'Vérifier' })).not.toBeInTheDocument()
  })
})

// T0 (#253): a wrong answer points back to the lesson section holding the exercise, never to
// an exercises section, which has no lesson of its own.
describe('ChapterView — renvoi vers le cours après une erreur', () => {
  const qcm = (id: string) => ({
    id,
    type: 'exercise',
    exerciceId: `uuid-${id}`,
    exerciseType: 'multiple-choice',
    prompt: `Question ${id}`,
    multiple: false,
    choices: [{ id: 'a', text: `Réponse ${id}` }],
  })

  const chapitre: ChapitreResponse = {
    id: 'test',
    title: 'Test',
    sections: [
      { id: 'enonce', title: 'Énoncé du théorème', kind: 'lesson', blocks: [qcm('q1')] as never },
      { id: 'exercices', title: 'Exercices', kind: 'exercises', blocks: [qcm('q2')] as never },
    ],
  }

  async function answerWrong(exerciseId: string, container: HTMLElement) {
    const card = within(container.querySelector(`#${exerciseId}`) as HTMLElement)
    fireEvent.click(card.getByRole('button', { name: new RegExp(`Réponse ${exerciseId}`) }))
    fireEvent.click(card.getByRole('button', { name: 'Vérifier' }))
    return card.findByRole('status')
  }

  it('renvoie vers la section de leçon qui contient l’exercice', async () => {
    vi.mocked(soumettre).mockResolvedValue({
      correct: false,
      choiceFeedback: [{ choiceId: 'a', correct: false }],
      expectedValue: null,
      explanation: null,
    })
    const { container } = render(<ChapterView chapitre={chapitre} />)

    const status = await answerWrong('q1', container)
    expect(
      within(status).getByRole('link', { name: /Revoir : Énoncé du théorème/ })
    ).toHaveAttribute('href', '#enonce')
  })

  it('ne met aucun lien pour un exercice d’une section d’exercices', async () => {
    vi.mocked(soumettre).mockResolvedValue({
      correct: false,
      choiceFeedback: [{ choiceId: 'a', correct: false }],
      expectedValue: null,
      explanation: null,
    })
    const { container } = render(<ChapterView chapitre={chapitre} />)

    const status = await answerWrong('q2', container)
    expect(within(status).queryByRole('link')).not.toBeInTheDocument()
    expect(status).toHaveTextContent('Pas tout à fait')
  })
})
