import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; TAG = sys.argv[2]; PATHS = sys.argv[3:]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w, h, pre in ((1440, 900, 'd'), (390, 844, 'm')):
            ctx = await b.new_context(viewport={'width': w, 'height': h})
            await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1')}catch(e){}")
            pg = await ctx.new_page(); errs = []
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:200]))
            for path in PATHS:
                await pg.goto(BASE + path, wait_until='networkidle'); await pg.wait_for_timeout(1500)
                name = path.replace('?', '_').replace('=', '-').replace('.html', '')
                await pg.screenshot(path=f'qa/sections/{TAG}-{pre}-{name}.png', full_page=True)
                vids = await pg.evaluate("[...document.querySelectorAll('video')].map(v=>({src:v.currentSrc.slice(-30), poster:(v.poster||'').slice(-30), ready:v.readyState}))")
                print(pre, path, 'scrollW', await pg.evaluate('document.documentElement.scrollWidth'), 'videos', vids, 'errs', errs); errs.clear()
            await ctx.close()
        await b.close()
asyncio.run(main())
