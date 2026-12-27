// The sentence bank of the workshop (ADR 0066). Every sentence, every result below is written by
// hand and reviewed: no program can tell what is said in French from what is not.
//
// To add a sentence: list its groups in reading order, say what removing each one does, where an
// adverbial may stand, which pronoun replaces it, then write the four transformations. Leave out
// `passive` when there is none. The tests check that the results are consistent.

import type { Place, Removal, WorkshopGroup, WorkshopSentence } from './workshop'

type Pronoun = WorkshopGroup['pronoun']

const subject = (text: string, pronoun: string): WorkshopGroup => ({
  text,
  role: 'subject',
  removal: 'broken',
  pronoun: { word: pronoun },
})

const verb = (text: string): WorkshopGroup => ({ text, role: 'verb', removal: 'broken' })

/** « la montre »: the pronoun is the first word, the rest is the verb. */
const joined = (text: string): Pronoun => {
  const elided = /^\p{L}+[’']/u.exec(text)
  return { word: elided ? elided[0] : text.split(' ')[0], verb: text }
}

const complement =
  (role: 'direct-object' | 'indirect-object' | 'attribute') =>
  (
    text: string,
    removal: Removal,
    withPronoun: string,
    more: Partial<WorkshopGroup> = {}
  ): WorkshopGroup => ({ text, role, removal, pronoun: joined(withPronoun), ...more })

const direct = complement('direct-object')
const indirect = complement('indirect-object')
const attribute = complement('attribute')

const ANYWHERE: readonly Place[] = ['front', 'middle', 'after-verb', 'end']
/** Not between the verb and what follows: « devient ce soir grise ». */
const AROUND: readonly Place[] = ['front', 'middle', 'end']

const adverbial = (
  text: string,
  places: readonly Place[] = ANYWHERE,
  more: Partial<WorkshopGroup> = {}
): WorkshopGroup => ({ text, role: 'adverbial', removal: 'free', places, ...more })

const y = (withVerb: string) => ({ pronoun: joined(withVerb) })

export const WORKSHOP_SENTENCES: readonly WorkshopSentence[] = [
  // --- 6e ---------------------------------------------------------------------------------------
  {
    id: 'chat-canape',
    level: '6e',
    groups: [
      subject('le chat', 'il'),
      verb('dort'),
      adverbial('sur le canapé', AROUND, y('y dort')),
    ],
    transforms: {
      negative: 'Le chat ne dort pas sur le canapé.',
      question: 'Le chat dort-il sur le canapé ?',
      number: 'Les chats dorment sur le canapé.',
    },
  },
  {
    id: 'guide-sommet',
    level: '6e',
    groups: [
      subject('la guide', 'elle'),
      verb('montre'),
      direct('le sommet', 'broken', 'le montre'),
    ],
    transforms: {
      negative: 'La guide ne montre pas le sommet.',
      question: 'La guide montre-t-elle le sommet ?',
      passive: 'Le sommet est montré par la guide.',
      number: 'Les guides montrent le sommet.',
    },
  },
  {
    id: 'zoe-gouter',
    level: '6e',
    groups: [
      adverbial('ce matin'),
      subject('Zoé', 'elle'),
      verb('prépare'),
      direct('le gouter', 'broken', 'le prépare'),
      adverbial('dans la cabane', ANYWHERE, y('y prépare')),
    ],
    transforms: {
      negative: 'Ce matin, Zoé ne prépare pas le gouter dans la cabane.',
      question: 'Ce matin, Zoé prépare-t-elle le gouter dans la cabane ?',
      passive: 'Ce matin, le gouter est préparé par Zoé dans la cabane.',
      number: 'Ce matin, Zoé et Nina préparent le gouter dans la cabane.',
    },
  },
  {
    id: 'eleves-gateau',
    level: '6e',
    groups: [
      subject('les élèves', 'ils'),
      verb('mangent'),
      direct('le gâteau', 'changed', 'le mangent'),
      adverbial('à la récréation'),
    ],
    transforms: {
      negative: 'Les élèves ne mangent pas le gâteau à la récréation.',
      question: 'Les élèves mangent-ils le gâteau à la récréation ?',
      passive: 'Le gâteau est mangé par les élèves à la récréation.',
      number: 'L’élève mange le gâteau à la récréation.',
    },
  },
  {
    id: 'mer-grise',
    level: '6e',
    groups: [
      adverbial('avant l’orage', AROUND),
      subject('la mer', 'elle'),
      verb('devient'),
      attribute('grise', 'broken', 'le devient'),
    ],
    transforms: {
      negative: 'Avant l’orage, la mer ne devient pas grise.',
      question: 'Avant l’orage, la mer devient-elle grise ?',
      number: 'Avant l’orage, les mers deviennent grises.',
    },
  },
  {
    id: 'cousine-championne',
    level: '6e',
    groups: [
      subject('ma cousine', 'elle'),
      verb('est'),
      attribute('championne de judo', 'broken', 'l’est'),
    ],
    transforms: {
      negative: 'Ma cousine n’est pas championne de judo.',
      question: 'Ma cousine est-elle championne de judo ?',
      number: 'Mes cousines sont championnes de judo.',
    },
  },
  {
    id: 'malo-parle',
    level: '6e',
    groups: [
      subject('Malo', 'il'),
      verb('parle'),
      indirect('à la guide', 'changed', 'lui parle'),
      adverbial('pendant la montée'),
    ],
    transforms: {
      negative: 'Malo ne parle pas à la guide pendant la montée.',
      question: 'Malo parle-t-il à la guide pendant la montée ?',
      number: 'Malo et Zoé parlent à la guide pendant la montée.',
    },
  },
  {
    id: 'renard-attend-nuit',
    level: '6e',
    groups: [subject('le renard', 'il'), verb('attend'), direct('la nuit', 'changed', 'l’attend')],
    transforms: {
      negative: 'Le renard n’attend pas la nuit.',
      question: 'Le renard attend-il la nuit ?',
      passive: 'La nuit est attendue par le renard.',
      number: 'Les renards attendent la nuit.',
    },
  },
  {
    id: 'renard-chasse-nuit',
    level: '6e',
    groups: [subject('le renard', 'il'), verb('chasse'), adverbial('la nuit', AROUND)],
    transforms: {
      negative: 'Le renard ne chasse pas la nuit.',
      question: 'Le renard chasse-t-il la nuit ?',
      number: 'Les renards chassent la nuit.',
    },
    notes: {
      passive:
        'Pas de voix passive ici : le renard ne poursuit pas la nuit, il chasse pendant la nuit.',
    },
  },
  {
    id: 'tortue-salade',
    level: '6e',
    groups: [
      adverbial('dans le jardin', ANYWHERE, y('y mange')),
      subject('une vieille tortue', 'elle'),
      verb('mange'),
      direct('la salade', 'changed', 'la mange'),
    ],
    transforms: {
      negative: 'Dans le jardin, une vieille tortue ne mange pas la salade.',
      question: 'Dans le jardin, une vieille tortue mange-t-elle la salade ?',
      passive: 'Dans le jardin, la salade est mangée par une vieille tortue.',
      number: 'Dans le jardin, de vieilles tortues mangent la salade.',
    },
  },
  {
    id: 'facteur-colis',
    level: '6e',
    swap: true,
    groups: [
      subject('le facteur', 'il'),
      verb('donne'),
      direct('le colis', 'broken', 'le donne'),
      indirect('à ma voisine', 'changed', 'lui donne'),
    ],
    transforms: {
      negative: 'Le facteur ne donne pas le colis à ma voisine.',
      question: 'Le facteur donne-t-il le colis à ma voisine ?',
      passive: 'Le colis est donné à ma voisine par le facteur.',
      number: 'Les facteurs donnent le colis à ma voisine.',
    },
  },
  {
    id: 'pirates-tresor',
    level: '6e',
    groups: [
      subject('les pirates', 'ils'),
      verb('cachent'),
      direct('le trésor', 'broken', 'le cachent'),
      adverbial('sous le vieux chêne', ANYWHERE, y('y cachent')),
    ],
    transforms: {
      negative: 'Les pirates ne cachent pas le trésor sous le vieux chêne.',
      question: 'Les pirates cachent-ils le trésor sous le vieux chêne ?',
      passive: 'Le trésor est caché par les pirates sous le vieux chêne.',
      number: 'Le pirate cache le trésor sous le vieux chêne.',
    },
  },
  {
    id: 'lapin-inquiet',
    level: '6e',
    groups: [
      subject('le lapin', 'il'),
      verb('semble'),
      attribute('inquiet', 'broken', 'le semble'),
      adverbial('ce soir', AROUND),
    ],
    transforms: {
      negative: 'Le lapin ne semble pas inquiet ce soir.',
      question: 'Le lapin semble-t-il inquiet ce soir ?',
      number: 'Les lapins semblent inquiets ce soir.',
    },
  },
  {
    id: 'nageuse-course',
    level: '6e',
    groups: [
      subject('la nageuse', 'elle'),
      verb('gagne'),
      direct('la course', 'changed', 'la gagne'),
      adverbial('avec courage'),
    ],
    transforms: {
      negative: 'La nageuse ne gagne pas la course avec courage.',
      question: 'La nageuse gagne-t-elle la course avec courage ?',
      passive: 'La course est gagnée avec courage par la nageuse.',
      number: 'Les nageuses gagnent la course avec courage.',
    },
  },

  // --- 5e ---------------------------------------------------------------------------------------
  {
    id: 'potier-four',
    level: '5e',
    groups: [
      adverbial('chaque matin'),
      subject('le potier du village', 'il'),
      verb('allume'),
      direct('le four', 'broken', 'l’allume'),
    ],
    transforms: {
      negative: 'Chaque matin, le potier du village n’allume pas le four.',
      question: 'Chaque matin, le potier du village allume-t-il le four ?',
      passive: 'Chaque matin, le four est allumé par le potier du village.',
      number: 'Chaque matin, les potiers du village allument le four.',
    },
    notes: {
      number:
        'Le sujet change de nombre. Son nom noyau est « potier » : « du village » ne change pas.',
    },
  },
  {
    id: 'apprentie-potier',
    level: '5e',
    groups: [
      subject('l’apprentie', 'elle'),
      verb('parle'),
      indirect('au potier', 'changed', 'lui parle'),
    ],
    transforms: {
      negative: 'L’apprentie ne parle pas au potier.',
      question: 'L’apprentie parle-t-elle au potier ?',
      number: 'Les apprenties parlent au potier.',
    },
  },
  {
    id: 'apprentie-patiente',
    level: '5e',
    groups: [
      subject('l’apprentie', 'elle'),
      verb('reste'),
      attribute('patiente', 'changed', 'le reste'),
      adverbial('malgré la chaleur', AROUND),
    ],
    transforms: {
      negative: 'L’apprentie ne reste pas patiente malgré la chaleur.',
      question: 'L’apprentie reste-t-elle patiente malgré la chaleur ?',
      number: 'Les apprenties restent patientes malgré la chaleur.',
    },
  },
  {
    id: 'sculpteur-atelier',
    level: '5e',
    groups: [
      subject('le sculpteur', 'il'),
      verb('va'),
      adverbial('à l’atelier', [], {
        removal: 'broken',
        ...y('y va'),
      }),
    ],
    transforms: {
      negative: 'Le sculpteur ne va pas à l’atelier.',
      question: 'Le sculpteur va-t-il à l’atelier ?',
      number: 'Les sculpteurs vont à l’atelier.',
    },
  },
  {
    id: 'voyageur-pense-pays',
    level: '5e',
    groups: [
      subject('le voyageur', 'il'),
      verb('pense'),
      indirect('à son pays', 'changed', 'y pense'),
    ],
    transforms: {
      negative: 'Le voyageur ne pense pas à son pays.',
      question: 'Le voyageur pense-t-il à son pays ?',
      number: 'Les voyageurs pensent à leur pays.',
    },
  },
  {
    id: 'voyageur-pense-voix',
    level: '5e',
    groups: [subject('le voyageur', 'il'), verb('pense'), adverbial('à voix haute', AROUND)],
    transforms: {
      negative: 'Le voyageur ne pense pas à voix haute.',
      question: 'Le voyageur pense-t-il à voix haute ?',
      number: 'Les voyageurs pensent à voix haute.',
    },
  },
  {
    id: 'valet-maitre',
    level: '5e',
    groups: [
      adverbial('à chaque scène'),
      subject('le valet', 'il'),
      verb('se moque'),
      {
        text: 'de son maitre',
        role: 'indirect-object',
        removal: 'broken',
        pronoun: { word: 'de lui' },
      },
    ],
    transforms: {
      negative: 'À chaque scène, le valet ne se moque pas de son maitre.',
      question: 'À chaque scène, le valet se moque-t-il de son maitre ?',
      number: 'À chaque scène, les valets se moquent de leur maitre.',
    },
  },
  {
    id: 'boulanger-pain',
    level: '5e',
    groups: [
      subject('le boulanger', 'il'),
      verb('vend'),
      direct('du pain', 'changed', 'en vend'),
      adverbial('au marché', ANYWHERE, y('y vend')),
    ],
    transforms: {
      negative: 'Le boulanger ne vend pas de pain au marché.',
      question: 'Le boulanger vend-il du pain au marché ?',
      passive: 'Du pain est vendu au marché par le boulanger.',
      number: 'Les boulangers vendent du pain au marché.',
    },
    notes: {
      negative:
        '« ne… pas » entoure le verbe conjugué. Après la négation, « du » devient « de » : ici, « du » veut dire « un peu de ».',
    },
  },
  {
    id: 'chevalier-tournoi',
    level: '5e',
    groups: [
      adverbial('à la nuit tombée', AROUND),
      subject('le chevalier', 'il'),
      verb('revient'),
      adverbial('du tournoi', [], { removal: 'changed', ...y('en revient') }),
    ],
    transforms: {
      negative: 'À la nuit tombée, le chevalier ne revient pas du tournoi.',
      question: 'À la nuit tombée, le chevalier revient-il du tournoi ?',
      number: 'À la nuit tombée, les chevaliers reviennent du tournoi.',
    },
  },
  {
    id: 'vase-chaleur',
    level: '5e',
    groups: [
      subject('le vase', 'il'),
      verb('a éclaté'),
      adverbial('à cause de la chaleur', AROUND),
    ],
    transforms: {
      negative: 'Le vase n’a pas éclaté à cause de la chaleur.',
      question: 'Le vase a-t-il éclaté à cause de la chaleur ?',
      number: 'Les vases ont éclaté à cause de la chaleur.',
    },
    notes: {
      negative: 'À un temps composé, « ne… pas » entoure l’auxiliaire : « n’a pas éclaté ».',
      question: 'À un temps composé, le pronom se place après l’auxiliaire : « a-t-il éclaté ».',
    },
  },
  {
    id: 'conteuse-legende',
    level: '5e',
    swap: true,
    groups: [
      subject('la conteuse', 'elle'),
      verb('raconte'),
      direct('une légende', 'broken', 'en raconte une'),
      indirect('aux enfants', 'changed', 'leur raconte'),
    ],
    transforms: {
      negative: 'La conteuse ne raconte pas de légende aux enfants.',
      question: 'La conteuse raconte-t-elle une légende aux enfants ?',
      passive: 'Une légende est racontée aux enfants par la conteuse.',
      number: 'Les conteuses racontent une légende aux enfants.',
    },
    notes: {
      negative: '« ne… pas » entoure le verbe conjugué. Après la négation, « une » devient « de ».',
    },
  },
  {
    id: 'loup-silencieux',
    level: '5e',
    groups: [
      subject('le loup', 'il'),
      verb('reste'),
      attribute('silencieux', 'changed', 'le reste'),
      adverbial('derrière la porte', AROUND, y('y reste')),
    ],
    transforms: {
      negative: 'Le loup ne reste pas silencieux derrière la porte.',
      question: 'Le loup reste-t-il silencieux derrière la porte ?',
      number: 'Les loups restent silencieux derrière la porte.',
    },
    notes: {
      number:
        'Le sujet change de nombre. « silencieux » change aussi, mais cela ne se voit pas : il finit déjà par x.',
    },
  },
  {
    id: 'fourmi-cigale',
    level: '5e',
    swap: true,
    groups: [
      adverbial('dans la fable', AROUND),
      subject('la fourmi', 'elle'),
      verb('refuse'),
      direct('son aide', 'broken', 'la refuse'),
      indirect('à la cigale', 'changed', 'lui refuse'),
    ],
    transforms: {
      negative: 'Dans la fable, la fourmi ne refuse pas son aide à la cigale.',
      question: 'Dans la fable, la fourmi refuse-t-elle son aide à la cigale ?',
      passive: 'Dans la fable, son aide est refusée à la cigale par la fourmi.',
      number: 'Dans la fable, les fourmis refusent leur aide à la cigale.',
    },
  },
  {
    id: 'marins-pont',
    level: '5e',
    groups: [
      subject('les marins', 'ils'),
      verb('chantent'),
      adverbial('joyeusement', AROUND),
      adverbial('sur le pont', AROUND, y('y chantent')),
    ],
    transforms: {
      negative: 'Les marins ne chantent pas joyeusement sur le pont.',
      question: 'Les marins chantent-ils joyeusement sur le pont ?',
      number: 'Le marin chante joyeusement sur le pont.',
    },
  },

  // --- 4e ---------------------------------------------------------------------------------------
  {
    id: 'cloche-affaires',
    level: '4e',
    groups: [
      adverbial('quand la cloche sonne', AROUND),
      subject('les élèves', 'ils'),
      verb('rangent'),
      direct('leurs affaires', 'broken', 'les rangent'),
    ],
    transforms: {
      negative: 'Quand la cloche sonne, les élèves ne rangent pas leurs affaires.',
      question: 'Quand la cloche sonne, les élèves rangent-ils leurs affaires ?',
      passive: 'Quand la cloche sonne, leurs affaires sont rangées par les élèves.',
      number: 'Quand la cloche sonne, l’élève range ses affaires.',
    },
  },
  {
    id: 'nina-sol',
    level: '4e',
    groups: [
      subject('Nina', 'elle'),
      verb('ralentit'),
      adverbial('parce que le sol glisse', AROUND),
    ],
    transforms: {
      negative: 'Nina ne ralentit pas parce que le sol glisse.',
      question: 'Nina ralentit-elle parce que le sol glisse ?',
      number: 'Nina et Malo ralentissent parce que le sol glisse.',
    },
  },
  {
    id: 'capitaine-tempete',
    level: '4e',
    groups: [
      subject('le capitaine', 'il'),
      verb('annonce'),
      direct('que la tempête approche', 'broken', 'l’annonce', { frame: false }),
    ],
    transforms: {
      negative: 'Le capitaine n’annonce pas que la tempête approche.',
      question: 'Le capitaine annonce-t-il que la tempête approche ?',
      number: 'Les capitaines annoncent que la tempête approche.',
    },
    notes: {
      passive:
        'La voix passive ne se dit guère ici : une proposition entière fait un sujet bien lourd.',
    },
  },
  {
    id: 'fille-roi',
    level: '4e',
    groups: [
      subject('la jeune fille', 'elle'),
      verb('désobéit'),
      indirect('au roi', 'changed', 'lui désobéit'),
      adverbial('par fidélité'),
    ],
    transforms: {
      negative: 'La jeune fille ne désobéit pas au roi par fidélité.',
      question: 'La jeune fille désobéit-elle au roi par fidélité ?',
      number: 'Les jeunes filles désobéissent au roi par fidélité.',
    },
  },
  {
    id: 'philosophe-injustice',
    level: '4e',
    groups: [
      subject('le philosophe', 'il'),
      verb('critique'),
      direct('l’injustice', 'broken', 'la critique'),
      adverbial('dans ses contes', ANYWHERE, y('y critique')),
    ],
    transforms: {
      negative: 'Le philosophe ne critique pas l’injustice dans ses contes.',
      question: 'Le philosophe critique-t-il l’injustice dans ses contes ?',
      passive: 'L’injustice est critiquée par le philosophe dans ses contes.',
      number: 'Les philosophes critiquent l’injustice dans leurs contes.',
    },
  },
  {
    id: 'portrait-vivant',
    level: '4e',
    groups: [
      subject('ce portrait étrange', 'il'),
      verb('semble'),
      attribute('vivant', 'broken', 'le semble'),
      adverbial('la nuit', AROUND),
    ],
    transforms: {
      negative: 'Ce portrait étrange ne semble pas vivant la nuit.',
      question: 'Ce portrait étrange semble-t-il vivant la nuit ?',
      number: 'Ces portraits étranges semblent vivants la nuit.',
    },
  },
  {
    id: 'habitants-tempete',
    level: '4e',
    groups: [
      adverbial('des années après', AROUND, { frame: false }),
      subject('les habitants', 'ils'),
      verb('se souviennent'),
      indirect('de la tempête', 'broken', 's’en souviennent', {
        pronoun: { word: 'en', verb: 's’en souviennent' },
      }),
    ],
    transforms: {
      negative: 'Des années après, les habitants ne se souviennent pas de la tempête.',
      question: 'Des années après, les habitants se souviennent-ils de la tempête ?',
      number: 'Des années après, l’habitant se souvient de la tempête.',
    },
  },
  {
    id: 'bateau-port',
    level: '4e',
    groups: [
      adverbial('si la pluie cesse', AROUND, { frame: false }),
      subject('le bateau', 'il'),
      verb('quittera'),
      direct('le port', 'broken', 'le quittera'),
    ],
    transforms: {
      negative: 'Si la pluie cesse, le bateau ne quittera pas le port.',
      question: 'Si la pluie cesse, le bateau quittera-t-il le port ?',
      passive: 'Si la pluie cesse, le port sera quitté par le bateau.',
      number: 'Si la pluie cesse, les bateaux quitteront le port.',
    },
  },
  {
    id: 'voyageuse-foret',
    level: '4e',
    groups: [
      adverbial('bien que la nuit tombe', AROUND, { frame: false }),
      subject('la voyageuse', 'elle'),
      verb('traverse'),
      direct('la forêt', 'broken', 'la traverse'),
    ],
    transforms: {
      negative: 'Bien que la nuit tombe, la voyageuse ne traverse pas la forêt.',
      question: 'Bien que la nuit tombe, la voyageuse traverse-t-elle la forêt ?',
      passive: 'Bien que la nuit tombe, la forêt est traversée par la voyageuse.',
      number: 'Bien que la nuit tombe, les voyageuses traversent la forêt.',
    },
  },
  {
    id: 'journaliste-temoin',
    level: '4e',
    groups: [
      subject('le journaliste', 'il'),
      verb('demande'),
      direct('si le témoin a menti', 'broken', 'le demande', { frame: false }),
    ],
    transforms: {
      negative: 'Le journaliste ne demande pas si le témoin a menti.',
      question: 'Le journaliste demande-t-il si le témoin a menti ?',
      number: 'Les journalistes demandent si le témoin a menti.',
    },
    notes: {
      passive:
        'La voix passive ne se dit guère ici : une proposition entière fait un sujet bien lourd.',
    },
  },
  {
    id: 'spectateurs-acteurs',
    level: '4e',
    groups: [
      subject('les spectateurs que la pièce a émus', 'ils'),
      verb('applaudissent'),
      direct('les acteurs', 'changed', 'les applaudissent', { frame: false }),
    ],
    transforms: {
      negative: 'Les spectateurs que la pièce a émus n’applaudissent pas les acteurs.',
      question: 'Les spectateurs que la pièce a émus applaudissent-ils les acteurs ?',
      passive: 'Les acteurs sont applaudis par les spectateurs que la pièce a émus.',
      number: 'Le spectateur que la pièce a ému applaudit les acteurs.',
    },
    notes: {
      number:
        'Le sujet change de nombre. « ému » change aussi : son COD « que », mis pour « spectateur », est placé avant lui.',
    },
  },
  {
    id: 'reine-lettre',
    level: '4e',
    swap: true,
    groups: [
      adverbial('par prudence', AROUND),
      subject('la reine', 'elle'),
      verb('cache'),
      direct('la lettre', 'broken', 'la cache'),
      indirect('à son conseiller', 'changed', 'lui cache'),
    ],
    transforms: {
      negative: 'Par prudence, la reine ne cache pas la lettre à son conseiller.',
      question: 'Par prudence, la reine cache-t-elle la lettre à son conseiller ?',
      passive: 'Par prudence, la lettre est cachée à son conseiller par la reine.',
      number: 'Par prudence, les reines cachent la lettre à leur conseiller.',
    },
  },
  {
    id: 'fantome-couloir',
    level: '4e',
    groups: [
      subject('le fantôme', 'il'),
      verb('apparait'),
      adverbial('lentement', AROUND),
      adverbial('au bout du couloir', AROUND, y('y apparait')),
    ],
    transforms: {
      negative: 'Le fantôme n’apparait pas lentement au bout du couloir.',
      question: 'Le fantôme apparait-il lentement au bout du couloir ?',
      number: 'Les fantômes apparaissent lentement au bout du couloir.',
    },
  },
  {
    id: 'peintre-celebre',
    level: '4e',
    groups: [
      subject('ce peintre', 'il'),
      verb('est devenu'),
      attribute('célèbre', 'broken', 'l’est devenu'),
      adverbial('après sa mort', AROUND),
    ],
    transforms: {
      negative: 'Ce peintre n’est pas devenu célèbre après sa mort.',
      question: 'Ce peintre est-il devenu célèbre après sa mort ?',
      number: 'Ces peintres sont devenus célèbres après leur mort.',
    },
    notes: {
      negative: 'À un temps composé, « ne… pas » entoure l’auxiliaire : « n’est pas devenu ».',
      question: 'À un temps composé, le pronom se place après l’auxiliaire : « est-il devenu ».',
    },
  },
]

export const findSentence = (id: unknown): WorkshopSentence | undefined =>
  WORKSHOP_SENTENCES.find((s) => s.id === id)
