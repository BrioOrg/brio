'use client'

import {
  compareAreas,
  landmarkQuestion,
  PROJECTION_IDS,
  PROJECTIONS,
  WORLD_REGION_IDS,
  WORLD_REGIONS,
  type LandmarkQuestion,
  type ProjectionId,
  type WorldRegion,
} from '@brio/content'
import { useState } from 'react'

import { ToolQuiz } from '@/components/outils/quiz'
import { PILL, PILL_OFF, PILL_ON, PillChoice, ToolSection } from '@/components/outils/tool-parts'
import { SelectInput } from '@/components/ui/select-input'

import { WorldMap, type Layers } from './world-map'

/** What each projection keeps and what it bends: the four of the 6e programme. */
const PORTRAITS: Record<ProjectionId, { keeps: string; bends: string; use: string }> = {
  'equal-earth': {
    keeps: 'Les surfaces : un pays deux fois plus grand qu’un autre l’est aussi sur la carte.',
    bends: 'Les formes, un peu, surtout au bord de la carte.',
    use: 'Créée en 2018 pour comparer la taille des pays et des continents.',
  },
  mercator: {
    keeps: 'Les angles : la forme d’une petite région et la direction à suivre sont justes.',
    bends: 'Les surfaces : plus on va vers les pôles, plus elles sont agrandies.',
    use: 'Dessinée en 1569 pour les marins. Les cartes en ligne s’en servent encore.',
  },
  peters: {
    keeps: 'Les surfaces, comme Equal Earth.',
    bends: 'Les formes : l’Afrique parait étirée vers le bas, le Canada aplati.',
    use: 'Présentée en 1973 pour montrer la vraie taille des pays proches de l’équateur.',
  },
  lambert: {
    keeps: 'Les angles, et presque les distances, autour de la région choisie (ici, la France).',
    bends: 'Tout le reste, de plus en plus quand on s’en éloigne.',
    use: 'Utilisée pour les cartes de France. Elle ne sert pas à montrer le monde entier.',
  },
}

const LAYERS: { id: keyof Layers; label: string }[] = [
  { id: 'lines', label: 'Parallèles et méridien' },
  { id: 'continents', label: 'Continents' },
  { id: 'oceans', label: 'Océans' },
]

const round = (n: number) =>
  (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('fr-FR')

/** « presque la même taille », « 14 fois plus grande »: a ratio in words. */
function ratio(value: number) {
  if (value > 0.9 && value < 1.1) return 'à peu près la même surface'
  const times = value >= 1 ? value : 1 / value
  return `une surface ${round(times)} fois plus ${value >= 1 ? 'grande' : 'petite'}`
}

/** « l’Afrique », « le Groenland »: the regions with the article a sentence needs. */
const WITH_ARTICLE: Record<WorldRegion, string> = {
  afrique: 'l’Afrique',
  'amerique-du-nord': 'l’Amérique du Nord',
  'amerique-du-sud': 'l’Amérique du Sud',
  antarctique: 'l’Antarctique',
  asie: 'l’Asie',
  europe: 'l’Europe',
  groenland: 'le Groenland',
  oceanie: 'l’Océanie',
}

function RegionSelect({
  label,
  value,
  except,
  onChange,
}: {
  label: string
  value: WorldRegion
  except: WorldRegion
  onChange: (region: WorldRegion) => void
}) {
  return (
    <SelectInput
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as WorldRegion)}
    >
      {WORLD_REGION_IDS.filter((r) => r !== except).map((r) => (
        <option key={r} value={r}>
          {WORLD_REGIONS[r]}
        </option>
      ))}
    </SelectInput>
  )
}

/** The world map tool (ADR 0069). Everything is computed by `@brio/content`; nothing is stored. */
export function Planisphere({ rng = Math.random }: { rng?: () => number }) {
  const [projection, setProjection] = useState<ProjectionId>('mercator')
  const [layers, setLayers] = useState<Layers>({ lines: true, continents: false, oceans: false })
  const [first, setFirst] = useState<WorldRegion>('afrique')
  const [second, setSecond] = useState<WorldRegion>('groenland')
  const [question, setQuestion] = useState<LandmarkQuestion | null>(null)
  const [asked, setAsked] = useState(0)

  const { label } = PROJECTIONS[projection]
  const portrait = PORTRAITS[projection]
  const { globe, map } = compareAreas(first, second, projection)
  const [subject, other] = [WITH_ARTICLE[first], WITH_ARTICLE[second]]
  // Lambert only draws the north: a region it cuts has no size to compare.
  const cut =
    projection === 'lambert' &&
    [first, second].some((r) => !['europe', 'groenland', 'amerique-du-nord'].includes(r))
  // Mercator never reaches the South Pole: most of Antarctica is off the map.
  const partial = projection === 'mercator' && [first, second].includes('antarctique')

  return (
    <div className="grid gap-5">
      <ToolSection
        title="Choisis une projection"
        lead="La Terre est une boule. Pour la mettre à plat, il faut la déformer."
        presentation="explorer"
      >
        <PillChoice
          label="Projection"
          value={projection}
          onChange={setProjection}
          options={PROJECTION_IDS.map((id) => ({ value: id, label: PROJECTIONS[id].label }))}
        />
        <WorldMap
          projection={projection}
          layers={layers}
          compared={[first, second]}
          label={`Le monde dans la projection ${label}, avec ${subject} et ${other} en couleur.`}
        />
        <div role="group" aria-label="À montrer sur la carte" className="flex flex-wrap gap-2">
          {LAYERS.map(({ id, label: name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={layers[id]}
              onClick={() => setLayers({ ...layers, [id]: !layers[id] })}
              className={`${PILL} ${layers[id] ? PILL_ON : PILL_OFF}`}
            >
              {name}
            </button>
          ))}
        </div>
        <dl
          className="grid gap-3 border-t border-line pt-3 text-ink sm:grid-cols-3"
          aria-live="polite"
        >
          {(
            [
              ['Ce qu’elle garde', portrait.keeps],
              ['Ce qu’elle déforme', portrait.bends],
              ['À quoi elle sert', portrait.use],
            ] as const
          ).map(([term, text]) => (
            <div key={term}>
              <dt className="font-extrabold">{term}</dt>
              <dd className="text-sm">{text}</dd>
            </div>
          ))}
        </dl>
      </ToolSection>

      <ToolSection
        title="Compare deux surfaces"
        lead="Les deux régions choisies sont en couleur sur la carte."
        presentation="explorer"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <RegionSelect label="Première région" value={first} except={second} onChange={setFirst} />
          <RegionSelect
            label="Deuxième région"
            value={second}
            except={first}
            onChange={setSecond}
          />
        </div>
        <div role="status" className="grid gap-2 text-ink">
          <p>
            <strong>En vrai</strong>, {subject} a {ratio(globe)} que {other}.
          </p>
          <p>
            <strong>Sur cette carte</strong>,{' '}
            {cut
              ? 'on ne peut pas comparer : une partie est coupée.'
              : `${subject} semble avoir ${ratio(map)} que ${other}.`}
          </p>
          {partial && (
            <p className="text-sm text-ink-muted">
              La projection de Mercator ne peut pas dessiner les pôles : une partie de l’Antarctique
              manque.
            </p>
          )}
        </div>
      </ToolSection>

      <ToolSection
        title="Le défi"
        lead="Un repère est marqué sur la carte. À toi de le nommer."
        presentation="explorer"
      >
        <ToolQuiz
          question={
            question && {
              key: String(asked),
              prompt: {
                line: 'Comment s’appelle cette ligne ?',
                continent: 'Quel est ce continent ?',
                ocean: 'Quel est cet océan ?',
              }[question.landmark.kind],
              choices: question.choices,
              answer: question.landmark.id,
              explanation: [HINTS[question.landmark.id]],
            }
          }
          onNext={() => {
            setQuestion(landmarkQuestion(rng, question?.landmark.id))
            setAsked(asked + 1)
          }}
        >
          {question && (
            <WorldMap
              projection="equal-earth"
              layers={{ lines: false, continents: false, oceans: false }}
              asked={question.landmark}
              label={`Planisphère avec un repère marqué d’un point d’interrogation. ${HINTS[question.landmark.id]}`}
            />
          )}
        </ToolQuiz>
      </ToolSection>
    </div>
  )
}

/** Where each landmark stands, without its name: a help after a mistake, and what the map says aloud. */
const HINTS: Record<string, string> = {
  equateur: 'Cette ligne est à égale distance des deux pôles : sa latitude est 0°.',
  cancer: 'Cette ligne est au nord de la latitude 0°, à environ 23° ; elle traverse le Sahara.',
  capricorne:
    'Cette ligne est au sud de la latitude 0°, à environ 23° ; elle traverse l’Australie.',
  'cercle-arctique': 'Cette ligne entoure le pôle Nord, à environ 66° de latitude.',
  'cercle-antarctique': 'Cette ligne entoure le pôle Sud, à environ 66° de latitude.',
  greenwich: 'Cette ligne va d’un pôle à l’autre ; elle passe par Londres. Sa longitude est 0°.',
  afrique: 'Il est au sud de l’Europe, et la ligne de latitude 0° le traverse.',
  amerique: 'Il s’étend presque d’un pôle à l’autre, à l’ouest de l’Atlantique.',
  antarctique: 'Il est tout au sud, autour du pôle, et couvert de glace.',
  asie: 'C’est le plus vaste et le plus peuplé ; il est à l’est de l’Europe.',
  europe: 'La France s’y trouve ; il est à l’ouest de l’Asie et au nord de l’Afrique.',
  oceanie: 'Il est fait d’iles et d’une très grande terre, au sud-est de l’Asie.',
  arctique: 'Il entoure le pôle Nord ; une partie est couverte de glace.',
  atlantique: 'Il sépare l’Amérique de l’Europe et de l’Afrique.',
  austral: 'Il entoure le continent du pôle Sud.',
  indien: 'Il est entre l’Afrique, l’Asie du Sud et l’Australie.',
  pacifique: 'C’est le plus vaste ; il sépare l’Asie de l’Amérique.',
}
