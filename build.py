#!/usr/bin/env python3
"""Generator for dalecampion.com: stamps the shared chrome into each page in site/."""
import os, json, html
ROOT = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(ROOT, 'site')
BASE = 'https://rgwebd.github.io/dalecampion/'
V = '20261203s3'
NAME = 'Dale Campion'
DESC = "Dale Campion's photo journal: national parks, mountains and road trips across the Pacific Northwest and beyond, with a map of every park he has visited."

EMBLEM = '''<svg class="emb" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="32" cy="32" r="25.5" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2.6"/><path d="M9 43 L23 24 L29 32 L36 20 L55 43 Z" fill="currentColor" opacity=".92"/><path d="M33.5 24.5 L36 20 L39.2 24.6 L36.6 23.4 Z" fill="var(--snow,#f3ead7)"/><path d="M45 47 l4-7 h-2.4 l3.4-6 h-2l3-6 3 6h-2l3.4 6H53l4 7z" fill="currentColor" transform="translate(-4 -2)"/><path d="M12 47 H52" stroke="currentColor" stroke-width="2"/></svg>'''

ICONS = {
 'grid': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" fill="currentColor"/></svg>',
 'show': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z" fill="currentColor"/><path d="M4 20l16-3M4 17l16 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 'map': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 3v16M15 5v16" stroke="currentColor" stroke-width="2"/></svg>',
 'time': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2"/><circle cx="12" cy="6" r="3" fill="currentColor"/><circle cx="12" cy="18" r="3" fill="currentColor"/><path d="M15 6h6M3 18h6" stroke="currentColor" stroke-width="2"/></svg>',
 'story': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-5a3 3 0 0 0-1 .2V20a2 2 0 0 1 2-2h4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
 'stamp': '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="1.6 1.6"/><path d="M8 14l2.5-4 1.5 2 1.5-3 2.5 5z" fill="currentColor"/></svg>',
 'share': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 'lock': '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
}

NAV = [('index.html','Home','home'),('__sections__','Sections','sections'),('photos.html','Photos','photos'),('albums.html','Albums','albums'),('parks.html','Parks','parks'),('trips.html','Trips','trips'),('buddy.html','Travel Buddy','buddy'),('rides.html','Rides','rides')]

def head(title, desc, path, og=None, extra='', robots='index,follow'):
    url = BASE + ('' if path == 'index.html' else path)
    og = og or BASE + 'assets/img/og.jpg'
    t = html.escape(title); d = html.escape(desc)
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{t}</title><meta name="description" content="{d}"><link rel="canonical" href="{url}"><meta name="robots" content="{robots}">
<meta property="og:type" content="website"><meta property="og:site_name" content="{NAME}"><meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:url" content="{url}"><meta property="og:image" content="{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="{t}"><meta name="twitter:description" content="{d}"><meta name="twitter:image" content="{og}">
<meta name="theme-color" content="#0d1714"><link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml"><link rel="icon" href="assets/img/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png"><link rel="manifest" href="site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="preconnect" href="https://ovtjiogivgwplblhqcbu.supabase.co" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Fraunces:ital,opsz,wght,SOFT@0,9..144,300..900,0..100;1,9..144,300..900,0..100&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="assets/css/site.css?v={V}"><link rel="stylesheet" href="assets/css/sections.css?v={V}">{extra}
<script>document.documentElement.classList.add('js')</script>
</head>'''

def header(active):
    def link(h, n, k):
        if h == '__sections__':
            cur = ' aria-current="page"' if active in ('sections', 'journal') else ''
            return (f'<div class="navdrop" data-navdrop><button type="button" class="navdrop-b" aria-expanded="false" aria-haspopup="true"{cur}>Sections <span aria-hidden="true">▾</span></button>'
                    '<div class="navdrop-m" hidden><p class="mono">The journal in three parts</p><a href="section.html?s=national-park-trips" data-sec="national-park-trips"><i class="si si-passport" aria-hidden="true"></i><span><b>National Park Trips</b><small>Park passport</small></span></a>'
                    '<a href="section.html?s=family" data-sec="family"><i class="si si-scrapbook" aria-hidden="true"></i><span><b>Family</b><small>Scrapbook &amp; slide night</small></span></a>'
                    '<a href="section.html?s=europe-overseas" data-sec="europe-overseas"><i class="si si-overseas" aria-hidden="true"></i><span><b>Europe &amp; Overseas</b><small>World map &amp; boarding passes</small></span></a>'
                    '<a class="navdrop-j" href="journal.html"><i class="si si-journal" aria-hidden="true"></i><span><b>Journal</b><small>All blog posts</small></span></a></div></div>')
        return f'<a href="{h}"{" aria-current=\"page\"" if k==active else ""}>{n}</a>'
    links = ''.join(link(h, n, k) for h,n,k in NAV)
    return f'''<a class="skip" href="#main">Skip to content</a>
<div class="trailbar" aria-hidden="true"><i></i><b></b></div>
<header class="hdr"><div class="hdr-in">
<a class="brand" href="index.html" aria-label="Dale Campion, home">{EMBLEM}<span><b>Dale Campion</b><small>Field Journal · Est. on the trail</small></span></a>
<nav class="nav" aria-label="Main">{links}</nav>
<a class="ranger" href="dashboard.html" title="Dale's dashboard">{ICONS['lock']}<span>Ranger station</span></a>
<button class="menu-btn" aria-expanded="false" aria-controls="mnav"><span class="sr">Menu</span><i></i><i></i><i></i></button>
</div>
<nav id="mnav" class="mnav" aria-label="Mobile" hidden>{links}<a href="dashboard.html">Ranger station (Dale's dashboard)</a></nav>
</header>'''

def footer():
    return f'''<footer class="foot"><div class="topo-bg" aria-hidden="true"></div><div class="wrap foot-in">
<div class="foot-brand">{EMBLEM}<div><b>Dale Campion</b><p>Photos from national parks, mountains and the long roads between them. No feeds, no ads, no noise. Just the trail.</p></div></div>
<nav class="foot-nav" aria-label="Footer"><a href="index.html">Home</a><a href="photos.html">All photos</a><a href="albums.html">Albums &amp; trips</a><a href="section.html?s=national-park-trips">National Park Trips</a><a href="section.html?s=family">Family</a><a href="section.html?s=europe-overseas">Europe &amp; Overseas</a><a href="journal.html">Journal</a><a href="parks.html">Parks roadmap</a><a href="trips.html">Trip planner</a><a href="buddy.html">Travel Buddy</a><a href="rides.html">Motorcycle rides</a><a href="dashboard.html">Ranger station</a></nav>
<div class="foot-note"><p class="mono">Leave no trace · Take only pictures</p><p class="egg-hint">Sasquatch has been spotted on this site. Type his other name to see him.</p><p class="mono small">Sample albums use photos from Wikimedia Commons, credited on each photo. Map data © OpenStreetMap contributors, OpenTopoMap. Park locations: National Park Service. Travel Buddy places: OpenStreetMap, Wikipedia, Wikivoyage; weather: Open-Meteo.</p><p class="mono small">Site by RGWebD</p></div>
</div></footer>'''

def scripts(*names):
    s = f'<script src="assets/config.js?v={V}"></script><script src="assets/js/core.js?v={V}"></script><script src="assets/js/media.js?v={V}"></script>'
    for n in names:
        if n.startswith('vendor:'): s += f'<script src="assets/vendor/{n[7:]}"></script>'
        else: s += f'<script src="assets/js/{n}.js?v={V}"></script>'
    return s

def page(fn, title, desc, body, active='', js=(), extra='', robots='index,follow', bodycls='', og=None):
    out = head(title, desc, fn, og=og, extra=extra, robots=robots) + f'<body class="{bodycls}">' + header(active) + f'<main id="main">{body}</main>' + footer() + scripts(*js) + '</body></html>'
    open(os.path.join(SITE, fn), 'w').write(out)

from pages import PAGES
for p in PAGES(globals()):
    page(**p)

# 404: absolute base so deep links work on github.io and the custom domain
p404 = os.path.join(SITE, '404.html'); t = open(p404).read()
t = t.replace('<head>', '<head><script>document.write(\'<base href="\'+(location.hostname.endsWith("github.io")?"/dalecampion/":"/")+\'">\')</script>', 1)
open(p404, 'w').write(t)
print('built', V)
