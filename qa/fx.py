import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; T = sys.argv[2]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        for w, h, d in [(1440, 900, 'd'), (390, 844, 'm')]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1 if d == 'd' else 2)
            pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
            await pg.goto(BASE + 'index.html', wait_until='load'); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f'qa/{T}-{d}-intro.png')
            await pg.wait_for_timeout(2200); await pg.screenshot(path=f'qa/{T}-{d}-hero.png')
            await pg.goto(BASE + 'photos.html?view=show', wait_until='load'); await pg.wait_for_timeout(1500)
            await pg.click('.show-start button'); await pg.wait_for_timeout(2500); await pg.mouse.move(200, 200); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f'qa/{T}-{d}-show.png'); await pg.keyboard.press('Escape')
            await pg.goto(BASE + 'album.html?a=sample-olympic-coast', wait_until='load'); await pg.wait_for_timeout(2000)
            await pg.click('[data-share=postcard]'); await pg.wait_for_timeout(3500); await pg.screenshot(path=f'qa/{T}-{d}-postcard.png'); await pg.keyboard.press('Escape')
            await pg.locator('#view .tile').first.click(); await pg.wait_for_timeout(1500); await pg.screenshot(path=f'qa/{T}-{d}-lightbox.png')
            await ctx.close()
        print('errors', errs); await b.close()
asyncio.run(main())
