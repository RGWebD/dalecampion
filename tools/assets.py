import io, json, os, re, urllib.request
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import cairosvg
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(R, 'site/assets/img')
emb = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0d1714"/><circle cx="32" cy="32" r="27" fill="none" stroke="#d9a443" stroke-width="3"/><path d="M11 42 L24 25 L30 32 L37 21 L53 42 Z" fill="#d9a443"/><path d="M34.6 25.4 L37 21 L40 25.4 L37.5 24.3 Z" fill="#f3ead7"/><path d="M13 45 H51" stroke="#d9a443" stroke-width="3" stroke-linecap="round"/></svg>'''
open(os.path.join(IMG, 'favicon.svg'), 'w').write(emb)
for s, n in [(32, 'favicon-32.png'), (180, 'apple-touch-icon.png'), (512, 'icon-512.png'), (192, 'icon-192.png')]:
    cairosvg.svg2png(bytestring=emb.encode(), write_to=os.path.join(IMG, n), output_width=s, output_height=s)
# OG image from the CC0 Rainier alpenglow sample
src = Image.open(os.path.join(R, 'seed/cache/11.jpg')).convert('RGB')
W, H = 1200, 630
r = max(W / src.width, H / src.height); im = src.resize((int(src.width * r), int(src.height * r)), Image.LANCZOS)
im = im.crop(((im.width - W) // 2, (im.height - H) // 2 - 20, (im.width - W) // 2 + W, (im.height - H) // 2 - 20 + H))
ov = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(ov)
for y in range(H):
    a = int(max(0, (y - 180) / (H - 180)) ** 1.2 * 225); d.line([(0, y), (W, y)], fill=(13, 23, 20, a))
for x in range(W):
    a = int(max(0, 1 - x / 760) * 150); d.line([(x, 0), (x, H)], fill=(13, 23, 20, a))
im = Image.alpha_composite(im.convert('RGBA'), ov)
d = ImageDraw.Draw(im)
F = os.path.join(R, 'tools/Fraunces.ttf')
f1 = ImageFont.truetype(F, 104); f1.set_variation_by_axes([144, 800, 100, 0])
f2 = ImageFont.truetype(F, 52); f2.set_variation_by_axes([144, 400, 100, 1])
fm = ImageFont.truetype(os.path.join(R, 'tools/DMMono-Medium.ttf'), 22)
d.text((64, 70), 'FIELD JOURNAL · PARK PASSPORT', font=fm, fill=(217, 164, 67))
d.text((60, 300), 'Dale Campion', font=f1, fill=(243, 234, 215))
d.text((64, 430), 'Out where the trail goes.', font=f2, fill=(243, 154, 93))
d.text((64, 548), 'NATIONAL PARKS · MOUNTAINS · THE PACIFIC NORTHWEST', font=fm, fill=(201, 193, 174))
im.convert('RGB').save(os.path.join(IMG, 'og.jpg'), quality=86)
print('assets ok')
