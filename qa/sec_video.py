import asyncio, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; TAG = sys.argv[2]; FILES = sys.argv[3:]
ENV = dict(l.strip().split('=', 1) for l in open('secrets/test-admin.env') if '=' in l)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900})
        pg = await ctx.new_page(); errs = []
        pg.on('console', lambda m: m.type in ('error','warning') and errs.append(m.type + ': ' + m.text[:250]))
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:250]))
        await pg.goto(BASE + 'dashboard.html', wait_until='load')
        if await pg.query_selector('[data-login]'):
            await pg.fill('input[name=email]', ENV['TEST_ADMIN_EMAIL']); await pg.fill('input[name=password]', ENV['TEST_ADMIN_PASSWORD'])
            await pg.click('[data-login] button[type=submit]')
        await pg.wait_for_selector('.dtab', timeout=20000)
        await pg.select_option('[data-u=album]', '__new'); await pg.fill('[data-u=newname]', 'QA test clips')
        await pg.set_input_files('[data-u=files]', FILES)
        n = len(FILES)
        for i in range(120):
            t = await pg.text_content('[data-u=sum]') or ''
            q = await pg.evaluate("[...document.querySelectorAll('.uq li')].map(l=>l.innerText.replace(/\\n/g,' | '))")
            if f'{n} of {n} packed' in t or 'failed' in t: break
            await pg.wait_for_timeout(1000)
        print(t, q)
        await pg.screenshot(path=f'qa/sections/{TAG}-upload.png', full_page=True)
        print(errs)
        await b.close()
asyncio.run(main())
