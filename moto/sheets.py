import json, os, urllib.request, io, hashlib, time, re
from PIL import Image, ImageDraw, ImageFont
from concurrent.futures import ThreadPoolExecutor
C = json.load(open('research/commons.json'))
UA = {'User-Agent': 'RGWebD-dalecampion/1.0 (rgwebd@gmail.com)'}
os.makedirs('research/thumbs', exist_ok=True); os.makedirs('research/sheets', exist_ok=True)
def small(u): return re.sub(r'/(\d+)px-', '/330px-', u)
def get(u):
    fn = 'research/thumbs/' + hashlib.md5(u.encode()).hexdigest() + '.jpg'
    if not os.path.exists(fn):
        for i in range(3):
            try:
                open(fn, 'wb').write(urllib.request.urlopen(urllib.request.Request(small(u), headers=UA), timeout=40).read()); break
            except Exception as e: time.sleep(2)
    return fn
jobs = [x['thumb'] for v in C.values() for x in v[:10] if x.get('thumb')]
with ThreadPoolExecutor(6) as ex: list(ex.map(get, jobs))
ids = list(C.keys()); W, H = 200, 134
font = ImageFont.load_default()
for s in range(0, len(ids), 6):
    grp = ids[s:s+6]
    im = Image.new('RGB', (W*10, (H+16)*len(grp)), 'white'); d = ImageDraw.Draw(im)
    for r, k in enumerate(grp):
        d.text((4, r*(H+16)+2), k, fill='black', font=font)
        for i, x in enumerate(C[k][:10]):
            try:
                t = Image.open(get(x['thumb'])).convert('RGB'); t.thumbnail((W-4, H-4))
                im.paste(t, (i*W+2, r*(H+16)+16))
                d.rectangle([i*W+2, r*(H+16)+16, i*W+22, r*(H+16)+30], fill='yellow'); d.text((i*W+6, r*(H+16)+17), str(i), fill='black', font=font)
            except Exception as e: pass
    im.save(f'research/sheets/s{s//6:02d}.jpg', quality=70)
print('ok', len(ids))
