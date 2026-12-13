'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { SelectInput } from '@/components/ui/select-input'
import { duration } from '@/lib/motion-tokens'
import {
  experienceDe,
  OBJETS,
  raccourcis as raccourcisDe,
  type Experience,
  type Rng,
} from '@/lib/probabilites/experience'
import { toNumber } from '@/lib/probabilites/fraction'
import { ESSAIS_MAX, succes, trajectoire } from '@/lib/probabilites/historique'
import {
  PROBABILITY_EXPERIMENT_IDS,
  PROBABILITY_EXPERIMENTS,
  type ProbabilityExperiment,
} from '@/lib/probability-simulator'

import { Convergence } from './convergence'
import { Arbre, FACES_MAX_ARBRE, ReglagesEpreuves, TableauDoubleEntree } from './deux-epreuves'
import { Evenement } from './evenement'
import { ChoixObjet, ReglagesObjet } from './reglages'
import { nombre, Resultats } from './resultats'
import { Scene, type SceneHandle } from './scene'
import { useSimulation, type Simulation } from './use-simulation'

const LOTS = [10, 100, 1000]

/** `0 essai`, `1 essai`, `2 essais`: in French, zero takes the singular. */
function essais(n: number) {
  return `${nombre.format(n)} essai${n > 1 ? 's' : ''}`
}

/**
 * The simulator in a course (#467): the experiment the teacher chose, or another of the three,
 * in the chapter's sober Focus style. Nothing moves: the reading mode never does (MOTION.md).
 */
export function ProbabilitySimulator({
  initialExperiment = 'die',
  rng,
}: {
  initialExperiment?: ProbabilityExperiment
  rng?: Rng
}) {
  return <BlocCours key={initialExperiment} initialExperiment={initialExperiment} rng={rng} />
}

function BlocCours({
  initialExperiment,
  rng,
}: {
  initialExperiment: ProbabilityExperiment
  rng?: Rng
}) {
  const [preset, setPreset] = useState(initialExperiment)
  const sim = useSimulation(PROBABILITY_EXPERIMENTS[initialExperiment].experience, rng)

  function choisir(value: string) {
    const suivant = PROBABILITY_EXPERIMENT_IDS.find((id) => id === value)
    if (!suivant || suivant === preset) return
    setPreset(suivant)
    sim.changerExperience(PROBABILITY_EXPERIMENTS[suivant].experience)
  }

  return (
    <div className="grid gap-5 rounded-xl border-2 border-line bg-surface-panel p-4 sm:p-5">
      <div className="grid gap-2">
        <SelectInput
          label="Expérience"
          value={preset}
          onChange={(e) => choisir(e.target.value)}
          className="sm:w-fit"
        >
          {PROBABILITY_EXPERIMENT_IDS.map((id) => (
            <option key={id} value={id}>
              {PROBABILITY_EXPERIMENTS[id].label}
            </option>
          ))}
        </SelectInput>
        <p className="text-sm text-ink-muted">{PROBABILITY_EXPERIMENTS[preset].description}</p>
      </div>
      <Commandes sim={sim} />
      <Analyse sim={sim} anime={false} />
    </div>
  )
}

/** Launch buttons and the count of trials; the Explorer adds the automatic run. */
function Commandes({
  sim,
  auto,
  children,
}: {
  sim: Simulation
  auto?: boolean
  children?: React.ReactNode
}) {
  const plein = sim.historique.n >= ESSAIS_MAX
  const bloque = sim.erreur !== null || plein
  const dernier =
    sim.dernier && sim.seul && sim.historique.n > 0
      ? sim.issues.find((i) => i.cles.includes(sim.dernier!.cle))?.label
      : undefined

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" disabled={bloque} onClick={() => sim.lancer(1)}>
          Lancer une fois
        </Button>
        {LOTS.map((lot) => (
          <Button
            key={lot}
            type="button"
            size="sm"
            variant="secondary"
            disabled={bloque}
            onClick={() => sim.lancer(lot)}
          >
            Lancer {nombre.format(lot)} essais
          </Button>
        ))}
        {children}
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={sim.historique.n === 0}
          onClick={sim.remettreAZero}
        >
          <Icon name="arrow-counter-clockwise" size={16} />
          Remettre à zéro
        </Button>
      </div>
      {sim.erreur && (
        <p className="flex items-center gap-2 text-sm font-bold text-ink">
          <Icon name="warning-circle" size={18} className="text-warning" />
          {sim.erreur}
        </p>
      )}
      {plein && (
        <p className="text-sm text-ink-muted">
          {essais(ESSAIS_MAX)} : c’est le maximum. Remets à zéro pour recommencer.
        </p>
      )}
      <p
        role="status"
        aria-live={auto ? 'off' : 'polite'}
        className="font-display text-2xl font-black text-ink tabular-nums"
      >
        {essais(sim.historique.n)}
        {dernier !== undefined && sim.historique.n > 0 && (
          <span className="sr-only">, dernier résultat : {dernier}</span>
        )}
      </p>
    </div>
  )
}

/** The event, its convergence, and every outcome's results. */
function Analyse({
  sim,
  anime,
  children,
}: {
  sim: Simulation
  anime: boolean
  /** What only the Explorer shows between the event and its convergence. */
  children?: React.ReactNode
}) {
  const points = useMemo(
    () => trajectoire(sim.historique, sim.clesEvenement),
    [sim.historique, sim.clesEvenement]
  )
  const raccourcis = useMemo(() => raccourcisDe(sim.experience), [sim.experience])

  return (
    <>
      <Evenement
        issues={sim.issues}
        evenement={sim.evenement}
        raccourcis={raccourcis}
        probabilite={sim.pEvenement}
        succes={succes(sim.historique, sim.clesEvenement)}
        total={sim.historique.n}
        onBasculer={sim.basculerIssue}
        onChoisir={sim.choisirEvenement}
      />
      {children}
      <Convergence points={points} probabilite={toNumber(sim.pEvenement)} />
      <section aria-label="Résultats par issue" className="grid gap-2">
        <h2 className="font-display text-lg font-black text-ink">Résultats par issue</h2>
        <Resultats
          issues={sim.issues}
          effectifs={sim.historique.effectifs}
          total={sim.historique.n}
          evenement={sim.evenement}
          anime={anime}
        />
        <p className="flex items-center gap-2 text-xs text-ink-muted">
          <span aria-hidden="true" className="h-3 w-0.5 rounded-full bg-ink" />
          Le trait sur chaque barre marque la probabilité.
        </p>
      </section>
    </>
  )
}

type Vitesse = 'lent' | 'rapide'

/** Lent: one animated trial at a time. Rapide: ten at a time, the stage shows the last. */
const RYTHME: Record<Vitesse, { ms: number; lot: number }> = {
  lent: { ms: duration.finale + duration['xp-delay'], lot: 1 },
  rapide: { ms: duration.count, lot: 10 },
}

/**
 * The Explorer's simulator (ADR 0053), in the playful Bip style: four objects to set up, a stage
 * that plays each trial, an automatic run, the event and its convergence, every outcome's results.
 */
export function LaboratoireProbabilites({ rng }: { rng?: Rng }) {
  const sim = useSimulation(experienceDe(OBJETS.de.equilibre), rng)
  const [auto, setAuto] = useState<Vitesse | null>(null)
  const [vitesse, setVitesse] = useState<Vitesse>('lent')
  const scene = useRef<SceneHandle>(null)
  const lancer = useRef(sim.lancer)
  lancer.current = sim.lancer

  const bloque = sim.erreur !== null || sim.historique.n >= ESSAIS_MAX
  useEffect(() => {
    if (!auto || bloque) return
    const { ms, lot } = RYTHME[auto]
    const id = window.setInterval(() => lancer.current(lot), ms)
    return () => window.clearInterval(id)
  }, [auto, bloque])

  function changer(e: Experience) {
    setAuto(null)
    sim.changerExperience(e)
  }

  return (
    <div
      className="grid gap-5"
      // Budget rule 4: any press ends the running animations before it acts.
      onPointerDownCapture={() => scene.current?.terminer()}
      onKeyDownCapture={() => scene.current?.terminer()}
    >
      <ChoixObjet experience={sim.experience} onChange={changer} />

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <section aria-label="Le tirage" className="bip-card grid gap-2 bg-surface-panel p-4 sm:p-5">
          <Scene
            ref={scene}
            objet={sim.experience.objet}
            dernier={sim.historique.n > 0 ? sim.dernier : null}
            lances={sim.lances}
            epreuves={sim.experience.epreuves}
          />
          <Commandes sim={sim} auto={auto !== null}>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-pressed={auto !== null}
              disabled={bloque}
              onClick={() => setAuto(auto ? null : vitesse)}
            >
              <Icon name={auto ? 'pause' : 'play'} size={16} weight="bold" />
              {auto ? 'Pause' : 'Lecture automatique'}
            </Button>
          </Commandes>
          <div role="group" aria-label="Vitesse" className="flex items-center gap-2 text-sm">
            <span className="text-ink-muted">Vitesse :</span>
            {(['lent', 'rapide'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={vitesse === v}
                onClick={() => {
                  setVitesse(v)
                  if (auto) setAuto(v)
                }}
                className="cursor-pointer rounded-pill border-2 border-line px-3 py-1 font-bold text-ink hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface-page"
              >
                {v === 'lent' ? 'Lente' : 'Rapide'}
              </button>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="reglages-titre"
          className="bip-card grid content-start gap-3 bg-surface-panel p-4 sm:p-5"
        >
          <div>
            <h2 id="reglages-titre" className="font-display text-lg font-black text-ink">
              Régler l’objet
            </h2>
            <p className="text-sm text-ink-muted">Changer un réglage remet les essais à zéro.</p>
          </div>
          <ReglagesEpreuves experience={sim.experience} onChange={changer} />
          <ReglagesObjet experience={sim.experience} onChange={changer} />
        </section>
      </div>

      <div className="bip-card grid gap-6 bg-surface-panel p-4 sm:p-5">
        <Analyse sim={sim} anime>
          {sim.experience.epreuves === 2 && sim.erreur === null && (
            <section aria-label="Les deux épreuves">
              {sim.experience.objet.poids.length <= FACES_MAX_ARBRE ? (
                <Arbre
                  experience={sim.experience}
                  issues={sim.issues}
                  evenement={sim.evenement}
                  dernier={sim.seul ? sim.dernier : null}
                />
              ) : (
                <TableauDoubleEntree
                  experience={sim.experience}
                  issues={sim.issues}
                  evenement={sim.evenement}
                />
              )}
            </section>
          )}
        </Analyse>
      </div>
    </div>
  )
}
