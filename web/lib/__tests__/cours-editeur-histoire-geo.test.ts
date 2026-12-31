import { describe, expect, it } from 'vitest'

import {
  blocsDeMatiere,
  competenceDeMatiere,
  nouveauBloc,
  problemesBloc,
} from '@/lib/cours-editeur'

const types = (list: { type: string }[]) => list.map((b) => b.type)

describe('l’éditeur en histoire-géographie', () => {
  it('met la carte et la frise dans le menu, et range les outils des autres matières', () => {
    const { contenu, autres } = blocsDeMatiere('histoire-geographie')
    expect(types(contenu)).toEqual(expect.arrayContaining(['map', 'timeline', 'extract', 'chart']))
    expect(types(autres)).toEqual(
      expect.arrayContaining(['figure', 'sentence', 'atelier-phrases', 'conjugaison'])
    )
    const tout = blocsDeMatiere('mathematiques').contenu
    expect(contenu.length + autres.length).toBe(tout.length)
  })

  it('ne propose que les compétences de la matière', () => {
    expect(competenceDeMatiere('c3.his.temps.ecrire-siecles', 'histoire-geographie')).toBe(true)
    expect(competenceDeMatiere('c3.gph.risques.definir-risque', 'histoire-geographie')).toBe(true)
    expect(competenceDeMatiere('c3.geo.cercle.tracer', 'histoire-geographie')).toBe(false)
    expect(competenceDeMatiere('c3.his.temps.ecrire-siecles', 'francais')).toBe(false)
    expect(competenceDeMatiere(undefined, 'histoire-geographie')).toBe(false)
    for (const domaine of ['num', 'geo', 'gm', 'ogd', 'algo'])
      expect(competenceDeMatiere(`c3.${domaine}.x.y`, 'mathematiques')).toBe(true)
  })

  it('crée une carte et une frise sans contenu inventé', () => {
    expect(nouveauBloc('map')).toMatchObject({ base: 'monde', alt: '', places: [] })
    expect(nouveauBloc('timeline')).toMatchObject({ title: '', events: [] })
  })

  it('refuse de publier une carte ou une frise vide', () => {
    expect(problemesBloc(nouveauBloc('map'), 's').map((p) => p.code)).toContain('MAP_INVALID')
    expect(problemesBloc(nouveauBloc('timeline'), 's').map((p) => p.code)).toContain(
      'TIMELINE_INVALID'
    )
  })
})
