import asyncio, sys, json
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8931/'
TAG = sys.argv[2] if len(sys.argv) > 2 else 'loc'
PAGES = [('rides.html', 'atlas'), ('ride-beartooth-highway.html', 'ride-beartooth'), ('ride-tail-of-the-dragon.html', 'ride-dragon'), ('ride-twisted-sisters.html', 'ride-nophoto'), ('index.html', 'home')]
if len(sys.argv) > 3: PAGES = [p for p in PAGES if p[1] in sys.argv[3].split(',')]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        res = []
        for w, h, dev in [(1440, 900, 'd'), (390, 844, 'm')]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
            await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1')}catch(e){}")
            for path, name in PAGES:
                pg = await ctx.new_page(); errs = []
                pg.on('console', lambda m, errs=errs: m.type == 'error' and errs.append(m.text[:200]))
                pg.on('pageerror', lambda e, errs=errs: errs.append('PAGEERR ' + str(e)[:300]))
                await pg.goto(BASE + path, wait_until='load', timeout=60000)
                await pg.wait_for_timeout(3000)
                y = 0
                while y < await pg.evaluate('document.body.scrollHeight'):
                    y += 800; await pg.evaluate(f'window.scrollTo({{top:{y},behavior:"instant"}})'); await pg.wait_for_timeout(100)
                await pg.evaluate('window.scrollTo({top:0,behavior:"instant"})'); await pg.wait_for_timeout(1200)
                sw = await pg.evaluate('document.documentElement.scrollWidth')
                wide = await pg.evaluate(f"[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>{w}+1&&!e.closest('.leaflet-container,.rg-strip,.at-side')).slice(0,5).map(e=>e.tagName+'.'+e.className)")
                broken = await pg.evaluate("[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&!i.closest('[hidden]')).map(i=>i.src).slice(0,5)")
                await pg.screenshot(path=f'qa/moto/{TAG}-{dev}-{name}.png', full_page=True)
                res.append(dict(page=name, dev=dev, overflow=sw > w, sw=sw, wide=wide, errors=errs, broken=broken))
                await pg.close()
            await ctx.close()
        await b.close()
        for r in res: print(json.dumps(r))
asyncio.run(main())
