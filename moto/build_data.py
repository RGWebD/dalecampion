#!/usr/bin/env python3
"""Builds site/assets/data/rides.json (+ rides/<id>.json) from rides_src.py, OSRM/OSM geometry,
Open-Meteo elevation and Wikimedia Commons photo picks. Run from moto/."""
import json, os, math, time, hashlib, urllib.request, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rides_src import RIDES
from picks import PICKS
H = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(H, '..', 'site', 'assets', 'data')
UA = {'User-Agent': 'RGWebD-dalecampion/1.0 (rgwebd@gmail.com)'}
SPEED = {'blue-ridge-parkway': 45, 'skyline-drive': 35, 'natchez-trace': 50}
R_MI = 3958.8

def hav(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2-la1)/2)**2 + math.cos(la1)*math.cos(la2)*math.sin((lo2-lo1)/2)**2
    return 2*R_MI*math.asin(min(1, math.sqrt(h)))

def length(pts): return sum(hav(pts[i], pts[i+1]) for i in range(len(pts)-1))

def chain_osm(ways, wp):
    """Greedy chain of OSM ways from the start waypoint; bridges gaps up to 3 mi."""
    ways = [w for w in ways if len(w) > 1]
    # drop ways far from every waypoint corridor: keep ways within 6 mi of the OSRM line
    start = wp[0]
    used = [False]*len(ways)
    # first way: endpoint nearest start
    best = min(range(len(ways)), key=lambda i: min(hav(start, ways[i][0]), hav(start, ways[i][-1])))
    w = ways[best]; used[best] = True
    line = list(w if hav(start, w[0]) <= hav(start, w[-1]) else w[::-1])
    while True:
        end = line[-1]; cand = None; cd = 3.0
        for i, w in enumerate(ways):
            if used[i]: continue
            for rev in (False, True):
                p = w[-1] if rev else w[0]
                d = hav(end, p)
                if d < cd: cd, cand = d, (i, rev)
        if not cand: break
        i, rev = cand; used[i] = True
        w = ways[i][::-1] if rev else ways[i]
        # skip ways that go backwards toward the start (parallel carriageways)
        line += w[1:] if cd < 1e-3 else w
    return line

def resample(pts, step):
    out = [pts[0]]; acc = 0.0
    for i in range(1, len(pts)):
        a, b = out[-1] if False else pts[i-1], pts[i]
        d = hav(a, b)
        while acc + d >= step and d > 0:
            t = (step - acc) / d
            a = (a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t)
            out.append(a); d = hav(a, b); acc = 0.0
        acc += d
    if out[-1] != pts[-1]: out.append(pts[-1])
    return out

def bearing(a, b):
    la1, la2 = math.radians(a[0]), math.radians(b[0]); dl = math.radians(b[1]-a[1])
    return math.degrees(math.atan2(math.sin(dl)*math.cos(la2), math.cos(la1)*math.sin(la2)-math.sin(la1)*math.cos(la2)*math.cos(dl)))

def turn_per_mile(pts):
    rs = resample(pts, 0.031)  # ~50 m
    tot = 0.0
    for i in range(1, len(rs)-1):
        d = (bearing(rs[i], rs[i+1]) - bearing(rs[i-1], rs[i]) + 540) % 360 - 180
        if 4 < abs(d) < 150: tot += abs(d)
    mi = length(rs)
    return tot / mi if mi else 0

def dp(pts, tol):
    if len(pts) < 3: return pts
    keep = [False]*len(pts); keep[0] = keep[-1] = True; st = [(0, len(pts)-1)]
    while st:
        s, e = st.pop(); a, b = pts[s], pts[e]; md, mi = 0, None
        for i in range(s+1, e):
            p = pts[i]; dx, dy = b[1]-a[1], b[0]-a[0]
            if dx == dy == 0: d = math.hypot(p[1]-a[1], p[0]-a[0])
            else:
                t = max(0, min(1, ((p[1]-a[1])*dx + (p[0]-a[0])*dy)/(dx*dx+dy*dy)))
                d = math.hypot(p[1]-a[1]-t*dx, p[0]-a[0]-t*dy)
            if d > md: md, mi = d, i
        if mi is not None and md > tol: keep[mi] = True; st += [(s, mi), (mi, e)]
    return [p for p, k in zip(pts, keep) if k]

def enc(pts):
    out = []; pl = pg = 0
    for la, lo in pts:
        a, b = round(la*1e5), round(lo*1e5)
        for v in (a-pl, b-pg):
            v = ~(v << 1) if v < 0 else v << 1
            while v >= 0x20: out.append(chr((0x20 | (v & 0x1f)) + 63)); v >>= 5
            out.append(chr(v + 63))
        pl, pg = a, b
    return ''.join(out)

def elev(id_, pts):
    os.makedirs(os.path.join(H, 'research/elev'), exist_ok=True)
    key = hashlib.md5(json.dumps(pts).encode()).hexdigest()[:10]
    fn = os.path.join(H, f'research/elev/{id_}.json')
    if os.path.exists(fn):
        d = json.load(open(fn))
        if d['key'] == key: return d['m']
    la = ','.join(f'{p[0]:.5f}' for p in pts); lo = ','.join(f'{p[1]:.5f}' for p in pts)
    for i in range(4):
        try:
            m = json.load(urllib.request.urlopen(urllib.request.Request(f'https://api.open-meteo.com/v1/elevation?latitude={la}&longitude={lo}', headers=UA), timeout=60))['elevation']; break
        except Exception as e: print('elev retry', id_, e); time.sleep(8)
    else: raise SystemExit('elevation failed ' + id_)
    json.dump({'key': key, 'm': m}, open(fn, 'w')); time.sleep(0.4)
    return m

def thumb(u, w):
    u = u.split('?')[0]
    return re.sub(r'/\d+px-', f'/{w}px-', u)

def clean_artist(a):
    a = re.sub(r'<[^>]+>', '', a or '').strip()
    a = re.sub(r'\s+', ' ', a)
    if a.lower().startswith('unknown author'): a = 'Unknown author'
    return a[:80] or 'Unknown'

PARKS = json.load(open(os.path.join(H, 'research/parks63.json')))
PN = {p[0]: p for p in PARKS}
C = json.load(open(os.path.join(H, 'research/commons.json')))
os.makedirs(os.path.join(OUT, 'rides'), exist_ok=True)
index = []; tws = []
for r in RIDES:
    id_ = r['id']
    o = json.load(open(os.path.join(H, f'research/osrm/{id_}.json')))['routes'][0]
    if r.get('osm') and os.path.exists(os.path.join(H, f'research/osm/{id_}.json')):
        line = chain_osm(json.load(open(os.path.join(H, f'research/osm/{id_}.json'))), r['wp'])
        src = 'osm'
    else:
        line = [(c[1], c[0]) for c in o['geometry']['coordinates']]; src = 'osrm'
    meas = length(line)
    pub = r.get('miles')
    if src == 'osm': hrs = (pub or meas) / SPEED.get(id_, 40)
    else: hrs = o['duration'] / 3600 * ((pub / meas) if pub and meas else 1)
    deg = turn_per_mile(line); tws.append((deg, id_))
    fine = dp(line, 0.00012); coarse = dp(line, 0.0025 if meas > 150 else 0.0012)
    samp = resample(line, max(meas/99, 0.05))[:100]
    m = elev(id_, [(round(p[0], 5), round(p[1], 5)) for p in samp])
    ft = [round(x*3.28084) for x in m]
    sm = [sum(ft[max(0,i-1):i+2])/len(ft[max(0,i-1):i+2]) for i in range(len(ft))]
    gain = sum(max(0, sm[i+1]-sm[i]) for i in range(len(sm)-1))
    step = meas/(len(ft)-1) if len(ft) > 1 else 0
    prof = [[round(i*step, 1), f] for i, f in enumerate(ft)]
    # nearby national parks
    cl = resample(line, max(meas/200, 0.5))
    near = []
    for p in PARKS:
        d = min(hav((p[4], p[5]), q) for q in cl)
        if d <= 50 or p[0] in r.get('parks', []): near.append({'c': p[0], 'n': p[1], 's': p[2], 'd': round(d)})
    near.sort(key=lambda x: x['d'])
    # google maps link (<= 8 waypoints sampled along the route)
    N = 8 if meas > 30 else 3
    wps = [line[int(len(line)*k/(N+1))] for k in range(1, N+1)]
    f = lambda p: f'{p[0]:.5f},{p[1]:.5f}'
    dest = line[0] if r.get('loop') else line[-1]
    gm = 'https://www.google.com/maps/dir/?api=1&origin=' + f(line[0]) + '&destination=' + f(dest) + '&waypoints=' + '%7C'.join(f(p) for p in wps) + '&travelmode=driving'
    ph = []
    for i in PICKS.get(id_, []):
        x = C[id_][i]
        ph.append({'t': thumb(x['thumb'], 330), 'm': thumb(x['thumb'], 960), 'l': thumb(x['thumb'], 1280), 'w': x.get('w'), 'h': x.get('h'),
                   'cap': re.sub(r'\.(jpe?g|png|tif)$', '', x['title'][5:], flags=re.I).replace('_', ' ')[:110],
                   'by': clean_artist(x['artist']), 'lic': x['lic'], 'lu': x.get('licurl') or '', 'pg': x['page']})
    la = [p[0] for p in line]; lo = [p[1] for p in line]
    rec = {k: r.get(k) for k in ('id','name','sub','region','states','frm','to','diff','road','scen','months','best','season','desc','hl','fuel','stop','warn','links','src')}
    rec.update({'mi': round(pub if pub else meas, 1), 'est': not pub, 'meas': round(meas, 1), 'loop': bool(r.get('loop')), 'ob': bool(r.get('outback')),
                'hrs': round(hrs, 1), 'deg': round(deg), 'gain': round(gain), 'lo': min(ft), 'hi': max(ft), 'near': near, 'gm': gm, 'ph': ph,
                's': [round(line[0][0],5), round(line[0][1],5)], 'e': [round(line[-1][0],5), round(line[-1][1],5)],
                'bb': [round(min(la),4), round(min(lo),4), round(max(la),4), round(max(lo),4)], 'line': enc(coarse), 'geo': src})
    rec['links'] = [list(x) for x in (r.get('links') or [])]; rec['src'] = [list(x) for x in (r.get('src') or [])]
    index.append(rec)
    json.dump({'id': id_, 'line': enc(fine), 'prof': prof}, open(os.path.join(OUT, 'rides', f'{id_}.json'), 'w'), separators=(',', ':'))
    print(f'{id_:28s} {src} meas {meas:6.1f} pub {pub} deg/mi {deg:5.0f} gain {gain:6.0f} near {len(near)} ph {len(ph)} pts {len(coarse)}/{len(fine)}')
# twistiness 1-5 from degrees turned per mile
for rec in index:
    d = rec['deg']
    rec['tw'] = 5 if d >= 550 else 4 if d >= 370 else 3 if d >= 230 else 2 if d >= 110 else 1
json.dump({'v': time.strftime('%Y-%m-%d'), 'rides': index}, open(os.path.join(OUT, 'rides.json'), 'w'), separators=(',', ':'))
print('rides', len(index), 'bytes', os.path.getsize(os.path.join(OUT, 'rides.json')))
print(sorted(tws))
