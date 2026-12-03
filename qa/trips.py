# E2E for park links + trip planner. Creates a QA trip, finishes it (2 stamps + album), then deletes everything it made.
import asyncio, sys, json, urllib.request, urllib.parse
from playwright.async_api import async_playwright
BASE = sys.argv[1]; TAG = sys.argv[2]
ENV = dict(l.strip().split('=', 1) for l in open('secrets/test-admin.env') if '=' in l)
CF = dict(l.strip().split('=', 1) for l in open('config.env') if '=' in l)
U, A = CF['SB_URL'], CF['SB_ANON']
QADATE = '2031-01-07'
def token():
    return json.load(urllib.request.urlopen(urllib.request.Request(U + '/auth/v1/token?grant_type=password', data=json.dumps({'email': ENV['TEST_ADMIN_EMAIL'], 'password': ENV['TEST_ADMIN_PASSWORD']}).encode(), headers={'apikey': A, 'Content-Type': 'application/json'})))['access_token']
def req(m, p, body=None, tok=None):
    h = {'apikey': A, 'Authorization': 'Bearer ' + (tok or A), 'Content-Type': 'application/json'}
    r = urllib.request.urlopen(urllib.request.Request(U + p, method=m, headers=h, data=json.dumps(body).encode() if body is not None else None)).read()
    return json.loads(r) if r else None
def cleanup():
    t = token()
    tr = req('GET', '/rest/v1/trips?select=id,album_id&title=like.QA*', tok=t)
    req('DELETE', '/rest/v1/trips?title=like.QA*', tok=t)
    al = req('GET', '/rest/v1/albums?select=id&title=like.QA*', tok=t)
    for a in al: req('DELETE', '/storage/v1/object/media', {'prefixes': [f"og/{a['id']}.jpg"]}, tok=t)
    req('DELETE', '/rest/v1/albums?title=like.QA*', tok=t)
    req('DELETE', f'/rest/v1/park_visits?visited_on=eq.{QADATE}&is_sample=eq.false', tok=t)
    return len(tr), len(al)
async def main():
    print('pre-clean', cleanup())
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for dev, vp in (('d', {'width': 1440, 'height': 900}), ('m', {'width': 390, 'height': 844})):
            ctx = await b.new_context(viewport=vp, device_scale_factor=1 if dev == 'd' else 2)
            await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1');localStorage.removeItem('dc-plan')}catch(e){}")
            pg = await ctx.new_page(); errs = []
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:200]))
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:200]))
            pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            # 1) parks map popup links
            await pg.goto(BASE + 'parks.html', wait_until='load'); await pg.wait_for_timeout(1500)
            await pg.evaluate("document.querySelector('#parkmap').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(500)
            await pg.eval_on_selector('.leaflet-marker-icon[title^="Zion National Park"]', 'e => e.click()'); await pg.wait_for_selector('.pop .plinks')
            links = await pg.eval_on_selector_all('.pop a', 'as => as.map(a => [a.textContent.trim(), a.getAttribute("href")])')
            print(dev, 'popup links', links)
            await pg.wait_for_timeout(600); await pg.screenshot(path=f'qa/{TAG}-{dev}-parks-popup.png')
            # 2) visitor planner: search add, map add, optimize, gmaps link
            await pg.goto(BASE + 'trips.html', wait_until='load'); await pg.wait_for_timeout(1200)
            for q in ('arches', 'zion', 'bryce'):
                await pg.fill('[data-tq]', q); await pg.wait_for_selector('[data-pick]'); await pg.click('[data-pick]')
            await pg.eval_on_selector('.leaflet-marker-icon[title^="Capitol Reef"]', 'e => e.click()'); await pg.wait_for_selector('.pop [data-add]'); await pg.click('.pop [data-add]')
            order0 = await pg.eval_on_selector_all('[data-stops] li[data-id] .tname b', 'b => b.map(x => x.textContent)')
            await pg.click('[data-opt]'); await pg.wait_for_timeout(300)
            order1 = await pg.eval_on_selector_all('[data-stops] li[data-id] .tname b', 'b => b.map(x => x.textContent)')
            await pg.locator('[data-stops] li[data-id] [data-down]').nth(1).click()
            await pg.wait_for_function("document.querySelector('[data-tot]').textContent.includes('behind the wheel') || document.querySelector('[data-tot]').textContent.includes('Approximate straight')", timeout=15000)
            await pg.click('[data-opt]'); await pg.wait_for_timeout(300)
            await pg.wait_for_function("document.querySelector('[data-tot]').textContent.includes('behind the wheel') || document.querySelector('[data-tot]').textContent.includes('Approximate straight')", timeout=15000)
            tot = await pg.text_content('[data-tot]'); legs = await pg.eval_on_selector_all('.leg span', 's => s.map(x => x.textContent)')
            g = await pg.get_attribute('[data-go] a', 'href')
            print(dev, 'added', order0, '\n  optimized', order1, '\n  total', tot[:120], '\n  legs', legs, '\n  gmaps', urllib.parse.unquote(g)[:220])
            print(dev, 'visitor save box:', (await pg.text_content('[data-save]'))[:70])
            await pg.screenshot(path=f'qa/{TAG}-{dev}-planner.png', full_page=False)
            await pg.evaluate("document.querySelector('#planner').scrollIntoView()"); await pg.wait_for_timeout(600)
            await pg.screenshot(path=f'qa/{TAG}-{dev}-planner-route.png', full_page=False)
            await pg.screenshot(path=f'qa/{TAG}-{dev}-trips-full.png', full_page=True)
            sw = await pg.evaluate('document.documentElement.scrollWidth'); print(dev, 'trips overflow', sw > vp['width'])
            if dev == 'd':
                # 3) admin: sign in, edit park links, save trip, make public, finish, delete
                await pg.goto(BASE + 'dashboard.html', wait_until='load')
                await pg.fill('input[name=email]', ENV['TEST_ADMIN_EMAIL']); await pg.fill('input[name=password]', ENV['TEST_ADMIN_PASSWORD'])
                await pg.click('[data-login] button[type=submit]'); await pg.wait_for_selector('.dtab', timeout=20000)
                await pg.click('.dtab[data-tab=parks]'); await pg.fill('[data-pq]', 'Zion'); await pg.wait_for_timeout(300)
                await pg.click('li[data-id] [data-links]'); await pg.wait_for_selector('[data-lf]')
                await pg.screenshot(path=f'qa/{TAG}-dash-links.png')
                await pg.fill('[data-lf] input[name=maps_url]', 'https://maps.app.goo.gl/qaTEST'); await pg.click('[data-lf] button[type=submit]'); await pg.wait_for_timeout(800)
                z = req('GET', '/rest/v1/parks?select=website,maps_url&code=eq.zion'); print('zion after edit', z)
                await pg.click('li[data-id] [data-links]'); await pg.wait_for_selector('[data-lf]'); await pg.fill('[data-lf] input[name=maps_url]', ''); await pg.click('[data-lf] button[type=submit]'); await pg.wait_for_timeout(800)
                print('zion restored', req('GET', '/rest/v1/parks?select=maps_url&code=eq.zion'))
                await pg.goto(BASE + 'trips.html?add=zion', wait_until='load'); await pg.wait_for_selector('[data-tf]')
                for q in ('bryce', 'capitol reef'):
                    await pg.fill('[data-tq]', q); await pg.wait_for_selector('[data-pick]'); await pg.click('[data-pick]')
                await pg.fill('[data-tf] input[name=title]', 'QA trip · Utah loop'); await pg.fill('[data-tf] input[name=start_date]', QADATE); await pg.fill('[data-tf] input[name=end_date]', '2031-01-12')
                await pg.fill('[data-tf] textarea', 'QA notes'); await pg.check('[data-tf] input[name=pub]')
                await pg.click('[data-tf] button[type=submit]'); await pg.wait_for_selector('[data-del]', timeout=15000)
                pub = req('GET', '/rest/v1/trips?select=title,visibility,park_ids,miles&title=like.QA*'); print('anon sees public trip', pub)
                await pg.screenshot(path=f'qa/{TAG}-admin-saved.png', full_page=False)
                await pg.uncheck('[data-tf] input[name=pub]'); await pg.click('[data-tf] button[type=submit]'); await pg.wait_for_timeout(1500)
                print('anon after private', req('GET', '/rest/v1/trips?select=title&title=like.QA*'))
                await pg.click('[data-done]'); await pg.wait_for_selector('[data-fin]')
                boxes = await pg.query_selector_all('[data-fin] input[name=s]')
                for bx in boxes[2:]: await bx.uncheck()
                await pg.screenshot(path=f'qa/{TAG}-admin-finish.png')
                await pg.click('[data-fin] button[type=submit]'); await pg.wait_for_selector('.modal a[href*="dashboard.html?tab=upload"]', timeout=15000)
                t = token()
                print('visits made', req('GET', f'/rest/v1/park_visits?select=visited_on,parks(code)&visited_on=eq.{QADATE}', tok=t))
                print('album made', req('GET', '/rest/v1/albums?select=title,visibility,start_date&title=like.QA*', tok=t), 'trip', req('GET', '/rest/v1/trips?select=status,album_id&title=like.QA*', tok=t))
                await pg.click('.modal a[href*="dashboard.html?tab=upload"]'); await pg.wait_for_selector('.dtab[aria-selected=true]', timeout=20000)
                print('dashboard opened on', await pg.text_content('.dtab[aria-selected=true] b'), '| album preselected:', await pg.evaluate("(document.querySelector('[data-u=album]')||{}).selectedOptions?.[0]?.textContent"))
                await pg.click('.dtab[data-tab=trips]'); await pg.wait_for_selector('.trow'); await pg.screenshot(path=f'qa/{TAG}-dash-trips.png')
                await pg.goto(BASE + 'trips.html', wait_until='load'); await pg.wait_for_selector('[data-open]'); await pg.click('[data-open]'); await pg.wait_for_selector('[data-del]')
                await pg.click('[data-del]'); await pg.wait_for_timeout(1500)
                print('after delete (admin view)', req('GET', '/rest/v1/trips?select=id&title=like.QA*', tok=token()))
            print(dev, 'errors', errs)
            await ctx.close()
        # mobile admin dashboard tabs fit
        await b.close()
    print('post-clean', cleanup())
    t = token()
    print('left: trips', req('GET', '/rest/v1/trips?select=id', tok=t), 'QA albums', req('GET', '/rest/v1/albums?select=id&title=like.QA*', tok=t), 'non-sample visits', req('GET', '/rest/v1/park_visits?select=id&is_sample=eq.false', tok=t), 'zion maps', req('GET', '/rest/v1/parks?select=maps_url&code=eq.zion'))
try:
    asyncio.run(main())
finally:
    print('final clean', cleanup())
