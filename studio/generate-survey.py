"""Rebuild the SMD survey subset from the original public OSM snapshot, using Shapely 2.

From the repo root: python3 studio/generate-survey.py /path/to/campus-public-v4.json
The extract URL and hash are in studio/campus-review.json. A live re-download may
have changed and requires manual review. No OSM account data goes to the client.
These screens detect some map conflicts only. In particular, missing tags do not
establish ground level, accessibility, width, pedestrian priority, or permission.
"""
import hashlib
import json
import sys
from pathlib import Path

from shapely.geometry import LineString, Point, Polygon
from shapely.ops import nearest_points, unary_union

ROOT = Path(__file__).resolve().parents[1]
review = json.loads((ROOT / "studio/campus-review.json").read_text())
raw = Path(sys.argv[1]).read_bytes()
digest = hashlib.sha256(raw).hexdigest()
if digest != review["sourceSHA256"]:
    raise ValueError("OSM snapshot changed. Re-review geometry and access before regeneration.")
records = json.loads(raw)["elements"]
nodes = {r["id"]: r for r in records if r["type"] == "node"}
ways = {r["id"]: r for r in records if r["type"] == "way"}

# Existing footway nodes beside landmarks. Never use building centroids or
# construct a link to an entrance. The last two have no screened route here.
stops = [
    (4825244317, 490343932, "อาคาร A2", "A2 building"),
    (13071024953, 927712311, "สนามเด็กเล่น", "Playground"),
    (8606823660, 143518273, "สนามบาส", "Basketball court"),
    (822478686, 490343931, "อาคาร A1", "A1 building"),
    (8606823620, 490343922, "โรงอาหารประถม", "Primary cafeteria"),
]
# Reversed traversal on 68312921, no simplification. The alternative using
# 927712316 and 68312898 meets grade-flagged 490343936 and 927712314 at
# potential stops. Exclude it. No spur crossing playground or pitch interiors.
chains = [
    (490343927, [4825244317, 822478634]),
    (68312921, [822478634, 822478672, 822478693, 13071024953, 8606823580, 8606823660]),
]


def xy(key):
    p = nodes[key]
    return ((p["lon"] - 102.83) * 106800, (p["lat"] - 16.48) * 111200)


def coords(way):
    return [xy(k) for k in way["nodes"]]


def flagged(t):
    return (any(t.get(k) not in (None, "0", "no") for k in
                ("layer", "level", "bridge", "tunnel", "covered", "indoor"))
            or any(t.get(k) not in (None, "yes", "designated") for k in ("access", "foot"))
            or t.get("construction") or t.get("highway") == "crossing"
            or t.get("footway") == "crossing" or t.get("barrier"))


campus = Polygon(coords(ways[825337767])).buffer(-2)
hazards, areas, foot_nodes = [], {}, set()
for key, w in ways.items():
    t = w.get("tags", {})
    line = LineString(coords(w))
    if not line.intersects(campus.buffer(7)):
        continue
    hw = t.get("highway")
    if hw == "footway" and not flagged(t):
        foot_nodes.update(w["nodes"])
    elif hw:
        hazards.append(line.buffer(1 if hw in ("footway", "steps", "path") else 3))
    if t.get("barrier"):
        hazards.append(line.buffer(1))
    if line.is_closed and ("building" in t or "water" in t or t.get("natural") == "water"
                           or t.get("leisure") in ("pitch", "playground")
                           or "parking" in t.get("amenity", "")):
        areas[key] = Polygon(coords(w)).buffer(0)
hazards.extend(Point(xy(k)).buffer(1) for k, n in nodes.items() if flagged(n.get("tags", {})))
risks = unary_union(hazards)
blocked = risks.union(unary_union(list(areas.values())).buffer(.6))


def screen(geometry, label):
    if not campus.contains(geometry) or blocked.intersects(geometry):
        raise ValueError(f"Review campus, access, clearance or grade conflict at {label}")


edges, places = [], []
for wid, chain in chains:
    source = ways[wid]
    tags = source["tags"]
    if flagged(tags) or any(tags.get(k) != v for k, v in
                            dict(highway="footway", surface="paved", foot="yes", vehicle="no").items()):
        raise ValueError(f"Unscreened access on way {wid}")
    for a, b in zip(chain, chain[1:]):
        if abs(source["nodes"].index(a) - source["nodes"].index(b)) != 1:
            raise ValueError(f"Missing intervening geometry on {wid}")
        screen(LineString([xy(a), xy(b)]), (wid, a, b))
        edges.append(dict(a=a, b=b, way=wid))
for key, wid, th, en in stops:
    point = Point(xy(key))
    screen(point, key)
    # Link is for proximity/occlusion checks ONLY. Never exported as an edge.
    link = LineString(nearest_points(point, areas[wid]))
    if (key not in foot_nodes or ways[wid]["tags"]["name"] != th or link.length > 6
            or risks.intersects(link) or any(a.intersects(link) for i, a in areas.items() if i != wid)):
        raise ValueError(f"Unclear association of {key} to {wid}")
    places.append(dict(node=key, way=wid, th=th, en=en))

keys = sorted({k for _, chain in chains for k in chain} | {p["node"] for p in places})
points = [{k: nodes[i][k] for k in ("id", "lat", "lon")} for i in keys]
out = f"""// Generated by studio/generate-survey.py. © OpenStreetMap contributors, ODbL 1.0.
// https://www.openstreetmap.org/copyright · school way 825337767 · SHA-256 {digest}
// Survey and simulation only. Zero field-approved stops or routes. Footway nodes
// beside features are not entrances. Nodes without edges are for review only.
// Check road clearance near the court, grade and gates on site before any use.
"""
for name, rows in (("nodes", points), ("edges", edges), ("places", places)):
    body = ",\n".join("  " + json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows)
    out += f"export const {name} = [\n{body}\n]\n"
(ROOT / "public/relay/survey-data.mjs").write_text(out, encoding="utf-8")
