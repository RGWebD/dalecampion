import json, os, io, urllib.request
from PIL import Image, ImageDraw, ImageFont
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = dict(l.strip().split('=', 1) for l in open(os.path.join(R, 'config.env')) if '=' in l)
URL, ANON, TOK = ENV['SB_URL'], ENV['SB_ANON'], open(os.path.join(R, 'secrets/token')).read().strip()
H = {'apikey': ANON, 'Authorization': 'Bearer ' + TOK}
get = lambda p: json.load(urllib.request.urlopen(urllib.request.Request(URL + '/rest/v1/' + p, headers=H)))
F = os.path.join(R, 'tools/Fraunces.ttf'); M = os.path.join(R, 'tools/DMMono-Medium.ttf')
MO = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split()
for a in get('albums?select=id,title,cover_photo_id,start_date&is_sample=eq.true'):
    p = get(f"photos?select=path_display&id=eq.{a['cover_photo_id']}")[0]
    src = Image.open(io.BytesIO(urllib.request.urlopen(URL + '/storage/v1/object/public/media/' + p['path_display']).read())).convert('RGB')
    W, Hh = 1200, 630; r = max(W / src.width, Hh / src.height); im = src.resize((int(src.width * r) + 1, int(src.height * r) + 1), Image.LANCZOS)
    im = im.crop(((im.width - W) // 2, (im.height - Hh) // 2, (im.width - W) // 2 + W, (im.height - Hh) // 2 + Hh)).convert('RGBA')
    ov = Image.new('RGBA', (W, Hh)); d = ImageDraw.Draw(ov)
    for y in range(Hh): d.line([(0, y), (W, y)], fill=(13, 23, 20, int(max(0, (y - 200) / (Hh - 200)) * 225)))
    im = Image.alpha_composite(im, ov); d = ImageDraw.Draw(im)
    fs = 76
    while True:
        f = ImageFont.truetype(F, fs); f.set_variation_by_axes([144, 800, 100, 0])
        if d.textlength(a['title'], font=f) <= 1080 or fs <= 40: break
        fs -= 4
    d.text((60, 540 - fs), a['title'], font=f, fill=(243, 234, 215))
    y, m = a['start_date'][:4], int(a['start_date'][5:7])
    d.text((62, 566), f"DALE CAMPION · FIELD JOURNAL · {MO[m-1]} {y}", font=ImageFont.truetype(M, 24), fill=(217, 164, 67))
    b = io.BytesIO(); im.convert('RGB').save(b, 'JPEG', quality=86)
    req = urllib.request.Request(f"{URL}/storage/v1/object/media/og/{a['id']}.jpg", data=b.getvalue(), method='POST', headers={**H, 'Content-Type': 'image/jpeg', 'x-upsert': 'true'})
    urllib.request.urlopen(req); print('og', a['title'])
