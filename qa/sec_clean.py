import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]
ENV = dict(l.strip().split('=', 1) for l in open('secrets/test-admin.env') if '=' in l)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900})
        pg = await ctx.new_page(); errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:250]))
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:250]))
        pg.on('dialog', lambda d: (print('dialog:', d.message[:120]), asyncio.ensure_future(d.accept())))
        await pg.goto(BASE + 'dashboard.html', wait_until='load')
        if await pg.query_selector('[data-login]'):
            await pg.fill('input[name=email]', ENV['TEST_ADMIN_EMAIL']); await pg.fill('input[name=password]', ENV['TEST_ADMIN_PASSWORD'])
            await pg.click('[data-login] button[type=submit]')
        await pg.wait_for_selector('.dtab', timeout=20000)
        await pg.click('[data-tab=journal]'); await pg.wait_for_selector('.prow')
        rows = await pg.evaluate("[...document.querySelectorAll('.prow')].map(r=>r.outerHTML.slice(0,500))")
        for r in rows: print(r)
        for pid in ['fa571bb3-7eb5-4153-9c68-6fdc51280453', '8d59b1e0-7752-4a0f-bfea-e3188c9ada56']:
            btn = pg.locator(f'.prow[data-id="{pid}"] [data-pdel]')
            if await btn.count():
                await btn.click(); await pg.wait_for_timeout(2000)
                print('deleted post', pid, 'still there:', await pg.locator(f'.prow[data-id="{pid}"]').count())
        print(errs)
        await b.close()
asyncio.run(main())
