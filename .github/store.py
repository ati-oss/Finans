# Mağaza sayfası: docs/app-store/ içindeki metinleri ve ekran görüntülerini App Store Connect'e yükler.
# Hazırlanan (henüz incelemeye gönderilmemiş) sürüme yazar; tekrar çalıştırılırsa aynı şeyi baştan kurar.
import hashlib, json, os, time, urllib.request
import jwt

E, DOC = os.environ, 'docs/app-store'
tok = jwt.encode({'iss': E['ISSUER'], 'iat': int(time.time()), 'exp': int(time.time()) + 1200, 'aud': 'appstoreconnect-v1'},
                 open(E['KEY']).read(), algorithm='ES256', headers={'kid': E['KEY_ID']})
errors = []

def api(method, path, body=None):
    req = urllib.request.Request('https://api.appstoreconnect.apple.com/v1/' + path, method=method,
                                 data=json.dumps(body).encode() if body else None,
                                 headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return json.loads(raw)['data'] if raw else None
    except urllib.error.HTTPError as e:
        raise RuntimeError(f'{method} {path}: {e.code} {e.read().decode()[:800]}')

def step(name, fn):
    try: fn(); print('✓', name)
    except RuntimeError as e: errors.append(f'{name}: {e}'); print('✗', name, e)

def upsert(kind, parent_rel, parent_id, items, locale, attrs):
    have = next((x for x in items if x['attributes']['locale'] == locale), None)
    if have: api('PATCH', f'{kind}/{have["id"]}', {'data': {'type': kind, 'id': have['id'], 'attributes': attrs}}); return have['id']
    return api('POST', kind, {'data': {'type': kind, 'attributes': {'locale': locale, **attrs},
               'relationships': {parent_rel: {'data': {'type': parent_rel + 's', 'id': parent_id}}}}})['id']

meta = json.load(open(f'{DOC}/metadata.json'))
app = api('GET', 'apps?filter[bundleId]=' + E['BUNDLE_ID'])[0]
print('Uygulama:', app['attributes']['name'], '· ana dil:', app['attributes']['primaryLocale'])
EDIT = {'PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY'}
ver = next((v for v in api('GET', f'apps/{app["id"]}/appStoreVersions?limit=20') if v['attributes'].get('appStoreState') in EDIT), None)
if not ver: raise SystemExit('Düzenlenebilir bir sürüm yok (incelemede ya da yayında olabilir)')
print('Sürüm:', ver['attributes']['versionString'], ver['attributes']['appStoreState'])
info = next(i for i in api('GET', f'apps/{app["id"]}/appInfos') if i['attributes'].get('appStoreState', i['attributes'].get('state')) != 'READY_FOR_SALE')

step('Kategori: Finans', lambda: api('PATCH', f'appInfos/{info["id"]}', {'data': {'type': 'appInfos', 'id': info['id'],
     'relationships': {'primaryCategory': {'data': {'type': 'appCategories', 'id': 'FINANCE'}}}}}))
ail = api('GET', f'appInfos/{info["id"]}/appInfoLocalizations')
SETS = {'iphone': 'APP_IPHONE_67', 'ipad': 'APP_IPAD_PRO_3GEN_129'}
LDIR = {'tr': 'tr', 'en-US': 'en'}

def shots(loc_id, folder):
    sets = api('GET', f'appStoreVersionLocalizations/{loc_id}/appScreenshotSets')
    for dev, kind in SETS.items():
        s = next((x for x in sets if x['attributes']['screenshotDisplayType'] == kind), None)
        if s:
            for old in api('GET', f'appScreenshotSets/{s["id"]}/appScreenshots'): api('DELETE', f'appScreenshots/{old["id"]}')
        else:
            s = api('POST', 'appScreenshotSets', {'data': {'type': 'appScreenshotSets', 'attributes': {'screenshotDisplayType': kind},
                    'relationships': {'appStoreVersionLocalization': {'data': {'type': 'appStoreVersionLocalizations', 'id': loc_id}}}}})
        for i in range(1, 6):
            path = f'{DOC}/ekran/{folder}/{dev}-{i}.png'; blob = open(path, 'rb').read()
            sc = api('POST', 'appScreenshots', {'data': {'type': 'appScreenshots', 'attributes': {'fileName': f'{dev}-{i}.png', 'fileSize': len(blob)},
                     'relationships': {'appScreenshotSet': {'data': {'type': 'appScreenshotSets', 'id': s['id']}}}}})
            for op in sc['attributes']['uploadOperations']:
                part = blob[op['offset']:op['offset'] + op['length']]
                req = urllib.request.Request(op['url'], data=part, method=op['method'], headers={h['name']: h['value'] for h in op['requestHeaders']})
                urllib.request.urlopen(req).read()
            api('PATCH', f'appScreenshots/{sc["id"]}', {'data': {'type': 'appScreenshots', 'id': sc['id'],
                'attributes': {'uploaded': True, 'sourceFileChecksum': hashlib.md5(blob).hexdigest()}}})

for loc, m in meta.items():
    step(f'{loc} ad, alt başlık, gizlilik bağlantısı', lambda: upsert('appInfoLocalizations', 'appInfo', info['id'], ail, loc,
         {k: m[k] for k in ('name', 'subtitle', 'privacyPolicyUrl')}))
    box = {}
    # Uygulama bilgisine yeni dil eklenince Apple sürüm tarafında da o dili kendisi açıyor; listeyi yeniden oku
    vl = api('GET', f'appStoreVersions/{ver["id"]}/appStoreVersionLocalizations')
    step(f'{loc} açıklama, anahtar kelimeler', lambda: box.update(id=upsert('appStoreVersionLocalizations', 'appStoreVersion', ver['id'], vl, loc,
         {k: m[k] for k in ('description', 'keywords', 'promotionalText', 'supportUrl', 'marketingUrl')})))
    if 'id' in box: step(f'{loc} ekran görüntüleri (iPhone + iPad, 5+5)', lambda: shots(box['id'], LDIR[loc]))

if errors: raise SystemExit('\n\nYüklenemeyenler:\n' + '\n'.join(errors))
print('\nMağaza sayfası hazır.')
