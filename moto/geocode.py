import json, urllib.request, urllib.parse, time, sys, os
UA = {'User-Agent': 'RGWebD-dalecampion/1.0 (rgwebd@gmail.com)'}
cache = json.load(open('research/geocode.json')) if os.path.exists('research/geocode.json') else {}
def geo(q):
    if q in cache: return cache[q]
    u = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({'q': q, 'format': 'jsonv2', 'limit': 1, 'countrycodes': 'us,ca'})
    d = json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30)); time.sleep(1.1)
    cache[q] = [float(d[0]['lat']), float(d[0]['lon']), d[0].get('display_name','')[:80]] if d else None
    json.dump(cache, open('research/geocode.json', 'w'), indent=0)
    return cache[q]
if __name__ == '__main__':
    for q in sys.argv[1:]: print(q, '->', geo(q))
