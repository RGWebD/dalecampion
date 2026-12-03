import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; TAG = sys.argv[2]; ALBUM = sys.argv[3]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for w, h, pre in ((1440, 900, 'd'), (390, 844, 'm')):
            ctx = await b.new_context(viewport={'width': w, 'height': h})
            await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1')}catch(e){}")
            pg = await ctx.new_page(); errs = []
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:200]))
            await pg.goto(BASE + 'album.html?a=' + ALBUM, wait_until='networkidle'); await pg.wait_for_timeout(1500)
            await pg.click('.vtab[data-view=grid]'); await pg.wait_for_timeout(1200)
            tiles = await pg.evaluate("[...document.querySelectorAll('.tile')].map(t=>t.className+' '+(t.dataset.vid||''))")
            print(pre, 'tiles', tiles)
            await pg.screenshot(path=f'qa/sections/{TAG}-{pre}-album-grid.png', full_page=True)
            await pg.locator('.tile.is-video').first.click(); await pg.wait_for_timeout(2500)
            st = await pg.evaluate("""()=>{const v=document.querySelector('.lbx video'); if(!v) return null; v.muted=true; return v.play().then(()=>new Promise(r=>setTimeout(()=>r({t:v.currentTime, w:v.videoWidth, h:v.videoHeight, src:v.currentSrc.slice(-40), ready:v.readyState}),1500)))}""")
            print(pre, 'lightbox video', st)
            await pg.screenshot(path=f'qa/sections/{TAG}-{pre}-lightbox.png')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
            print(pre, 'scrollW', await pg.evaluate('document.documentElement.scrollWidth'), 'errs', errs)
            await ctx.close()
        await b.close()
asyncio.run(main())
