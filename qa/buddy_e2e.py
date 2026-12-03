"""Live save/delete test for Travel Buddy with a temporary admin. Usage: python3 qa/buddy_e2e.py BASE EMAIL PASSWORD"""
import sys, asyncio, json
from playwright.async_api import async_playwright
BASE, EM, PW = sys.argv[1].rstrip('/') + '/', sys.argv[2], sys.argv[3]
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900})
        pg = await ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(BASE + 'buddy.html'); await pg.wait_for_function("document.querySelectorAll('[data-e=list] .fg').length > 5", timeout=60000)
        await pg.wait_for_timeout(4000)
        first = pg.locator('[data-e=list] .fg').nth(0); name1 = await first.locator('h3').inner_text()
        await first.locator('[data-act=wish]').click()
        await pg.fill('[data-login] [name=email]', EM); await pg.fill('[data-login] [name=password]', PW); await pg.click('[data-login] button[type=submit]')
        await pg.wait_for_function("document.querySelectorAll('[data-l=wish] .lrow').length === 1", timeout=20000)
        second = pg.locator('[data-e=list] .fg').nth(1); name2 = await second.locator('h3').inner_text()
        await second.locator('[data-act=been]').click(); await pg.click('[data-been] button[type=submit]')
        await pg.wait_for_function("document.querySelectorAll('[data-l=been] .lrow').length === 1", timeout=20000)
        await pg.click('[data-vibe=relaxed]'); await pg.click('[data-p=go]'); await pg.wait_for_selector('.tk'); await pg.wait_for_timeout(800)
        await pg.click('[data-t=save]'); await pg.wait_for_function("document.querySelectorAll('[data-l=plans] .lrow').length === 1", timeout=20000)
        await pg.wait_for_timeout(1200)
        el = await pg.query_selector('#lists'); await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(800); await el.screenshot(path='qa/live-d-lists-saved.png')
        el = await pg.query_selector('#plan'); await el.screenshot(path='qa/live-d-plan-saved.png')
        counts_saved = await pg.evaluate("['wish','been','plans'].map(k=>document.querySelectorAll(`[data-l=${k}] .lrow`).length)")
        # reopen saved plan
        await pg.click('[data-l=plans] [data-l=open]'); await pg.wait_for_timeout(600)
        reopened = await pg.evaluate("!!document.querySelector('.tk') && document.querySelector('[data-t=save]').textContent")
        # delete everything through the UI
        await pg.click('[data-l=wish] [data-l=del]'); await pg.wait_for_function("!document.querySelector('[data-l=wish] .lrow')", timeout=20000)
        await pg.click('[data-l=been] [data-l=del]'); await pg.wait_for_function("!document.querySelector('[data-l=been] .lrow')", timeout=20000)
        await pg.click('[data-l=plans] [data-l=delplan]'); await pg.wait_for_function("!document.querySelector('[data-l=plans] .lrow')", timeout=20000)
        counts_after = await pg.evaluate("['wish','been','plans'].map(k=>document.querySelectorAll(`[data-l=${k}] .lrow`).length)")
        await pg.evaluate("localStorage.clear()")
        print(json.dumps({'wished': name1, 'been': name2, 'saved': counts_saved, 'reopened': reopened, 'after_delete': counts_after, 'errs': errs}, indent=1))
        await b.close()
asyncio.run(run())
