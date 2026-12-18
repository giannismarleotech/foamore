from pathlib import Path
import json, hashlib, urllib.request, concurrent.futures
for place,(city,files) in json.loads(Path('cities.json').read_text()).items():
 province,slug=place.split('/')
 for key,n in files.items():
  template=Path('templates')/province/str(n)/key
  out=Path('site/werkgebied')/place/key
  out.parent.mkdir(exist_ok=True,parents=True)
  out.write_text(template.read_text().replace('{slug}',slug).replace('{city}',city))
def asset(pair):
 name,sha=pair
 out=Path('site')/name
 for attempt in range(3):
  try:
   data=out.read_bytes() if out.exists() else urllib.request.urlopen('https://foamoredetailing.be/'+name,timeout=30).read()
   if hashlib.sha256(data).hexdigest()!=sha: raise ValueError(name)
   out.parent.mkdir(exist_ok=True,parents=True)
   out.write_bytes(data)
   return
  except Exception:
   if attempt==2:raise
with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(asset,json.loads(Path('media.json').read_text()).items()))
Path("site/_routes.json").write_text('{"version":1,"include":["/api/*"],"exclude":[]}')

# Foamoré monogram for installed clients
import struct,zlib
def icon(n):
 def chunk(t,v):return struct.pack('>I',len(v))+t+v+struct.pack('>I',zlib.crc32(t+v))
 data=bytearray()
 for y in range(n):
  data.append(0)
  for x in range(n):
   u,v=x*100/n,y*100/n
   mark=(34<u<44 and 21<v<79 or 27<u<73 and 21<v<26 or 67<u<73 and 24<v<36 or 42<u<60 and 46<v<51 or 57<u<61 and 40<v<58 or 27<u<53 and 75<v<79)
   data.extend((int(255-v*.7),int(238-v),int(189-v*1.25)) if mark else (18,18,17))
 Path(f'site/dashboard/icon-{n}.png').write_bytes(bytes.fromhex('89504e470d0a1a0a')+chunk(b'IHDR',struct.pack('>2I5B',n,n,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(data,9))+chunk(b'IEND',b''))
for n in (180,192,512):icon(n)
import base64,tarfile,io
raw=urllib.request.urlopen('https://registry.npmjs.org/jspdf/-/jspdf-4.2.1.tgz',timeout=45).read()
if 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()!='sha512-YyAXyvnmjTbR4bHQRLzex3CuINCDlQnBqoSYyjJwTP2x9jDLuKDzy7aKUl0hgx3uhcl7xzg32agn5vlie6HIlQ==':raise ValueError('PDF library checksum')
with tarfile.open(fileobj=io.BytesIO(raw)) as archive:
 Path('site/dashboard/pdf.js').write_bytes(archive.extractfile('package/dist/jspdf.umd.min.js').read())
 Path('site/dashboard/jspdf-LICENSE.txt').write_bytes(archive.extractfile(next(n for n in archive.getnames() if n.lower().startswith('package/license'))).read())
raw=urllib.request.urlopen('https://registry.npmjs.org/jspdf-autotable/-/jspdf-autotable-5.0.9.tgz',timeout=45).read()
if 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()!='sha512-wIOG2ggjG6Y7qvqjgFACZZeu+oHxoxrhwCn1lTMxjPhojLVVvu2U2yS2srVCYl0CXe6pqiG/jQMIIS0CFn1ssw==':raise ValueError('PDF library checksum')
with tarfile.open(fileobj=io.BytesIO(raw)) as archive:
 Path('site/dashboard/tables.js').write_bytes(archive.extractfile('package/dist/jspdf.plugin.autotable.min.js').read())
 Path('site/dashboard/jspdf-autotable-LICENSE.txt').write_bytes(archive.extractfile(next(n for n in archive.getnames() if n.lower().startswith('package/license'))).read())
