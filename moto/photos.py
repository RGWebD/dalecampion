import json, urllib.request, urllib.parse, sys, time, re, os
from rides_src import RIDES
UA = {'User-Agent': 'RGWebD-dalecampion/1.0 (rgwebd@gmail.com)'}
OK = re.compile(r'^(CC BY(-SA)? [0-9.]+|CC0|Public domain|PD.*|CC BY [0-9.]+ .*|CC BY-SA [0-9.]+ .*)$', re.I)
def api(params):
    params.update(format='json', action='query')
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(params)
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
def strip(h): return re.sub(r'<[^>]+>', '', h or '').strip()
out = json.load(open('research/commons.json')) if os.path.exists('research/commons.json') else {}
only = sys.argv[1:]
for r in RIDES:
    if r['id'] in out and r['id'] not in only: continue
    if only and r['id'] not in only: continue
    res = []
    for term in [r['q'], r['name']]:
        d = api(dict(generator='search', gsrsearch=term + ' filetype:bitmap', gsrnamespace=6, gsrlimit=20, prop='imageinfo', iiprop='url|size|extmetadata', iiurlwidth=1280))
        for p in sorted((d.get('query', {}).get('pages', {}) or {}).values(), key=lambda p: p.get('index', 99)):
            ii = p['imageinfo'][0]; m = ii.get('extmetadata', {})
            g = lambda k: (m.get(k, {}) or {}).get('value', '')
            lic = g('LicenseShortName')
            if not OK.match(lic.strip()) or ii['width'] < 1000 or ii['width'] < ii['height'] * 0.9: continue
            if any(x['title'] == p['title'] for x in res): continue
            res.append(dict(title=p['title'], w=ii['width'], h=ii['height'], thumb=ii.get('thumburl'), page=ii['descriptionurl'], lic=lic, licurl=g('LicenseUrl'), artist=strip(g('Artist'))[:80], desc=strip(g('ImageDescription'))[:160]))
        if len(res) >= 8: break
        time.sleep(0.5)
    out[r['id']] = res[:10]
    print(r['id'], len(res), flush=True)
    json.dump(out, open('research/commons.json', 'w'), indent=1)
