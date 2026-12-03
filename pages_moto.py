"""Motorcycle Adventures: the rider's road atlas (rides.html, ride-<id>.html, ride.html).
Kept in its own file so other builders' pages.py edits don't collide. Data: site/assets/data/rides.json (moto/build_data.py)."""
import json, os, html
REG = {'pnw': 'Pacific Northwest', 'california': 'California', 'rockies': 'Rockies & Black Hills', 'southwest': 'Desert Southwest',
       'appalachians': 'Appalachians', 'northeast': 'New England & Northeast', 'heartland': 'Heartland & Deep South', 'florida': 'Florida (home roads)', 'alaska': 'Alaska'}
MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
TW = ['', 'Easy sweepers', 'Gentle curves', 'Curvy', 'Very twisty', 'Switchback heaven']
e = lambda s: html.escape(str(s if s is not None else ''), quote=True)

def months_txt(m):
    if len(m) == 12: return 'All year'
    m = sorted(m); runs = []; s = p = m[0]
    for x in m[1:]:
        if x == p + 1: p = x; continue
        runs.append((s, p)); s = p = x
    runs.append((s, p))
    return ', '.join(MON[a-1] if a == b else f'{MON[a-1]}–{MON[b-1]}' for a, b in runs)

def tw_meter(n):
    return '<span class="twm" role="img" aria-label="Twistiness %d of 5: %s">%s</span>' % (n, TW[n], ''.join(f'<i class="{"on" if k < n else ""}"></i>' for k in range(5)))

def load(g):
    fn = os.path.join(g['SITE'], 'assets', 'data', 'rides.json')
    return json.load(open(fn))['rides']

def moto_pages(g):
    R = load(g); B = g['BASE']; T = 'Dale Campion'
    nst = len({s for r in R for s in r['states']})
    regions = [(k, v, sum(1 for r in R if r['region'] == k)) for k, v in REG.items()]
    def card(r):
        ph = r['ph'][0] if r['ph'] else None
        img = f'<img src="{e(ph["t"])}" alt="{e(ph["cap"])}" loading="lazy" width="330" height="220">' if ph else '<span class="noimg" aria-hidden="true"></span>'
        return f'''<li class="rc"><a href="ride-{r['id']}.html">{img}<span class="rc-b"><b>{e(r['name'])}</b><span class="mono">{e(r['sub'])}</span><span class="rc-s">{'≈' if r['est'] else ''}{r['mi']:g} mi · {e(", ".join(r['states']))} · {e(months_txt(r['months']))}</span></span></a></li>'''
    static_list = '<ol class="rc-list static">' + ''.join(card(r) for r in R) + '</ol>'
    ld = {'@context': 'https://schema.org', '@type': 'ItemList', 'name': 'Best motorcycle roads in the United States', 'numberOfItems': len(R),
          'itemListElement': [{'@type': 'ListItem', 'position': i+1, 'url': B + f'ride-{r["id"]}.html', 'name': r['name']} for i, r in enumerate(R)]}
    regopts = ''.join(f'<option value="{k}">{e(v)} ({n})</option>' for k, v, n in regions)
    scen = [('mountain','Mountains'),('alpine','Alpine passes'),('coast','Coast'),('forest','Forest'),('canyon','Canyons'),('desert','Desert'),('water','Rivers &amp; lakes'),('volcano','Volcanoes')]
    chips = ''.join(f'<label class="chip"><input type="checkbox" name="scen" value="{k}"><span>{v}</span></label>' for k, v in scen)
    from pages_moto_body import atlas_body
    body = atlas_body(g, R, regions, regopts, chips, static_list, nst)
    out = [dict(fn='rides.html', title=f'Motorcycle rides: {len(R)} of the best motorcycle roads in the U.S., mapped · {T}',
                desc=f"A rider's road atlas of {len(R)} of the best motorcycle roads in America, heavy on the Pacific Northwest and the mountains: routes on a map, miles, twistiness, seasons and closures, nearby national parks, photos, and a ride finder.",
                body=body, active='rides', js=['vendor:leaflet.js', 'vendor:supabase.js', 'views', 'moto', 'moto-log', 'rides'],
                extra='<link rel="stylesheet" href="assets/vendor/leaflet.css"><link rel="stylesheet" href="assets/css/moto.css?v=' + g['V'] + '"><script type="application/ld+json">' + json.dumps(ld) + '</script>', bodycls='moto')]
    from pages_moto_body import ride_body
    for r in R:
        b, ld2 = ride_body(g, r, REG, months_txt, tw_meter, TW)
        og = r['ph'][0]['l'] if r['ph'] else None
        out.append(dict(fn=f'ride-{r["id"]}.html', title=f'{r["name"]} motorcycle ride ({", ".join(r["states"])}): route map, miles, season · {T}',
                        desc=(f'{r["name"]} ({r["sub"]}): {"about " if r["est"] else ""}{r["mi"]:g} miles from {r["frm"]} to {r["to"]}. ' + r['desc'])[:300],
                        body=b, active='rides', js=['vendor:leaflet.js', 'vendor:supabase.js', 'views', 'moto', 'moto-log', 'ride'],
                        extra='<link rel="stylesheet" href="assets/vendor/leaflet.css"><link rel="stylesheet" href="assets/css/moto.css?v=' + g['V'] + '"><script type="application/ld+json">' + json.dumps(ld2) + '</script>', bodycls='moto ride-pg', og=og))
    out.append(dict(fn='ride.html', title=f'My ride · {T}', desc="One of Dale Campion's own motorcycle rides, with its route on the map.",
                    body='<div class="wrap rd-load" data-ride-root><p class="mono">Loading the ride…</p></div>', active='rides', js=['vendor:leaflet.js', 'vendor:supabase.js', 'views', 'moto', 'moto-log', 'ride'],
                    extra='<link rel="stylesheet" href="assets/vendor/leaflet.css"><link rel="stylesheet" href="assets/css/moto.css?v=' + g['V'] + '">', robots='noindex,follow', bodycls='moto ride-pg'))
    return out
