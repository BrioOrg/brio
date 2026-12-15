import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  cocherDevoir,
  CoursApiError,
  creerDevoir,
  getTableauDeBord,
  listerDevoirsClasse,
  listerMesDevoirs,
} from '@brio/api-client'

// Exerce la vraie logique des wrappers devoirs (CSRF, credentials, validation Zod, mapping d'erreur)
// avec fetch stubé — aucun backend requis.

const BASE = 'http://api.test'
const ECHEANCE = '2026-10-03T18:00:00Z'

function clearCookies() {
  for (const c of document.cookie.split('; ')) {
    const name = c.split('=')[0]
    if (name) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT`
  }
}

afterEach(() => vi.unstubAllGlobals())
beforeEach(() => clearCookies())

describe('listerMesDevoirs', () => {
  it('renvoie la liste validée', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify([
              {
                id: 'd1',
                classeId: 'c1',
                titre: 'Pythagore',
                nature: 'exercice',
                sectionCles: [],
                sourceType: 'cours',
                sourceRef: 'x',
                echeanceAt: '2026-10-03T18:00:00Z',
                nombreExercices: 3,
                statutRendu: 'non_commence',
                fait: false,
                corrige: false,
              },
              {
                id: 'd2',
                classeId: 'c1',
                titre: 'Relire ta leçon',
                nature: 'consigne',
                sectionCles: [],
                sourceType: 'aucune',
                sourceRef: null,
                echeanceAt: '2026-10-03T18:00:00Z',
                nombreExercices: 0,
                statutRendu: 'non_commence',
                fait: true,
                faitPar: 'coche',
                corrige: false,
              },
            ]),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
      )
    )
    const res = await listerMesDevoirs(BASE)
    expect(res).toHaveLength(2)
    expect(res?.[0]).toMatchObject({ id: 'd1', statutRendu: 'non_commence', fait: false })
    expect(res?.[1]).toMatchObject({ nature: 'consigne', sourceRef: null, faitPar: 'coche' })
  })

  it('renvoie null quand déconnecté (401)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 401 }))
    )
    expect(await listerMesDevoirs(BASE)).toBeNull()
  })
})

describe('creerDevoir', () => {
  it('amorce le CSRF, poste et renvoie un id par classe', async () => {
    const calls: Array<[string, RequestInit | undefined]> = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push([url, init])
        if (url.endsWith('/api/moi')) {
          document.cookie = 'XSRF-TOKEN=tok-9'
          return new Response(null, { status: 401 })
        }
        return new Response(JSON.stringify({ ids: ['dev-42', 'dev-43'] }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        })
      })
    )
    const ids = await creerDevoir(BASE, {
      classeIds: ['c1', 'c2'],
      titre: 'DM',
      nature: 'exercice',
      coursId: 'cours-1',
      exerciceIds: ['e1', 'e2'],
      ouvreAt: '2026-09-29T08:00:00Z',
      echeanceAt: '2026-10-03T18:00:00Z',
    })
    expect(ids).toEqual(['dev-42', 'dev-43'])
    const post = calls.find(([u]) => u.endsWith('/api/prof/devoirs'))!
    expect(post[1]?.method).toBe('POST')
    expect(JSON.parse(post[1]?.body as string)).toMatchObject({
      classeIds: ['c1', 'c2'],
      nature: 'exercice',
    })
    expect((post[1]?.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('tok-9')
  })

  it('mappe un 403 en CoursApiError avec un message FR', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/api/moi')
          ? new Response(null, { status: 401 })
          : new Response(null, { status: 403 })
      )
    )
    await expect(
      creerDevoir(BASE, {
        classeIds: ['c1'],
        titre: 'DM',
        nature: 'consigne',
        echeanceAt: ECHEANCE,
      })
    ).rejects.toMatchObject({ status: 403 })
    await expect(
      creerDevoir(BASE, {
        classeIds: ['c1'],
        titre: 'DM',
        nature: 'consigne',
        echeanceAt: ECHEANCE,
      })
    ).rejects.toBeInstanceOf(CoursApiError)
  })

  it('remonte le message d’un refus 400 tel que le serveur l’écrit', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/api/moi')
          ? new Response(null, { status: 401 })
          : new Response(JSON.stringify({ error: 'Choisis au moins un exercice.' }), {
              status: 400,
              headers: { 'Content-Type': 'application/json' },
            })
      )
    )
    await expect(
      creerDevoir(BASE, {
        classeIds: ['c1'],
        titre: 'DM',
        nature: 'exercice',
        echeanceAt: ECHEANCE,
      })
    ).rejects.toMatchObject({ status: 400, message: 'Choisis au moins un exercice.' })
  })
})

describe('cocherDevoir', () => {
  it('coche avec PUT et décoche avec DELETE, CSRF compris', async () => {
    const calls: Array<[string, RequestInit | undefined]> = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push([url, init])
        if (url.endsWith('/api/moi')) {
          document.cookie = 'XSRF-TOKEN=tok-c'
          return new Response(null, { status: 401 })
        }
        return new Response(null, { status: 204 })
      })
    )
    await cocherDevoir(BASE, 'd1', true)
    await cocherDevoir(BASE, 'd1', false)
    const coches = calls.filter(([u]) => u.endsWith('/api/devoirs/d1/coche'))
    expect(coches.map(([, init]) => init?.method)).toEqual(['PUT', 'DELETE'])
    expect((coches[0][1]?.headers as Record<string, string>)['X-XSRF-TOKEN']).toBe('tok-c')
  })

  it('mappe un 404 (devoir d’une autre classe) en CoursApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) =>
        url.endsWith('/api/moi')
          ? new Response(null, { status: 401 })
          : new Response(null, { status: 404 })
      )
    )
    await expect(cocherDevoir(BASE, 'd1', true)).rejects.toMatchObject({ status: 404 })
  })
})

describe('listerDevoirsClasse', () => {
  it('passe classeId en query et valide la réponse', async () => {
    const calls: string[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        calls.push(url)
        return new Response(
          JSON.stringify([
            {
              id: 'd1',
              titre: 'DM',
              ouvreAt: '2026-09-29T08:00:00Z',
              echeanceAt: '2026-10-03T18:00:00Z',
              statut: 'publie',
              nombreExercices: 2,
            },
          ]),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      })
    )
    const res = await listerDevoirsClasse(BASE, 'classe-1')
    expect(res).toHaveLength(1)
    expect(calls[0]).toContain('classeId=classe-1')
  })
})

describe('getTableauDeBord', () => {
  it('valide le suivi : les travaux déposés, sans statut ni score par élève', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              devoirId: 'd1',
              titre: 'DM',
              echeanceAt: '2026-10-03T18:00:00Z',
              nature: 'rendu',
              travaux: [
                {
                  eleveId: 'e1',
                  nomAffiche: 'Léa',
                  nombreCopies: 2,
                  deposeAt: '2026-10-02T18:00:00Z',
                  corrige: true,
                  note: 15,
                  appreciation: 'Bien',
                },
              ],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          )
      )
    )
    const tdb = await getTableauDeBord(BASE, 'd1')
    expect(tdb.nature).toBe('rendu')
    expect(tdb.travaux[0].nomAffiche).toBe('Léa')
    expect(tdb.travaux[0].nombreCopies).toBe(2)
  })
})
