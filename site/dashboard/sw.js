self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.mode==='navigate'&&u.origin===location.origin&&u.pathname.startsWith('/dashboard/')){
 e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Foamoré</title><body style="background:#111110;color:white;padding:12vh 8%;font:17px system-ui"><h2>Foamoré</h2><p>Geen verbinding. Maak verbinding met internet om je gegevens te openen.</p><a style="color:#e5c486" href="/dashboard/">Opnieuw proberen</a></body></html>',{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'}})))
 }
})
