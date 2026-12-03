import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; TAG = sys.argv[2]
ENV = dict(l.strip().split('=', 1) for l in open('secrets/test-admin.env') if '=' in l)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900})
        pg = await ctx.new_page(); errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:250]))
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:250]))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(BASE + 'dashboard.html', wait_until='load')
        if await pg.query_selector('[data-login]'):
            await pg.fill('input[name=email]', ENV['TEST_ADMIN_EMAIL']); await pg.fill('input[name=password]', ENV['TEST_ADMIN_PASSWORD'])
            await pg.click('[data-login] button[type=submit]')
        await pg.wait_for_selector('.dtab', timeout=20000)
        await pg.click('[data-tab=journal]'); await pg.wait_for_selector('[data-pnew]')
        await pg.click('[data-pnew]'); await pg.wait_for_selector('.ql-editor', timeout=30000)
        await pg.fill('#jt', 'QA test post · Family day')
        await pg.click('.ql-editor'); await pg.keyboard.type('We spent the day together. ')
        await pg.click('.ql-bold'); await pg.keyboard.type('Bold words'); await pg.click('.ql-bold')
        await pg.keyboard.press('Enter')
        await pg.click('[data-ins-video]'); await pg.wait_for_selector('.modal .pk.is-video')
        await pg.locator('.modal .pk.is-video').first.click(); await pg.wait_for_timeout(800)
        await pg.click('[data-ins-photo]'); await pg.wait_for_selector('.modal .pk')
        await pg.locator('.modal .pk:not(.is-video)').first.click(); await pg.wait_for_timeout(800)
        await pg.select_option('.jed-side select[name=section_id]', label='Family')
        await pg.click('[data-cover-pick]'); await pg.wait_for_selector('.modal .pk.is-video')
        await pg.locator('.modal .pk.is-video').first.click(); await pg.wait_for_timeout(2500)
        await pg.wait_for_selector('.ql-editor', timeout=30000)
        html = await pg.evaluate("document.querySelector('.ql-editor').innerHTML")
        print('editor html:', html[:600])
        await pg.screenshot(path=f'qa/sections/{TAG}-editor.png', full_page=True)
        await pg.click('[data-pub]'); await pg.wait_for_timeout(2500)
        print('state:', await pg.text_content('[data-state]'))
        print(errs)
        await b.close()
asyncio.run(main())
