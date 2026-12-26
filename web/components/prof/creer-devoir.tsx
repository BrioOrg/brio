'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import {
  CoursApiError,
  creerDevoir,
  getCoursBrouillon,
  listerMesClasses,
  listerMesCours,
  type ClasseInfo,
  type CoursResume,
  type CreerDevoirInput,
  type NatureDevoir,
} from '@brio/api-client'

import { CORRIGES_AUTOMATIQUEMENT } from '@/components/blocs/block-renderer'
import { ProfHead } from '@/components/prof/prof-head'
import { apiBaseUrl } from '@/lib/api-base-url'
import { aujourdhuiParis, finDeJourParis } from '@/lib/echeance'
import { formatName, listExercises, type LibraryExercise } from '@/lib/library'

// Donner un devoir (ADR 0056 §4) : une seule tâche, d'une nature, à une ou plusieurs classes (un
// devoir par classe). Thème clair « document », comme l'éditeur de cours. Les exercices et sections
// d'un cours n'ont d'identifiant stable qu'une fois le cours publié : seuls les cours publiés sont
// proposés. L'échéance est un jour, à 23 h 59 heure de Paris ; le devoir s'ouvre tout de suite.

type Element = { id: string; libelle: string }

const NATURES: ReadonlyArray<{ id: NatureDevoir; titre: string; aide: string }> = [
  {
    id: 'exercice',
    titre: 'Des exercices',
    aide: 'À faire dans Brio : c’est fait quand tout est rendu.',
  },
  {
    id: 'lecture',
    titre: 'Un cours à lire',
    aide: 'C’est fait quand les sections choisies sont lues.',
  },
  {
    id: 'rendu',
    titre: 'Un travail à rendre',
    aide: 'Un exercice rédigé ou sur papier, que vous corrigez.',
  },
  {
    id: 'consigne',
    titre: 'Une consigne libre',
    aide: 'Rien à ouvrir dans Brio : l’élève coche quand c’est fait.',
  },
]

const CHAMP =
  'w-full rounded-md border-2 border-line bg-surface-page px-3 py-2.5 text-ink focus:border-ink'

/** A written or paper library exercise is work to hand in, anything else is done in Brio. */
export const estARendre = (e: LibraryExercise) =>
  e.block.type === 'written' || ('exerciseType' in e.block && e.block.exerciseType === 'paper')

function texte(bloc: Record<string, unknown>): string {
  const t =
    (typeof bloc.prompt === 'string' && bloc.prompt) ||
    (typeof bloc.statement === 'string' && bloc.statement) ||
    'Exercice'
  return t.slice(0, 80)
}

/** The exercises and the sections of a course's content, with their stable ids. */
function lireCours(content: unknown): { exercices: Element[]; sections: Element[] } {
  const doc = content as {
    sections?: { id?: unknown; title?: unknown; blocks?: Record<string, unknown>[] }[]
  } | null
  const exercices: Element[] = []
  const sections: Element[] = []
  for (const section of doc?.sections ?? []) {
    if (typeof section.id === 'string') {
      sections.push({
        id: section.id,
        libelle: (typeof section.title === 'string' && section.title) || 'Section sans titre',
      })
    }
    for (const bloc of section.blocks ?? []) {
      // Only what Brio corrects: a paper or writing exercise is never submitted, so a homework
      // that counts one could not be finished (DerivationRendu).
      if (
        bloc.type === 'exercise' &&
        typeof bloc.exerciceId === 'string' &&
        CORRIGES_AUTOMATIQUEMENT.has(String(bloc.exerciseType))
      ) {
        exercices.push({ id: bloc.exerciceId, libelle: texte(bloc) })
      }
    }
  }
  return { exercices, sections }
}

export function CreerDevoir({ exerciceInitial }: { exerciceInitial?: string }) {
  const router = useRouter()
  const [classes, setClasses] = useState<ClasseInfo[] | null>(null)
  const [cours, setCours] = useState<CoursResume[]>([])
  const [bibliotheque, setBibliotheque] = useState<LibraryExercise[]>([])
  const [nature, setNature] = useState<NatureDevoir>('exercice')
  const [depuisBibliotheque, setDepuisBibliotheque] = useState(false)
  const [classeIds, setClasseIds] = useState<Set<string>>(new Set())
  const [coursId, setCoursId] = useState('')
  const [contenu, setContenu] = useState<{ exercices: Element[]; sections: Element[] } | null>(null)
  const [choisis, setChoisis] = useState<Set<string>>(new Set())
  const [exerciceId, setExerciceId] = useState('')
  const [titre, setTitre] = useState('')
  const [consigne, setConsigne] = useState('')
  const [jour, setJour] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    void (async () => {
      try {
        const [cl, co, bi] = await Promise.all([
          listerMesClasses(apiBaseUrl()),
          listerMesCours(apiBaseUrl()),
          listExercises(),
        ])
        setClasses(cl)
        if (cl.length === 1) setClasseIds(new Set([cl[0].id]))
        setCours(co.filter((c) => c.statut === 'publie'))
        setBibliotheque(bi)
        const initial = bi.find((e) => e.id === exerciceInitial)
        if (initial) {
          // Coming from the library's « Donner »: the exercise says what kind of homework it is.
          setNature(estARendre(initial) ? 'rendu' : 'exercice')
          setDepuisBibliotheque(true)
          setExerciceId(initial.id)
          setTitre(initial.titre)
        }
      } catch (e) {
        setErreur(e instanceof CoursApiError ? e.message : 'Chargement impossible.')
      }
    })()
  }, [exerciceInitial])

  async function choisirCours(id: string) {
    setCoursId(id)
    setContenu(null)
    setChoisis(new Set())
    if (!id) return
    try {
      const lu = lireCours((await getCoursBrouillon(apiBaseUrl(), id)).content)
      setContenu(lu)
      setChoisis(new Set((nature === 'lecture' ? lu.sections : lu.exercices).map((e) => e.id)))
      if (!titre) setTitre(cours.find((c) => c.id === id)?.titre ?? '')
    } catch (e) {
      setErreur(e instanceof CoursApiError ? e.message : 'Impossible de charger le cours.')
    }
  }

  function changerNature(n: NatureDevoir) {
    setNature(n)
    setDepuisBibliotheque(n === 'rendu')
    setCoursId('')
    setContenu(null)
    setChoisis(new Set())
    setExerciceId('')
  }

  const basculer = (set: Set<string>, id: string, oui: boolean) => {
    const next = new Set(set)
    if (oui) next.add(id)
    else next.delete(id)
    return next
  }

  const parCours = (nature === 'exercice' && !depuisBibliotheque) || nature === 'lecture'
  const elements = nature === 'lecture' ? contenu?.sections : contenu?.exercices
  const exercicesProposes = bibliotheque.filter((e) =>
    nature === 'rendu' ? estARendre(e) : !estARendre(e)
  )
  const echeanceAt = finDeJourParis(jour)
  const cibleChoisie =
    nature === 'consigne' || (parCours ? !!coursId && choisis.size > 0 : !!exerciceId)
  const pret =
    classeIds.size > 0 &&
    cibleChoisie &&
    !!titre.trim() &&
    (nature !== 'consigne' || !!consigne.trim()) &&
    !!echeanceAt &&
    !envoi

  async function donner() {
    if (!pret || !echeanceAt) return
    const tout = elements?.length === choisis.size
    const entree: CreerDevoirInput = {
      // In the order the classes are listed, so the first id opens the first class's follow-up.
      classeIds: (classes ?? []).filter((c) => classeIds.has(c.id)).map((c) => c.id),
      titre: titre.trim(),
      consigne: consigne.trim() || undefined,
      nature,
      echeanceAt,
      ...(nature === 'consigne'
        ? {}
        : !parCours
          ? { exerciceBibliothequeId: exerciceId }
          : nature === 'lecture'
            ? { coursId, sectionCles: tout ? [] : [...choisis] }
            : { coursId, exerciceIds: [...choisis] }),
    }
    setEnvoi(true)
    setErreur(null)
    try {
      const ids = await creerDevoir(apiBaseUrl(), entree)
      router.push(ids.length === 1 ? `/prof/devoirs/${ids[0]}` : '/prof/devoirs')
    } catch (e) {
      setErreur(e instanceof CoursApiError ? e.message : 'La création a échoué. Réessayez.')
      setEnvoi(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface-page font-prose text-ink">
      <ProfHead
        back={{ href: '/prof/devoirs', label: 'Devoirs', ariaLabel: 'Retour aux devoirs' }}
        title="Nouveau devoir"
      />

      <main className="bip-width max-w-2xl py-6">
        {erreur && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-danger bg-surface-panel px-4 py-2 text-sm text-danger"
          >
            {erreur}
          </p>
        )}

        <Groupe legende="Ce que la classe doit faire">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {NATURES.map((n) => (
              <label
                key={n.id}
                className={`flex cursor-pointer gap-2 rounded-lg border-2 p-3 ${
                  nature === n.id ? 'border-ink bg-surface-panel' : 'border-line'
                }`}
              >
                <input
                  type="radio"
                  name="nature"
                  className="mt-1 accent-accent"
                  checked={nature === n.id}
                  onChange={() => changerNature(n.id)}
                />
                <span>
                  <span className="block text-sm font-extrabold">{n.titre}</span>
                  <span className="block text-xs text-ink-muted">{n.aide}</span>
                </span>
              </label>
            ))}
          </div>
        </Groupe>

        {nature === 'exercice' && (
          <Groupe legende="Où sont les exercices">
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="source"
                  className="accent-accent"
                  checked={!depuisBibliotheque}
                  onChange={() => {
                    setDepuisBibliotheque(false)
                    setExerciceId('')
                  }}
                />
                Dans un de mes cours
              </label>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="source"
                  className="accent-accent"
                  checked={depuisBibliotheque}
                  onChange={() => {
                    setDepuisBibliotheque(true)
                    void choisirCours('')
                  }}
                />
                Dans ma bibliothèque
              </label>
            </div>
          </Groupe>
        )}

        {parCours && (
          <Champ label="Cours publié" htmlFor="devoir-cours">
            <select
              id="devoir-cours"
              className={CHAMP}
              value={coursId}
              onChange={(e) => void choisirCours(e.target.value)}
            >
              <option value="">— choisir un cours —</option>
              {cours.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titre}
                </option>
              ))}
            </select>
            {cours.length === 0 && (
              <p className="mt-1 text-xs text-ink-muted">
                Aucun cours publié. Publiez un cours pour pouvoir le donner.
              </p>
            )}
            <p className="mt-1 text-xs text-ink-muted">
              Le cours doit être publié pour chacune des classes choisies.
            </p>
          </Champ>
        )}

        {parCours && coursId && (
          <Groupe legende={nature === 'lecture' ? 'Sections à lire' : 'Exercices'}>
            {!contenu ? (
              <p className="text-sm text-ink-muted">Chargement du cours…</p>
            ) : !elements?.length ? (
              <p className="text-sm text-ink-muted">
                {nature === 'lecture'
                  ? 'Ce cours n’a aucune section.'
                  : 'Ce cours ne contient aucun exercice.'}
              </p>
            ) : (
              <ul className="rounded-xl border-2 border-line bg-surface-panel">
                {elements.map((el) => (
                  <li
                    key={el.id}
                    className="flex items-center gap-2 border-b border-line px-3 py-2 last:border-b-0"
                  >
                    <input
                      type="checkbox"
                      id={`el-${el.id}`}
                      className="accent-accent"
                      checked={choisis.has(el.id)}
                      onChange={(e) => setChoisis((s) => basculer(s, el.id, e.target.checked))}
                    />
                    <label htmlFor={`el-${el.id}`} className="min-w-0 flex-1 truncate text-sm">
                      {el.libelle}
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </Groupe>
        )}

        {(nature === 'rendu' || (nature === 'exercice' && depuisBibliotheque)) && (
          <Champ label="Exercice de ma bibliothèque" htmlFor="devoir-exercice">
            <select
              id="devoir-exercice"
              className={CHAMP}
              value={exerciceId}
              onChange={(e) => {
                setExerciceId(e.target.value)
                const choisi = bibliotheque.find((x) => x.id === e.target.value)
                if (choisi && !titre) setTitre(choisi.titre)
              }}
            >
              <option value="">— choisir un exercice —</option>
              {exercicesProposes.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.titre} · {formatName(e.block)}
                </option>
              ))}
            </select>
            {exercicesProposes.length === 0 ? (
              <p className="mt-1 text-xs text-ink-muted">
                {nature === 'rendu'
                  ? 'Aucun exercice rédigé ou sur papier dans votre bibliothèque.'
                  : 'Aucun exercice à faire dans Brio dans votre bibliothèque.'}{' '}
                <Link href="/prof" className="font-bold underline">
                  Mes ressources
                </Link>
              </p>
            ) : (
              <p className="mt-1 text-xs text-ink-muted">
                Chaque classe reçoit la version actuelle de l’exercice. Vos prochaines modifications
                ne changeront pas ce devoir.
              </p>
            )}
          </Champ>
        )}

        <Groupe legende="Classes">
          {!classes ? (
            <p className="text-sm text-ink-muted">Chargement des classes…</p>
          ) : classes.length === 0 ? (
            <Link href="/prof/classes" className="bip-action">
              Créer ma classe
            </Link>
          ) : (
            <div className="flex flex-wrap gap-x-4">
              {classes.map((c) => (
                <label
                  key={c.id}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    className="accent-accent"
                    checked={classeIds.has(c.id)}
                    onChange={(e) => setClasseIds((s) => basculer(s, c.id, e.target.checked))}
                  />
                  {c.libelle} ({c.niveauCode})
                </label>
              ))}
            </div>
          )}
        </Groupe>

        <Champ label="Titre" htmlFor="devoir-titre">
          <input
            id="devoir-titre"
            className={CHAMP}
            maxLength={300}
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
            placeholder="Ex. Théorème de Pythagore — exercices"
          />
        </Champ>

        <Champ
          label={nature === 'consigne' ? 'Consigne' : 'Consigne (facultatif)'}
          htmlFor="devoir-consigne"
        >
          <textarea
            id="devoir-consigne"
            className={CHAMP}
            rows={nature === 'consigne' ? 4 : 2}
            maxLength={4000}
            value={consigne}
            onChange={(e) => setConsigne(e.target.value)}
          />
        </Champ>

        <Champ label="À rendre le" htmlFor="devoir-echeance">
          <input
            id="devoir-echeance"
            type="date"
            className={CHAMP}
            min={aujourdhuiParis()}
            value={jour}
            onChange={(e) => setJour(e.target.value)}
            aria-describedby="devoir-echeance-aide"
          />
          <p id="devoir-echeance-aide" className="mt-1 text-xs text-ink-muted">
            Jusqu’à 23 h 59 ce jour-là. Le devoir est visible dès maintenant.
          </p>
        </Champ>

        <button
          type="button"
          onClick={() => void donner()}
          disabled={!pret}
          className="mt-4 rounded-pill bg-accent px-5 py-2.5 font-display text-sm font-extrabold text-surface-panel disabled:cursor-not-allowed disabled:opacity-50"
        >
          {envoi
            ? 'Envoi…'
            : classeIds.size > 1
              ? `Donner aux ${classeIds.size} classes`
              : 'Donner le devoir'}
        </button>
      </main>
    </div>
  )
}

function Champ({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: React.ReactNode
}) {
  return (
    <div className="mb-4">
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-extrabold text-ink">
        {label}
      </label>
      {children}
    </div>
  )
}

function Groupe({ legende, children }: { legende: string; children: React.ReactNode }) {
  return (
    <fieldset className="mb-4">
      <legend className="mb-1.5 text-sm font-extrabold text-ink">{legende}</legend>
      {children}
    </fieldset>
  )
}
