'use client'

import { useMemo, useReducer } from 'react'

import {
  evenementInitial,
  invalidite,
  issues,
  probabiliteEvenement,
  tirer,
  type Experience,
  type Issue,
  type Rng,
  type Tirage,
} from '@/lib/probabilites/experience'
import { ajouter, historiqueVide, type Historique } from '@/lib/probabilites/historique'

/**
 * The state of one simulator (ADR 0053): the experiment, the trials drawn, the event followed.
 * Changing the experiment changes the law, so the trials start over; changing the event does not.
 */
type Etat = {
  experience: Experience
  historique: Historique
  evenement: Set<string>
  dernier: Tirage | null
  /** Counts single trials, so the stage replays its animation even when the face repeats. */
  lances: number
  /** Whether the last action was a single trial: only then is its result announced. */
  seul: boolean
}

type Action =
  | { type: 'tirages'; tirages: Tirage[]; seul: boolean }
  | { type: 'zero' }
  | { type: 'experience'; experience: Experience }
  | { type: 'basculer'; id: string }
  | { type: 'evenement'; ids: readonly string[] }

function nombreDeCles(exp: Experience): number {
  const n = exp.objet.poids.length
  return exp.epreuves === 1 ? n : n * n
}

function initial(experience: Experience): Etat {
  return {
    experience,
    historique: historiqueVide(nombreDeCles(experience)),
    evenement: evenementInitial(experience),
    dernier: null,
    lances: 0,
    seul: false,
  }
}

function reducer(etat: Etat, action: Action): Etat {
  switch (action.type) {
    case 'tirages': {
      const historique = ajouter(
        etat.historique,
        action.tirages.map((t) => t.cle)
      )
      if (historique === etat.historique) return etat
      return {
        ...etat,
        historique,
        dernier: action.tirages.at(-1) ?? etat.dernier,
        lances: action.seul ? etat.lances + 1 : etat.lances,
        seul: action.seul,
      }
    }
    case 'zero':
      return {
        ...etat,
        historique: historiqueVide(nombreDeCles(etat.experience)),
        dernier: null,
        seul: false,
      }
    case 'experience': {
      const suivant = initial(action.experience)
      return { ...suivant, lances: etat.lances }
    }
    case 'basculer': {
      const evenement = new Set(etat.evenement)
      if (!evenement.delete(action.id)) evenement.add(action.id)
      return { ...etat, evenement }
    }
    case 'evenement':
      return { ...etat, evenement: new Set(action.ids) }
  }
}

export type Simulation = ReturnType<typeof useSimulation>

export function useSimulation(depart: Experience, rng: Rng = Math.random) {
  const [etat, dispatch] = useReducer(reducer, depart, initial)
  const { experience, evenement } = etat

  const liste: Issue[] = useMemo(() => issues(experience), [experience])
  const erreur = useMemo(() => invalidite(experience), [experience])
  const pEvenement = useMemo(() => probabiliteEvenement(liste, evenement), [liste, evenement])
  const clesEvenement = useMemo(
    () => new Set(liste.filter((i) => evenement.has(i.id)).flatMap((i) => i.cles)),
    [liste, evenement]
  )

  return {
    ...etat,
    issues: liste,
    erreur,
    pEvenement,
    clesEvenement,
    /** Draws `n` trials; a single one replays the stage's animation. */
    lancer(n: number) {
      if (erreur) return
      const tirages = Array.from({ length: n }, () => tirer(experience, rng))
      dispatch({ type: 'tirages', tirages, seul: n === 1 })
    },
    remettreAZero: () => dispatch({ type: 'zero' }),
    changerExperience: (e: Experience) => dispatch({ type: 'experience', experience: e }),
    basculerIssue: (id: string) => dispatch({ type: 'basculer', id }),
    choisirEvenement: (ids: readonly string[]) => dispatch({ type: 'evenement', ids }),
  }
}
