import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; TAG = sys.argv[2]; PAGES = sys.argv[3:]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        for w, h, pre in ((1440, 900, 'd'), (390, 844, 'm')):
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1 if w > 1000 else 2)
            await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1')}catch(e){}")
            pg = await ctx.new_page(); errs = []
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:200]))
            for path in PAGES:
                errs.clear()
                await pg.goto(BASE + path, wait_until='networkidle'); await pg.wait_for_timeout(1500)
                for y in range(0, 6000, 700): await pg.evaluate(f'scrollTo(0,{y})'); await pg.wait_for_timeout(120)
                await pg.evaluate('scrollTo(0,0)'); await pg.wait_for_timeout(400)
                sw = await pg.evaluate('document.documentElement.scrollWidth')
                name = path.replace('?', '_').replace('=', '-').replace('.html', '').replace('/', '_') or 'home'
                await pg.screenshot(path=f'qa/sections/{TAG}-{pre}-{name}.png', full_page=True)
                print(pre, path, 'scrollW', sw, 'errs', errs)
            await ctx.close()
        await b.close()
asyncio.run(main())
