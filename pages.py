def PAGES(g):
    I = g['ICONS']; E = g['EMBLEM']
    def phead(kicker, title, sub, sign, extra=''):
        return f'''<section class="phero"><div class="topo-bg" aria-hidden="true"></div><div class="wrap phero-in">
<div class="post" aria-hidden="true"><div class="psign"><span class="mono">{sign[0]}</span><b>{sign[1]}</b><span class="arrow">➜</span></div><div class="psign alt"><span class="mono">{sign[2]}</span><b>{sign[3]}</b></div><i class="pole"></i></div>
<div class="phero-copy"><p class="kicker mono">{kicker}</p><h1>{title}</h1><p class="lede">{sub}</p>{extra}</div></div></section>'''
    def cta(word, title, sub, href, btn):
        return f'''<section class="cta-band"><div class="cta-word" aria-hidden="true">{word}</div><div class="wrap cta-in"><p class="kicker mono">Slide night</p><h2>{title}</h2><p>{sub}</p><a class="btn sign" href="{href}">{btn}</a></div></section>'''
    tabs_photos = ''.join(f'<button role="tab" class="vtab" data-view="{k}" aria-selected="false">{I[ic]}<span><b>{n}</b><small>{s}</small></span></button>' for k,n,s,ic in [
        ('grid','Field grid','Masonry','grid'),('show','Campfire show','Slideshow','show'),('map','Topo map','By GPS','map'),('timeline','Trail log','Timeline','time')])
    tabs_album = ''.join(f'<button role="tab" class="vtab" data-view="{k}" aria-selected="false">{I[ic]}<span><b>{n}</b><small>{s}</small></span></button>' for k,n,s,ic in [
        ('story','Field notes','Story','story'),('grid','Field grid','Masonry','grid'),('show','Campfire show','Slideshow','show'),('map','Topo map','By GPS','map'),('timeline','Trail log','Timeline','time')])

    index = f'''<div class="intro" hidden aria-hidden="true"><div class="intro-beam"></div><div class="intro-slide"><span class="mono">Slide No. 01</span><b>Dale Campion</b><i>Field Journal</i></div><span class="intro-skip mono">Click or press any key to skip</span></div>
<section class="hero"><div class="topo-bg" aria-hidden="true"></div><div class="wrap hero-in">
<div class="hero-copy">
<p class="kicker mono">Trailhead · 46.7867° N, 121.7353° W</p>
<h1><span class="sr">Dale Campion's photo journal: national parks, mountains and the Pacific Northwest</span><span class="h1-l" aria-hidden="true"><span>Out where</span><span>the trail</span><em>goes.</em></span></h1>
<p class="lede" data-site="tagline">National parks, mountains and the whole Pacific Northwest.</p>
<div class="ctas"><a class="btn sign" href="photos.html">See the photos <span aria-hidden="true">▸</span></a><a class="btn ghost" href="parks.html">{I['stamp']} Parks roadmap</a></div>
<p class="register-chip mono" aria-live="polite"><span class="dot"></span><span data-stat="chip">Opening the trail register…</span></p>
</div>
<div class="slides" role="region" aria-roledescription="carousel" aria-label="Featured slides">
<div class="slide-stack"></div>
<div class="slide-ctl"><button class="sbtn" data-s="prev" aria-label="Previous slide">◂</button><p class="slide-label mono" aria-live="polite"></p><button class="sbtn" data-s="pause" aria-label="Pause slides">❚❚</button><button class="sbtn" data-s="next" aria-label="Next slide">▸</button></div>
<div class="tray" aria-label="Slide tray"></div>
</div>
</div></section>
<div class="ticker" aria-hidden="true"><div class="ticker-in"></div></div>
<section class="sec reg"><div class="wrap"><div class="sec-h"><p class="kicker mono">Trail register</p><h2>The miles so far</h2></div>
<div class="odos"><div class="odo" data-k="photos"><div class="odo-n"></div><p>Frames on file</p></div><div class="odo" data-k="albums"><div class="odo-n"></div><p>Trips &amp; albums</p></div><div class="odo" data-k="parks"><div class="odo-n"></div><p>National parks stamped</p></div><div class="odo" data-k="states"><div class="odo-n"></div><p>States &amp; territories</p></div></div></div></section>
<section class="sec chapters"><div class="wrap"><div class="sec-h"><p class="kicker mono">The journal in three parts</p><h2>Sections</h2></div>
<div class="chap-grid">
<a class="chap chap-passport" href="section.html?s=national-park-trips"><span class="chap-art" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 44 L24 24 L30 32 L37 20 L54 44 Z" fill="currentColor"/></svg></span><span class="mono">Park passport</span><b>National Park Trips</b><small>Albums, clips and stories from the parks</small></a>
<a class="chap chap-scrapbook" href="section.html?s=family"><span class="chap-art" aria-hidden="true"><svg viewBox="0 0 64 64"><rect x="14" y="8" width="36" height="48" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="19" y="13" width="26" height="26" fill="currentColor" opacity=".7"/><path d="M22 46h20" stroke="currentColor" stroke-width="2"/></svg></span><span class="mono">Scrapbook &amp; slide night</span><b>Family</b><small>Family photos and moments, private if you like</small></a>
<a class="chap chap-overseas" href="section.html?s=europe-overseas"><span class="chap-art" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="32" cy="32" rx="11" ry="26" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 32h52M11 19h42M11 45h42" stroke="currentColor" stroke-width="1.6"/></svg></span><span class="mono">International passport</span><b>Europe <span class="amp">&amp;</span> Overseas</b><small>Trips abroad on a world map</small></a>
</div>
<p class="chap-j"><a class="btn ghost sm" href="journal.html">Read the journal ▸</a></p></div></section>
<section class="sec trails"><div class="wrap"><div class="sec-h row"><div><p class="kicker mono">Trailheads</p><h2>Recent trips</h2></div><a class="btn ghost sm" href="albums.html">Every album ▸</a></div><div class="signs" data-albums="6"></div></div></section>
<section class="sec modes"><div class="wrap"><div class="sec-h"><p class="kicker mono">Scenic overlooks</p><h2>Five ways to look at the same trip</h2><p class="sub">Every photo can be seen as a grid, a fireside slideshow, pins on a topo map, a day-by-day trail log, or a story with the notes Dale wrote.</p></div>
<div class="mode-cards">
<a class="mode" href="photos.html?view=grid">{I['grid']}<b>Field grid</b><span>Every frame in a tight masonry wall. Tap one to open it big.</span></a>
<a class="mode" href="photos.html?view=show">{I['show']}<b>Campfire show</b><span>Full-screen slideshow with slow pans. Lights down, feet up.</span></a>
<a class="mode" href="photos.html?view=map">{I['map']}<b>Topo map</b><span>Photos pinned where they were taken, from the camera's GPS.</span></a>
<a class="mode" href="photos.html?view=timeline">{I['time']}<b>Trail log</b><span>Year by year, month by month, like a hiker's logbook.</span></a>
<a class="mode" href="albums.html">{I['story']}<b>Field notes</b><span>A trip told as a story: photos with the words behind them.</span></a>
</div></div></section>
<section class="sec pass"><div class="wrap pass-in"><div class="pass-copy"><p class="kicker mono">Park passport</p><h2>All 63 national parks. One passport.</h2><p class="sub">Every park Dale reaches gets a cancellation stamp, a date, and its own gallery. The roadmap draws the route between them in the order he got there.</p>
<div class="pbar" role="img" aria-label="Parks progress"><i></i></div><p class="mono pcount" data-stat="pcount"></p><a class="btn sign" href="parks.html">Open the roadmap ▸</a></div>
<div class="stamps-row" data-stamps="8"></div></div></section>
<section class="sec note"><div class="wrap"><figure class="fieldnote" hidden><div class="fn-photo"></div><blockquote><p class="fn-text"></p><footer class="mono fn-meta"></footer></blockquote></figure></div></section>
{cta('SLIDE NIGHT','Dim the lights.','Every photo on the site, full screen, one after another. The way trip photos were meant to be seen.','photos.html?view=show','Start the campfire show ▸')}'''

    photos = phead('Field grid · Campfire show · Topo map · Trail log','All the photos','Every frame from every trip. Filter by park, state or what is in the shot, then pick how you want to see it.',('TRAIL','All photos','VIEWS','4 ways to look')) + f'''
<section class="sec tools"><div class="wrap">
<div class="vtabs" role="tablist" aria-label="How to view">{tabs_photos}</div>
<div class="filters" aria-label="Filters"><div class="chips blazes" data-chips></div>
<div class="fsel"><label><span class="sr">Park</span><select data-f="park"><option value="">Any park</option></select></label><label><span class="sr">State</span><select data-f="state"><option value="">Any state</option></select></label><label class="srch"><span class="sr">Search captions</span><input type="search" data-f="q" placeholder="Search captions…"></label></div></div>
<p class="mono count" aria-live="polite" data-count></p>
<div id="view" class="view"></div></div></section>'''

    albums = phead('Trailheads','Albums &amp; trips','Each trip is its own trail. Pick a trailhead and follow it.',('TRAILHEAD','Albums','TRIPS','All years')) + '''
<section class="sec"><div class="wrap"><div class="chips blazes years" data-years></div><div class="signs big" data-albums="all"></div></div></section>''' + cta('THE TRAIL GOES ON','Seen enough trailheads?','Run every album together as one long slideshow.','photos.html?view=show','Start the campfire show ▸')

    album = f'''<section class="ahero"><div class="topo-bg" aria-hidden="true"></div><div class="wrap ahero-in">
<figure class="mount big amount"><div class="mount-win"></div><figcaption class="mount-label"></figcaption></figure>
<div class="ahero-copy"><p class="kicker mono" data-a="meta">Trailhead</p><h1 data-a="title">Loading the trail…</h1><p class="lede" data-a="subtitle"></p>
<div class="share-row"><button class="btn sign sm" data-share="native">{I['share']} Share</button><button class="btn ghost sm" data-share="copy">Copy link</button><button class="btn ghost sm" data-share="postcard">Send a postcard</button><a class="btn ghost sm" data-a="park" hidden href="#">{I['stamp']} <span></span></a></div></div>
</div></section>
<section class="sec tools"><div class="wrap"><div class="vtabs" role="tablist" aria-label="How to view">{tabs_album}</div><p class="mono count" aria-live="polite" data-count></p><div id="view" class="view"></div></div></section>
<section class="sec"><div class="wrap"><div class="sec-h row"><div><p class="kicker mono">Next trailhead</p><h2>More trips</h2></div><a class="btn ghost sm" href="albums.html">Every album ▸</a></div><div class="signs" data-albums="3" data-exclude></div></div></section>'''

    parks = phead('Park passport · Roadmap','The parks roadmap','All 63 U.S. national parks, plus any state park Dale adds. Stamped parks light up, and the dashed trail connects them in the order he got there.',('PASSPORT','63 parks','ROUTE','In date order'),
        extra='<div class="bigprog"><div class="bp-n mono"><b data-stat="pvisited">0</b><span>of <i data-stat="ptotal">63</i> stamped</span></div><div class="pbar big"><i></i></div></div>') + f'''
<section class="sec roadmap"><div class="wrap">
<div class="map-shell"><div class="map-tabs" role="group" aria-label="Map region"><button class="chip" data-region="l48" aria-pressed="true">Lower 48</button><button class="chip" data-region="ak" aria-pressed="false">Alaska</button><button class="chip" data-region="hi" aria-pressed="false">Hawaii</button><button class="chip" data-region="is" aria-pressed="false">Islands</button><button class="chip" data-region="all" aria-pressed="false">Everything</button></div>
<div id="parkmap" class="map" role="region" aria-label="Map of national parks"></div>
<div class="legend mono"><span><i class="lg v"></i> Stamped</span><span><i class="lg n"></i> Not yet</span><span><i class="lg r"></i> Route in date order</span></div></div>
<div class="plist-wrap"><div class="sec-h row"><div><p class="kicker mono">Checklist</p><h2>Every park</h2></div><div class="chips" role="group" aria-label="Show"><button class="chip" data-pf="all" aria-pressed="true">All</button><button class="chip" data-pf="v" aria-pressed="false">Stamped</button><button class="chip" data-pf="n" aria-pressed="false">Still to go</button><button class="chip" data-pf="state" aria-pressed="false">State parks</button></div></div>
<label class="srch"><span class="sr">Find a park</span><input type="search" data-pq placeholder="Find a park or state…"></label>
<ol class="plist" data-plist></ol></div>
</div></section>
<section class="sec stampsec"><div class="wrap"><div class="sec-h"><p class="kicker mono">Passport pages</p><h2>The stamps</h2><p class="sub">One cancellation stamp per park, dated the day Dale first got there.</p></div><div class="stamps" data-stamps="all"></div></div></section>'''

    park = f'''<section class="ahero parkhero"><div class="topo-bg" aria-hidden="true"></div><div class="wrap ahero-in">
<div class="bigstamp" data-p="stamp"></div>
<div class="ahero-copy"><p class="kicker mono" data-p="meta">Park passport</p><h1 data-p="name">Loading…</h1><p class="lede" data-p="visits"></p><p data-p="note" class="pnote"></p>
<div class="share-row"><button class="btn sign sm" data-share="native">{I['share']} Share</button><button class="btn ghost sm" data-share="copy">Copy link</button><a class="btn ghost sm" href="parks.html">{I['map']} Back to the roadmap</a></div><div class="share-row plinks-row" data-p="links"></div></div></div></section>
<section class="sec tools"><div class="wrap"><div class="vtabs" role="tablist" aria-label="How to view">{tabs_photos}</div><p class="mono count" data-count></p><div id="view" class="view"></div></div></section>
<section class="sec"><div class="wrap"><div class="sec-h"><p class="kicker mono">Trailheads here</p><h2>Albums from this park</h2></div><div class="signs" data-albums="park"></div></div></section>'''

    trips = phead('Road trips · Planner','Plan the next one','Pick the parks, put them in order, and see the drive. Tap a pin on the map or search the list. Then open the whole route in Google Maps.',('ROAD TRIP','Planner','NEXT STOP','Anywhere')) + f'''
<section class="sec tripsec"><div class="wrap"><div class="sec-h row"><div><p class="kicker mono">On the calendar</p><h2>Trips</h2></div><button class="btn ghost sm" data-newtrip hidden>+ Start a new trip</button></div><div class="tripcards" data-trips><p class="mono">Loading trips…</p></div></div></section>
<section class="sec planner" id="planner"><div class="wrap">
<div class="sec-h"><p class="kicker mono" data-pl-kicker>Trip planner</p><h2 data-pl-title>Plan a trip</h2><p class="sub" data-pl-sub>Tap pins on the map or search below to add stops. Drag them into order, or let the planner sort them by the shortest hop to the next park.</p></div>
<div class="pl-grid">
<div class="pl-mapwrap"><div id="planmap" class="map" role="region" aria-label="Trip map: tap a park to add it"></div><p class="mono pl-note">Orange pins are stops. Tap any pin for its links.</p></div>
<div class="pl-side">
<label class="srch"><span class="sr">Add a park</span><input type="search" data-tq placeholder="Add a park: name or state…" autocomplete="off"></label>
<ul class="pl-results" data-tr hidden></ul>
<ol class="pl-stops" data-stops></ol>
<div class="pl-tot" data-tot aria-live="polite"></div>
<div class="pl-acts"><button class="btn ghost sm" data-opt>Shortest order</button><button class="btn ghost sm" data-rev>Reverse</button><button class="btn ghost sm" data-clear>Clear</button></div>
<div class="pl-go" data-go></div>
<div class="pl-save" data-save></div>
</div></div></div></section>'''
    dash = '''<div id="dash" class="dash"><div class="wrap"><p class="mono">Loading the ranger station…</p></div></div>'''

    notfound = f'''<script>(function(){{var m=location.pathname.match(/\\/a\\/([a-z0-9-]+)\\/?$/);if(m)location.replace((location.hostname.endsWith('github.io')?'/dalecampion/':'/')+'album.html?a='+m[1]);}})()</script><section class="lost"><div class="topo-bg" aria-hidden="true"></div><div class="wrap lost-in">
<div class="barricade" aria-hidden="true"><div class="bsign"><b>TRAIL CLOSED</b><span class="mono">Washout ahead</span></div><div class="bars"><i></i><i></i></div><div class="legs"><i></i><i></i></div></div>
<div><p class="kicker mono">Error 404 · Trail closed</p><h1>This path washed out.</h1><p class="lede">The page you were looking for isn't on the map anymore. Head back to the trailhead and pick another route.</p><div class="ctas"><a class="btn sign" href="index.html">Back to the trailhead ▸</a><a class="btn ghost" href="photos.html">All photos</a></div></div></div></section>'''

    from pages_buddy import buddy_page
    from pages_moto import moto_pages
    from pages_sections import section_pages
    T = 'Dale Campion'
    return moto_pages(g) + section_pages(g) + [
     dict(fn='index.html', title="Dale Campion · Photos from the national parks and the Pacific Northwest", desc=g['DESC'], body=index, active='home', js=['views','home'], bodycls='home'),
     dict(fn='photos.html', title=f'All photos · {T}', desc="Every photo from Dale Campion's trips, as a masonry grid, a full-screen slideshow, a GPS map or a timeline.", body=photos, active='photos', js=['vendor:leaflet.js','views','photos'], extra='<link rel="stylesheet" href="assets/vendor/leaflet.css">'),
     dict(fn='albums.html', title=f'Albums and trips · {T}', desc="Dale Campion's trip albums from national parks, mountains and the Pacific Northwest.", body=albums, active='albums', js=['views','albums']),
     dict(fn='album.html', title=f'Album · {T}', desc="A trip album from Dale Campion's photo journal.", body=album, active='albums', js=['vendor:leaflet.js','views','album'], extra='<link rel="stylesheet" href="assets/vendor/leaflet.css">'),
     dict(fn='parks.html', title=f'National parks roadmap · {T}', desc="A map and checklist of all 63 U.S. national parks, with the ones Dale Campion has visited stamped, dated and linked to their photos.", body=parks, active='parks', js=['vendor:leaflet.js','views','parks'], extra='<link rel="stylesheet" href="assets/vendor/leaflet.css">'),
     dict(fn='park.html', title=f'Park · {T}', desc="Photos and visit dates from one national park in Dale Campion's park passport.", body=park, active='parks', js=['vendor:leaflet.js','views','park'], extra='<link rel="stylesheet" href="assets/vendor/leaflet.css">'),
     dict(fn='trips.html', title=f'Trip planner · {T}', desc="Plan a road trip through the national parks: pick parks on a map, sort them into the shortest order, see the driving miles and open the route in Google Maps.", body=trips, active='trips', js=['vendor:supabase.js','vendor:leaflet.js','views','trips'], extra='<link rel="stylesheet" href="assets/vendor/leaflet.css">'),
     dict(fn='buddy.html', title=f'Travel Buddy: things to do near High Springs and on the road · {T}', desc="Things to do around High Springs, Florida and anywhere Dale and Mom travel: springs, trails, restaurants, scenic drives and day or weekend adventure plans.", body=buddy_page(g), active='buddy', js=['vendor:leaflet.js','vendor:supabase.js','views','buddy'], extra='<link rel="stylesheet" href="assets/vendor/leaflet.css"><link rel="stylesheet" href="assets/css/buddy.css?v='+g['V']+'">', bodycls='is-buddy'),
     dict(fn='dashboard.html', title=f'Ranger station · {T}', desc="Dale's private dashboard.", body=dash, active='', js=['vendor:supabase.js','vendor:exifr.js','vendor:leaflet.js','views','dashboard','video','dash-extra'], extra='<link rel="stylesheet" href="assets/vendor/leaflet.css"><link rel="stylesheet" href="assets/css/dash.css?v='+g['V']+'">', robots='noindex,nofollow', bodycls='is-dash'),
     dict(fn='404.html', title=f'Trail closed · {T}', desc='This page is not on the map.', body=notfound, active='', js=[], robots='noindex', bodycls='is-404'),
    ]
