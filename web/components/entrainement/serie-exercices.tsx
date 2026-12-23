'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'

import { BipArt } from '@/components/ui/bip'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/ui/icon'
import { SerieContext } from './serie-context'

type ExerciceDeSerie = {
  id: string
  section: string
  /** Checked by Brio. An exercise on paper is not: the student judges it alone. */
  corrige: boolean
  contenu: React.ReactNode
}

type Props = {
  titre: string
  retourHref: string
  /** Where the series starts. */
  depart: number
  exercices: ExerciceDeSerie[]
}

/**
 * One exercise per screen, without the app's navigation, then what was solved in this series. Only
 * this session is counted here; the results themselves are the backend's.
 */
export function SerieExercices({ titre, retourHref, depart, exercices }: Props) {
  const [serie, setSerie] = useState(exercices)
  const [index, setIndex] = useState(depart)
  // Kept per run: redoing the missed ones starts from a clean slate, with fresh widgets.
  const [passage, setPassage] = useState(0)
  const [resultats, setResultats] = useState<Record<string, boolean>>({})
  const titreRef = useRef<HTMLHeadingElement>(null)
  const premier = useRef(true)
  const exercice = serie[index]

  const signaler = useCallback((id: string, reussi: boolean) => {
    // Once solved, an exercise stays solved, as on the backend.
    setResultats((prev) => ({ ...prev, [id]: prev[id] || reussi }))
  }, [])

  // A new screen: read from its title, and from its top.
  useEffect(() => {
    if (premier.current) {
      premier.current = false
      return
    }
    window.scrollTo({ top: 0 })
    titreRef.current?.focus({ preventScroll: true })
  }, [index, passage])

  function refaire(manques: ExerciceDeSerie[]) {
    setSerie(manques)
    setResultats({})
    setIndex(0)
    setPassage((n) => n + 1)
  }

  return (
    <div
      data-plein-ecran
      // The interactive mode's look for an exercise (ADR 0032), without its deck.
      data-chapitre-mode="interactif"
      className="bip bip-chapter group/mode flex min-h-screen flex-col bg-surface-page font-prose text-ink"
    >
      <header className="sticky top-0 z-20 border-b border-line bg-surface-page">
        <div className="bip-width flex items-center gap-3 py-2">
          <Link
            href={retourHref}
            aria-label="Quitter la série"
            className="grid h-11 w-11 shrink-0 place-items-center"
          >
            <Icon name="x" size={24} />
          </Link>
          <div
            aria-hidden="true"
            className="h-3 flex-1 overflow-hidden rounded-pill border-2 border-ink"
          >
            <div
              className="h-full origin-left bg-sun transition-transform duration-[var(--duration-slide-in)] ease-[var(--ease-in)]"
              style={{ transform: `scaleX(${Math.min(index + 1, serie.length) / serie.length})` }}
            />
          </div>
          {exercice && (
            <p className="shrink-0 font-extrabold tabular-nums" aria-live="polite">
              <span className="sr-only">
                Exercice {index + 1} sur {serie.length}
              </span>
              <span aria-hidden="true">
                {index + 1} / {serie.length}
              </span>
            </p>
          )}
        </div>
      </header>

      {exercice ? (
        <>
          <main className="bip-width flex-1 py-6 [--bip-width:54rem]">
            <h1 ref={titreRef} tabIndex={-1} className="mb-4 font-extrabold focus:outline-none">
              {exercice.section}
            </h1>
            <div key={`${passage}/${exercice.id}`} data-kind="exercice" className="grid gap-5">
              <SerieContext.Provider value={signaler}>{exercice.contenu}</SerieContext.Provider>
            </div>
          </main>
          <footer className="sticky bottom-0 border-t border-line bg-surface-page py-3">
            <div className="bip-width flex justify-end [--bip-width:54rem]">
              <Button
                variant={exercice.id in resultats || !exercice.corrige ? 'primary' : 'ghost'}
                onClick={() => setIndex(index + 1)}
              >
                {exercice.corrige && !(exercice.id in resultats)
                  ? 'Passer'
                  : index + 1 < serie.length
                    ? 'Exercice suivant'
                    : 'Terminer la série'}
                <Icon name="arrow-right" size={18} />
              </Button>
            </div>
          </footer>
        </>
      ) : (
        <Fin
          titreRef={titreRef}
          titre={titre}
          // A series opened on one exercise is judged from there on.
          serie={passage === 0 ? serie.slice(depart) : serie}
          resultats={resultats}
          retourHref={retourHref}
          onRefaire={refaire}
        />
      )}
    </div>
  )
}

function Fin({
  titreRef,
  titre,
  serie,
  resultats,
  retourHref,
  onRefaire,
}: {
  titreRef: React.RefObject<HTMLHeadingElement | null>
  titre: string
  serie: ExerciceDeSerie[]
  resultats: Record<string, boolean>
  retourHref: string
  onRefaire: (manques: ExerciceDeSerie[]) => void
}) {
  const corriges = serie.filter((e) => e.corrige)
  const manques = corriges.filter((e) => !resultats[e.id])
  const reussis = corriges.length - manques.length

  return (
    <main className="bip-width grid flex-1 content-start gap-6 py-8 [--bip-width:54rem]">
      <section className="bip-card bip-mint flex flex-wrap items-center gap-x-8 gap-y-4 p-6 sm:p-9">
        <BipArt name="book" className="w-32 sm:w-52" />
        <div className="grid min-w-0 flex-1 basis-64 gap-2">
          <h1 ref={titreRef} tabIndex={-1} className="bip-display focus:outline-none">
            Série terminée !
          </h1>
          <p>{titre}</p>
          {reussis > 0 && (
            <p className="text-xl font-extrabold">
              {reussis} réussi{reussis > 1 ? 's' : ''} sur {corriges.length}
            </p>
          )}
        </div>
      </section>
      <div className="flex flex-wrap gap-3">
        {manques.length > 0 && (
          <Button size="lg" onClick={() => onRefaire(manques)}>
            {manques.length > 1
              ? `Reprendre les ${manques.length} exercices restants`
              : 'Reprendre l’exercice restant'}
          </Button>
        )}
        <Link href={retourHref} className={`bip-action ${manques.length > 0 ? '' : 'bip-primary'}`}>
          Retour au chapitre
        </Link>
      </div>
    </main>
  )
}
