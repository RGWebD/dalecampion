import json, os, sys, time, urllib.request, urllib.parse
from rides_src import RIDES
UA = {'User-Agent': 'RGWebD-dalecampion/1.0 (rgwebd@gmail.com)'}
M = 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
os.makedirs('research/osm', exist_ok=True)
for r in RIDES:
    if not r.get('osm'): continue
    fn = f'research/osm/{r["id"]}.json'
    if os.path.exists(fn): continue
    la = [p[0] for p in r['wp']]; lo = [p[1] for p in r['wp']]; pad = .3
    bb = f'{min(la)-pad},{min(lo)-pad},{max(la)+pad},{max(lo)+pad}'
    q = f'[out:json][timeout:120];way[highway][name="{r["osm"]}"]({bb});out geom;'
    for i in range(4):
        try:
            d = json.load(urllib.request.urlopen(urllib.request.Request(M, data=urllib.parse.urlencode({'data': q}).encode(), headers=UA), timeout=200)); break
        except Exception as e: print('retry', e); time.sleep(8)
    ws = [[(g['lat'], g['lon']) for g in w['geometry']] for w in d['elements'] if w['tags'].get('highway') in ('primary','secondary','tertiary','trunk','unclassified','residential','primary_link','secondary_link','tertiary_link','road')]
    json.dump(ws, open(fn, 'w')); print(r['id'], len(ws)); time.sleep(3)
