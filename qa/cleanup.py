# QA-only cleanup: deletes ALL non-sample photos/albums named QA*/non-sample visits. Only safe before Dale uploads anything.
import json, urllib.request
ENV = dict(l.strip().split('=', 1) for l in open('secrets/test-admin.env') if '=' in l)
CF = dict(l.strip().split('=', 1) for l in open('config.env') if '=' in l)
U, A = CF['SB_URL'], CF['SB_ANON']
tok = json.load(urllib.request.urlopen(urllib.request.Request(U + '/auth/v1/token?grant_type=password', data=json.dumps({'email': ENV['TEST_ADMIN_EMAIL'], 'password': ENV['TEST_ADMIN_PASSWORD']}).encode(), headers={'apikey': A, 'Content-Type': 'application/json'})))['access_token']
H = {'apikey': A, 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'}
def req(m, p, body=None):
    r = urllib.request.urlopen(urllib.request.Request(U + p, method=m, headers=H, data=json.dumps(body).encode() if body is not None else None)).read()
    return json.loads(r) if r else None
ph = req('GET', '/rest/v1/photos?select=id,path_display,path_thumb,path_original&is_sample=eq.false')
if ph:
    req('DELETE', '/storage/v1/object/media', {'prefixes': [x for p in ph for x in (p['path_display'], p['path_thumb'])]})
    o = [p['path_original'] for p in ph if p['path_original']]
    if o: req('DELETE', '/storage/v1/object/originals', {'prefixes': o})
    req('DELETE', '/rest/v1/photos?is_sample=eq.false')
al = req('GET', '/rest/v1/albums?select=id&title=like.QA*')
for a in al: req('DELETE', '/storage/v1/object/media', {'prefixes': [f"og/{a['id']}.jpg"]})
req('DELETE', '/rest/v1/albums?title=like.QA*')
req('DELETE', '/rest/v1/park_visits?is_sample=eq.false')
print('cleaned', len(ph), 'photos', len(al), 'albums')
