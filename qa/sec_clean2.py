import asyncio
from playwright.async_api import async_playwright
ENV = dict(l.strip().split('=', 1) for l in open('/workspace/sites/dalecampion/secrets/test-admin.env') if '=' in l)
MEDIA = ['244f27fb-ba5e-432c-bc3e-315dc4d417de', 'a16f8542-1e66-429f-ba88-b4f2c5abe793', '534e7bf6-8b64-46c5-89b8-c6c274f31d0c', '513bc995-2392-40e9-ae85-dca8b95858b5']
ALB = ['5dbc09b6-d1a0-4de5-adb2-36f8965dd77b', '3fe2b464-4e73-4eb8-8501-8186295e0a3e', 'a6c1b54f-64d4-4fa7-95d2-a53ee355c001']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1440, 'height': 900})
        pg.on('dialog', lambda d: (print('dialog:', d.message[:120]), asyncio.ensure_future(d.accept())))
        await pg.goto('https://rgwebd.github.io/dalecampion/dashboard.html')
        if await pg.query_selector('[data-login]'):
            await pg.fill('input[name=email]', ENV['TEST_ADMIN_EMAIL']); await pg.fill('input[name=password]', ENV['TEST_ADMIN_PASSWORD'])
            await pg.click('[data-login] button[type=submit]')
        await pg.wait_for_selector('.dtab', timeout=20000)
        await pg.click('[data-tab=library]'); await pg.wait_for_timeout(800)
        n = 0
        for m in MEDIA:
            cb = pg.locator(f'.lt[data-id="{m}"] input[type=checkbox]')
            if await cb.count(): await cb.check(); n += 1
        print('selected', n)
        await pg.locator('[data-l=del]').click(); await pg.wait_for_timeout(4000)
        for m in MEDIA: print(m, 'remaining', await pg.locator(f'.lt[data-id="{m}"]').count())
        await pg.click('[data-tab=albums]'); await pg.wait_for_timeout(800)
        for a in ALB:
            row = pg.locator(f'.arow[data-id="{a}"]')
            if not await row.count(): continue
            await row.click(); await pg.wait_for_selector('[data-adel]')
            await pg.click('[data-adel]'); await pg.wait_for_timeout(2500)
            await pg.click('[data-tab=albums]'); await pg.wait_for_timeout(800)
            print('album', a, 'remaining', await pg.locator(f'.arow[data-id="{a}"]').count())
        await b.close()
asyncio.run(main())
