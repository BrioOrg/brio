'use client'

import { useId } from 'react'

import { Icon } from '@/components/ui/icon'
import {
  estEquilibre,
  experienceDe,
  faceLabel,
  LIMITES,
  OBJET_KINDS,
  OBJETS,
  type Experience,
  type ObjetKind,
} from '@/lib/probabilites/experience'

/** One printed tint per object, as the Explorer's cards (Bip). */
const TEINTE: Record<ObjetKind, string> = {
  piece: 'bip-sun',
  de: 'bip-sky',
  urne: 'bip-rose',
  roue: 'bip-mint',
}

/** The object to draw from: four cards, a radio group (arrows move between them). */
export function ChoixObjet({
  experience,
  onChange,
}: {
  experience: Experience
  onChange: (e: Experience) => void
}) {
  const nom = useId()
  return (
    <fieldset>
      <legend className="sr-only">Objet</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {OBJET_KINDS.map((kind) => {
          const choisi = experience.objet.kind === kind
          return (
            <label
              key={kind}
              className={`bip-card ${TEINTE[kind]} relative flex cursor-pointer flex-col items-center gap-1 px-3 py-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ink ${
                choisi ? '-translate-y-1' : ''
              }`}
            >
              <input
                type="radio"
                name={nom}
                value={kind}
                checked={choisi}
                onChange={() =>
                  onChange({
                    ...experienceDe(OBJETS[kind].equilibre),
                    epreuves: experience.epreuves,
                  })
                }
                className="sr-only"
              />
              <Pictogramme kind={kind} />
              <span className="bip-label font-black">{OBJETS[kind].label}</span>
              {choisi && (
                <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-ink text-surface-page">
                  <Icon name="check" size={14} weight="bold" />
                </span>
              )}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

function Pictogramme({ kind }: { kind: ObjetKind }) {
  return (
    <svg viewBox="0 0 48 48" width={44} height={44} aria-hidden="true">
      {kind === 'piece' && (
        <>
          <circle cx={24} cy={24} r={18} className="fill-xp stroke-ink" strokeWidth={3} />
          <circle cx={24} cy={24} r={12} className="fill-none stroke-ink" strokeWidth={1.5} />
        </>
      )}
      {kind === 'de' && (
        <>
          <rect
            x={7}
            y={7}
            width={34}
            height={34}
            rx={8}
            className="fill-paper stroke-ink"
            strokeWidth={3}
          />
          {[
            [16, 16],
            [32, 16],
            [24, 24],
            [16, 32],
            [32, 32],
          ].map(([cx, cy]) => (
            <circle key={`${cx}${cy}`} cx={cx} cy={cy} r={3} className="fill-ink" />
          ))}
        </>
      )}
      {kind === 'urne' && (
        <>
          <path
            d="M10 8 H38 M12 8 C 6 20, 6 40, 16 42 H32 C 42 40, 42 20, 36 8"
            className="fill-paper stroke-ink"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <circle cx={19} cy={34} r={4} className="fill-courbe-6 stroke-ink" strokeWidth={1.5} />
          <circle cx={29} cy={34} r={4} className="fill-courbe-1 stroke-ink" strokeWidth={1.5} />
          <circle cx={24} cy={26} r={4} className="fill-courbe-6 stroke-ink" strokeWidth={1.5} />
        </>
      )}
      {kind === 'roue' && (
        <>
          <circle cx={24} cy={26} r={18} className="fill-paper stroke-ink" strokeWidth={3} />
          <path d="M24 26 V8 A18 18 0 0 1 42 26 Z" className="fill-courbe-1" />
          <path d="M24 26 H42 A18 18 0 0 1 24 44 Z" className="fill-courbe-2" />
          <circle cx={24} cy={26} r={18} className="fill-none stroke-ink" strokeWidth={3} />
          <path d="M24 10 L19 2 H29 Z" className="fill-ink" />
        </>
      )}
    </svg>
  )
}

/** A whole number between bounds, with − and + (each at least 44 px, WCAG 2.5.8). */
function Compteur({
  label,
  valeur,
  min,
  max,
  unite,
  onChange,
  pastille,
}: {
  label: string
  valeur: number
  min: number
  max: number
  unite: (n: number) => string
  onChange: (n: number) => void
  pastille?: React.ReactNode
}) {
  const bouton =
    'grid size-11 cursor-pointer place-items-center rounded-full border-2 border-ink bg-surface-page text-ink transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent active:translate-y-[var(--depth-arcade)] disabled:cursor-not-allowed disabled:border-line disabled:text-ink-muted disabled:active:translate-y-0'
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border-2 border-line bg-surface-page px-3 py-2">
      <span className="flex items-center gap-2 font-extrabold whitespace-nowrap text-ink">
        {pastille}
        {label}
      </span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          className={bouton}
          disabled={valeur <= min}
          onClick={() => onChange(valeur - 1)}
          aria-label={`${label} : un de moins`}
        >
          <Icon name="minus" size={18} weight="bold" />
        </button>
        <span
          aria-live="polite"
          className="w-20 text-center font-black whitespace-nowrap tabular-nums"
        >
          {unite(valeur)}
        </span>
        <button
          type="button"
          className={bouton}
          disabled={valeur >= max}
          onClick={() => onChange(valeur + 1)}
          aria-label={`${label} : un de plus`}
        >
          <Icon name="plus" size={18} weight="bold" />
        </button>
      </span>
    </div>
  )
}

const PASTILLE_URNE = ['bg-courbe-6', 'bg-courbe-1', 'bg-courbe-2', 'bg-courbe-5'] as const
const PASTILLE_ROUE = [
  'bg-courbe-1',
  'bg-courbe-2',
  'bg-courbe-3',
  'bg-courbe-4',
  'bg-courbe-5',
  'bg-courbe-6',
] as const

function Pastille({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`size-4 rounded-full border-2 border-ink ${className}`} />
  )
}

/**
 * How the object is made: fair or loaded (coin, die), the balls of each colour (urn), the size of
 * each sector (wheel). Any change is a new experiment: the trials start over.
 */
export function ReglagesObjet({
  experience,
  onChange,
}: {
  experience: Experience
  onChange: (e: Experience) => void
}) {
  const { objet } = experience
  const avecPoids = (poids: number[]) => onChange({ ...experience, objet: { ...objet, poids } })
  const changerPoids = (i: number, v: number) =>
    avecPoids(objet.poids.map((p, k) => (k === i ? v : p)))

  if (objet.kind === 'piece' || objet.kind === 'de') {
    const equilibre = estEquilibre(objet) && objet.poids[0] === 1
    return (
      <div className="grid gap-3">
        <div role="group" aria-label="Réglage" className="flex gap-2">
          {[
            { label: objet.kind === 'piece' ? 'Équilibrée' : 'Équilibré', truque: false },
            { label: objet.kind === 'piece' ? 'Truquée' : 'Truqué', truque: true },
          ].map(({ label, truque }) => {
            const actif = truque !== equilibre
            return (
              <button
                key={label}
                type="button"
                aria-pressed={actif}
                onClick={() => {
                  if (actif) return
                  if (truque) {
                    // A first loaded face, so the change is visible at once.
                    avecPoids(objet.poids.map((_, k) => (k === objet.poids.length - 1 ? 3 : 1)))
                  } else {
                    avecPoids(objet.poids.map(() => 1))
                  }
                }}
                className="min-h-11 cursor-pointer rounded-pill border-2 border-ink bg-surface-page px-4 text-sm font-black text-ink hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent aria-pressed:bg-ink aria-pressed:text-surface-page"
              >
                {label}
              </button>
            )
          })}
        </div>
        {!equilibre && (
          <>
            <p className="text-sm text-ink-muted">
              Une issue de poids 2 a deux fois plus de chances de sortir qu’une issue de poids 1.
            </p>
            <div className="grid gap-2">
              {objet.poids.map((p, i) => (
                <Compteur
                  key={i}
                  label={faceLabel(objet.kind, i)}
                  valeur={p}
                  min={0}
                  max={LIMITES.poidsMax}
                  unite={(n) => `poids ${n}`}
                  onChange={(v) => changerPoids(i, v)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    )
  }

  const urne = objet.kind === 'urne'
  const bornes = urne
    ? { min: LIMITES.urne.couleursMin, max: LIMITES.urne.couleursMax }
    : { min: LIMITES.roue.secteursMin, max: LIMITES.roue.secteursMax }
  const total = objet.poids.reduce((s, p) => s + p, 0)

  return (
    <div className="grid gap-3">
      <div className="grid gap-2">
        {objet.poids.map((p, i) => (
          <Compteur
            key={i}
            label={urne ? faceLabel('urne', i) : `Secteur ${faceLabel('roue', i)}`}
            valeur={p}
            min={0}
            max={LIMITES.poidsMax}
            unite={(n) => (urne ? `${n} boule${n > 1 ? 's' : ''}` : `taille ${n}`)}
            onChange={(v) => changerPoids(i, v)}
            pastille={<Pastille className={urne ? PASTILLE_URNE[i] : PASTILLE_ROUE[i]} />}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="bip-action cursor-pointer text-sm disabled:cursor-not-allowed disabled:opacity-50"
          disabled={objet.poids.length >= bornes.max}
          onClick={() => avecPoids([...objet.poids, 1])}
        >
          <Icon name="plus" size={16} weight="bold" />
          {urne ? 'Une couleur de plus' : 'Un secteur de plus'}
        </button>
        <button
          type="button"
          className="bip-action cursor-pointer text-sm disabled:cursor-not-allowed disabled:opacity-50"
          disabled={objet.poids.length <= bornes.min}
          onClick={() => avecPoids(objet.poids.slice(0, -1))}
        >
          <Icon name="minus" size={16} weight="bold" />
          {urne ? 'Une couleur de moins' : 'Un secteur de moins'}
        </button>
        {urne && (
          <span className="text-sm text-ink-muted">
            {total} boule{total > 1 ? 's' : ''} en tout
          </span>
        )}
      </div>
      {!urne && (
        <p className="text-sm text-ink-muted">
          La taille d’un secteur fixe son angle : un secteur de taille 2 est deux fois plus grand
          qu’un secteur de taille 1.
        </p>
      )}
    </div>
  )
}
