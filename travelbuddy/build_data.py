#!/usr/bin/env python3
"""Writes site/assets/data/buddy-home.json from curated.py + wiki.json (photo + credit). Run wiki.py first to refresh photos."""
import json, os, urllib.parse
from curated import P
H = os.path.dirname(os.path.abspath(__file__))
W = json.load(open(os.path.join(H, 'wiki.json')))
def img(t):
    w = W.get(t) or {}
    if not w.get('thumb'): return None
    return {'src': w['thumb'], 'by': w.get('artist') or 'Wikimedia Commons', 'lic': w.get('license') or '', 'page': w.get('page') or w.get('url')}
out = []
for p in P:
    q = dict(p); t = q.pop('wiki', None)
    q['img'] = img(t) if t else None
    q['wiki'] = (W.get(t) or {}).get('url') if t else None
    q['maps'] = 'https://www.google.com/maps/search/?api=1&query=' + urllib.parse.quote(q['name'] + ', ' + q['addr'])
    out.append({k: v for k, v in q.items() if v not in (None, '', [])})
home = {'name': 'High Springs, FL', 'lat': 29.8269, 'lng': -82.5968, 'hero': img('High Springs Historic District'), 'places': out}
json.dump(home, open(os.path.join(H, '..', 'site', 'assets', 'data', 'buddy-home.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'places;', sum(1 for x in out if x.get('img')), 'with photos')
