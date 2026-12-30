"""Builds the base maps of the `map` block and of the planisphere tool (ADR 0068, 0069).

    pip install pyshp shapely
    python3 scripts/cartes/build.py <folder of unzipped Natural Earth layers>

Source: Natural Earth, public domain (https://www.naturalearthdata.com). Layers, one folder each:
ne_110m_admin_0_countries, ne_50m_land, ne_50m_rivers_lake_centerlines, ne_10m_rivers_lake_centerlines.

Writes web/public/cartes/<base>.svg (outlines only, no modern border: a border of today on a map of
Antiquity would be false) and packages/content/src/carte/world.ts. Run it again only to add a base; the frames are
read from packages/content/src/carte/bases.ts, which the app reads too.
"""
import json
import math
import sys
from pathlib import Path

import shapefile
from shapely.geometry import LineString, MultiPolygon, Polygon, box, shape
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[2]
WIDTH = 400
source = Path(sys.argv[1])
bases_file = (ROOT / "packages/content/src/carte/bases.ts").read_text()
bases = json.loads(bases_file[bases_file.index("= {") + 2 : bases_file.index(" as const satisfies")])


def layer(name):
    reader = shapefile.Reader(str(source / name / name))
    return [(record.as_dict(), shape(s.__geo_interface__)) for record, s in zip(reader.records(), reader.shapes()) if s.points]


def polygons(geometry):
    if isinstance(geometry, Polygon):
        return [geometry]
    return [g for g in getattr(geometry, "geoms", []) for g in polygons(g)]


def lines(geometry):
    if isinstance(geometry, LineString):
        return [geometry]
    return [g for g in getattr(geometry, "geoms", []) for g in lines(g)]


# Same formulas as packages/content/src/carte/projections.ts.
A = (1.340264, -0.081106, 0.000893, 0.003796)


def equal_earth(lon, lat):
    t = math.asin(math.sqrt(3) / 2 * math.sin(math.radians(lat)))
    t2 = t * t
    t6 = t2 ** 3
    x = 2 * math.sqrt(3) * math.radians(lon) * math.cos(t) / (3 * (9 * A[3] * t6 * t2 + 7 * A[2] * t6 + 3 * A[1] * t2 + A[0]))
    return x, t * (A[0] + A[1] * t2 + t6 * (A[2] + A[3] * t2))


def projector(base):
    if base["projection"] == "equal-earth":
        w, h = equal_earth(180, 0)[0], equal_earth(0, 90)[1]
        k = WIDTH / (2 * w)
        return lambda lon, lat: ((equal_earth(lon, lat)[0] + w) * k, (h - equal_earth(lon, lat)[1]) * k)
    west, south, east, north = base["frame"]
    k = WIDTH / (east - west)
    ky = k / math.cos(math.radians((south + north) / 2))
    return lambda lon, lat: ((lon - west) * k, (north - lat) * ky)


def path(coords, project, close):
    out, last = [], None
    for lon, lat, *_ in coords:
        x, y = project(lon, lat)
        point = f"{x:.1f} {y:.1f}"
        if point != last:
            out.append(point)
        last = point
    if len(out) < (4 if close else 2):
        return ""
    return "M" + "L".join(out[:-1] if close else out) + ("Z" if close else "")


land = [g.buffer(0) for _, g in layer("ne_50m_land")]
rivers = {"50m": layer("ne_50m_rivers_lake_centerlines"), "10m": layer("ne_10m_rivers_lake_centerlines")}

for key, base in bases.items():
    west, south, east, north = base["frame"]
    # A little more than the frame: the cut edge stays out of sight.
    window = box(west - 1, south - 1, east + 1, north + 1) if base["projection"] == "plate" else box(-180, -90, 180, 90)
    tolerance = (east - west) / WIDTH * 0.5
    project = projector(base)
    ground = unary_union([g.intersection(window) for g in land if g.intersects(window)]).simplify(tolerance)
    d = "".join(
        path(ring.coords, project, True)
        for p in polygons(ground)
        if p.area > tolerance ** 2 * 6
        for ring in [p.exterior, *p.interiors]
    )
    streams = []
    for river in base.get("rivers", []):
        # The 50m layer first; the finer one only for a river it lacks.
        found = next((f for f in ([g for r, g in rivers[s] if r["name_en"] == river] for s in ("50m", "10m")) if f), None)
        if not found:
            raise SystemExit(f"{key}: no river named {river}")
        streams += [line for g in found for line in lines(g.intersection(window))]
    r = "".join(path(l.simplify(tolerance).coords, project, False) for l in streams)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg"><path id="terre" d="{d}"/><path id="fleuves" d="{r}"/></svg>\n'
    (ROOT / f"web/public/cartes/{key}.svg").write_text(svg)
    print(key, len(svg))

# The planisphere tool draws the world in several projections: it needs coordinates, by region.
SLUGS = {"Africa": "afrique", "Asia": "asie", "Europe": "europe", "North America": "amerique-du-nord",
         "South America": "amerique-du-sud", "Oceania": "oceanie", "Antarctica": "antarctique"}
regions = {}
for record, geometry in layer("ne_110m_admin_0_countries"):
    geometry = geometry.buffer(0)
    if record["NAME"] == "Greenland":
        regions.setdefault("groenland", []).append(geometry)
    elif record["NAME"] == "Russia":
        # The Ural mountains, near 60° E, are the usual limit between Europe and Asia.
        regions.setdefault("europe", []).append(geometry.intersection(box(0, -90, 60, 90)))
        regions.setdefault("asie", []).append(geometry.intersection(MultiPolygon([box(60, -90, 180, 90), box(-180, -90, 0, 90)])))
    elif record["NAME"] == "France":
        for p in polygons(geometry):
            regions.setdefault("amerique-du-sud" if p.centroid.x < -20 else "europe", []).append(p)
    elif record["CONTINENT"] in SLUGS:
        regions.setdefault(SLUGS[record["CONTINENT"]], []).append(geometry)
out = {}
for slug, parts in sorted(regions.items()):
    whole = unary_union([p.buffer(0.01) for p in parts]).buffer(-0.01).simplify(0.25)
    rings = [[[round(x, 1) + 0.0, round(y, 1) + 0.0] for x, y in p.exterior.coords[:-1]] for p in polygons(whole) if p.area > 0.8]
    out[slug] = [[n for point in ring for n in point] for ring in rings]
text = json.dumps(out, separators=(",", ":")).replace(".0,", ",").replace(".0]", "]")
(ROOT / "packages/content/src/carte/world.ts").write_text(
    "// Generated by scripts/cartes/build.py from Natural Earth (public domain). Do not edit.\n"
    "// Outlines of the continents, and of Greenland: [longitude, latitude, longitude, latitude, …].\n"
    "// prettier-ignore\n"
    f"export const WORLD_RINGS: Record<WorldRegion, readonly (readonly number[])[]> = {text}\n\n"
    "export type WorldRegion =\n  | " + "\n  | ".join(f"'{s}'" for s in sorted(out)) + "\n")
print("world", len(text))
