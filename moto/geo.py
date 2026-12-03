import json, os, time, urllib.request, math, sys
sys.path.insert(0, os.path.dirname(__file__))
from rides_src import RIDES
UA = {'User-Agent': 'RGWebD-dalecampion/1.0 (rgwebd@gmail.com)'}
def osrm(wp):
    c = ';'.join(f'{lng},{lat}' for lat, lng in wp)
    u = f'https://router.project-osrm.org/route/v1/driving/{c}?overview=full&geometries=geojson&continue_straight=true'
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
only = sys.argv[1:]
for r in RIDES:
    fn = f'research/osrm/{r["id"]}.json'
    if os.path.exists(fn) and r['id'] not in only: continue
    if only and r['id'] not in only: continue
    for i in range(3):
        try:
            d = osrm(r['wp']); break
        except Exception as e:
            print('retry', r['id'], e); time.sleep(3)
    json.dump(d, open(fn, 'w'))
    time.sleep(1.1)
for r in RIDES:
    d = json.load(open(f'research/osrm/{r["id"]}.json'))
    if d.get('code') != 'Ok': print(r['id'], 'FAIL', d.get('code')); continue
    mi = d['routes'][0]['distance'] / 1609.34
    pub = r.get('miles')
    flag = '' if not pub else ('  <<< %.0f%%' % (100*mi/pub) if abs(mi/pub-1) > .15 else '')
    print(f"{r['id']:28s} osrm {mi:7.1f}  pub {pub}{flag}")
