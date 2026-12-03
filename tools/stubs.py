#!/usr/bin/env python3
"""Writes share pages at site/a/<slug>/ for every public album, so links get a proper preview card
(title, description, cover image) on iMessage, Facebook, etc. Runs in the GitHub Action on a schedule."""
import json, os, re, sys, html, urllib.request
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(R, sys.argv[1] if len(sys.argv) > 1 else 'site')
cfg = open(os.path.join(SITE, 'assets/config.js')).read()
URL = re.search(r"url:\s*'([^']+)'", cfg).group(1); ANON = re.search(r"anon:\s*'([^']+)'", cfg).group(1); BASE = re.search(r"siteUrl:\s*'([^']+)'", cfg).group(1)
def get(p):
    return json.load(urllib.request.urlopen(urllib.request.Request(URL + '/rest/v1/' + p, headers={'apikey': ANON, 'Authorization': 'Bearer ' + ANON}), timeout=30))
def exists(u):
    try: return urllib.request.urlopen(urllib.request.Request(u, method='HEAD'), timeout=20).status == 200
    except Exception: return False
albums = get('albums?select=id,slug,title,subtitle,cover_photo_id,start_date,updated_at&visibility=eq.public')
os.makedirs(os.path.join(SITE, 'a'), exist_ok=True)
urls = []
for a in albums:
    og = f"{URL}/storage/v1/object/public/media/og/{a['id']}.jpg"
    og = og + '?v=' + re.sub(r'\D', '', a.get('updated_at') or '')[:14] if exists(og) else BASE + 'assets/img/og.jpg'
    t = html.escape(a['title'] + ' · Dale Campion'); d = html.escape(a.get('subtitle') or 'A trip album from Dale Campion\'s photo journal.')
    dest = f"../../album.html?a={a['slug']}"; can = BASE + 'a/' + a['slug'] + '/'
    page = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>{t}</title><meta name="description" content="{d}"><link rel="canonical" href="{BASE}album.html?a={a['slug']}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Dale Campion"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:url" content="{can}"><meta property="og:image" content="{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{t}"><meta name="twitter:description" content="{d}"><meta name="twitter:image" content="{og}">
<meta http-equiv="refresh" content="0; url={dest}"><script>location.replace({json.dumps(dest)}+location.search.replace(/^\\?/,'&')+location.hash)</script>
<style>body{{background:#0d1714;color:#f3ead7;font:18px Georgia,serif;display:grid;place-items:center;min-height:90vh}}a{{color:#d9a443}}</style></head><body><p>Heading to <a href="{dest}">{html.escape(a['title'])}</a>…</p></body></html>'''
    os.makedirs(os.path.join(SITE, 'a', a['slug']), exist_ok=True)
    open(os.path.join(SITE, 'a', a['slug'], 'index.html'), 'w').write(page)
    urls.append(BASE + 'album.html?a=' + a['slug'])
parks = get('parks?select=code')
sm = [BASE, BASE + 'photos.html', BASE + 'albums.html', BASE + 'parks.html', BASE + 'trips.html', BASE + 'buddy.html', BASE + 'rides.html'] + urls + [BASE + 'park.html?p=' + p['code'] for p in parks] + sorted(BASE + f for f in os.listdir(SITE) if f.startswith('ride-') and f.endswith('.html'))
open(os.path.join(SITE, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{html.escape(u)}</loc></url>' for u in sm) + '</urlset>\n')
print('stubs', len(albums), 'sitemap', len(sm))
