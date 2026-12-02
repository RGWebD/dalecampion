import asyncio, sys, json, os, urllib.request
from playwright.async_api import async_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8917/'
TAG = sys.argv[2] if len(sys.argv) > 2 else 'e1'
ENV = dict(l.strip().split('=', 1) for l in open('secrets/test-admin.env') if '=' in l)
CF = dict(l.strip().split('=', 1) for l in open('config.env') if '=' in l)
def anon(p): return json.load(urllib.request.urlopen(urllib.request.Request(CF['SB_URL'] + '/rest/v1/' + p, headers={'apikey': CF['SB_ANON'], 'Authorization': 'Bearer ' + CF['SB_ANON']})))
FILES = [os.path.abspath(f'qa/upload/qa-test-{i}.jpg') for i in (1, 2, 3)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1440, 'height': 900})
        await ctx.add_init_script("try{sessionStorage.setItem('dc-intro','1')}catch(e){}")
        pg = await ctx.new_page(); errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text[:300]))
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300]))
        pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(BASE + 'dashboard.html', wait_until='load')
        await pg.fill('input[name=email]', ENV['TEST_ADMIN_EMAIL']); await pg.fill('input[name=password]', ENV['TEST_ADMIN_PASSWORD'])
        await pg.click('[data-login] button[type=submit]')
        await pg.wait_for_selector('.dtab', timeout=20000); print('login ok')
        await pg.screenshot(path=f'qa/{TAG}-dash-upload.png', full_page=True)
        await pg.select_option('[data-u=album]', '__new'); await pg.fill('[data-u=newname]', 'QA test trip · North Cascades')
        await pg.fill('[data-u=tags]', 'qa, mountains')
        await pg.set_input_files('[data-u=files]', FILES)
        try:
            await pg.wait_for_function("document.querySelector('[data-u=sum]') && /3 of 3 packed/.test(document.querySelector('[data-u=sum]').textContent)", timeout=90000)
        except Exception as e:
            print('TIMEOUT', await pg.evaluate("[...document.querySelectorAll('.uq li')].map(l=>l.innerText.replace(/\\n/g,' | '))"), await pg.text_content('[data-u=sum]'), errs); await pg.screenshot(path=f'qa/{TAG}-fail.png', full_page=True); raise
        print('upload:', await pg.text_content('[data-u=sum]'))
        await pg.screenshot(path=f'qa/{TAG}-dash-uploaded.png', full_page=True)
        # park check-off with photo: stamp Lassen, then upload into it
        await pg.click('[data-tab=parks]'); await pg.fill('[data-pq]', 'Lassen'); await pg.dispatch_event('[data-pq]', 'input')
        li = pg.locator('li[data-id]').filter(has_text='Lassen Volcanic')
        await li.locator('[data-vd]').fill('2026-09-03'); await li.locator('[data-stamp]').click()
        await pg.wait_for_selector('li.v:has-text("Lassen Volcanic")'); print('stamped lassen')
        await pg.screenshot(path=f'qa/{TAG}-dash-parks.png', full_page=False)
        await pg.locator('li[data-id]').filter(has_text='Lassen Volcanic').locator('[data-up]').click()
        await pg.wait_for_selector('[data-u=files]')
        await pg.fill('[data-u=tags]', 'qa'); await pg.set_input_files('[data-u=files]', [FILES[2]])
        await pg.wait_for_function("/1 of 1 packed/.test(document.querySelector('[data-u=sum]').textContent)", timeout=120000); print('park upload ok')
        # edit a photo
        await pg.click('[data-tab=library]'); await pg.fill('[data-l=q]', 'qa'); await pg.dispatch_event('[data-l=q]', 'input')
        await pg.locator('.lt [data-edit]').first.click(); await pg.wait_for_selector('[data-e]')
        await pg.fill('[data-e] input[name=title]', 'QA edited title'); await pg.fill('[data-e] textarea[name=story]', 'QA story text.')
        await pg.screenshot(path=f'qa/{TAG}-dash-edit.png')
        await pg.click('[data-e] button[type=submit]'); await pg.wait_for_timeout(1500); print('edit saved')
        await pg.click('[data-tab=albums]'); await pg.locator('.arow').filter(has_text='QA test trip').first.click(); await pg.wait_for_selector('[data-order] li')
        await pg.screenshot(path=f'qa/{TAG}-dash-album.png', full_page=True)
        # mobile dashboard
        m = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, storage_state=await ctx.storage_state())
        mp = await m.new_page(); merr = []; mp.on('pageerror', lambda e: merr.append(str(e)))
        await mp.goto(BASE + 'dashboard.html', wait_until='load'); await mp.wait_for_selector('.dtab', timeout=20000); await mp.wait_for_timeout(800)
        sw = await mp.evaluate('document.documentElement.scrollWidth'); await mp.screenshot(path=f'qa/{TAG}-m-dash.png', full_page=True)
        await mp.click('[data-tab=library]'); await mp.wait_for_timeout(800); sw2 = await mp.evaluate('document.documentElement.scrollWidth'); await mp.screenshot(path=f'qa/{TAG}-m-dash-lib.png')
        print('mobile dash scrollWidth', sw, sw2, merr)
        # public verification (anon)
        al = anon("albums?select=id,slug,cover_photo_id&title=like.QA*")[0]
        aps = anon(f"album_photos?select=photo_id,photos(title,taken_at,lat,lng,camera,park_id,tags)&album_id=eq.{al['id']}")
        parks = {p['id']: p['code'] for p in anon('parks?select=id,code')}
        for x in aps: ph = x['photos']; print('public photo', ph['title'], ph['taken_at'], ph['lat'], ph['camera'], parks.get(ph['park_id']), ph['tags'])
        vs = anon('park_visits?select=park_id,visited_on'); print('visits', sorted((parks[v['park_id']], v['visited_on']) for v in vs))
        pub = await ctx.new_page(); perr = []; pub.on('pageerror', lambda e: perr.append(str(e)))
        await pub.goto(BASE + 'album.html?a=' + al['slug'], wait_until='load'); await pub.wait_for_timeout(2500)
        await pub.screenshot(path=f'qa/{TAG}-pub-album.png', full_page=False)
        n = await pub.evaluate("document.querySelectorAll('#view .tile').length"); print('public album tiles', n, perr)
        await pub.goto(BASE + 'park.html?p=lavo', wait_until='load'); await pub.wait_for_timeout(2500)
        n2 = await pub.evaluate("document.querySelectorAll('#view .tile').length"); print('lassen page tiles', n2, await pub.text_content('[data-p=visits]'))
        await pub.screenshot(path=f'qa/{TAG}-pub-lassen.png', full_page=False)
        # lightbox + slideshow smoke
        await pub.locator('#view .tile').first.click(); await pub.wait_for_selector('.lbx'); await pub.keyboard.press('ArrowRight'); await pub.wait_for_timeout(600)
        await pub.screenshot(path=f'qa/{TAG}-lightbox.png'); await pub.keyboard.press('Escape')
        print('errors', errs, perr)
        await b.close()
asyncio.run(main())
