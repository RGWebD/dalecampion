import json,urllib.request,urllib.parse,curated,re,html
UA={'User-Agent':'dalecampion-research/1.0 (rgwebd@gmail.com)'}
def get(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=30))
titles=[p['wiki'] for p in curated.P if p.get('wiki')]+['High Springs Historic District','High Springs, Florida']
out={}
for i in range(0,len(titles),20):
  ch=titles[i:i+20]
  d=get('https://en.wikipedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','redirects':1,'prop':'pageimages|info','inprop':'url','piprop':'thumbnail|name','pithumbsize':900,'titles':'|'.join(ch)}))
  norm={n['to']:n['from'] for n in d['query'].get('normalized',[])+d['query'].get('redirects',[])}
  for pg in d['query']['pages'].values():
    t=pg.get('title'); src=t
    while src in norm: src=norm[src]
    out[src]={'title':t,'url':pg.get('fullurl'),'thumb':pg.get('thumbnail',{}).get('source'),'file':pg.get('pageimage'),'missing':'missing' in pg}
files=[v['file'] for v in out.values() if v.get('file')]
lic={}
for i in range(0,len(files),20):
  d=get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode({'action':'query','format':'json','prop':'imageinfo','iiprop':'extmetadata|url','titles':'|'.join('File:'+f for f in files[i:i+20])}))
  for pg in d['query']['pages'].values():
    ii=(pg.get('imageinfo') or [{}])[0]; m=ii.get('extmetadata',{})
    a=re.sub('<[^>]+>','',html.unescape(m.get('Artist',{}).get('value',''))).strip()
    lic[pg['title'][5:].replace(' ','_')]={'artist':a[:80],'license':m.get('LicenseShortName',{}).get('value',''),'page':ii.get('descriptionurl')}
for k,v in out.items():
  if v.get('file'): v.update(lic.get(v['file'],{}))
json.dump(out,open('wiki.json','w'),indent=1)
for k,v in out.items(): print(k,'|',v.get('missing'),'|',bool(v.get('thumb')),'|',v.get('license'),'|',v.get('artist'))
