// The base maps of the `map` block (ADR 0068). `frame` is [west, south, east, north] in degrees.
// scripts/cartes/build.py reads this object as JSON to draw web/public/cartes/<id>.svg.
// prettier-ignore
export const MAP_BASES = {
  "monde": {
    "label": "Le monde",
    "projection": "equal-earth",
    "frame": [-180, -90, 180, 90]
  },
  "europe": {
    "label": "L’Europe",
    "projection": "plate",
    "frame": [-11, 36, 31, 57],
    "rivers": ["Seine", "Loire", "Rhône", "Rhine", "Danube"]
  },
  "mediterranee": {
    "label": "La mer Méditerranée",
    "projection": "plate",
    "frame": [-10, 28, 42, 48],
    "rivers": ["Nile"]
  },
  "grece": {
    "label": "La Grèce et la mer Égée",
    "projection": "plate",
    "frame": [18.5, 34.5, 29.5, 42]
  },
  "egypte": {
    "label": "L’Égypte et le Nil",
    "projection": "plate",
    "frame": [24, 21, 37, 32.5],
    "rivers": ["Nile", "Damietta Branch", "Rosetta Branch"]
  },
  "proche-orient": {
    "label": "Le Proche-Orient",
    "projection": "plate",
    "frame": [29, 28, 52, 40],
    "rivers": ["Tigris", "Euphrates", "Shatt al-Arab"]
  },
  "grece-indus": {
    "label": "De la Grèce à l’Indus",
    "projection": "plate",
    "frame": [14, 20, 78, 46],
    "rivers": ["Nile", "Tigris", "Euphrates", "Indus"]
  },
  "france": {
    "label": "La France",
    "projection": "plate",
    "frame": [-6, 41, 11, 52],
    "rivers": ["Seine", "Loire", "Rhône", "Garonne", "Rhine"]
  },
  "atlantique-indus": {
    "label": "De l’Atlantique à l’Indus",
    "projection": "plate",
    "frame": [-14, 10, 78, 50],
    "rivers": ["Nile", "Tigris", "Euphrates", "Indus"]
  },
  "europe-large": {
    "label": "L’Europe jusqu’à Moscou",
    "projection": "plate",
    "frame": [-11, 35, 45, 61],
    "rivers": ["Seine", "Rhine", "Danube"]
  },
  "atlantique": {
    "label": "L’océan Atlantique",
    "projection": "plate",
    "frame": [-100, -36, 46, 62]
  },
  "etats-unis": {
    "label": "Les États-Unis",
    "projection": "plate",
    "frame": [-127, 22, -65, 52],
    "rivers": ["Mississippi", "Missouri"]
  },
  "afrique-de-l-ouest": {
    "label": "L’Afrique de l’Ouest",
    "projection": "plate",
    "frame": [-19, 2, 17, 28],
    "rivers": ["Niger"]
  },
  "europe-oural": {
    "label": "L’Europe jusqu’à l’Oural",
    "projection": "plate",
    "frame": [-12, 34, 60, 67],
    "rivers": ["Rhine", "Danube", "Volga"]
  },
  "europe-nord": {
    "label": "L’Europe, du nord au sud",
    "projection": "plate",
    "frame": [-12, 34, 42, 71],
    "rivers": ["Rhine", "Danube"]
  },
  "inde": {
    "label": "L’Inde et ses voisins",
    "projection": "plate",
    "frame": [59, 4, 99, 38],
    "rivers": ["Indus", "Ganges"]
  },
  "anatolie": {
    "label": "L’Anatolie et le nord du Proche-Orient",
    "projection": "plate",
    "frame": [25, 31, 47, 43],
    "rivers": ["Tigris", "Euphrates"]
  },
  "bretagne": {
    "label": "De la Bretagne à Paris",
    "projection": "plate",
    "frame": [-5.5, 46.5, 3.5, 50],
    "rivers": ["Seine", "Loire"]
  },
  "balkans": {
    "label": "Les Balkans",
    "projection": "plate",
    "frame": [10, 37, 31, 49],
    "rivers": ["Danube"]
  },
  "ocean-indien-ouest": {
    "label": "L’ouest de l’océan Indien",
    "projection": "plate",
    "frame": [30, -30, 62, 2]
  }
} as const satisfies Record<string, MapBase>

export type MapBase = {
  label: string
  projection: 'equal-earth' | 'plate'
  frame: readonly [number, number, number, number]
  rivers?: readonly string[]
}
export type MapBaseId = keyof typeof MAP_BASES
export const MAP_BASE_IDS = Object.keys(MAP_BASES) as MapBaseId[]
