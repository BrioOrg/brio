'use client'

import {
  checkTimeline,
  type TimelineEvent,
  type TimelinePeriod,
  type TimelineSpec,
} from '@brio/content'

import { Frise } from '@/components/frise'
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

/** A year as teachers write it: a number, and before or after Jesus Christ. */
function Annee({
  label,
  value,
  champ,
  onChange,
}: {
  label: string
  value: unknown
  champ: string
  onChange: (year: number) => void
}) {
  const { champ: repere } = useChamp()
  const annee = typeof value === 'number' ? value : 1
  return (
    <div className="flex items-end gap-1">
      <Champ label={label} className="w-24 shrink-0">
        <input
          type="number"
          min={1}
          className={CHAMP}
          value={Math.abs(annee) || ''}
          onChange={(e) => {
            const n = Math.trunc(Math.abs(Number(e.target.value)))
            onChange(annee < 0 ? -n : n)
          }}
          {...repere(champ)}
        />
      </Champ>
      <span className="w-28 shrink-0">
        <select
          aria-label={`${label} : avant ou après Jésus-Christ`}
          className={CHAMP}
          value={annee < 0 ? 'av' : 'ap'}
          onChange={(e) => onChange(e.target.value === 'av' ? -Math.abs(annee) : Math.abs(annee))}
        >
          <option value="av">av. J.-C.</option>
          <option value="ap">apr. J.-C.</option>
        </select>
      </span>
    </div>
  )
}

export function FriseEditeur({ bloc, onModifier, onFocusBloc }: EditeurProps) {
  const { champ, groupe } = useChamp()
  const periodes = liste<TimelinePeriod>(bloc.periods)
  const evenements = liste<TimelineEvent>(bloc.events)
  const majP = (i: number, patch: Partial<TimelinePeriod>) =>
    onModifier({ periods: periodes.map((p, j) => (j === i ? { ...p, ...patch } : p)) })
  const majE = (i: number, patch: Partial<TimelineEvent>) =>
    onModifier({ events: evenements.map((e, j) => (j === i ? { ...e, ...patch } : e)) })
  const debut = typeof bloc.from === 'number' ? bloc.from : -3500
  const fin = typeof bloc.to === 'number' ? bloc.to : 2000

  return (
    <div className={PANNEAU}>
      <Champ label="Titre (facultatif)">
        <input
          className={CHAMP}
          value={texte(bloc.title)}
          onChange={(e) => onModifier({ title: e.target.value })}
          onFocus={onFocusBloc}
          {...champ('title')}
        />
      </Champ>
      <div className="flex flex-wrap gap-3">
        <Annee label="Début" value={debut} champ="from" onChange={(from) => onModifier({ from })} />
        <Annee label="Fin" value={fin} champ="to" onChange={(to) => onModifier({ to })} />
        <Champ label="Graduation (années)" className="w-36">
          <input
            type="number"
            min={1}
            className={CHAMP}
            value={typeof bloc.step === 'number' ? bloc.step : ''}
            onChange={(e) => onModifier({ step: Math.trunc(Number(e.target.value)) })}
            {...champ('step')}
          />
        </Champ>
      </div>

      <fieldset className="flex flex-col gap-2" {...groupe('periods')}>
        <legend className="mb-1 font-display text-sm font-bold text-ink">Périodes</legend>
        {periodes.map((p, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <Champ label={`Nom de la période ${i + 1}`} className="flex-1 basis-40">
              <input
                className={CHAMP}
                value={p.name}
                onChange={(e) => majP(i, { name: e.target.value })}
                onFocus={onFocusBloc}
                {...champ(`periods[${i}].name`)}
              />
            </Champ>
            <Annee
              label="De"
              value={p.from}
              champ={`periods[${i}].from`}
              onChange={(from) => majP(i, { from })}
            />
            <Annee
              label="À"
              value={p.to}
              champ={`periods[${i}].to`}
              onChange={(to) => majP(i, { to })}
            />
            <Champ label="Couleur" className="w-24">
              <select
                className={CHAMP}
                value={p.tone}
                onChange={(e) =>
                  majP(i, { tone: Number(e.target.value) as TimelinePeriod['tone'] })
                }
              >
                {TEINTES.map((c) => (
                  <option key={c.valeur} value={c.valeur}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Champ>
            <Supprimer
              label={`Supprimer la période ${p.name}`}
              onClick={() => onModifier({ periods: periodes.filter((_, j) => j !== i) })}
            />
          </div>
        ))}
        <button
          type="button"
          className={`${BOUTON} self-start`}
          onClick={() =>
            onModifier({
              periods: [
                ...periodes,
                {
                  name: `Période ${periodes.length + 1}`,
                  from: periodes.at(-1)?.to ?? debut,
                  to: fin,
                  tone: (periodes.length % 4) + 1,
                },
              ],
            })
          }
        >
          ＋ Une période
        </button>
      </fieldset>

      <fieldset className="flex flex-col gap-2" {...groupe('events')}>
        <legend className="mb-1 font-display text-sm font-bold text-ink">Évènements</legend>
        {evenements.map((e, i) => (
          <div key={i} className="flex flex-wrap items-end gap-2">
            <Annee
              label={`Date ${i + 1}`}
              value={e.year}
              champ={`events[${i}].year`}
              onChange={(year) => majE(i, { year })}
            />
            <label className="flex h-9 items-center gap-1 font-prose text-sm text-ink">
              <input
                type="checkbox"
                checked={e.about === true}
                onChange={(ev) => majE(i, { about: ev.target.checked })}
              />
              vers
            </label>
            <Champ label={`Évènement ${i + 1}`} className="flex-1 basis-40">
              <input
                className={CHAMP}
                value={e.name}
                onChange={(ev) => majE(i, { name: ev.target.value })}
                onFocus={onFocusBloc}
                {...champ(`events[${i}].name`)}
              />
            </Champ>
            <Supprimer
              label={`Supprimer l’évènement ${i + 1}`}
              onClick={() => onModifier({ events: evenements.filter((_, j) => j !== i) })}
            />
          </div>
        ))}
        <button
          type="button"
          className={`${BOUTON} self-start`}
          onClick={() => onModifier({ events: [...evenements, { name: '', year: debut }] })}
        >
          ＋ Un évènement
        </button>
      </fieldset>
      <Champ label="Légende (facultative)">
        <input
          className={CHAMP}
          value={texte(bloc.caption)}
          onChange={(e) => onModifier({ caption: e.target.value || undefined })}
          onFocus={onFocusBloc}
          {...champ('caption')}
        />
      </Champ>
      {/* Drawn only once its dates hold: a frieze with a wrong axis would mislead. */}
      {checkTimeline(bloc).length === 0 && <Frise spec={bloc as unknown as TimelineSpec} />}
    </div>
  )
}
