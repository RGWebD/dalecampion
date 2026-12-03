import json, os, sys, time, math, urllib.request, urllib.parse
from rides_src import RIDES
from roads import ROADS
MIRROR = os.environ.get('OVP','https://overpass-api.de/api/interpreter')
UA = {'User-Agent': 'RGWebD-dalecampion/1.0 (rgwebd@gmail.com)'}
os.makedirs('research/ways', exist_ok=True)
def hav(a, b):
    R = 6371000; la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2-la1)/2)**2 + math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2
    return 2*R*math.asin(math.sqrt(h))
def ways(r):
    fn = f'research/ways/{r["id"]}.json'
    if os.path.exists(fn): return json.load(open(fn))
    refs, nm = ROADS[r['id']]
    la = [p[0] for p in r['wp']]; lo = [p[1] for p in r['wp']]; pad = .12
    bb = f'{min(la)-pad},{min(lo)-pad},{max(la)+pad},{max(lo)+pad}'
    parts = []
    if refs:
        rx = '(^|;) ?[A-Za-z-]* ?(' + '|'.join(refs) + ')($|;| )'
        parts.append(f'way[highway][ref~"{rx}"]({bb});')
    if nm: parts.append(f'way[highway][name~"{nm}",i]({bb});')
    q = f'[out:json][timeout:120];({"".join(parts)});out geom;'
    for i in range(4):
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request(MIRROR, data=urllib.parse.urlencode({'data': q}).encode(), headers=UA), timeout=180)); break
        except Exception as e:
            print('retry', r['id'], e); time.sleep(10)
    else: return []
    out = [[(g['lat'], g['lon']) for g in w['geometry']] for w in d.get('elements', []) if w.get('geometry') and w['tags'].get('highway') not in ('footway','path','cycleway','track','service')]
    json.dump(out, open(fn, 'w')); time.sleep(2)
    return out
ONLY=set(sys.argv[1:])
res = json.load(open('research/snapped.json')) if os.path.exists('research/snapped.json') else {}
for r in RIDES:
    if ONLY and r['id'] not in ONLY: continue
    ws = ways(r); pts = [p for w in ws for p in w]
    new = []
    for i, p in enumerate(r['wp']):
        if not pts: new.append(p); continue
        best = min(pts, key=lambda q: (q[0]-p[0])**2 + ((q[1]-p[1])*math.cos(math.radians(p[0])))**2)
        d = hav(p, best)
        new.append(best if d < 6000 else p)
        if d >= 6000: print('  far', r['id'], i, round(d))
    res[r['id']] = new
    print(r['id'], len(ws), 'ways', flush=True)
    json.dump(res, open('research/snapped.json', 'w'))
json.dump(res, open('research/snapped.json', 'w'))
