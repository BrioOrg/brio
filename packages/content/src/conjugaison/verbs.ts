// The verbs the conjugation machine knows (ADR 0066). A closed list, on purpose: « finir » and
// « partir » look alike and conjugate apart, so a verb that is not here is refused, never guessed.
//
// Spelling follows the 1990 recommendations, as the French chapters do (« connaitre »). The
// traditional spelling is accepted when a student types it.

/** The vowel series of the passé simple. */
export type PastSeries = 'a' | 'i' | 'ï' | 'u' | 'in'

/** `radical+ending`, or a form that does not come apart (« sommes »). */
export type RawForm = string

export type Verb = {
  infinitive: string
  group: 1 | 2 | 3
  auxiliary: 'avoir' | 'être'
  /** Takes « avoir » when it has a direct object: « j’ai descendu les bagages ». */
  bothAuxiliaries: boolean
  /** Has a direct object often enough to be put in the passive voice. */
  passive: boolean
  /** Only « il »: falloir, pleuvoir, neiger. */
  impersonal: boolean
  /** « je hurle », never « j’hurle ». */
  aspiratedH: boolean
  /** Doubles its consonant before a silent e: « j’appelle ». */
  doubles: boolean
  /** [as written here, traditional spelling]: « bruler », « brûler ». */
  traditional?: readonly [string, string]
  participle?: string
  irregular?: Irregular
}

/** What a verb of the third group does not get from a rule. */
export type Irregular = {
  /** The six forms of the present, or the only one of an impersonal verb. */
  present: readonly RawForm[]
  /** The radical of the imparfait. */
  imperfect: string
  /** `radical|mark`: « viend|r », « cueill|er ». */
  future: string
  /** `radical|series`: « v|in ». */
  past: string
  /** Radicals of je/tu/il/ils and of nous/vous, or the six forms. */
  subjunctive: readonly [string, string] | readonly RawForm[]
  /** tu, nous, vous; null when the verb has none. */
  imperative: readonly RawForm[] | null
  /** « il connaît », « je connaîtrai »: accepted beside « connait », « connaitrai ». */
  circumflex?: boolean
}

type Options = Partial<
  Pick<
    Verb,
    | 'auxiliary'
    | 'bothAuxiliaries'
    | 'passive'
    | 'impersonal'
    | 'aspiratedH'
    | 'doubles'
    | 'traditional'
  >
>

const DEFAULTS = {
  auxiliary: 'avoir',
  bothAuxiliaries: false,
  passive: true,
  impersonal: false,
  aspiratedH: false,
  doubles: false,
} as const

const list = (words: string) => words.trim().split(/\s+/)
const regular = (group: 1 | 2, words: string, options: Options = {}): Verb[] =>
  list(words).map((infinitive) => ({ ...DEFAULTS, infinitive, group, ...options }))

const NO_PASSIVE = { passive: false } as const
const ETRE = { auxiliary: 'être', passive: false } as const
const ETRE_OU_AVOIR = { ...ETRE, bothAuxiliaries: true } as const

const FIRST_GROUP: Verb[] = [
  ...regular(
    1,
    `accepter accompagner accrocher accuser acheter achever admirer adorer agiter aider aimer
    ajouter allumer amener amuser analyser annoncer apporter apprécier approuver arracher arrêter
    arroser attacher attirer attraper avaler avouer balayer blesser bloquer briser brosser cacher
    calculer calmer casser céder célébrer changer chanter charger chasser chercher coller colorier
    commander commencer comparer compléter composer compter confier conjuguer conseiller conserver
    considérer consoler consulter contempler continuer corriger couper créer creuser crier critiquer
    cultiver danser déchirer décider décorer découper déguster demander démonter déplacer déposer
    déranger désigner dessiner détester deviner dévorer dicter diriger distribuer diviser donner
    dresser écarter échanger éclairer écouter écraser effacer effrayer élever éliminer embrasser
    emmener employer emporter encourager enfermer enlever enregistrer enseigner entourer envelopper
    espérer essayer essuyer étonner étudier éviter exagérer examiner expliquer explorer exprimer
    fabriquer féliciter fermer fêter fixer forcer former frapper gagner garder geler gratter
    grignoter guider habiter illustrer imaginer imiter inquiéter installer intéresser interroger
    inventer inviter jouer juger laisser lancer laver lever libérer livrer louer manger marquer
    mélanger menacer mener mériter mesurer modifier montrer multiplier négliger nettoyer nommer
    noter observer occuper organiser oublier partager payer pêcher peler percer peser photographier
    piloter placer planter plier porter poser posséder pousser préférer préparer présenter prêter
    prier promener prononcer proposer protéger prouver quitter raconter ramasser ramener ranger
    rater réaliser rédiger refuser regarder régler regretter remarquer remercier remplacer
    rencontrer réparer répéter respecter réveiller révéler réviser rouler sauter sauver sécher
    secouer séparer serrer siffler signaler signer soigner soulever souligner soupçonner supporter
    supprimer surveiller terminer tester tirer toucher tourner tracer traiter transformer
    transporter traverser tromper trouver tuer utiliser vérifier verser vider visiter voler voter`
  ),
  ...regular(1, 'bruler', { traditional: ['brul', 'brûl'] }),
  ...regular(1, 'gouter', { traditional: ['gout', 'goût'] }),
  ...regular(1, 'entrainer trainer', { traditional: ['train', 'traîn'] }),
  ...regular(1, 'diner', { ...NO_PASSIVE, traditional: ['din', 'dîn'] }),
  ...regular(1, 'appeler rappeler jeter rejeter projeter', { doubles: true }),
  ...regular(1, 'hacher heurter hisser', { aspiratedH: true }),
  ...regular(1, 'hurler', { ...NO_PASSIVE, aspiratedH: true }),
  ...regular(
    1,
    `bavarder bouger briller circuler déjeuner déménager dialoguer douter durer éternuer exister
    flotter galoper glisser grimper hésiter insister jardiner marcher nager oser parler participer
    patienter plonger régner respirer ressembler rêver ricaner ronfler saigner sembler skier
    soupirer sursauter téléphoner tousser travailler trembler voyager`,
    NO_PASSIVE
  ),
  ...regular(1, 'neiger', { ...NO_PASSIVE, impersonal: true }),
  ...regular(1, 'arriver rester tomber', ETRE),
  ...regular(1, 'entrer monter passer rentrer retourner', ETRE_OU_AVOIR),
]

const SECOND_GROUP: Verb[] = [
  ...regular(
    2,
    `accomplir adoucir applaudir approfondir avertir bâtir blanchir choisir convertir définir
    démolir divertir éblouir élargir embellir engloutir enrichir envahir établir finir fournir
    franchir garantir gravir guérir nourrir punir ralentir refroidir remplir réunir réussir saisir
    salir subir trahir unir`
  ),
  ...regular(
    2,
    `agir atterrir bondir désobéir grandir grossir jaunir maigrir obéir pâlir périr réagir réfléchir
    rougir rugir surgir vieillir`,
    NO_PASSIVE
  ),
]

type Spec = {
  /** Radicals of the singular, of nous/vous and of ils; the last two default to the previous one. */
  p: string
  /** Endings of the singular: s s t (default), x x t, e es e, or s s – after d, t, c. */
  e?: 's' | 'x' | 'e' | '-'
  present?: readonly RawForm[]
  imperfect?: string
  f: string
  past: string
  pp: string
  subj?: readonly [string, string] | readonly RawForm[]
  imp?: readonly RawForm[] | null
  circumflex?: boolean
}

const SINGULAR = {
  s: ['s', 's', 't'],
  x: ['x', 'x', 't'],
  e: ['e', 'es', 'e'],
  '-': ['s', 's', ''],
} as const

/** A family: the same verb behind each prefix (« venir », « devenir », « revenir »…). */
function family(base: string, spec: Spec, members: [prefixes: string, options?: Options][]) {
  const [sing, plural = sing, they = plural] = spec.p.split('/')
  const present =
    spec.present ??
    [...SINGULAR[spec.e ?? 's'].map((e) => `${sing}+${e}`), `${plural}+ons`, `${plural}+ez`].concat(
      `${they}+ent`
    )
  // Without its s after e: « ouvre ! », « ouvres » being the form of tu.
  const command = present[1]?.replace(/\+es$/, '+e')
  const irregular: Irregular = {
    present,
    imperfect: spec.imperfect ?? plural,
    future: spec.f,
    past: spec.past,
    subjunctive: spec.subj ?? [they, plural],
    imperative: spec.imp === undefined ? [command, present[3], present[4]] : spec.imp,
    circumflex: spec.circumflex,
  }
  return members.flatMap(([prefixes, options]) =>
    prefixes.split(' ').map((written): Verb => {
      const prefix = written === '-' ? '' : written
      const add = (form: string) => prefix + form
      return {
        ...DEFAULTS,
        ...options,
        infinitive: add(base),
        group: 3,
        participle: add(spec.pp),
        irregular: {
          ...irregular,
          present: irregular.present.map(add),
          imperfect: add(irregular.imperfect),
          future: add(irregular.future),
          past: add(irregular.past),
          subjunctive: irregular.subjunctive.map(add),
          imperative: irregular.imperative && irregular.imperative.map(add),
        },
      }
    })
  )
}

/** « - » is the verb without a prefix. */
const ALONE: [string, Options?][] = [['-']]
const ALONE_NO_PASSIVE: [string, Options?][] = [['-', NO_PASSIVE]]

// prettier-ignore
const THIRD_GROUP: Verb[] = [
  ...family('être', {
    p: 'ét', present: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], f: 'se|r', past: 'f|u', pp: 'été',
    subj: ['soi+s', 'soi+s', 'soi+t', 'soy+ons', 'soy+ez', 'soi+ent'], imp: ['soi+s', 'soy+ons', 'soy+ez'],
  }, ALONE_NO_PASSIVE),
  ...family('avoir', {
    p: 'av', present: ['ai', 'as', 'a', 'av+ons', 'av+ez', 'ont'], f: 'au|r', past: 'e|u', pp: 'eu',
    subj: ['ai+e', 'ai+es', 'ai+t', 'ay+ons', 'ay+ez', 'ai+ent'], imp: ['ai+e', 'ay+ons', 'ay+ez'],
  }, ALONE_NO_PASSIVE),
  ...family('aller', {
    p: 'all', present: ['vai+s', 'va+s', 'va+', 'all+ons', 'all+ez', 'vont'], f: 'i|r', past: 'all|a', pp: 'allé',
    subj: ['aill', 'all'], imp: ['va+', 'all+ons', 'all+ez'],
  }, [['-', ETRE]]),
  ...family('faire', {
    p: 'fais', present: ['fai+s', 'fai+s', 'fai+t', 'fais+ons', 'faites', 'font'], f: 'fe|r', past: 'f|i', pp: 'fait',
    subj: ['fass', 'fass'],
  }, [['- re dé satis']]),
  ...family('dire', {
    p: 'dis', present: ['di+s', 'di+s', 'di+t', 'dis+ons', 'dites', 'dis+ent'], f: 'di|r', past: 'd|i', pp: 'dit',
  }, [['- re']]),
  ...family('dire', { p: 'di/dis', f: 'di|r', past: 'd|i', pp: 'dit' }, [['contre inter pré']]),

  ...family('venir', { p: 'vien/ven/vienn', f: 'viend|r', past: 'v|in', pp: 'venu' },
    [['- de inter par re sur', ETRE], ['pré']]),
  ...family('tenir', { p: 'tien/ten/tienn', f: 'tiend|r', past: 't|in', pp: 'tenu' },
    [['- con entre main ob re sou'], ['appar', NO_PASSIVE]]),
  ...family('partir', { p: 'par/part', f: 'parti|r', past: 'part|i', pp: 'parti' }, [['- re', ETRE]]),
  ...family('sortir', { p: 'sor/sort', f: 'sorti|r', past: 'sort|i', pp: 'sorti' }, [['-', ETRE_OU_AVOIR]]),
  ...family('dormir', { p: 'dor/dorm', f: 'dormi|r', past: 'dorm|i', pp: 'dormi' }, [['-', NO_PASSIVE], ['en']]),
  ...family('servir', { p: 'ser/serv', f: 'servi|r', past: 'serv|i', pp: 'servi' }, ALONE),
  ...family('sentir', { p: 'sen/sent', f: 'senti|r', past: 'sent|i', pp: 'senti' }, [['- res'], ['con', NO_PASSIVE]]),
  ...family('mentir', { p: 'men/ment', f: 'menti|r', past: 'ment|i', pp: 'menti' }, ALONE_NO_PASSIVE),
  ...family('courir', { p: 'cour', f: 'cour|r', past: 'cour|u', pp: 'couru' }, [['-', NO_PASSIVE], ['par se']]),
  ...family('mourir', { p: 'meur/mour/meur', f: 'mour|r', past: 'mour|u', pp: 'mort' }, [['-', ETRE]]),
  ...family('ouvrir', { p: 'ouvr', e: 'e', f: 'ouvri|r', past: 'ouvr|i', pp: 'ouvert' }, ALONE),
  ...family('couvrir', { p: 'couvr', e: 'e', f: 'couvri|r', past: 'couvr|i', pp: 'couvert' }, [['- dé re']]),
  ...family('offrir', { p: 'offr', e: 'e', f: 'offri|r', past: 'offr|i', pp: 'offert' }, ALONE),
  ...family('souffrir', { p: 'souffr', e: 'e', f: 'souffri|r', past: 'souffr|i', pp: 'souffert' }, ALONE_NO_PASSIVE),
  ...family('cueillir', { p: 'cueill', e: 'e', f: 'cueill|er', past: 'cueill|i', pp: 'cueilli' }, [['- ac re']]),
  ...family('fuir', { p: 'fui/fuy/fui', f: 'fui|r', past: 'fu|i', pp: 'fui' }, ALONE),
  ...family('bouillir', { p: 'bou/bouill', f: 'bouilli|r', past: 'bouill|i', pp: 'bouilli' }, ALONE_NO_PASSIVE),
  ...family('quérir', { p: 'quier/quér/quièr', f: 'quer|r', past: 'qu|i', pp: 'quis' }, [['ac con']]),
  ...family('haïr', { p: 'hai/haïss', f: 'haï|r', past: 'ha|ï', pp: 'haï' }, [['-', { aspiratedH: true }]]),

  ...family('voir', { p: 'voi/voy/voi', f: 'ver|r', past: 'v|i', pp: 'vu' }, [['- entre re']]),
  ...family('voir', { p: 'voi/voy/voi', f: 'voi|r', past: 'v|i', pp: 'vu' }, [['pré']]),
  ...family('cevoir', { p: 'çoi/cev/çoiv', f: 'cev|r', past: 'ç|u', pp: 'çu' }, [['aper con dé per re']]),
  ...family('devoir', { p: 'doi/dev/doiv', f: 'dev|r', past: 'd|u', pp: 'dû', imp: null }, ALONE_NO_PASSIVE),
  ...family('pouvoir', { p: 'peu/pouv/peuv', e: 'x', f: 'pour|r', past: 'p|u', pp: 'pu', subj: ['puiss', 'puiss'], imp: null },
    ALONE_NO_PASSIVE),
  ...family('vouloir', {
    p: 'veu/voul/veul', e: 'x', f: 'voud|r', past: 'voul|u', pp: 'voulu', subj: ['veuill', 'voul'],
    imp: ['veuill+e', 'veuill+ons', 'veuill+ez'],
  }, ALONE_NO_PASSIVE),
  ...family('savoir', {
    p: 'sai/sav', f: 'sau|r', past: 's|u', pp: 'su', subj: ['sach', 'sach'], imp: ['sach+e', 'sach+ons', 'sach+ez'],
  }, ALONE_NO_PASSIVE),
  ...family('valoir', { p: 'vau/val', e: 'x', f: 'vaud|r', past: 'val|u', pp: 'valu', subj: ['vaill', 'val'], imp: null },
    ALONE_NO_PASSIVE),
  ...family('falloir', { p: 'fall', present: ['fau+t'], f: 'faud|r', past: 'fall|u', pp: 'fallu', subj: ['faill', 'faill'], imp: null },
    [['-', { ...NO_PASSIVE, impersonal: true }]]),
  ...family('pleuvoir', { p: 'pleuv', present: ['pleu+t'], f: 'pleuv|r', past: 'pl|u', pp: 'plu', imp: null },
    [['-', { ...NO_PASSIVE, impersonal: true }]]),

  ...family('prendre', { p: 'prend/pren/prenn', e: '-', f: 'prend|r', past: 'pr|i', pp: 'pris' },
    [['- ap com entre re sur']]),
  ...family('mettre', { p: 'met/mett', e: '-', f: 'mett|r', past: 'm|i', pp: 'mis' },
    [['- ad com per pro re sou trans']]),
  ...family('battre', { p: 'bat/batt', e: '-', f: 'batt|r', past: 'batt|i', pp: 'battu' }, [['- a com']]),
  ...['atten', 'confon', 'défen', 'enten', 'éten', 'mor', 'pen', 'per', 'ren', 'répan', 'suspen', 'ten', 'tor', 'ven']
    .flatMap((r) => family(`${r}dre`, { p: `${r}d`, e: '-', f: `${r}d|r`, past: `${r}d|i`, pp: `${r}du` }, ALONE)),
  ...family('répondre', { p: 'répond', e: '-', f: 'répond|r', past: 'répond|i', pp: 'répondu' }, ALONE_NO_PASSIVE),
  ...family('fondre', { p: 'fond', e: '-', f: 'fond|r', past: 'fond|i', pp: 'fondu' }, ALONE_NO_PASSIVE),
  ...family('descendre', { p: 'descend', e: '-', f: 'descend|r', past: 'descend|i', pp: 'descendu' }, [['-', ETRE_OU_AVOIR]]),
  ...['crai', 'plai', 'contrai', 'pei', 'étei', 'attei', 'joi', 'rejoi']
    .flatMap((r) => family(`${r}ndre`, { p: `${r}n/${r}gn`, f: `${r}nd|r`, past: `${r}gn|i`, pp: `${r}nt` }, ALONE)),
  ...family('résoudre', { p: 'résou/résolv', f: 'résoud|r', past: 'résol|u', pp: 'résolu' }, ALONE),
  ...family('coudre', { p: 'coud/cous', e: '-', f: 'coud|r', past: 'cous|i', pp: 'cousu' }, ALONE),
  ...family('moudre', { p: 'moud/moul', e: '-', f: 'moud|r', past: 'moul|u', pp: 'moulu' }, ALONE),
  ...family('rompre', { p: 'romp', f: 'romp|r', past: 'romp|i', pp: 'rompu' }, [['- cor inter']]),
  ...family('vaincre', { p: 'vainc/vainqu', e: '-', f: 'vainc|r', past: 'vainqu|i', pp: 'vaincu' }, [['- con']]),

  ...family('croire', { p: 'croi/croy/croi', f: 'croi|r', past: 'cr|u', pp: 'cru' }, ALONE),
  ...family('boire', { p: 'boi/buv/boiv', f: 'boi|r', past: 'b|u', pp: 'bu' }, ALONE),
  ...family('lire', { p: 'li/lis', f: 'li|r', past: 'l|u', pp: 'lu' }, [['- é re']]),
  ...family('écrire', { p: 'écri/écriv', f: 'écri|r', past: 'écriv|i', pp: 'écrit' }, ALONE),
  ...family('crire', { p: 'cri/criv', f: 'cri|r', past: 'criv|i', pp: 'crit' }, [['dé ins']]),
  ...family('rire', { p: 'ri', f: 'ri|r', past: 'r|i', pp: 'ri' }, [['- sou', NO_PASSIVE]]),
  ...family('vivre', { p: 'vi/viv', f: 'viv|r', past: 'véc|u', pp: 'vécu' }, [['-'], ['sur', NO_PASSIVE]]),
  ...family('suivre', { p: 'sui/suiv', f: 'suiv|r', past: 'suiv|i', pp: 'suivi' }, [['- pour']]),
  ...family('plaire', { p: 'plai/plais', f: 'plai|r', past: 'pl|u', pp: 'plu', circumflex: true }, ALONE_NO_PASSIVE),
  ...family('duire', { p: 'dui/duis', f: 'dui|r', past: 'duis|i', pp: 'duit' }, [['con intro pro ré sé tra']]),
  ...family('truire', { p: 'trui/truis', f: 'trui|r', past: 'truis|i', pp: 'truit' }, [['cons dé ins']]),
  ...family('cuire', { p: 'cui/cuis', f: 'cui|r', past: 'cuis|i', pp: 'cuit' }, ALONE),
  ...family('nuire', { p: 'nui/nuis', f: 'nui|r', past: 'nuis|i', pp: 'nui' }, ALONE_NO_PASSIVE),
  ...family('clure', { p: 'clu', f: 'clu|r', past: 'cl|u', pp: 'clu' }, [['con ex']]),
  ...family('clure', { p: 'clu', f: 'clu|r', past: 'cl|u', pp: 'clus' }, [['in']]),
  ...family('connaitre', { p: 'connai/connaiss', f: 'connait|r', past: 'conn|u', pp: 'connu', circumflex: true },
    [['- re']]),
  ...family('paraitre', { p: 'parai/paraiss', f: 'parait|r', past: 'par|u', pp: 'paru', circumflex: true },
    [['- dis', NO_PASSIVE], ['ap', ETRE]]),
  ...family('naitre', { p: 'nai/naiss', f: 'nait|r', past: 'naqu|i', pp: 'né', circumflex: true }, [['-', ETRE]]),
]

// « envoyer » is a verb in -er whose future is irregular: the engine reads `future` first.
const ENVOYER: Verb[] = regular(1, 'envoyer renvoyer')

export const VERBS: readonly Verb[] = [
  ...FIRST_GROUP,
  ...SECOND_GROUP,
  ...THIRD_GROUP,
  ...ENVOYER,
].sort((a, b) => a.infinitive.localeCompare(b.infinitive, 'fr'))

/** Lower case, no accents: « Connaître » finds « connaitre », and « etre » finds « être ». */
export function foldVerb(text: string): string {
  return text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

const BY_NAME = new Map(VERBS.map((v) => [foldVerb(v.infinitive), v]))

/**
 * The verb a student or an author names, or undefined when the machine does not know it. « se
 * laver » is not « laver »: pronominal verbs are not covered, so they are not found.
 */
export function findVerb(text: string): Verb | undefined {
  return BY_NAME.get(foldVerb(text))
}

/** Known verbs starting with what is being typed. */
export function suggestVerbs(text: string, max = 6): Verb[] {
  const start = foldVerb(text)
  if (start === '') return []
  return VERBS.filter((v) => foldVerb(v.infinitive).startsWith(start)).slice(0, max)
}
