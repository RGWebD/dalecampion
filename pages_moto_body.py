"""HTML bodies for the road atlas pages (see pages_moto.py)."""
import html, json
e = lambda s: html.escape(str(s if s is not None else ''), quote=True)
MON = ['January','February','March','April','May','June','July','August','September','October','November','December']
SH = '<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M4 4h32c0 8 4 10 4 18 0 12-12 18-20 20C12 40 0 34 0 22 0 14 4 12 4 4z" fill="currentColor"/></svg>'

def atlas_body(g, R, regions, regopts, chips, static_list, nst):
    hero_ph = next((r['ph'][2] for r in R if r['id'] == 'tail-of-the-dragon' and len(r['ph']) > 2), R[0]['ph'][0])
    regbtns = ''.join(f'<button type="button" class="rg" data-region="{k}" aria-pressed="false"><b>{e(v)}</b><span class="mono">{n} rides</span></button>' for k, v, n in regions if n)
    mopts = ''.join(f'<option value="{i+1}">{m}</option>' for i, m in enumerate(MON))
    states = sorted({s for r in R for s in r['states']})
    sopts = ''.join(f'<option value="{s}">{s}</option>' for s in states)
    return f'''<section class="mh"><div class="topo-bg" aria-hidden="true"></div><div class="wrap mh-in">
<div class="mh-copy">
<p class="kicker mono">Road atlas · Motorcycle adventures</p>
<h1><span class="sr">Motorcycle rides: {len(R)} of the best motorcycle roads in the U.S., mapped, with a ride finder and Dale's rider log</span><span class="mh-h1" aria-hidden="true"><span>Kickstand</span><em>up.</em></span></h1>
<p class="lede">{len(R)} of the best motorcycle roads in America, from Washington Pass to the Tail of the Dragon and the back roads around High Springs. Every route is traced on the map with its miles, curves, season and the national parks along the way.</p>
<div class="ctas"><a class="btn sign" href="#suggest">Suggest a ride <span aria-hidden="true">▸</span></a><a class="btn ghost" href="#atlas">Open the atlas</a><button type="button" class="btn ghost" data-surprise>Surprise me</button></div>
</div>
<div class="atlas-cover">
<div class="ac-book" aria-hidden="true"><div class="ac-top"><span class="mono">Rider's</span><b>Road Atlas</b><span class="mono">United States · {len(R)} roads · {nst} states</span></div>
<div class="ac-win"><img src="{e(hero_ph['m'])}" alt="" width="960" height="640"><span class="ac-shields"><i>US<b>212</b></i><i>WA<b>20</b></i><i>US<b>129</b></i></span></div>
<div class="ac-foot mono"><span>Field edition</span><span>Est. on the trail</span></div></div>
<div class="odo-card" aria-live="polite"><p class="mono">Odometer · miles logged</p><div class="odo-n odo-num" data-odo>0</div><div class="odo-row"><span><b data-ridden>0</b> roads ridden</span><span><b data-patches>0</b> patches</span><span><b data-wish>0</b> on the wishlist</span></div></div>
</div></div>
<div class="wrap rg-strip" role="group" aria-label="Jump to a region">{regbtns}</div>
</section>

<section class="sec suggest" id="suggest"><div class="wrap">
<div class="sec-h"><p class="kicker mono">Ask the road captain</p><h2>Suggest a ride</h2><p class="sub">Tell it where you'll be: a town, a park, an address, or tap a spot on the map. It ranks every road in the atlas, plus your own rides, by how close it is and how well it fits what you're after.</p></div>
<form class="sg-form" data-sg role="search" aria-label="Find rides near a place">
<div class="sg-where"><label for="sg-q" class="mono">Where will you be?</label>
<div class="sg-row"><input id="sg-q" name="q" type="search" autocomplete="off" placeholder="Town, park or address, e.g. Asheville NC or Glacier National Park" enterkeyhint="search"><button class="btn sign" type="submit">Find rides <span aria-hidden="true">▸</span></button></div>
<div class="sg-btns"><button type="button" class="btn ghost sm" data-sg-loc>⌖ Use where I am</button><button type="button" class="btn ghost sm" data-sg-pick>✚ Pick on the map</button><button type="button" class="btn ghost sm" data-sg-home>⌂ High Springs (home)</button><label class="sg-park"><span class="sr">Near a national park</span><select data-sg-park><option value="">Near a national park…</option></select></label></div>
<p class="sg-at mono" data-sg-at aria-live="polite"></p></div>
<div class="sg-prefs">
<label><span class="mono">How far will you go to the start?</span><select name="radius"><option value="60">Within 60 mi</option><option value="150" selected>Within 150 mi</option><option value="300">Within 300 mi</option><option value="600">Within 600 mi</option></select></label>
<label><span class="mono">Ride length</span><select name="len"><option value="">Any length</option><option value="s">Short, under 50 mi</option><option value="m">Half day, 50–150 mi</option><option value="l">All day, 150+ mi</option></select></label>
<label><span class="mono">Curves</span><select name="tw"><option value="">Any</option><option value="1">Relaxed cruising</option><option value="3">Curvy</option><option value="4">Very twisty</option></select></label>
<label><span class="mono">When</span><select name="month" data-month>{mopts}</select></label>
<fieldset class="chips"><legend class="mono">Scenery (pick any)</legend>{chips}</fieldset>
</div>
</form>
<div class="sg-out" data-sg-out hidden><div class="sg-map map" id="sgmap" role="region" aria-label="Map of suggested rides"></div><ol class="sg-list" data-sg-list></ol></div>
<p class="mono small sg-credit">Place search by <a href="https://nominatim.org/">Nominatim</a>, © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.</p>
</div></section>

<section class="sec atlas" id="atlas"><div class="wrap">
<div class="sec-h row"><div><p class="kicker mono">Fold-out map</p><h2>The road atlas</h2><p class="sub">Every road drawn on the map. Line color shows how twisty it is. Dale's own rides are dashed orange.</p></div>
<div class="at-tools"><button type="button" class="btn ghost sm" data-near>⌖ Rides near me</button><button type="button" class="btn ghost sm" data-surprise>🎲 Surprise me</button></div></div>
<form class="filters" data-filters role="search" aria-label="Filter the rides" onsubmit="return false">
<label class="srch"><span class="sr">Search rides</span><input type="search" name="q" placeholder="Search a road, town or highway…" autocomplete="off"></label>
<label><span class="sr">Region</span><select name="region"><option value="">All regions</option>{regopts}</select></label>
<label><span class="sr">State</span><select name="state"><option value="">All states</option>{sopts}</select></label>
<label><span class="sr">Length</span><select name="len"><option value="">Any length</option><option value="s">Under 50 mi</option><option value="m">50–150 mi</option><option value="l">150+ mi</option></select></label>
<label><span class="sr">Twistiness</span><select name="tw"><option value="">Any curves</option><option value="1">Relaxed (1–2)</option><option value="3">Curvy (3+)</option><option value="4">Very twisty (4+)</option></select></label>
<label><span class="sr">Season</span><select name="open"><option value="">Any season</option><option value="now">Open this month</option>{mopts.replace('<option value="', '<option value="m')}</select></label>
<label><span class="sr">Near a national park</span><select name="park"><option value="">Near any park</option></select></label>
<label><span class="sr">My log</span><select name="log"><option value="">All rides</option><option value="ridden">Ridden</option><option value="wish">Wishlist</option><option value="not">Not ridden yet</option></select></label>
</form>
<div class="at-grid"><div class="at-mapwrap"><div class="map at-map" id="atmap" role="region" aria-label="Map of every ride"></div>
<div class="legend mono" aria-hidden="true"><span><i style="--c:#9cc3cf"></i>Easy sweepers</span><span><i style="--c:#8ea889"></i>Gentle</span><span><i style="--c:#d9a443"></i>Curvy</span><span><i style="--c:#e8793a"></i>Very twisty</span><span><i style="--c:#ff4f3a"></i>Switchbacks</span><span><i class="dash"></i>Dale's rides</span></div></div>
<div class="at-side"><p class="mono at-count" data-count aria-live="polite">{len(R)} rides</p><div class="rc-wrap" data-list>{static_list}</div></div></div>
</div></section>

<section class="sec patches" id="patches"><div class="wrap">
<div class="sec-h row"><div><p class="kicker mono">Sewn on the vest</p><h2>Patch wall</h2><p class="sub">One patch for every road in the atlas. Ride it and log it, and the patch gets stitched in color.</p></div><p class="mono pw-count" data-pw-count></p></div>
<div class="pw" data-pw></div>
</div></section>

<section class="sec rlog" id="log"><div class="wrap">
<div class="sec-h row"><div><p class="kicker mono">Saddlebag notebook</p><h2>Rider log</h2><p class="sub" data-log-sub>Rides Dale has logged and the ones on his wishlist.</p></div>
<div class="lg-acts" data-admin-only hidden><button type="button" class="btn sign sm" data-new-ride>✚ Map my own ride</button><button type="button" class="btn ghost sm" data-gpx>⇪ Import a GPX file</button><input type="file" accept=".gpx,application/gpx+xml" data-gpx-file hidden></div></div>
<div class="lg-tabs" role="tablist" aria-label="Rider log"><button role="tab" aria-selected="true" data-lt="ridden">Ridden</button><button role="tab" aria-selected="false" data-lt="wish">Wishlist</button><button role="tab" aria-selected="false" data-lt="mine">My rides</button></div>
<div class="lg-body" data-log><p class="mono">Loading the log…</p></div>
<p class="mono small lg-signin" data-signin hidden>Dale: sign in at the <a href="dashboard.html">Ranger station</a> to log rides, keep a wishlist and map your own.</p>
</div></section>

<section class="sec builder" id="builder" hidden><div class="wrap">
<div class="sec-h"><p class="kicker mono">Draw your own line</p><h2 data-b-title>Map my own ride</h2><p class="sub">Tap the map to drop waypoints in order. They snap to real roads, and the miles add up on their own. Drag a pin to move it; tap a pin to remove it.</p></div>
<div class="b-grid"><div class="b-mapwrap"><div class="map b-map" id="bmap" role="region" aria-label="Ride drawing map: tap to add waypoints"></div>
<div class="b-bar"><label class="tgl"><input type="checkbox" data-snap checked><span>Snap to roads</span></label><button type="button" class="btn ghost sm" data-undo>↶ Undo</button><button type="button" class="btn ghost sm" data-clearpts>Clear</button><button type="button" class="btn ghost sm" data-b-loop>Close the loop</button><span class="mono b-mi" data-b-mi aria-live="polite">0 mi</span></div>
<p class="mono small">Road snapping by the <a href="https://project-osrm.org/">OSRM</a> demo server on OpenStreetMap data. If it's busy, the line falls back to straight segments.</p></div>
<form class="b-form" data-b-form>
<label><span class="mono">Ride name</span><input name="name" required maxlength="120" placeholder="e.g. Santa Fe River loop"></label>
<div class="two"><label><span class="mono">Date ridden</span><input type="date" name="ridden_on"></label><label><span class="mono">Bike</span><input name="bike" maxlength="120" placeholder="e.g. Road King" list="bikes"></label></div>
<fieldset class="stars"><legend class="mono">Rating</legend>{''.join(f'<label><input type="radio" name="rating" value="{i}"><span aria-hidden="true">★</span><span class="sr">{i} stars</span></label>' for i in range(1,6))}</fieldset>
<label><span class="mono">Notes</span><textarea name="notes" rows="4" maxlength="5000" placeholder="Road conditions, where you ate, who rode along…"></textarea></label>
<div class="phpick" data-b-photos></div>
<label class="tgl"><input type="checkbox" name="public"><span>Show this ride on the public site</span></label>
<div class="b-acts"><button class="btn sign" type="submit">Save the ride</button><button type="button" class="btn ghost" data-b-cancel>Cancel</button><button type="button" class="btn ghost danger" data-b-del hidden>Delete</button></div>
</form></div></div></section>

<section class="sec why" id="why"><div class="wrap">
<div class="sec-h"><p class="kicker mono">Field research</p><h2>What makes a great motorcycle road</h2><p class="sub">Riders have been asked. Here is what they said, and how this atlas measures it.</p></div>
<div class="why-grid">
<article><b class="big">4.57<small>/5</small></b><h3>A scenic route</h3><p>The top route choice for touring riders in Montana, ahead of designated byways (4.47), curvy roads (4.23) and avoiding road work (4.05).</p><a class="mono" href="https://scholarworks.umt.edu/itrr_pubs/384">University of Montana ITRR, 2019</a></article>
<article><b class="big">4+<small>/5</small></b><h3>Clean pavement, light traffic</h3><p>Pavement quality, no debris on the road, little traffic and courteous drivers all averaged above 4 out of 5 in importance.</p><a class="mono" href="https://scholarworks.umt.edu/itrr_pubs/384">University of Montana ITRR, 2019</a></article>
<article><b class="big">4.62<small>/5</small></b><h3>Scenery first, then curves</h3><p>Riders surveyed in western North Carolina rated scenery 4.62, getting away from traffic 4.35 and curvy roads 4.18. Most had already ridden the Blue Ridge Parkway (95.8%) and the Tail of the Dragon (87.9%).</p><a class="mono" href="https://scholarworks.gvsu.edu/cgi/viewcontent.cgi?article=1045&amp;context=jti">Journal of Tourism Insights</a></article>
<article><b class="big">#2</b><h3>Closures and road work</h3><p>After route maps with points of interest, the information riders most wanted was road closures, construction and wildfires. Every ride here lists its season and known closures.</p><a class="mono" href="https://scholarworks.umt.edu/itrr_pubs/384">University of Montana ITRR, 2019</a></article>
</div>
<div class="how"><h3>How the atlas measures a road</h3><ul>
<li><b>Route lines</b> are traced on real roads from OpenStreetMap, routed with OSRM or drawn from the mapped road itself.</li>
<li><b>Miles</b> are the published length from the cited source. When a source gives none, the miles are measured from the mapped line and marked "about."</li>
<li><b>Twistiness</b> (1 to 5) is the total degrees of turning per mile along the line: Easy sweepers under 110°, Switchback heaven over 550°. The Tail of the Dragon measures about 960° per mile.</li>
<li><b>Ride time</b> is an estimate from routing speeds, without stops. <b>Elevation</b> comes from Open-Meteo's terrain data, sampled along the route.</li>
<li><b>Seasons</b> are the months a road is usually open. High passes open and close with the snow, so check the official link before you go.</li></ul></div>
</div></section>

<section class="sec srcs" id="sources"><div class="wrap"><details><summary class="mono">Sources and credits</summary>
<p>Ride lists and lengths: <a href="https://ridermagazine.com/50-best-motorcycle-roads-in-america/">Rider Magazine</a>, <a href="https://powersports.honda.com/articles/great-rides/north-americas-10-best-motorcycling-roads">Honda Powersports</a>, <a href="https://www.motorcycleroads.com/">MotorcycleRoads.com</a>, <a href="https://visitidaho.org/travel-tips/the-call-of-the-open-road/">Visit Idaho</a>, <a href="https://floridascenichighways.com/">Florida Scenic Highways</a>, state DOTs, the National Park Service and Wikipedia. Each ride page lists its own sources.</p>
<p>Seasons and closures: WSDOT, ODOT, NPS road status pages and the official links on each ride page. Photos: Wikimedia Commons, credited on each ride page with their licenses. Maps: © OpenStreetMap contributors, OpenTopoMap. Routing: OSRM. Elevation: Open-Meteo. Place search: Nominatim.</p></details></div></section>
<datalist id="bikes"></datalist>'''

def ride_body(g, r, REG, months_txt, tw_meter, TW):
    B = g['BASE']; mi = f"{'about ' if r['est'] else ''}{r['mi']:g}"
    def hrs(h):
        h = max(h, .25); H = int(h); M = int(round((h - H) * 60 / 15) * 15)
        if M == 60: H += 1; M = 0
        return (f'{H} hr ' if H else '') + (f'{M} min' if M else '') if H or M else 'under 15 min'
    phs = r['ph']
    gal = ''.join(f'''<figure class="rg-ph{' main' if i == 0 else ''}"><button type="button" data-ph="{i}" aria-label="Open photo: {e(p['cap'])}"><img src="{e(p['m'] if i == 0 else p['t'])}" alt="{e(p['cap'])}" {'' if i == 0 else 'loading="lazy"'} width="{960 if i == 0 else 330}" height="{640 if i == 0 else 220}"></button><figcaption class="mono"><a href="{e(p['pg'])}">{e(p['by'])}</a> · {('<a href="' + e(p['lu']) + '">' + e(p['lic']) + '</a>') if p['lu'] else e(p['lic'])}</figcaption></figure>''' for i, p in enumerate(phs)) or '<div class="rg-ph main noimg" aria-hidden="true"><span data-sketch></span></div>'
    near = ''.join(f'''<li><a href="park.html?p={e(n['c'])}"><b>{e(n['n'])}</b><span class="mono">{'On the route' if n['d'] < 3 else str(n['d']) + ' mi from the route'}</span></a><a class="btn ghost sm" href="trips.html?add={e(n['c'])}">✚ Add to a trip</a></li>''' for n in r['near'])
    hl = ''.join(f'<li>{e(h)}</li>' for h in r['hl'])
    notes = ''.join(f'<div class="rn {k}"><b class="mono">{t}</b><p>{e(r[k])}</p></div>' for k, t in (('fuel', 'Fuel'), ('stop', 'Stops'), ('warn', 'Heads up')) if r.get(k))
    links = ''.join(f'<li><a href="{e(u)}">{e(t)}</a></li>' for t, u in r['links'])
    srcs = ''.join(f'<li><a href="{e(u)}">{e(t)}</a></li>' for t, u in r['src'])
    cal = ''.join(f'<span class="m{" on" if i+1 in r["months"] else ""}{" best" if i+1 in r["best"] else ""}" title="{MON[i]}">{MON[i][0]}</span>' for i in range(12))
    ld = {'@context': 'https://schema.org', '@type': 'TouristTrip', 'name': r['name'] + ' motorcycle ride', 'description': r['desc'], 'touristType': 'Motorcyclists',
          'url': B + f'ride-{r["id"]}.html', 'image': [p['l'] for p in phs][:3],
          'itinerary': {'@type': 'ItemList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'item': {'@type': 'Place', 'name': r['frm']}}, {'@type': 'ListItem', 'position': 2, 'item': {'@type': 'Place', 'name': r['to']}}]}}
    body = f'''<article class="rd" data-ride="{e(r['id'])}">
<section class="rd-hero"><div class="topo-bg" aria-hidden="true"></div><div class="wrap">
<nav class="crumbs mono" aria-label="Breadcrumb"><a href="rides.html">Road atlas</a> <span aria-hidden="true">›</span> <a href="rides.html?region={e(r['region'])}#atlas">{e(REG.get(r['region'], r['region']))}</a></nav>
<div class="rd-head"><div><p class="kicker mono">{e(r['sub'])}</p><h1>{e(r['name'])}<span class="sr">: motorcycle ride in {e(', '.join(r['states']))}</span></h1>
<p class="lede">{e(r['frm'])} <span aria-hidden="true">→</span><span class="sr">to</span> {e(r['to'])}</p></div>
<div class="rd-patch" data-patch aria-hidden="true"></div></div>
<dl class="gauges">
<div><dt class="mono">Miles</dt><dd>{mi}</dd></div>
<div><dt class="mono">Ride time</dt><dd>about {hrs(r['hrs'])}</dd></div>
<div><dt class="mono">Twistiness</dt><dd>{tw_meter(r['tw'])}<small>{TW[r['tw']]} · {r['deg']}°/mi</small></dd></div>
<div><dt class="mono">Elevation</dt><dd>{r['lo']:,}–{r['hi']:,} ft<small>about {r['gain']:,} ft of climbing</small></dd></div>
<div><dt class="mono">Difficulty</dt><dd>{e(r['diff'])}<small>{e(r['road'])}</small></dd></div>
</dl>
<div class="ctas"><a class="btn sign" href="{e(r['gm'])}" target="_blank" rel="noopener">Open in Google Maps <span aria-hidden="true">↗</span></a><button type="button" class="btn ghost" data-log-btn hidden>✚ Log this ride</button><button type="button" class="btn ghost" data-wish-btn hidden>☆ Add to wishlist</button><button type="button" class="btn ghost" data-share>Share</button></div>
<p class="rd-status mono" data-status></p>
</div></section>
<section class="sec rd-gal"><div class="wrap"><h2 class="sr">Photos</h2><div class="rgal">{gal}</div></div></section>
<section class="sec rd-main"><div class="wrap rd-grid">
<div class="rd-col">
<h2>The ride</h2><p class="rd-desc">{e(r['desc'])}</p>
<h3>Highlights</h3><ul class="hl">{hl}</ul>
<h3>Season and closures</h3><div class="cal" role="img" aria-label="Usually open: {e(months_txt(r['months']))}. Best: {e(months_txt(r['best']))}">{cal}</div>
<p class="mono small cal-key"><i class="k on"></i> Usually open <i class="k best"></i> Best riding</p>
<p>{e(r['season'])}</p>
{notes}
</div>
<div class="rd-col">
<h2>Route map</h2><div class="map rd-map" id="rdmap" role="region" aria-label="Map of the {e(r['name'])} route"></div>
<h3>Elevation</h3><div class="elev" data-elev role="img" aria-label="Elevation profile from {r['lo']:,} to {r['hi']:,} feet"></div>
</div></div></section>
<section class="sec rd-parks"><div class="wrap"><div class="sec-h"><p class="kicker mono">Park passport</p><h2>National parks near this ride</h2></div>
{('<ul class="np">' + near + '</ul>') if near else '<p class="sub">No national park within 50 miles of this route.</p>'}
</div></section>
<section class="sec rd-pair"><div class="wrap"><div class="sec-h"><p class="kicker mono">Make a weekend of it</p><h2>Rides nearby</h2><p class="sub">The closest roads in the atlas, for a two- or three-day loop.</p></div><ol class="rc-list" data-pair></ol></div></section>
<section class="sec rd-log" data-rlog hidden><div class="wrap"><div class="sec-h"><p class="kicker mono">Saddlebag notebook</p><h2>Dale's log for this ride</h2></div><div data-rlog-list></div></div></section>
<section class="sec rd-src"><div class="wrap two-col"><div><h2 class="h3">Official links</h2><ul class="lk">{links}</ul></div><div><h2 class="h3">Sources</h2><ul class="lk">{srcs}</ul></div></div></section>
</article>
<script type="application/json" id="ride-data">{json.dumps(r).replace('</', '<\\/')}</script>'''
    return body, ld
