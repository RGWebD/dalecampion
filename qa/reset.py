import asyncio, sys, json, urllib.request
from playwright.async_api import async_playwright
BASE = sys.argv[1]; TAG = sys.argv[2]
ENV = dict(l.strip().split('=', 1) for l in open('secrets/test-admin.env') if '=' in l)
CF = dict(l.strip().split('=', 1) for l in open('config.env') if '=' in l)
NEWPW = ENV['TEST_ADMIN_PASSWORD'] + '-r'
def login(pw=None):
    r = urllib.request.Request(CF['SB_URL'] + '/auth/v1/token?grant_type=password', data=json.dumps({'email': ENV['TEST_ADMIN_EMAIL'], 'password': pw or ENV['TEST_ADMIN_PASSWORD']}).encode(), headers={'apikey': CF['SB_ANON'], 'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(r))
def restore():
    import time
    for i in range(4):
        try: return _restore()
        except urllib.error.HTTPError as e: print('restore retry', e.code, e.read()[:200]); time.sleep(3)
    raise SystemExit('restore failed')
def _restore():
    t = login(NEWPW)['access_token']
    r = urllib.request.Request(CF['SB_URL'] + '/auth/v1/user', method='PUT', data=json.dumps({'password': ENV['TEST_ADMIN_PASSWORD']}).encode(), headers={'apikey': CF['SB_ANON'], 'Authorization': 'Bearer ' + t, 'Content-Type': 'application/json'})
    urllib.request.urlopen(r).read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for dev, vp in (('d', {'width': 1440, 'height': 900}), ('m', {'width': 390, 'height': 844})):
            ctx = await b.new_context(viewport=vp)
            await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1')}catch(e){}")
            pg = await ctx.new_page(); errs = []; sent = []
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:200]))
            # stub the recover call so no real email is sent during QA
            async def rec(route):
                sent.append(route.request.url); await route.fulfill(status=200, content_type='application/json', body='{}')
            await pg.route('**/auth/v1/recover*', rec)
            await pg.goto(BASE + 'dashboard.html', wait_until='load')
            await pg.fill('[data-login] input[name=email]', 'someone@example.com')
            await pg.click('[data-forgot]'); await pg.wait_for_selector('[data-forgot-form]')
            await pg.screenshot(path=f'qa/{TAG}-{dev}-forgot.png')
            await pg.click('[data-forgot-form] button'); await pg.wait_for_selector('.dok')
            await pg.screenshot(path=f'qa/{TAG}-{dev}-forgot-sent.png')
            print(dev, 'recover called', len(sent), 'redirect_to' in sent[0] and 'reset.html' in sent[0], (await pg.text_content('.dok'))[:60])
            await pg.goto(BASE + 'reset.html', wait_until='load'); await pg.wait_for_selector('#reset h1')
            print(dev, 'no-token:', await pg.text_content('#reset h1'))
            await pg.goto(BASE + 'reset.html#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired', wait_until='load'); await pg.wait_for_selector('#reset h1')
            print(dev, 'expired:', await pg.text_content('#reset h1'))
            j = login(); await pg.goto('about:blank')
            await pg.goto(BASE + f"reset.html#access_token={j['access_token']}&expires_at={j['expires_at']}&expires_in=3600&refresh_token={j['refresh_token']}&token_type=bearer&type=recovery", wait_until='load')
            await pg.wait_for_selector('[data-new]', timeout=15000)
            await pg.screenshot(path=f'qa/{TAG}-{dev}-reset.png')
            await pg.fill('input[name=pw]', NEWPW); await pg.fill('input[name=pw2]', 'mismatch-xx')
            await pg.click('[data-new] button[type=submit]'); print(dev, 'mismatch:', await pg.text_content('.derr'))
            await pg.fill('input[name=pw2]', NEWPW)
            await pg.click('[data-new] button[type=submit]'); await pg.wait_for_timeout(300); await pg.wait_for_function("document.querySelector('#reset h1')?.textContent=='All set' || document.querySelector('.derr')?.textContent", timeout=15000)
            print(dev, 'result:', await pg.text_content('#reset h1'), await pg.evaluate("document.querySelector('.derr')?.textContent"))
            print(dev, 'saved; url clean:', pg.url.endswith('reset.html'), 'overflow', await pg.evaluate('document.documentElement.scrollWidth'))
            restore(); login(); print(dev, 'new pw worked, restored, relogin ok; errors', errs)
            await ctx.close()
        await b.close()
asyncio.run(main())
