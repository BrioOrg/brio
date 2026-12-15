import { z } from 'zod'

import { CoursApiError } from './cours-edition.js'
import { csrfHeaders, ensureCsrfToken } from './csrf.js'
import { signalerSessionExpiree } from './session-expiree.js'

/**
 * Devoirs client (F4, ADR 0020) — manual Zod wrappers.
 *
 * v1 « devoir maison » : l'enseignant assigne des exercices (issus d'un cours) à sa classe ; le
 * rendu de l'élève est DÉRIVÉ de ses soumissions côté serveur (pas d'upload). Ces appels lisent des
 * chiffres réels — jamais de valeur fabriquée. Toutes les requêtes portent le cookie de session
 * (`credentials: 'include'`) ; la création prime et renvoie le token CSRF, comme le reste.
 *
 * Un devoir est une seule tâche, d'une nature donnée (ADR 0056) : `exercice`, `lecture`, `rendu`
 * ou `consigne`. « Fait » est dérivé par le serveur quand il le peut, sinon c'est la coche privée
 * de l'élève, que l'enseignant ne voit jamais.
 *
 * Contrats serveur (fr.brio.devoirs.web) :
 *   POST   /api/prof/devoirs                       201 -> { ids } (un par classe) · 400 · 403
 *   GET    /api/prof/devoirs?classeId=…            200 -> DevoirClasseVue[]
 *   GET    /api/prof/devoirs/{id}/tableau-de-bord  200 -> TableauDeBordDevoir (travaux déposés) · 404 · 403
 *   GET    /api/devoirs                            200 -> DevoirEleveVue[] · 401 déconnecté
 *   PUT    /api/devoirs/{id}/coche                 204 · 404
 *   DELETE /api/devoirs/{id}/coche                 204 · 404
 */

// --- Réponses validées à la frontière ---

/** La nature d'un devoir (ADR 0056 §1). */
export const NatureDevoirSchema = z.enum(['exercice', 'lecture', 'rendu', 'consigne'])
export type NatureDevoir = z.infer<typeof NatureDevoirSchema>

/** Un devoir tel que l'élève connecté le voit (vue « mes devoirs »). */
export const DevoirEleveVueSchema = z.object({
  id: z.string(),
  classeId: z.string(),
  titre: z.string(),
  consigne: z.string().nullish(),
  enseignant: z.string().nullish(), // absent quand identite n'a pas de nom pour l'auteur
  nature: NatureDevoirSchema.nullish(), // nulle pour un ancien devoir sur un chapitre
  sectionCles: z.array(z.string()), // sections visées par une lecture, vide sinon
  sourceType: z.string(), // 'cours' | 'chapitre' | 'exercice' | 'papier' | 'redige' | 'aucune'
  sourceRef: z.string().nullish(), // course id, chapter slug or written instance id; null for a consigne
  echeanceAt: z.string(),
  nombreExercices: z.number(),
  statutRendu: z.string(), // 'non_commence' | 'en_cours' | 'rendu'
  fait: z.boolean(),
  faitPar: z.enum(['auto', 'coche']).nullish(), // auto : dérivé par Brio ; coche : coché par l'élève
  corrige: z.boolean(),
  note: z.number().nullish(),
  appreciation: z.string().nullish(),
})
export type DevoirEleveVue = z.infer<typeof DevoirEleveVueSchema>

/** Un devoir dans la liste d'une classe (côté enseignant). */
export const DevoirClasseVueSchema = z.object({
  id: z.string(),
  titre: z.string(),
  nature: NatureDevoirSchema.nullish(),
  ouvreAt: z.string(),
  echeanceAt: z.string(),
  statut: z.string(),
  nombreExercices: z.number(),
})
export type DevoirClasseVue = z.infer<typeof DevoirClasseVueSchema>

/** Un travail déposé par un élève (copies, exercice rédigé rendu) et sa correction. */
export const TravailDeposeSchema = z.object({
  eleveId: z.string(),
  nomAffiche: z.string(),
  nombreCopies: z.number(),
  deposeAt: z.string().nullish(),
  corrige: z.boolean(),
  note: z.number().nullish(),
  appreciation: z.string().nullish(),
})
export type TravailDepose = z.infer<typeof TravailDeposeSchema>

/**
 * Le suivi d'un devoir pour son enseignant (ADR 0056 §3) : les travaux déposés et leur correction.
 * Ni statut ni score par élève : l'enseignant vérifie en classe.
 */
export const TableauDeBordDevoirSchema = z.object({
  devoirId: z.string(),
  exerciceRevueId: z.string().uuid().nullish(),
  titre: z.string(),
  nature: NatureDevoirSchema.nullish(),
  echeanceAt: z.string(),
  travaux: z.array(TravailDeposeSchema),
})
export type TableauDeBordDevoir = z.infer<typeof TableauDeBordDevoirSchema>

// --- Entrée de création ---

/**
 * Ce que porte la création d'un devoir, pour une ou plusieurs classes (un devoir par classe). La
 * cible dépend de la nature : `exercice` → `coursId` + `exerciceIds`, ou `exerciceBibliothequeId` ;
 * `lecture` → `coursId` (+ `sectionCles`, vide pour tout le cours) ; `rendu` →
 * `exerciceBibliothequeId` ; `consigne` → rien. Dates en ISO 8601 ; `ouvreAt` absent vaut maintenant.
 */
export type CreerDevoirInput = {
  classeIds: string[]
  titre: string
  consigne?: string
  nature: NatureDevoir
  coursId?: string
  exerciceIds?: string[]
  sectionCles?: string[]
  exerciceBibliothequeId?: string
  ouvreAt?: string
  echeanceAt: string
}

// --- Erreurs : réutilise CoursApiError (statut + copie FR prête à afficher) ---
function devoirError(status: number, fallback: string): CoursApiError {
  if (status === 401) signalerSessionExpiree()
  const message =
    status === 401
      ? 'Votre session a expiré. Reconnectez-vous pour continuer.'
      : status === 403
        ? "Vous n'êtes pas l'enseignant de cette classe."
        : status === 404
          ? 'Ce devoir est introuvable.'
          : fallback
  return new CoursApiError(status, message)
}

const CreationSchema = z.object({ id: z.string() })
const CreationsSchema = z.object({ ids: z.array(z.string()) })
const ErreurSchema = z.object({ error: z.string() })

/**
 * Crée le devoir dans chaque classe et renvoie les ids, dans l'ordre des classes. L'auteur est
 * dérivé côté serveur. Un refus 400 porte un message prêt à afficher.
 */
export async function creerDevoir(baseUrl: string, input: CreerDevoirInput): Promise<string[]> {
  const res = await envoyer(baseUrl, '/api/prof/devoirs', input)
  if (res.status === 400) {
    const corps = ErreurSchema.safeParse(await res.json().catch(() => null))
    throw new CoursApiError(400, corps.success ? corps.data.error : 'Ce devoir est incomplet.')
  }
  if (!res.ok) throw devoirError(res.status, 'Impossible de créer le devoir.')
  return CreationsSchema.parse(await res.json()).ids
}

export function assignerExercice(
  baseUrl: string,
  input: { classeId: string; titre: string; consigne?: string; echeanceAt: string } & {
    exerciceId: string
  }
): Promise<string> {
  return postDevoir(baseUrl, '/api/prof/devoirs/exercice', input)
}

/** L'élève coche (ou décoche) un de ses devoirs. Coche privée : l'enseignant ne la voit jamais. */
export async function cocherDevoir(baseUrl: string, id: string, coche: boolean): Promise<void> {
  const res = await fetch(`${baseUrl}/api/devoirs/${encodeURIComponent(id)}/coche`, {
    method: coche ? 'PUT' : 'DELETE',
    credentials: 'include',
    headers: csrfHeaders(await ensureCsrfToken(baseUrl)),
  })
  if (!res.ok) throw devoirError(res.status, 'Impossible d’enregistrer ta coche.')
}

export async function terminerSurPapier(baseUrl: string, id: string): Promise<void> {
  const res = await fetch(`${baseUrl}/api/devoirs/${encodeURIComponent(id)}/auto-evaluation`, {
    method: 'POST',
    credentials: 'include',
    headers: csrfHeaders(await ensureCsrfToken(baseUrl)),
  })
  if (!res.ok) throw devoirError(res.status, 'Impossible de rendre ce devoir.')
}

async function envoyer(baseUrl: string, path: string, input: object): Promise<Response> {
  const headers = {
    'Content-Type': 'application/json',
    ...csrfHeaders(await ensureCsrfToken(baseUrl)),
  }
  return fetch(`${baseUrl}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(input),
  })
}

async function postDevoir(baseUrl: string, path: string, input: object): Promise<string> {
  const res = await envoyer(baseUrl, path, input)
  if (!res.ok) throw devoirError(res.status, 'Impossible de créer le devoir.')
  return CreationSchema.parse(await res.json()).id
}

/** Les devoirs d'une classe (côté enseignant), pour ouvrir un tableau de bord. */
export async function listerDevoirsClasse(
  baseUrl: string,
  classeId: string
): Promise<DevoirClasseVue[]> {
  const res = await fetch(`${baseUrl}/api/prof/devoirs?classeId=${encodeURIComponent(classeId)}`, {
    credentials: 'include',
  })
  if (!res.ok) throw devoirError(res.status, 'Impossible de charger les devoirs de la classe.')
  return z.array(DevoirClasseVueSchema).parse(await res.json())
}

/** Le suivi d'un devoir : travaux déposés et correction (réservé à l'enseignant de la classe). */
export async function getTableauDeBord(
  baseUrl: string,
  devoirId: string
): Promise<TableauDeBordDevoir> {
  const res = await fetch(
    `${baseUrl}/api/prof/devoirs/${encodeURIComponent(devoirId)}/tableau-de-bord`,
    { credentials: 'include' }
  )
  if (!res.ok) throw devoirError(res.status, 'Impossible de charger le tableau de bord.')
  return TableauDeBordDevoirSchema.parse(await res.json())
}

/** Les devoirs de l'élève connecté, ou null s'il n'est pas connecté (401). */
export async function listerMesDevoirs(baseUrl: string): Promise<DevoirEleveVue[] | null> {
  const res = await fetch(`${baseUrl}/api/devoirs`, { credentials: 'include' })
  if (res.status === 401) return null
  if (!res.ok) throw devoirError(res.status, 'Impossible de charger tes devoirs.')
  return z.array(DevoirEleveVueSchema).parse(await res.json())
}

// --- F5 : dépôt et correction de copie (ADR 0028) ---

/** Métadonnées d'une copie déposée (le binaire se sert via `urlPiece`). */
export const PieceInfoSchema = z.object({
  id: z.string(),
  filename: z.string().nullish(),
  contentType: z.string(),
  tailleOctets: z.number(),
  uploadedAt: z.string(),
})
export type PieceInfo = z.infer<typeof PieceInfoSchema>

/** URL pour afficher/télécharger une copie (accès restreint côté serveur : auteur ou enseignant). */
export function urlPiece(baseUrl: string, pieceId: string): string {
  return `${baseUrl}/api/devoirs/pieces/${encodeURIComponent(pieceId)}`
}

/** L'élève dépose une copie (JPEG/PNG/PDF) sur son rendu d'un devoir. */
export async function deposerCopie(
  baseUrl: string,
  devoirId: string,
  fichier: File
): Promise<PieceInfo> {
  const form = new FormData()
  form.append('fichier', fichier)
  const res = await fetch(`${baseUrl}/api/devoirs/${encodeURIComponent(devoirId)}/rendu/pieces`, {
    method: 'POST',
    credentials: 'include',
    headers: csrfHeaders(await ensureCsrfToken(baseUrl)),
    body: form,
  })
  if (!res.ok) throw devoirError(res.status, 'Impossible de déposer la copie.')
  return PieceInfoSchema.parse(await res.json())
}

/** Les copies déposées par un élève, pour l'enseignant du devoir. */
export async function listerPiecesRendu(
  baseUrl: string,
  devoirId: string,
  eleveId: string
): Promise<PieceInfo[]> {
  const res = await fetch(
    `${baseUrl}/api/prof/devoirs/${encodeURIComponent(devoirId)}/rendus/${encodeURIComponent(eleveId)}/pieces`,
    { credentials: 'include' }
  )
  if (!res.ok) throw devoirError(res.status, 'Impossible de charger les copies.')
  return z.array(PieceInfoSchema).parse(await res.json())
}

/** L'enseignant corrige le rendu d'un élève (note et/ou appréciation). */
export async function corrigerRendu(
  baseUrl: string,
  devoirId: string,
  eleveId: string,
  correction: { note?: number; appreciation?: string }
): Promise<void> {
  const res = await fetch(
    `${baseUrl}/api/prof/devoirs/${encodeURIComponent(devoirId)}/rendus/${encodeURIComponent(eleveId)}/correction`,
    {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders(await ensureCsrfToken(baseUrl)),
      },
      body: JSON.stringify(correction),
    }
  )
  if (!res.ok) throw devoirError(res.status, 'Impossible d’enregistrer la correction.')
}
