import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; TAG = sys.argv[2]
ENV = dict(l.strip().split('=', 1) for l in open('secrets/test-admin.env') if '=' in l)
async def login(pg):
    await pg.goto(BASE + 'dashboard.html', wait_until='load')
    if await pg.query_selector('[data-login]'):
        await pg.fill('input[name=email]', ENV['TEST_ADMIN_EMAIL']); await pg.fill('input[name=password]', ENV['TEST_ADMIN_PASSWORD'])
        await pg.click('[data-login] button[type=submit]')
    await pg.wait_for_selector('.dtab', timeout=20000)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900})
        pg = await ctx.new_page(); errs = []
        pg.on('console', lambda m: m.type in ('error','warning') and errs.append(m.type + ': ' + m.text[:250]))
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:250]))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await login(pg); print('login ok')
        await pg.click('[data-tab=journal]'); await pg.wait_for_timeout(800)
        await pg.screenshot(path=f'qa/sections/{TAG}-journal-list.png', full_page=True)
        await pg.click('[data-tab=sections]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'qa/sections/{TAG}-sections.png', full_page=True)
        await pg.click('[data-tab=settings]'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'qa/sections/{TAG}-settings.png', full_page=True)
        await pg.click('[data-tab=albums]'); await pg.wait_for_timeout(500)
        await pg.locator('.arow').first.click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'qa/sections/{TAG}-album-edit.png', full_page=True)
        await pg.click('[data-tab=upload]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'qa/sections/{TAG}-upload.png', full_page=True)
        print(errs)
        await b.close()
asyncio.run(main())
