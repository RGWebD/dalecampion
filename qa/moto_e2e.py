"""Live end-to-end: sign in as a temporary admin, log a ride, map a custom ride (OSRM snap), import a GPX, run Suggest a ride. Leaves test rows for SQL cleanup."""
import asyncio, sys, json, os
from playwright.async_api import async_playwright
BASE = sys.argv[1]; PW = open('/tmp/motoqa.pw').read().strip(); EM = 'motoqa@dalecampion.test'
GPX = '''<?xml version="1.0"?><gpx version="1.1" creator="qa"><trk><name>QA test GPX</name><trkseg>''' + ''.join(f'<trkpt lat="{29.82+i*0.004}" lon="{-82.60+i*0.003}"><time>2026-11-20T15:00:00Z</time></trkpt>' for i in range(40)) + '</trkseg></trk></gpx>'
open('/tmp/qa.gpx', 'w').write(GPX)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        out = {}
        for w, h, dev in [(1440, 900, 'd'), (390, 844, 'm')]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, geolocation={'latitude': 35.5951, 'longitude': -82.5515}, permissions=['geolocation'])
            await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1')}catch(e){}")
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
            pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            await pg.goto(BASE + 'rides.html', wait_until='load'); await pg.wait_for_timeout(2500)
            if dev == 'd':
                # Suggest a ride by typing a place (Nominatim)
                await pg.fill('#sg-q', 'Asheville, NC'); await pg.click('[data-sg] button[type=submit]')
                await pg.wait_for_selector('.sg-r', timeout=20000); await pg.wait_for_timeout(1500)
                out['suggest_asheville'] = await pg.evaluate("[...document.querySelectorAll('.sg-r h3')].slice(0,5).map(e=>e.textContent)")
                await pg.locator('#suggest').screenshot(path=f'qa/moto/live-{dev}-suggest.png')
            # sign in
            r = await pg.evaluate("""async ([e,p]) => { const sb = supabase.createClient(DC.C.url, DC.C.anon, {auth:{persistSession:true}}); const r = await sb.auth.signInWithPassword({email:e, password:p}); return r.error ? r.error.message : 'ok'; }""", [EM, PW])
            out[dev + '_signin'] = r
            await pg.goto(BASE + 'ride-tail-of-the-dragon.html', wait_until='load'); await pg.wait_for_timeout(3000)
            out[dev + '_admin_btn'] = await pg.is_visible('[data-log-btn]')
            await pg.click('[data-log-btn]'); await pg.wait_for_selector('[data-lgf]')
            await pg.fill('[data-lgf] [name=ridden_on]', '2026-10-12'); await pg.fill('[data-lgf] [name=bike]', 'QA Test Bike'); await pg.fill('[data-lgf] [name=notes]', 'QA test entry ' + dev)
            await pg.click('[data-lgf] .stars label:nth-of-type(5)')
            await pg.click('[data-lgf] button[type=submit]'); await pg.wait_for_timeout(2500)
            out[dev + '_logged'] = await pg.is_visible('[data-rlog]')
            await pg.screenshot(path=f'qa/moto/live-{dev}-ride-logged.png', full_page=False)
            # custom ride by tapping the map
            await pg.goto(BASE + 'rides.html?new=1', wait_until='load'); await pg.wait_for_timeout(3500)
            box = await pg.locator('#bmap').bounding_box()
            for fx, fy in [(.3, .35), (.5, .55), (.7, .45)]:
                await pg.mouse.click(box['x'] + box['width'] * fx, box['y'] + box['height'] * fy); await pg.wait_for_timeout(2500)
            out[dev + '_builder_mi'] = await pg.text_content('[data-b-mi]')
            await pg.fill('[data-b-form] [name=name]', 'QA test ride ' + dev); await pg.fill('[data-b-form] [name=bike]', 'QA Test Bike')
            await pg.locator('#builder').screenshot(path=f'qa/moto/live-{dev}-builder.png')
            await pg.click('[data-b-form] button[type=submit]'); await pg.wait_for_timeout(3000)
            out[dev + '_mine'] = await pg.evaluate("[...document.querySelectorAll('[data-log] .le h3')].map(e=>e.textContent)")
            await pg.locator('#log').screenshot(path=f'qa/moto/live-{dev}-riderlog.png')
            # GPX import, then save and delete it again
            await pg.set_input_files('[data-gpx-file]', '/tmp/qa.gpx'); await pg.wait_for_timeout(1500)
            out[dev + '_gpx'] = [await pg.input_value('[data-b-form] [name=name]'), await pg.text_content('[data-b-mi]')]
            await pg.click('[data-b-form] button[type=submit]'); await pg.wait_for_timeout(3000)
            await pg.click('[data-edit-mine]:last-of-type') if False else None
            ids = await pg.evaluate("[...document.querySelectorAll('[data-edit-mine]')].map(b=>b.dataset.editMine)")
            out[dev + '_mine_count'] = len(ids)
            # near me
            await pg.click('[data-near]'); await pg.wait_for_timeout(2500)
            out[dev + '_near'] = await pg.evaluate("[...document.querySelectorAll('[data-list] .rc b')].slice(0,3).map(e=>e.textContent)")
            await pg.locator('#atlas').screenshot(path=f'qa/moto/live-{dev}-atlas-near.png')
            out[dev + '_odo'] = await pg.evaluate("document.querySelector('[data-odo] .sr').textContent")
            out[dev + '_errors'] = errs
            await ctx.close()
        await b.close(); print(json.dumps(out, indent=1))
asyncio.run(main())
