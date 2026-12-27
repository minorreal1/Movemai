"""Offline, conservative OSM review. Run from project root with Python, Shapely and NetworkX.
PYTHONPATH=../v4-geo-libs python3 studio/review-campus.py ../campus-public-v4.json
Never copy OSM account metadata or raw API responses into the client.
"""
import json, sys, hashlib
from collections import Counter
from pathlib import Path
import networkx as nx
from shapely.geometry import Polygon, Point, LineString
from shapely.ops import unary_union

source = Path(sys.argv[1]).read_bytes()
records = json.loads(source)['elements']
nodes = {e['id']:e for e in records if e['type']=='node'}
ways = {e['id']:e for e in records if e['type']=='way'}
coords = {(o['lon'],o['lat']):i for i,o in nodes.items()}
# Same local metric approximation used for the screen graph; not survey precision.
def xy(k):
    o=nodes[k]
    return ((o['lon']-102.83)*106800,(o['lat']-16.48)*111200)
def line(w):
    return [xy(k) for k in w['nodes']]
zone = Polygon(line(ways[825337767]))
blocked = {'boundary':zone.buffer(-2)}
footways, roads, areas, barriers = {}, [], {}, []
for wid, w in ways.items():
    t = w.get('tags',{})
    shape = LineString(line(w))
    if not zone.buffer(4).intersects(shape):
        continue
    if 'building' in t or 'water' in t or t.get('natural')=='water' or t.get('leisure') in ('pitch','playground'):
        if w['nodes'][0]==w['nodes'][-1]:
            areas[wid]=Polygon(line(w)).buffer(0)
    if t.get('barrier'):
        barriers.append(shape)
    hw=t.get('highway')
    if hw=='footway' and zone.intersects(shape):
        footways[wid]=w
    elif hw and hw not in ('steps','path'):
        roads.append(shape)
barriers += [Point(xy(i)) for i,n in nodes.items() if n.get('tags',{}).get('barrier')]
blocked.update(roads=unary_union(roads).buffer(3),features=unary_union(list(areas.values())).buffer(.6),
               barriers=unary_union(barriers).buffer(1))
graph=nx.Graph()
flat=nx.Graph()
exclusions=Counter()
held={}
for wid,w in footways.items():
    t=w['tags']
    for a,b in zip(w['nodes'],w['nodes'][1:]):
        seg=LineString([xy(a),xy(b)])
        reasons=[k for k,area in blocked.items() if (not area.contains(seg) if k=='boundary' else area.intersects(seg))]
        for item in (w,nodes[a],nodes[b]):
            tags=item.get('tags',{})
            if any(tags.get(k) in ('private','no','customers','permit') for k in ('access','foot')):
                reasons.append('restricted')
            if tags.get('indoor','no')!='no' or tags.get('construction') or tags.get('highway')=='crossing':
                reasons.append('indoor, construction or crossing')
        if reasons:
            exclusions.update(set(reasons))
            continue
        graph.add_edge(a,b,way=wid,weight=seg.length)
        risks={k:t[k] for k in ('layer','level','bridge','tunnel','covered') if t.get(k) not in (None,'0','no')}
        if risks:
            held[wid]=risks
        else:
            flat.add_edge(a,b,weight=seg.length)
def sizes(g):
    return sorted(map(len,nx.connected_components(g)),reverse=True)
raw=Path('public/relay/demo-paths.mjs').read_bytes()
labels,paths=[json.loads(s.split('=',1)[1]) for s in raw.decode().splitlines() if s.startswith('export const')]
routes=[]
points={}
references={}
largest=max(nx.connected_components(graph),key=len)
for a,b,geometry in paths:
    track=[coords[tuple(p)] for p in geometry]
    assert set(track)<=largest
    for landmark,key in [(a,track[0]),(b,track[-1])]:
        way=ways[landmark]
        tags=way['tags']
        label=tags.get('name',tags.get('sport'))
        assert label==labels[str(landmark)][0] or (landmark==68312931 and label=='soccer')
        offset,nearest=min((round(areas[landmark].distance(Point(xy(k))),1),k) for k in largest)
        assert nearest==key and offset<50
        points[landmark]=dict(label=label,wayVersion=way['version'],node=key,nodeVersion=nodes[key]['version'],offsetMetres=offset)
    ids=[graph[u][v]['way'] for u,v in zip(track,track[1:])]
    for wid in ids:
        tags=footways[wid]['tags']
        references[wid]=dict(version=footways[wid]['version'],tags={k:tags[k] for k in ('highway','width','surface','layer','access','foot') if k in tags})
    length=nx.path_weight(graph,track,weight='weight')
    assert length>=100 and abs(length-nx.shortest_path_length(graph,track[0],track[-1],weight='weight'))<.01
    routes.append(dict(pair=[a,b],nodes=track,waysPerEdge=ids,approxMetres=round(length,1),gradeReview=sorted(set(ids)&held.keys())))
report=dict(
    status='SCREEN DEMO ONLY. No approved checkpoints, GPS, rewards or walking guidance.',
    attribution='© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright',
    extract='https://api.openstreetmap.org/api/0.6/map.json?bbox=102.8268,16.4768,102.8341,16.4836',
    sourceSHA256=hashlib.sha256(source).hexdigest(),demoSHA256=hashlib.sha256(raw).hexdigest(),
    boundaryWay=825337767,boundaryVersion=ways[825337767]['version'],
    screens='Footways only. Inset boundary 2 m. Road centreline 3 m, building/water/playground/pitch 0.6 m, barrier 1 m exclusions. Counts may overlap. Approximate geometry only.',
    excludedSegmentsByReason=dict(exclusions),retainedEdges=graph.number_of_edges(),components=sizes(graph),
    gradeReviewWays=held,componentsWithoutGradeFlags=sizes(flat),
    notes=[
        'Layer is relative vertical ordering, not proof of a tunnel or public access. Missing tags do not establish safety.',
        'Offsets measure proximity to polygons, not verified entrances. 931574648 is the 7-year building. Do not call it 7B.',
        'Hold all routes until school staff survey each edge and endpoint in both directions, document gates, road widths, steps, barriers, level changes, access windows and suitable stopping areas.',
        'Check actual phones for GNSS drift, stale samples, cross-floor false arrivals and battery impact. Separate authenticated award validation required.'
    ],landmarks=points,ways=references,routes=routes)
Path('studio/campus-review.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(sizes(graph),sizes(flat),dict(exclusions),len(routes),'screen pairs')
