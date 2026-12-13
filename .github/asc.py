# App Store Connect API: geçici dağıtım sertifikası + App Store profili aç (create) ya da sil (cleanup).
import base64, json, os, sys, time, urllib.request
import jwt
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID

E, T = os.environ, os.environ['RUNNER_TEMP']
tok = jwt.encode({'iss': E['ISSUER'], 'iat': int(time.time()), 'exp': int(time.time()) + 1200, 'aud': 'appstoreconnect-v1'},
                 open(E['KEY']).read(), algorithm='ES256', headers={'kid': E['KEY_ID']})

def api(method, path, body=None):
    req = urllib.request.Request('https://api.appstoreconnect.apple.com/v1/' + path, method=method,
                                 data=json.dumps(body).encode() if body else None,
                                 headers={'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read()
            return json.loads(raw)['data'] if raw else None
    except urllib.error.HTTPError as e:
        raise SystemExit(f'{method} {path}: {e.code} {e.read().decode()[:600]}')

def env(**kv):
    with open(E['GITHUB_ENV'], 'a') as f:
        f.writelines(f'{k}={v}\n' for k, v in kv.items())

if sys.argv[1] == 'cleanup':
    bad = []
    for kind, i in (('profiles', E.get('PROFILE_ID')), ('certificates', E.get('CERT_ID'))):
        if not i: continue
        try: api('DELETE', f'{kind}/{i}')
        except SystemExit as e: bad.append(str(e))  # biri olmasa da öbürünü sil
    raise SystemExit('\n'.join(bad) or None)

bid = E['BUNDLE_ID']
ids = [d for d in api('GET', 'bundleIds?filter[identifier]=' + bid) if d['attributes']['identifier'] == bid]
if not ids: raise SystemExit(f'Bundle ID {bid} developer.apple.com > Identifiers listesinde yok')
if not api('GET', 'apps?filter[bundleId]=' + bid): raise SystemExit(f"App Store Connect'te {bid} için uygulama kaydı yok")
team = ids[0]['attributes']['seedId']

key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
csr = x509.CertificateSigningRequestBuilder().subject_name(x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'Filiz CI')])).sign(key, hashes.SHA256())
cert = api('POST', 'certificates', {'data': {'type': 'certificates', 'attributes': {
    'certificateType': 'DISTRIBUTION', 'csrContent': csr.public_bytes(serialization.Encoding.PEM).decode()}}})
env(CERT_ID=cert['id'], TEAM=team)
der = x509.load_der_x509_certificate(base64.b64decode(cert['attributes']['certificateContent']))
open(f'{T}/ci.p12', 'wb').write(pkcs12.serialize_key_and_certificates(b'ci', key, der, None,
    # macOS 'security import' eski (3DES/SHA1) p12 biçimini istiyor
    serialization.PrivateFormat.PKCS12.encryption_builder().kdf_rounds(50000)
    .key_cert_algorithm(pkcs12.PBES.PBESv1SHA1And3KeyTripleDESCBC).hmac_hash(hashes.SHA1()).build(b'ci')))

name = f"Filiz CI {E.get('GITHUB_RUN_ID', int(time.time()))}"
prof = api('POST', 'profiles', {'data': {'type': 'profiles', 'attributes': {'name': name, 'profileType': 'IOS_APP_STORE'},
    'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': ids[0]['id']}},
                      'certificates': {'data': [{'type': 'certificates', 'id': cert['id']}]}}}})
env(PROFILE_ID=prof['id'], PROFILE_NAME=name, PROFILE_UUID=prof['attributes']['uuid'])
open(f'{T}/ci.mobileprovision', 'wb').write(base64.b64decode(prof['attributes']['profileContent']))
print('Takım:', team, '· profil:', name)
