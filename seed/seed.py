import json,re,os,io,uuid,urllib.request,urllib.parse,hashlib
from PIL import Image
ENV=dict(l.strip().split('=',1) for l in open('config.env') if '=' in l)
URL=ENV['SB_URL'];ANON=ENV['SB_ANON'];TOK=open('secrets/token').read().strip()
UA={'User-Agent':'RGWebD-dalecampion/1.0 (RGWebD@users.noreply.github.com)'}
it={r['id']:r for r in json.load(open('research/items.json'))}
def api(method,path,body=None,headers=None,raw=None,ctype='application/json'):
    h={'apikey':ANON,'Authorization':'Bearer '+TOK,'Content-Type':ctype}
    h.update(headers or {})
    data=raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req=urllib.request.Request(URL+path,data=data,method=method,headers=h)
    try:
        r=urllib.request.urlopen(req,timeout=120).read()
    except urllib.error.HTTPError as e:
        raise SystemExit(f'{method} {path} {e.code} {e.read()[:300]}')
    return json.loads(r) if r else None
parks={p['code']:p['id'] for p in api('GET','/rest/v1/parks?select=id,code')}
ALB=[
 dict(slug='sample-mount-rainier',title='Mount Rainier: Paradise to Sunrise',subtitle='Sample album · wildflower meadows, glaciers and a marmot or two',park='mora',state='WA',start='2025-07-18',end='2025-07-21',
  story="This is a sample trip so the site has something to show on day one. Delete it from the dashboard once your own Rainier photos are in.\n\nParadise in late July is wall-to-wall lupine and paintbrush, and the mountain makes its own weather. Mornings are the move.",
  photos=[(10,'The mountain, clear as a bell','Rainier from Silver Queen Peak.',['mountains','sunrise']),(8,'Paradise meadows','Lupine and paintbrush under the summit.',['mountains','wildflowers']),(11,'Last light','Alpenglow from the west side.',['mountains','sunset']),(9,'Crystal Mountain ridge','Winter view north of the Crystal Mountain summit.',['mountains','snow']),(0,'Trailside neighbor','A Columbian black-tailed deer near Paradise.',['wildlife']),(3,'Hoary marmot','Sunning on a granite slab.',['wildlife'])]),
 dict(slug='sample-olympic-coast',title='Olympic Coast: Sea Stacks & Driftwood',subtitle='Sample album · Second Beach, Kalaloch and South Beach',park='olym',state='WA',start='2025-06-09',end='2025-06-10',
  story="A sample album. The Olympic coast is driftwood the size of school buses, tide pools and sea stacks that show up out of the fog one at a time.",
  photos=[(45,'Second Beach at low tide','Sea stacks doubled in the wet sand.',['coast','water']),(44,'Quawli Point stack','Reflections after the tide went out.',['coast','water']),(38,'Crescent Rock','Morning on Second Beach.',['coast']),(41,'Driftwood gate','Root wads stacked by winter storms.',['coast','forest']),(47,'South Beach logs','Bleached and smooth.',['coast']),(31,'Kalaloch','Driftwood under the bluff.',['coast'])]),
 dict(slug='sample-crater-lake',title='Crater Lake: Around the Rim',subtitle='Sample album · the bluest water in America',park='crla',state='OR',start='2025-10-28',end='2025-10-28',
  story="A sample album. The first snow had already dusted the rim. We drove Rim Drive clockwise and stopped at nearly every pullout.",
  photos=[(60,'Wizard Island','From the west rim.',['water','mountains']),(52,'That blue','Summer view over the caldera.',['water']),(67,'Island in the snow','Late October, first dusting.',['water','snow']),(63,'Watchman Peak','Snow on the summit trail.',['mountains','snow']),(56,'Rim view','Whitebark pines on the edge.',['water','forest']),(69,'Rim Drive','The road out.',['road','snow'])]),
 dict(slug='sample-oregon-gorge-coast',title='Oregon: Gorge, Hood & Haystack Rock',subtitle='Sample album · waterfalls, a volcano and the coast',park=None,state='OR',start='2025-10-30',end='2025-10-31',
  story="A sample album that isn't tied to a national park, to show how a regular road trip looks. Waterfall Alley in fall color, Mount Hood, then out to Cannon Beach.",
  photos=[(109,'Multnomah Falls','Fall color at the Benson Bridge.',['waterfalls','forest']),(107,'Horsetail Falls','Right off the Historic Columbia River Highway.',['waterfalls']),(112,"Shepperd's Dell",'A short walk down from the highway.',['waterfalls','forest']),(123,'Mount Hood','Late summer from the south side.',['mountains']),(201,'Haystack Rock','Low tide at Cannon Beach.',['coast','water']),(199,'Cannon Beach','The Needles and Haystack Rock.',['coast'])]),
 dict(slug='sample-yellowstone-tetons',title='Yellowstone & the Tetons',subtitle='Sample album · geysers, bison and the Teton skyline',park='yell',state='WY',start='2025-06-10',end='2025-06-14',
  story="A sample album that covers two parks on one trip. Photos can belong to more than one park or album.",
  photos=[(156,'Grand Prismatic','Bacterial mats in orange and rust.',['geothermal']),(158,'Old Faithful','Right on schedule.',['geothermal']),(169,'Opal Pool','Midway Geyser Basin.',['geothermal','water']),(136,'Bison','Lamar Valley regular.',['wildlife']),(135,'Pronghorn','Fastest thing in the park.',['wildlife']),(162,'Mount Moran','Teton Range from the east.',['mountains','water'])]),
 dict(slug='sample-glacier',title='Glacier: Going-to-the-Sun',subtitle='Sample album · Grinnell Glacier and the Highline Trail',park='glac',state='MT',start='2025-07-20',end='2025-07-22',
  story="A sample album. Glacier's high country, with a marmot that would not leave the trail.",
  photos=[(100,'Grinnell Glacier overlook','Upper Grinnell Lake and the glacier.',['mountains','water']),(101,'Highline Trail','The Garden Wall.',['mountains','trail']),(102,'Hoary marmot','Not even a little shy.',['wildlife']),(104,'White-tailed doe','Browsing near the trail.',['wildlife'])]),
]
def clean(h): return re.sub(r'\s+',' ',re.sub('<[^>]+>','',h or '')).strip()
def pdate(s):
    m=re.search(r'(\d{4})-(\d{2})-(\d{2})',s or '')
    return m and f'{m.group(1)}-{m.group(2)}-{m.group(3)}T12:00:00Z'
os.makedirs('seed/cache',exist_ok=True)
for a in ALB:
    pids=[]
    for pos,(iid,title,cap,tags) in enumerate(a['photos']):
        r=it[iid]; fn=f'seed/cache/{iid}.jpg'
        if not os.path.exists(fn):
            open(fn,'wb').write(urllib.request.urlopen(urllib.request.Request(r['thumb'],headers=UA),timeout=60).read())
        im=Image.open(fn).convert('RGB')
        pid=str(uuid.uuid4())
        disp=im.copy();disp.thumbnail((2048,2048),Image.LANCZOS);b1=io.BytesIO();disp.save(b1,'WEBP',quality=82,method=6)
        th=im.copy();th.thumbnail((720,720),Image.LANCZOS);b2=io.BytesIO();th.save(b2,'WEBP',quality=78,method=6)
        dom=th.resize((1,1),Image.BOX).getpixel((0,0));dom='#%02x%02x%02x'%dom
        pd=f'samples/{pid}/display.webp';pt=f'samples/{pid}/thumb.webp'
        api('POST','/storage/v1/object/media/'+pd,raw=b1.getvalue(),ctype='image/webp',headers={'x-upsert':'true','cache-control':'31536000'})
        api('POST','/storage/v1/object/media/'+pt,raw=b2.getvalue(),ctype='image/webp',headers={'x-upsert':'true','cache-control':'31536000'})
        park=a['park']
        if a['slug']=='sample-yellowstone-tetons' and iid==162: park='grte'
        lic=r['lic'];art=clean(r['artist']).replace('Please attribute as: ','')[:80]
        row=dict(id=pid,path_display=pd,path_thumb=pt,width=disp.width,height=disp.height,bytes_total=len(b1.getvalue())+len(b2.getvalue()),title=title,caption=cap,taken_at=pdate(r['date']) or a['start']+'T12:00:00Z',
          lat=float(r['lat']) if r['lat'] else None,lng=float(r['lng']) if r['lng'] else None,state=a['state'],tags=tags+['sample'],park_id=parks.get(park) if park else None,
          credit=f"{art} · Wikimedia Commons · {lic}",credit_url=r['page'],license=lic,is_sample=True,dominant=dom)
        row['gps_lat']=row['lat'];row['gps_lng']=row['lng']
        api('POST','/rest/v1/photos',body=row,headers={'Prefer':'return=minimal'})
        pids.append(pid); print('photo',iid,title)
    alb=dict(slug=a['slug'],title=a['title'],subtitle=a['subtitle'],story=a['story'],cover_photo_id=pids[0],visibility='public',allow_download=False,start_date=a['start'],end_date=a['end'],park_id=parks.get(a['park']) if a['park'] else None,is_sample=True,sort=ALB.index(a))
    res=api('POST','/rest/v1/albums',body=alb,headers={'Prefer':'return=representation'})
    aid=res[0]['id']
    api('POST','/rest/v1/album_photos',body=[dict(album_id=aid,photo_id=p,position=i) for i,p in enumerate(pids)],headers={'Prefer':'return=minimal'})
    print('album',a['slug'])
visits=[('mora','2025-07-19'),('olym','2025-06-09'),('crla','2025-10-28'),('yell','2025-06-11'),('grte','2025-06-14'),('glac','2025-07-21')]
api('POST','/rest/v1/park_visits',body=[dict(park_id=parks[c],visited_on=d,note='Sample check-off. Remove samples from the dashboard.',is_sample=True) for c,d in visits],headers={'Prefer':'return=minimal'})
print('visits ok')
