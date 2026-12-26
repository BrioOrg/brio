import { describe, expect, it } from 'vitest'

import {
  apercuBloc,
  blocServi,
  blocsDeMatiere,
  brouillonVersApercu,
  competenceDeMatiere,
  extraitsDuCours,
  nouveauBloc,
  problemesBloc,
  problemesBrouillon,
  type Bloc,
  type Brouillon,
} from '../cours-editeur'

const cours = (...blocks: Bloc[]): Brouillon =>
  ({
    schemaVersion: 1,
    id: 'c',
    title: 'Cours',
    sections: [{ id: 's', title: 'Partie', kind: 'lesson', blocks }],
  }) as unknown as Brouillon

const texte = (champs: object = {}): Bloc =>
  ({
    id: 't',
    type: 'extract',
    layout: 'prose',
    author: 'Mme Leprince de Beaumont',
    work: 'La Belle et la Bête',
    passages: [{ text: 'Un.' }, { text: 'Deux.' }],
    ...champs,
  }) as Bloc

const reperer = (champs: object = {}): Bloc =>
  ({
    id: 'q',
    type: 'exercise',
    exerciseType: 'pick-words',
    prompt: 'Touche le verbe.',
    passage: 'Il court.',
    expected: [1],
    ...champs,
  }) as Bloc

const codes = (bloc: Bloc) => problemesBloc(bloc, 's').map((p) => [p.code, p.champ])

describe('blocsDeMatiere', () => {
  const types = (liste: { type: string }[]) => liste.map((b) => b.type)

  it('moves the maths tools of a French course to the second group', () => {
    const { contenu, autres } = blocsDeMatiere('francais')
    expect(types(autres).sort()).toEqual(
      [
        'calcul',
        'calculatrice',
        'chart',
        'code',
        'figure',
        'formula',
        'simulateur-probabilites',
        'solid',
        'tree',
      ].sort()
    )
    expect(types(contenu)).toEqual(expect.arrayContaining(['extract', 'prose', 'callout']))
    expect(types(contenu)).not.toContain('formula')
  })

  it('keeps one group elsewhere, and never lists exercises as content', () => {
    for (const matiere of ['mathematiques', undefined]) {
      const { contenu, autres } = blocsDeMatiere(matiere)
      expect(autres).toEqual([])
      expect(types(contenu)).toEqual(expect.arrayContaining(['formula', 'extract']))
      expect(types(contenu)).not.toContain('exercise')
    }
  })
})

describe('competenceDeMatiere', () => {
  it.each(['lec', 'cul', 'ecr', 'voc', 'gra'])('gives the domain %s to French only', (domaine) => {
    const code = `c3.${domaine}.theme.verbe`
    expect(competenceDeMatiere(code, 'francais')).toBe(true)
    expect(competenceDeMatiere(code, 'mathematiques')).toBe(false)
  })

  it('gives the other domains to maths only', () => {
    expect(competenceDeMatiere('c3.num.decimaux.comparer', 'mathematiques')).toBe(true)
    expect(competenceDeMatiere('c3.num.decimaux.comparer', 'francais')).toBe(false)
    expect(competenceDeMatiere(undefined, 'francais')).toBe(false)
  })

  it('hides nothing when the subject is unknown or has no referential', () => {
    expect(competenceDeMatiere('c3.num.decimaux.comparer', 'anglais')).toBe(true)
    expect(competenceDeMatiere('c3.lec.comprendre.x', undefined)).toBe(true)
  })
})

describe('a text to study in a draft', () => {
  it('starts empty, and says what is missing', () => {
    const vide = nouveauBloc('extract')
    expect(vide).toMatchObject({ layout: 'prose', author: '', work: '', passages: [] })
    expect(codes(vide)).toEqual([
      ['EXTRACT_INVALID', 'author'],
      ['EXTRACT_INVALID', 'work'],
      ['EXTRACT_INVALID', 'passages'],
    ])
    expect(codes(texte())).toEqual([])
  })

  it('is sent without its cleared fields', () => {
    const servi = blocServi(texte({ title: undefined }))
    expect(servi).not.toHaveProperty('title')
    expect(servi).toMatchObject({ work: 'La Belle et la Bête' })
  })

  it('is offered to questions under its title, else its work, else its rank', () => {
    const sections = cours(
      { id: 'p', type: 'prose', text: 'Avant.' } as Bloc,
      texte({ id: 'a', title: 'La rencontre' }),
      texte({ id: 'b' }),
      texte({ id: 'c', work: ' ', passages: undefined })
    ).sections
    expect(extraitsDuCours(sections)).toEqual([
      { id: 'a', nom: 'La rencontre', passages: 2 },
      { id: 'b', nom: 'La Belle et la Bête', passages: 2 },
      { id: 'c', nom: 'Texte 3', passages: 0 },
    ])
  })

  it('must hold the passages a question points at', () => {
    const lies = (about: object) =>
      problemesBrouillon(cours(texte(), reperer({ about }))).map((p) => [p.code, p.blocId])
    expect(lies({ extract: 't', from: 1, to: 2 })).toEqual([])
    expect(lies({ extract: 't', from: 3 })).toEqual([['EXTRACT_NOT_FOUND', 'q']])
    expect(lies({ extract: 'absent' })).toEqual([['EXTRACT_NOT_FOUND', 'q']])
  })
})

describe('an analysed sentence', () => {
  const phrase = (champs: object = {}) =>
    ({
      ...nouveauBloc('sentence'),
      text: '[Il] [court].',
      groups: ['subject', 'verb'],
      ...champs,
    }) as Bloc

  it('starts empty, and says what is missing', () => {
    expect(codes(nouveauBloc('sentence'))).toEqual([['SENTENCE_INVALID', 'text']])
    expect(codes(phrase({ text: 'Il court.' }))).toEqual([['SENTENCE_INVALID', 'groups']])
    expect(codes(phrase())).toEqual([])
  })

  it('is sent without empty fields, and summed up without its brackets', () => {
    expect(blocServi(phrase({ agreements: undefined }))).not.toHaveProperty('agreements')
    expect(apercuBloc(phrase())).toBe('Il court.')
  })
})

describe('an exercise on picking words', () => {
  it('starts empty, and says what is missing', () => {
    expect(nouveauBloc('exercise', 'pick-words')).toMatchObject({ passage: '', expected: [] })
    expect(codes(reperer({ passage: '' }))).toEqual([['EMPTY', 'passage']])
    expect(codes(reperer({ expected: [] }))).toEqual([['PICK_WORDS_EXPECTED', 'expected']])
    expect(codes(reperer({ expected: [7] }))).toEqual([['PICK_WORDS_EXPECTED', 'expected']])
    expect(codes(reperer())).toEqual([])
  })
})

describe('exercises answered by writing', () => {
  const mots = (champs: object) =>
    codes({ ...nouveauBloc('exercise', 'typed-blank'), prompt: 'Conjugue.', ...champs } as Bloc)
  const phrase = (champs: object) =>
    codes({ ...nouveauBloc('exercise', 'rewrite'), prompt: 'Au pluriel.', ...champs } as Bloc)

  it('start empty, and say what is missing', () => {
    expect(mots({})).toEqual([['TYPED_ANSWER_INVALID', 'template']])
    expect(mots({ template: '{} et {}', expected: [['a'], []] })).toEqual([
      ['TYPED_ANSWER_INVALID', 'expected[1]'],
    ])
    expect(mots({ template: 'Nous {}.', expected: [['finissons']] })).toEqual([])
    expect(phrase({})).toEqual([['TYPED_ANSWER_INVALID', 'source']])
    expect(phrase({ source: 'Il dort.' })).toEqual([['TYPED_ANSWER_INVALID', 'expected']])
    expect(phrase({ source: 'Il dort.', expected: ['Ils dorment.'] })).toEqual([])
  })
})

describe('the preview as a student', () => {
  const apercu = (bloc: Bloc) =>
    brouillonVersApercu(cours(bloc)) as unknown as { [cle: string]: unknown }

  it.each([
    ['picked words', reperer(), 'expected'],
    [
      'rewritten sentence',
      {
        ...nouveauBloc('exercise', 'rewrite'),
        prompt: 'Au pluriel.',
        source: 'Il dort.',
        expected: ['Ils dorment.'],
      } as Bloc,
      'expected',
    ],
    [
      'typed answer',
      {
        id: 'q',
        type: 'exercise',
        exerciseType: 'short-answer',
        prompt: 'Écris le mot.',
        acceptedAnswers: ['à'],
        exactSpelling: true,
        caseSensitive: true,
      } as Bloc,
      'acceptedAnswers|exactSpelling|caseSensitive',
    ],
    [
      'number',
      {
        id: 'q',
        type: 'exercise',
        exerciseType: 'numeric',
        prompt: 'Combien ?',
        answer: 4,
        tolerance: 0.5,
      } as Bloc,
      'answer|tolerance',
    ],
  ])('shows the question but no correction field: %s', (_, bloc, champs) => {
    const json = JSON.stringify(apercu(bloc))
    expect(json).toContain(String(bloc.prompt))
    for (const champ of champs.split('|')) expect(json).not.toContain(`"${champ}"`)
  })
})

describe('duplicate accepted answers', () => {
  const doublon = (a: string, b: string, options: object = {}) =>
    codes({
      id: 'q',
      type: 'exercise',
      exerciseType: 'short-answer',
      prompt: 'Écris le mot.',
      acceptedAnswers: [a, b],
      ...options,
    } as Bloc).some(([code]) => code === 'DUPLICATE_ANSWERS')

  it.each([
    ['l’eau', "l'eau"],
    ['cœur', 'coeur'],
    ['Œuvre', 'OEUVRE'],
    ['ex æquo', 'ex aequo'],
    ['ÆGIR', 'AEGIR'],
    ['un  mot', ' un mot'],
    ['fini', 'fini. !'],
    ['à', 'a'],
  ])('reads « %s » and « %s » as one', (a, b) => expect(doublon(a, b)).toBe(true))

  it('tells apart what the correction tells apart', () => {
    expect(doublon('à', 'a', { exactSpelling: true })).toBe(false)
    expect(doublon('Paul', 'paul', { caseSensitive: true })).toBe(false)
    expect(doublon('un mot', 'unmot')).toBe(false)
    expect(doublon('a.b', 'ab')).toBe(false)
  })
})

describe('texte à écrire (ADR 0063)', () => {
  const bloc = (champs: Record<string, unknown>) => ({
    ...nouveauBloc('exercise', 'writing'),
    prompt: 'Raconte.',
    checklist: ['Un', 'Deux'],
    solution: 'Un exemple.',
    ...champs,
  })

  it('retire les lignes vides et les étapes absentes de ce qui est servi', () => {
    const servi = blocServi(bloc({ checklist: [' Un ', '', 'Deux'], steps: ['', ' '] }))
    expect(servi.checklist).toEqual(['Un', 'Deux'])
    expect(servi).not.toHaveProperty('steps')
    expect(blocServi(bloc({ steps: ['A', ''] })).steps).toEqual(['A'])
  })

  it.each([
    [{ checklist: ['Un', ' '] }, 'checklist', 'Donne au moins deux points à vérifier.'],
    [{ solution: ' ' }, 'solution', 'Écris un exemple de texte.'],
    [{ steps: Array(9).fill('A') }, 'steps', 'Garde huit lignes au plus.'],
  ])('signale %o', (champs, champ, message) => {
    expect(problemesBloc(bloc(champs), 's')).toMatchObject([
      { gravite: 'bloquant', champ, message },
    ])
  })

  it('n’a rien à signaler quand tout est rempli', () => {
    expect(problemesBloc(bloc({ steps: Array(8).fill('A') }), 's')).toEqual([])
  })
})
