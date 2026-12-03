import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900})
        await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1')}catch(e){}")
        pg = await ctx.new_page(); errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:200]))
        await pg.goto(BASE + 'album.html?a=qa-test-clips-55zq&view=show', wait_until='networkidle'); await pg.wait_for_timeout(1500)
        btn = pg.locator('.show-start button')
        if await btn.count(): await btn.first.click()
        await pg.wait_for_selector('.show', timeout=10000)
        for i in range(3):
            has = await pg.evaluate("!!document.querySelector('.show figure.on video')")
            if has: break
            await pg.click('.show [data-k=next]'); await pg.wait_for_timeout(1200)
        st = await pg.evaluate("""()=>{const v=document.querySelector('.show figure.on video'); if(!v) return null; v.muted=true; return v.play().then(()=>new Promise(r=>setTimeout(()=>r({t:v.currentTime,w:v.videoWidth}),1200)))}""")
        print('slideshow video', st, errs)
        await pg.screenshot(path='qa/sections/show-video.png')
        await b.close()
asyncio.run(main())
