def section_pages(g):
    T = 'Dale Campion'
    V = g['V']
    css = f'<link rel="stylesheet" href="assets/vendor/leaflet.css"><link rel="stylesheet" href="assets/css/sections.css?v={V}">'
    section = '''<div id="secroot" class="secroot"><noscript><p class="wrap">This page needs JavaScript to show the albums, clips and journal posts.</p></noscript></div>'''
    journal = '''<section class="phero jhero"><div class="topo-bg" aria-hidden="true"></div><div class="wrap phero-in">
<div class="phero-copy"><p class="kicker mono">Journal · Field notes in Dale's words</p><h1>The journal</h1><p class="lede">Stories from the national parks, family moments and trips overseas, written by Dale. Pick a section to read just those.</p></div></section>
<section class="sec"><div class="wrap"><div class="jfilter chips" data-jf role="group" aria-label="Filter posts by section"></div><div class="jlist" data-jlist aria-live="polite"><p class="sub">Opening the journal…</p></div></div></section>'''
    post = '''<article class="post" id="post"><p class="wrap sub">Turning the page…</p></article>'''
    return [
     dict(fn='section.html', title=f'Sections · {T}', desc="Dale Campion's journal in sections: national park trips, family photos and Europe and overseas trips, with albums, video clips and blog posts.", body=section, active='sections', js=['vendor:leaflet.js','views','media','section'], extra=css),
     dict(fn='journal.html', title=f'Journal · {T}', desc="Blog posts by Dale Campion about national park trips, family and travels in Europe and overseas.", body=journal, active='journal', js=['media','journal'], extra=css),
     dict(fn='post.html', title=f'Journal post · {T}', desc="A journal post by Dale Campion.", body=post, active='journal', js=['media','journal'], extra=css, robots='index,follow'),
    ]
