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
