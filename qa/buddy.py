"""QA for Travel Buddy: screenshots at 1440/390, console errors, overflow. Usage: python3 qa/buddy.py BASE_URL prefix"""
import sys, asyncio, json
from playwright.async_api import async_playwright
BASE = sys.argv[1].rstrip('/') + '/'; PFX = sys.argv[2] if len(sys.argv) > 2 else 'tb'
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        res = {}
        for w, h, tag in [(1440, 900, 'd'), (390, 844, 'm')]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1 if w > 500 else 2, geolocation={'latitude': 35.5951, 'longitude': -82.5515}, permissions=['geolocation'])
            await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1')}catch(e){}")
            pg = await ctx.new_page(); errs = []
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
            r = await pg.goto(BASE + 'buddy.html', wait_until='domcontentloaded'); 
            await pg.wait_for_function("document.querySelectorAll('[data-e=list] .fg').length > 5", timeout=60000)
            await pg.wait_for_timeout(9000)
            info = await pg.evaluate("({sw:document.documentElement.scrollWidth, cw:document.documentElement.clientWidth, count:document.querySelector('[data-e=count]').textContent, wx:document.querySelector('.wx-days').innerText.slice(0,120)})")
            await pg.screenshot(path=f'qa/{PFX}-{tag}-top.png')
            await pg.screenshot(path=f'qa/{PFX}-{tag}-full.png', full_page=True)
            # plan an adventure
            await pg.click('[data-vibe=romantic]'); await pg.click('[data-len="2"]'); await pg.click('[data-p=go]')
            await pg.wait_for_selector('.tk', timeout=60000); await pg.wait_for_timeout(1500)
            el = await pg.query_selector('#plan'); await el.screenshot(path=f'qa/{PFX}-{tag}-plan.png')
            n = await pg.evaluate("document.querySelectorAll('.tk-stop').length")
            # swap one
            await pg.click('.tk-stop [data-t=swap]'); await pg.wait_for_timeout(500)
            # surprise
            await pg.click('[data-s=spin]'); await pg.wait_for_selector('.surp-out .fg', timeout=20000); await pg.wait_for_timeout(1800)
            el = await pg.query_selector('#surprise'); await el.screenshot(path=f'qa/{PFX}-{tag}-surprise.png')
            # destination search
            await pg.fill('#tb-q', 'Asheville, NC'); await pg.press('#tb-q', 'Enter')
            await pg.wait_for_function("document.querySelector('[data-tb=areaname]').textContent.includes('Asheville')", timeout=30000)
            await pg.wait_for_function("!/scouting|Scouting/.test(document.querySelector('[data-e=count]').textContent)", timeout=90000)
            await pg.wait_for_timeout(2500)
            el = await pg.query_selector('#explore'); await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(1500); await el.screenshot(path=f'qa/{PFX}-{tag}-asheville.png')
            info2 = await pg.evaluate("({count:document.querySelector('[data-e=count]').textContent, sw:document.documentElement.scrollWidth, names:[...document.querySelectorAll('[data-e=list] .fg h3')].slice(0,12).map(x=>x.textContent)})")
            await pg.click('[data-p=go]'); await pg.wait_for_timeout(2500)
            el = await pg.query_selector('#plan'); await el.screenshot(path=f'qa/{PFX}-{tag}-asheville-plan.png')
            stops = await pg.evaluate("[...document.querySelectorAll('.tk-stop h4')].map(x=>x.textContent)")
            res[tag] = dict(status=r.status, info=info, stops=n, after=info2, ashevillePlan=stops, errs=errs)
            await ctx.close()
        await b.close(); print(json.dumps(res, indent=1))
asyncio.run(run())
