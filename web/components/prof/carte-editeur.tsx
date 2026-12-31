'use client'

import {
  MAP_BASE_IDS,
  MAP_BASES,
  MAP_WIDTH,
  mapFrame,
  mapPosition,
  type MapBaseId,
  type MapPlace,
  type MapSide,
  type MapSpec,
} from '@brio/content'
import { useState } from 'react'

import { Carte } from '@/components/carte'
import {
  BOUTON,
  CHAMP,
  Champ,
  liste,
  PANNEAU,
  Supprimer,
  TEINTES,
  texte,
  type EditeurProps,
} from '@/components/prof/editeur-parties'
import { useChamp } from '@/components/prof/problemes-du-bloc'

const COTES: { valeur: MapSide; label: string }[] = [
  { valeur: 'right', label: 'À droite' },
  { valeur: 'left', label: 'À gauche' },
  { valeur: 'above', label: 'Au-dessus' },
  { valeur: 'below', label: 'En dessous' },
]

type Trace = { name: string; tone: number; ring?: [number, number][]; path?: [number, number][] }
type Cible = { liste: 'places' } | { liste: 'areas' | 'routes'; rang: number }

const TRACES = {
  areas: { nom: 'zone', points: 'ring', ajouter: '＋ Une zone' },
  routes: { nom: 'trajet', points: 'path', ajouter: '＋ Un trajet' },
} as const

/**
 * The map editor (ADR 0068): the teacher clicks on the map, and the click becomes a longitude and a
 * latitude. Every place can also be typed, so nothing needs a mouse.
 */
export function CarteEditeur({ bloc, onModifier, onFocusBloc }: EditeurProps) {
  const { champ, groupe } = useChamp()
  const [cible, setCible] = useState<Cible>({ liste: 'places' })
  const base = (Object.hasOwn(MAP_BASES, texte(bloc.base)) ? bloc.base : 'monde') as MapBaseId
  const places = liste<MapPlace>(bloc.places)
  const { height } = mapFrame(base)

  const majLieu = (i: number, patch: Partial<MapPlace>) =>
    onModifier({ places: places.map((p, j) => (j === i ? { ...p, ...patch } : p)) })
  const traces = (cle: 'areas' | 'routes') => liste<Trace>(bloc[cle])
  const majTrace = (cle: 'areas' | 'routes', i: number, patch: Partial<Trace>) =>
    onModifier({ [cle]: traces(cle).map((t, j) => (j === i ? { ...t, ...patch } : t)) })

  function cliquer(e: React.MouseEvent<HTMLButtonElement>) {
    // A click from the keyboard has no position: places are then added with the button below.
    if (e.detail === 0) return
    const cadre = e.currentTarget.getBoundingClientRect()
    const at = mapPosition(base, [
      ((e.clientX - cadre.left) / cadre.width) * MAP_WIDTH,
      ((e.clientY - cadre.top) / cadre.height) * height,
    ])
    onFocusBloc?.()
    if (cible.liste === 'places') {
      onModifier({ places: [...places, { name: `Lieu ${places.length + 1}`, at }] })
      return
    }
    const { points } = TRACES[cible.liste]
    const trace = traces(cible.liste)[cible.rang]
    if (trace) majTrace(cible.liste, cible.rang, { [points]: [...(trace[points] ?? []), at] })
  }

  const ajouterLieu = () => {
    const [ouest, sud, est, nord] = MAP_BASES[base].frame
    onModifier({
      places: [
        ...places,
        { name: `Lieu ${places.length + 1}`, at: [(ouest + est) / 2, (sud + nord) / 2] },
      ],
    })
  }

  // A trace being drawn may not have enough points yet: it shows as the places clicked so far.
  const complets = (cle: 'areas' | 'routes', minimum: number) =>
    traces(cle).filter((t) => (t[TRACES[cle].points]?.length ?? 0) >= minimum)
  const enCours =
    cible.liste === 'places'
      ? []
      : (traces(cible.liste)[cible.rang]?.[TRACES[cible.liste].points] ?? [])
  const apercu = {
    ...bloc,
    base,
    alt: texte(bloc.alt) || 'Aperçu de la carte',
    caption: undefined,
    places: [
      ...places,
      ...enCours.map((at, i): MapPlace => ({ name: String(i + 1), at, side: 'above' })),
    ],
    areas: complets('areas', 3),
    routes: complets('routes', 2),
  } as unknown as MapSpec

  return (
    <div className={PANNEAU}>
      <Champ label="Fond de carte">
        <select
          className={CHAMP}
          value={base}
          // The places of another base would fall outside: they are kept, and flagged.
          onChange={(e) => onModifier({ base: e.target.value, parallels: undefined })}
          onFocus={onFocusBloc}
          {...champ('base')}
        >
          {MAP_BASE_IDS.map((id) => (
            <option key={id} value={id}>
              {MAP_BASES[id].label}
            </option>
          ))}
        </select>
      </Champ>
      {base === 'monde' && (
        <label className="flex items-center gap-2 font-prose text-sm text-ink">
          <input
            type="checkbox"
            checked={bloc.parallels === true}
            onChange={(e) => onModifier({ parallels: e.target.checked || undefined })}
          />
          Montrer l’équateur, les tropiques, les cercles polaires et Greenwich
        </label>
      )}

      <p className="font-prose text-sm text-ink-muted" aria-live="polite">
        {cible.liste === 'places'
          ? 'Clique sur la carte pour placer un lieu.'
          : `Clique sur la carte, point après point, pour dessiner « ${traces(cible.liste)[cible.rang]?.name ?? ''} ».`}
      </p>
      <div className="relative">
        <Carte spec={apercu} />
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={cliquer}
          data-testid="carte-cliquable"
          className="absolute inset-x-0 top-0 mx-auto w-full max-w-xl cursor-crosshair"
          style={{ aspectRatio: `${MAP_WIDTH} / ${Math.ceil(height)}` }}
        />
      </div>

      <fieldset className="flex flex-col gap-2" {...groupe('places')}>
        <legend className="mb-1 font-display text-sm font-bold text-ink">Lieux</legend>
        {places.map((p, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <Champ label={`Nom du lieu ${i + 1}`} className="basis-40 flex-1">
              <input
                className={CHAMP}
                value={p.name}
                onChange={(e) => majLieu(i, { name: e.target.value })}
                onFocus={onFocusBloc}
                {...champ(`places[${i}].name`)}
              />
            </Champ>
            {(['Longitude', 'Latitude'] as const).map((label, axe) => (
              <Champ key={label} label={label} className="w-20">
                <input
                  type="number"
                  step="0.1"
                  className={CHAMP}
                  value={p.at?.[axe] ?? ''}
                  onChange={(e) => {
                    const n = Number(e.target.value)
                    majLieu(i, { at: axe === 0 ? [n, p.at[1]] : [p.at[0], n] })
                  }}
                  {...champ(`places[${i}].at`)}
                />
              </Champ>
            ))}
            <Champ label="Nom écrit" className="w-28">
              <select
                className={CHAMP}
                value={p.kind === 'text' ? 'text' : (p.side ?? 'right')}
                onChange={(e) =>
                  majLieu(
                    i,
                    e.target.value === 'text'
                      ? { kind: 'text' }
                      : { kind: 'point', side: e.target.value as MapSide }
                  )
                }
              >
                {COTES.map((c) => (
                  <option key={c.valeur} value={c.valeur}>
                    {c.label}
                  </option>
                ))}
                <option value="text">Sans point</option>
              </select>
            </Champ>
            <Supprimer
              label={`Supprimer le lieu ${p.name}`}
              onClick={() => onModifier({ places: places.filter((_, j) => j !== i) })}
            />
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={BOUTON} onClick={ajouterLieu}>
            ＋ Un lieu
          </button>
          {cible.liste !== 'places' && (
            <button type="button" className={BOUTON} onClick={() => setCible({ liste: 'places' })}>
              Terminer le dessin
            </button>
          )}
        </div>
      </fieldset>

      {(['areas', 'routes'] as const).map((cle) => {
        const { nom, points, ajouter } = TRACES[cle]
        return (
          <fieldset key={cle} className="flex flex-col gap-2" {...groupe(cle)}>
            <legend className="mb-1 font-display text-sm font-bold text-ink">
              {cle === 'areas' ? 'Zones' : 'Trajets'}
            </legend>
            {traces(cle).map((t, i) => (
              <div key={i} className="flex flex-wrap items-end gap-2">
                <Champ
                  label={`Nom ${cle === 'areas' ? 'de la zone' : 'du trajet'} ${i + 1}`}
                  className="flex-1 basis-40"
                >
                  <input
                    className={CHAMP}
                    value={t.name}
                    onChange={(e) => majTrace(cle, i, { name: e.target.value })}
                    onFocus={onFocusBloc}
                    {...champ(`${cle}[${i}].name`)}
                  />
                </Champ>
                <Champ label="Couleur" className="w-24">
                  <select
                    className={CHAMP}
                    value={t.tone}
                    onChange={(e) => majTrace(cle, i, { tone: Number(e.target.value) })}
                  >
                    {TEINTES.map((c) => (
                      <option key={c.valeur} value={c.valeur}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Champ>
                <button
                  type="button"
                  className={BOUTON}
                  aria-pressed={cible.liste === cle && cible.rang === i}
                  onClick={() => setCible({ liste: cle, rang: i })}
                >
                  Dessiner
                </button>
                <button
                  type="button"
                  className={BOUTON}
                  onClick={() => majTrace(cle, i, { [points]: (t[points] ?? []).slice(0, -1) })}
                  disabled={!t[points]?.length}
                >
                  Retirer un point
                </button>
                <Supprimer
                  label={`Supprimer ${t.name}`}
                  onClick={() => {
                    setCible({ liste: 'places' })
                    onModifier({ [cle]: traces(cle).filter((_, j) => j !== i) })
                  }}
                />
              </div>
            ))}
            <button
              type="button"
              className={`${BOUTON} self-start`}
              onClick={() => {
                const rang = traces(cle).length
                onModifier({
                  [cle]: [
                    ...traces(cle),
                    {
                      name: `${nom[0].toUpperCase()}${nom.slice(1)} ${rang + 1}`,
                      [points]: [],
                      tone: (rang % 4) + 1,
                    },
                  ],
                })
                setCible({ liste: cle, rang })
              }}
            >
              {ajouter}
            </button>
          </fieldset>
        )
      })}

      <Champ label="Description pour les élèves qui ne voient pas la carte">
        <textarea
          className={CHAMP}
          value={texte(bloc.alt)}
          onChange={(e) => onModifier({ alt: e.target.value })}
          onFocus={onFocusBloc}
          {...champ('alt')}
        />
      </Champ>
      <Champ label="Légende (facultative)">
        <input
          className={CHAMP}
          value={texte(bloc.caption)}
          onChange={(e) => onModifier({ caption: e.target.value || undefined })}
          onFocus={onFocusBloc}
          {...champ('caption')}
        />
      </Champ>
    </div>
  )
}
