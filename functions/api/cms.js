import {createHash,randomUUID} from 'node:crypto'
const digest=x=>createHash("sha256").update(x).digest("hex")
async function foamDomainReady(env){
 if(!env.BREVO_API_KEY)return false
 const domain='foamoredetailing.be'
 const status=[]
 for(const suffix of ['/'+domain,'']){
  try{
   const res=await fetch('https://api.brevo.com/v3/senders/domains'+suffix,{headers:{'api-key':env.BREVO_API_KEY,accept:'application/json'},signal:AbortSignal.timeout(7000)})
   if(!res.ok){const detail=await res.json().catch(()=>({}))
    status.push({http:res.status,code:String(detail.code||'').replace(/[^a-z_]/gi,'').slice(0,32),reason:/\bip\b/i.test(detail.message)?'IP':/permission|scope|access/i.test(detail.message)?'permission':'other'})
    continue}
   const data=await res.json()
   const d=suffix?data:(data.domains||[]).find(x=>(x.domain_name||x.domainName||x.name||x.domain)===domain)
   const correct=d&&(d.domain_name||d.domainName||d.name||d.domain||domain)===domain
   if(correct&&d.authenticated===true&&d.verified===true)return true
   status.push({found:!!correct,keys:Object.keys(d||data).slice(0,12),auth:d?.authenticated===true,verified:d?.verified===true})
   if(correct&&d.authenticated===false)break
  }catch(e){status.push(e.name)}
 }
 await env.DB.prepare("INSERT OR REPLACE INTO studio(k,v) VALUES('mailDomainFailure',?)").bind(JSON.stringify({time:new Date().toISOString(),status})).run().catch(()=>{})
 return false
}
const foamSender={name:'Foamoré Detailing',email:'info@foamoredetailing.be'}
const foamIdentity={sender:foamSender,replyTo:foamSender.email}
function verifyBrand(...fields){
 const visible=fields.join(' ').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&euml;|&#235;|&#xeb;|%c3%ab/gi,'e')
 if(/maelys|maëlys|{{\s*(?:account|organization|sender)\b/i.test(visible))throw Error('Unexpected campaign brand')
}
async function checkFoamDraft(env,id){
 const res=await fetch('https://api.brevo.com/v3/emailCampaigns/'+encodeURIComponent(id),{headers:{'api-key':env.BREVO_API_KEY,accept:'application/json'}})
 if(!res.ok)throw Error('Cannot verify campaign')
 const draft=await res.json()
 if(draft.id!==id||draft.status!=='draft'||draft.sender?.email!==foamSender.email||draft.sender?.name!==foamSender.name||draft.replyTo!==foamSender.email||!draft.htmlContent)throw Error('Unexpected campaign identity')
 verifyBrand(draft.subject,draft.htmlContent,draft.header,draft.footer,draft.previewText)
}
function foamMail({title,body,photo,link,button,category,sign}){
 return `<div style="max-width:580px;margin:16px auto;text-align:left;background:#f8f6f1;color:#242321;font:16px/1.6 Arial,sans-serif;overflow-wrap:anywhere;border-radius:12px;overflow:hidden">
<div style="background:#101112;text-align:center;padding:26px 12px 22px;border-bottom:3px solid #d5b16a"><div style="font:normal 25px Georgia,serif;color:#ead19a;letter-spacing:4px">FOAMORÉ</div><div style="font:10px Arial,sans-serif;color:#f5eee0;letter-spacing:5px;margin-top:5px">DETAILING · LAARNE</div></div>
${photo?'<img src="'+photo+'" width="580" alt="Foamoré Detailing" style="display:block;width:100%;max-width:100%;height:auto;max-height:300px;object-fit:cover;border:0">':''}
<div style="padding:26px 7% 30px">
<div style="font:bold 11px/1.5 Arial,sans-serif;color:#805d25;text-transform:uppercase;letter-spacing:2px">${category}</div>
<div style="font:normal 30px/1.17 Georgia,serif;color:#161719;margin:10px 0 20px">${title}</div>
<div style="font:16px/1.65 Arial,sans-serif;color:#343432">${body}</div>
${link?'<div style="margin-top:24px"><a target="_blank" rel="noopener" style="display:inline-block;background:#181818;color:#f7d797;border-radius:6px;padding:14px 19px;font:bold 15px/1.4 Arial,sans-serif;text-decoration:none" href="'+link+'">'+button+' &nbsp;→</a></div>':''}
${sign?'<div style="margin-top:23px;border-top:1px solid #d9d2c3;padding-top:16px;font:italic 20px Georgia,serif;color:#4f402a">'+sign+'</div>':''}</div>
<div style="text-align:center;background:#171819;color:#dedbd4;font:13px/1.7 Arial,sans-serif;padding:20px 10px"><strong style="color:#e4c384">Foamoré Detailing</strong><br>Nerenweg 41, unit B4 · 9270 Laarne<br><a style="color:#eee" href="mailto:info@foamoredetailing.be">info@foamoredetailing.be</a><br><a style="color:#ccc" href="{{ unsubscribe }}">Uitschrijven</a></div></div>`
}
export async function onRequest({request:req,env,waitUntil}){
const stmt=(q,...args)=>env.DB.prepare(q).bind(...args)
const store={
 get:async k=>(await stmt('SELECT v FROM studio WHERE k=?',k).first())?.v,
 set:(k,v)=>stmt('INSERT OR REPLACE INTO studio(k,v) VALUES(?,?)',k,v).run(),
 setJSON:(k,v)=>store.set(k,JSON.stringify(v)),
 delete:k=>stmt('DELETE FROM studio WHERE k=?',k).run()
}
const url=new URL(req.url), op=url.searchParams.get('op')
const reply=(data,status=200,extra={})=>Response.json(data,{status,headers:{'Cache-Control':'private,no-store',...extra}})
const read=key=>store.get(key).then(x=>x?JSON.parse(x):null)
async function setupMarketing(){
 const job=await stmt("UPDATE studio SET v='running' WHERE k='brevoSetup' AND v='pending'").run()
 if(!job.meta.changes)return
 let step='campaigns'
 try{
 const api=async(path,payload)=>{
 const r=await fetch('https://api.brevo.com/v3/'+path,{method:payload?'POST':'GET',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(payload)})
 if(!r.ok)throw Error(String(r.status))
 return r.json()
 }
 await api('emailCampaigns?limit=1')
 step='folders'
 const name='Foamoré Detailing CRM'
 const folders=await api('contacts/folders?limit=50')
 const folder=folders.folders.find(f=>f.name===name)||await api('contacts/folders',{name})
 if(!Number.isSafeInteger(folder.id)||folder.id<1)throw Error()
 step='verify'
 if((await api('contacts/folders/'+folder.id)).name!==name)throw Error()
 await store.set('brevoFolder',String(folder.id))
 await store.set('brevoSetup','ready')
 }catch(e){await store.set('brevoSetup',step+' '+(Number(e.message)||'error'))}
}
if(op==='nieuwsbrief'){
 const html=(body,status=200)=>new Response('<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Nieuwsbrief · Foamoré Detailing</title><style>body{background:#101010;color:#faf8f3;font:17px/1.5 system-ui;margin:0;padding:7vh 6vw}main{max-width:440px;margin:auto}b,a{color:#dfbf84}b{letter-spacing:3px}input[type=email],button{display:block;width:100%;padding:14px;border:1px solid #736449;border-radius:10px;font:inherit;box-sizing:border-box;margin:10px 0 20px}button{background:#dfbf84;cursor:pointer;font-weight:650}input[type=checkbox]{width:19px;height:19px;vertical-align:middle}</style><main><b>FOAMORÉ DETAILING</b>'+body+'<p><a href="https://foamoredetailing.be/">Terug naar Foamoré</a></p></main></html>',{status,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'"}})
 const form='<h1>Nieuws uit de werkplaats</h1><p>Ontvang onderhoudstips voor je wagen en acties van Foamoré.</p><form method="post" action="/api/cms?op=nieuwsbrief"><label>E-mailadres<input type="email" name="email" autocomplete="email" required maxlength="254"></label><input hidden name="website"><label><input type="checkbox" name="toestemming" value="ja" required> Ik wil de nieuwsbrief van Foamoré Detailing ontvangen. Ik kan me via elke mail uitschrijven.</label><button>Inschrijven</button></form>'
 if(req.method==='GET')return html(form)
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||Number(req.headers.get('content-length')||9999)>2048)return reply({},403)
 const data=await req.formData(),email=String(data.get('email')||'').trim().toLowerCase()
 if(data.get('website')||data.get('toestemming')!=='ja'||email.length>254||!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email))return html('<p>Controleer je e-mailadres en vink de toestemming aan.</p>'+form,400)
 const now=new Date(),date=now.toLocaleDateString('sv-SE',{timeZone:'Europe/Brussels'})
 const key='inbox/news-'+digest(email),ip=digest(date+'|'+req.headers.get('cf-connecting-ip'))
 const v=JSON.stringify({naam:email,email,date,dienst:'Nieuwsbrief',bericht:'Inschrijving via website met toestemming op '+now.toISOString()+'. Controleer het adres vóór activatie.',ip})
 const result=await stmt("INSERT OR IGNORE INTO studio(k,v) SELECT ?,? WHERE (SELECT COUNT(*) FROM studio WHERE k GLOB 'inbox/news-*' AND json_extract(v,'$.ip')=?)<8",key,v,ip).run()
 if(!result.meta.changes&&!await store.get(key))return html('<h1>Probeer het later opnieuw</h1>',429)
 return html('<h1>Bedankt!</h1><p>Je aanvraag voor de nieuwsbrief is ontvangen.</p>')
}
if(op==='live'){
 if(env.BREVO_API_KEY&&(await store.get('brevoSetup'))==='pending')waitUntil(setupMarketing())
 return reply(await read('live')||{})
}
if(op==='photo'){
 const id=url.searchParams.get('id')
 if(!/^[a-f0-9-]{36}$/.test(id))return reply({},400)
 const file=await store.get('img/'+id,{type:'arrayBuffer'})
 return file?new Response(new Uint8Array(file),{headers:{'Content-Type':'image/webp','Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff'}}):reply({},404)
}
if(op==='planning'&&['GET','HEAD'].includes(req.method)){
 const key=url.searchParams.get('key')
 const hash=await store.get('calendarHash')
 if(!key||!hash||(digest(key)!==hash&&key!==digest('apple:'+hash)))return reply({},404)
 const state=await stmt("SELECT v,rev FROM studio WHERE k='crm'").first()
 const rows=state?JSON.parse(state.v):[],ids=new Set(rows.map(r=>r.id))
 const inbox=await stmt("SELECT k,v FROM studio WHERE k LIKE 'inbox/%' ORDER BY rowid DESC LIMIT 500").all()
 for(const {k,v} of inbox.results)if(!ids.has(k)){
 const r=JSON.parse(v);rows.push({id:k,date:r.date,name:r.naam,status:'Aanvraag'})
 }
 const clean=v=>String(v||'').replace(/[\x00-\x1f]/g,' ').replace(/[\\,;]/g,'\\$&')
 const fmt=t=>new Date(t).toISOString().slice(0,19).replace(/[-:]/g,'')
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Foamore//Agenda//NL','X-WR-CALNAME:Foamoré planning','X-WR-TIMEZONE:Europe/Brussels','BEGIN:VTIMEZONE','TZID:Europe/Brussels','BEGIN:STANDARD','DTSTART:19961027T030000','RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU','TZOFFSETFROM:+0200','TZOFFSETTO:+0100','END:STANDARD','BEGIN:DAYLIGHT','DTSTART:19960331T020000','RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU','TZOFFSETFROM:+0100','TZOFFSETTO:+0200','END:DAYLIGHT','END:VTIMEZONE']
 for(const r of rows){
 if(r.done||!['Taak','Herinnering','Gepland','Aanvraag','Campagne','Afgewerkt'].includes(r.status)||!/^\d{4}-\d\d-\d\d$/.test(r.date))continue
 const timed=/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)
 const start=Date.parse(r.date+'T'+(timed?r.time:'00:00')+':00Z')
 if(!Number.isFinite(start))continue
 const title=['Taak','Herinnering'].includes(r.status)?r.action:r.status==='Gepland'?'Boeking':r.status
 lines.push('BEGIN:VEVENT','UID:'+digest(r.id)+'@foamoredetailing.be','SEQUENCE:'+(state?.rev||0),'DTSTAMP:'+fmt(Date.now())+'Z','CLASS:PRIVATE','SUMMARY:'+clean([title,r.name,r.status==='Gepland'?r.service:''].filter(Boolean).join(' · ')))
 if(timed){
 lines.push('DTSTART;TZID=Europe/Brussels:'+fmt(start),'DURATION:PT'+(['Taak','Herinnering'].includes(r.status)?15:Math.max(1,Math.round((r.hours||1)*60)))+'M')
 if(['Taak','Herinnering'].includes(r.status)||r.status==='Gepland')lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Foamore','TRIGGER:'+(['Taak','Herinnering'].includes(r.status)?'PT0S':'-PT15M'),'END:VALARM')
 }else lines.push('DTSTART;VALUE=DATE:'+fmt(start).slice(0,8))
 if(!timed||r.status!=='Gepland')lines.push('TRANSP:TRANSPARENT')
 lines.push('END:VEVENT')
 }
 lines.push('END:VCALENDAR','')
 const ics=lines.map(l=>l.match(/.{1,18}/gu)?.join('\r\n ')||'').join('\r\n')
 return new Response(req.method==='HEAD'?null:ics,{headers:{'Content-Type':'text/calendar; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex','Content-Disposition':'inline; filename="foamore.ics"'}})
}
if(req.method!=='POST'||req.headers.get('origin')!==url.origin)return reply({},403)
const localDay=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Brussels'})
if(op==='hit'){
 const s=await req.text()
 if(s.length>256)return reply({},400)
 const {page,source,event}=JSON.parse(s)||{}
 if(!['view','tel','mail','whatsapp'].includes(event)||!['Intern','Facebook','Instagram','Google','Overige','Direct'].includes(source))return reply({},400)
 const section=['home','advies','lakcorrectie','car-detailing','keramische-coating','ppf','wrapping','interieurreiniging','new-car-protection','werkgebied','realisaties'].includes(page)?page:'overige'
 const k=['stats',localDay(),event,section,source].join('/')
 await stmt("INSERT INTO studio(k,v) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET v=CAST(v AS INTEGER)+1",k).run()
 return reply({})
}
if(op==='inquiry'){
 const f=await req.formData()
 if(f.get('website'))return reply({})
 const data=Object.fromEntries(['naam','telefoon','email','wagen','bericht','coatingpakket','dienst'].map(k=>[k,f.getAll(k).join(', ').slice(0,2000)]))
 if(!data.naam.trim()||!(data.telefoon||data.email))return reply({},400)
 await store.setJSON('inbox/'+randomUUID(),{...data,date:localDay()})
 return reply({})
}
const ttl=op==='login'&&url.searchParams.get('remember')==='1'?2592000:28800
const cookie=v=>({'Set-Cookie':'__Host-studio='+v+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(v?ttl:0)})
if(op==='login'){
 const login=await req.json().catch(()=>null)
 if(login?.email?.toLowerCase?.()!=='info@foamoredetailing.be'||typeof login.password!=='string'||login.password.length>256)return reply({},401)
 const [salt,expected]=(await store.get('authV2')||'').split('.')
 if(!expected)return reply({},503)
 const enc=new TextEncoder()
 const material=await crypto.subtle.importKey('raw',enc.encode(login.password),'PBKDF2',false,['deriveBits'])
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:100000,hash:'SHA-256'},material,256)
 if(digest(Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join(''))!==digest(expected))return reply({},401)
 const token=randomUUID()+randomUUID()
 await store.setJSON('sessions/'+digest(token),Date.now()+ttl*1000)
 return reply({},200,cookie(token))
}
const key='sessions/'+digest(req.headers.get('cookie')?.match(/(?:^|; )__Host-studio=([^;]+)/)?.[1]||'')
if(!(await read(key)>Date.now()))return reply({},401)
if(op==='calendar'){
 const mode=await req.text()
 if(mode==='apple'){
 await stmt("INSERT OR IGNORE INTO studio(k,v) VALUES('calendarHash',?)",digest(randomUUID()+randomUUID())).run()
 return reply({key:digest('apple:'+await store.get('calendarHash'))})
 }
 if(mode==='stop')await store.delete('calendarHash')
 if(mode==='create'){
 const key=randomUUID()+randomUUID()
 await store.set('calendarHash',digest(key))
 return reply({key})
 }
 return reply({active:!!(await store.get('calendarHash'))})
}
if(op==='analytics'){
 const period=await req.text()
 if(!/^\d{4}(-\d{2})?$/.test(period))return reply({},400)
 const hits=await stmt("SELECT substr(k,18) AS category, SUM(CAST(v AS INTEGER)) AS n FROM studio WHERE k GLOB ? GROUP BY category",'stats/'+period+'*').all()
 const inquiries=await stmt("SELECT COUNT(*) AS n FROM studio WHERE k GLOB 'inbox/*' AND json_extract(v,'$.date') GLOB ?",period+'*').first()
 const report=await stmt("SELECT v FROM studio WHERE k GLOB 'reports/google/*' ORDER BY k DESC LIMIT 1").first()
 const ads=await stmt("SELECT v FROM studio WHERE k='reports/ads/foamore'").first()
 return reply({ads:ads?JSON.parse(ads.v):null,hits:hits.results,inquiries:inquiries.n,google:report?JSON.parse(report.v):null})
}
if(op==='mail-test'){
 const a=await req.json().catch(()=>null)
 const fail=(error,status=400)=>reply({error},status)
 if(!a||typeof a.to!=='string'||a.to.length>254||!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(a.to))return fail('Vul één geldig testadres in.')
 if(['name','notes','photo','url','cta','category'].some(k=>typeof a[k]!=='string')||!a.name.trim()||/[\r\n]/.test(a.name)||a.name.length>150||!a.notes.trim()||a.notes.length>9000)return fail('Controleer onderwerp en tekst.')
 try{
 for(const link of [a.url,a.photo])if(link&&(!link.startsWith('https://')||new URL(link).protocol!=='https:'))throw Error()
 verifyBrand(a.name,a.notes,a.url,a.photo,a.cta,a.category)
 }catch{return fail('Gebruik alleen Foamoré-inhoud en geldige https-links.')}
 const safe=x=>x.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;').replaceAll('{','&#123;')
 const parts=a.notes.trim().split(/\n\s*\n/)
 const sign=parts.length>1&&/^(Groetjes|Tot binnenkort|Joeri van Foamoré)/.test(parts.at(-1))?parts.pop():''
 const fmt=x=>safe(x).replaceAll('\n','<br>')
 const htmlContent=foamMail({title:safe(a.name),body:parts.map(fmt).join('<br><br>'),category:safe(a.category||'Nieuws uit de werkplaats'),photo:safe(a.photo),link:safe(a.url),button:safe(a.cta.trim()||'Plan je afspraak'),sign:fmt(sign)}).replace(/<a [^>]*href="{{ unsubscribe }}">Uitschrijven<\/a>/,'Testbericht · geen inschrijving')
 if(htmlContent.length>60000)return fail('Maak je mail korter.')
 if(!await foamDomainReady(env))return fail('Brevo kon de domeinstatus niet bevestigen. Probeer straks opnieuw.',503)
 const now=Date.now()
 const lock=await stmt("INSERT INTO studio(k,v) VALUES('mailTestTime',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE CAST(studio.v AS INTEGER)<?",String(now),now-15000).run()
 if(!lock.meta.changes)return fail('Wacht 15 seconden voor de volgende test.',429)
 try{
 const res=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({sender:foamSender,replyTo:foamSender,to:[{email:a.to}],subject:'[TEST] '+a.name,htmlContent}),signal:AbortSignal.timeout(12000)})
 if(res.ok&&(await res.json()).messageId)return reply({accepted:true})
 return fail('Brevo heeft de testmail niet aanvaard. Controleer het verzendaccount.',502)
 }catch{return fail('Geen bevestiging van Brevo. Kijk eerst in je inbox.',502)}
}
if(op==='campaign'){
 if(!env.BREVO_API_KEY||!Number(await store.get('brevoFolder')))return reply({error:'Brevo is nog niet ingesteld.'},503)
 const {id,rev,html,count,addresses}=await req.json()
 const state=await stmt("SELECT v,rev FROM studio WHERE k='crm'").first()
 if(!state||state.rev!==rev)return reply({},409)
 const rows=JSON.parse(state.v),campaign=rows.find(a=>a.id===id&&a.status==='Campagne')
 const contacts=rows.filter(a=>a.status==='Klant'&&a.email),email=a=>a.email.trim().toLowerCase()
 const eligible=[...new Set(contacts.filter(a=>a.optin==='Ja').map(email))].filter(e=>!contacts.some(a=>email(a)===e&&a.optin!=='Ja'))
 if(!campaign||!Array.isArray(addresses)||addresses.length!==new Set(addresses).size||!addresses.every(e=>eligible.includes(e)&&/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(e))||JSON.stringify(addresses)!==JSON.stringify(campaign.recipients)||!addresses.length||count!==addresses.length||addresses.length>500||typeof html!=='string'||!html.includes('{{ unsubscribe }}')||html.length>60000)return reply({},400)
 try{verifyBrand(campaign.name,html)}catch{return reply({error:'Controleer de merknaam en links in deze Foamoré-mail.'},400)}
 if(!await foamDomainReady(env))return reply({error:'Verzending gestopt. Verifieer foamoredetailing.be in Brevo.'},503)
 const snapshot={recipients:addresses.map(e=>({email:e,name:contacts.find(a=>email(a)===e).name})),time:new Date().toISOString()}
 const key='campaign/'+id
 const lock=await stmt("INSERT OR IGNORE INTO studio(k,v) VALUES(?,?)",key,JSON.stringify({...snapshot,status:'processing'})).run()
 if(!lock.meta.changes)return reply({},409)
 async function post(path,payload){
  const res=await fetch('https://api.brevo.com/v3/'+path,{method:'POST',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(payload)})
  if(!res.ok)throw Error('Brevo')
  const body=await res.text();return body?JSON.parse(body):{}
 }
 let sending=false
 try{
  const list=await post('contacts/lists',{name:'Foamoré '+randomUUID(),folderId:Number(await store.get('brevoFolder'))})
  if(!list.id)throw Error()
  if(addresses.length<=35){
   for(const address of addresses)await post('contacts',{email:address,listIds:[list.id],updateEnabled:true})
  }else{
   await post('contacts/import',{listIds:[list.id],jsonBody:addresses.map(email=>({email})),updateExistingContacts:true,emptyContactsAttributes:false})
   const selected=new Set(addresses)
   let ready=false
   for(let i=0;i<20;i++){
    await new Promise(resolve=>setTimeout(resolve,Math.min(5000,1000+i*500)))
    const check=await fetch('https://api.brevo.com/v3/contacts/lists/'+list.id+'/contacts?limit=500',{headers:{'api-key':env.BREVO_API_KEY}})
    if(!check.ok)throw Error('List unavailable')
    const page=await check.json()
    const actual=new Set((page.contacts||[]).map(x=>String(x.email||'').trim().toLowerCase()))
    if([...actual].some(e=>!selected.has(e)))throw Error('Unexpected recipient')
    if(actual.size===selected.size&&page.count===selected.size){ready=true;break}
   }
   if(!ready)throw Error('Incomplete import')
  }
  const c=await post('emailCampaigns',{name:'Foamoré '+campaign.date+' '+id.slice(-6),subject:campaign.name,...foamIdentity,htmlContent:html,recipients:{listIds:[list.id]}})
  if(!c.id)throw Error()
  await checkFoamDraft(env,c.id)
  if((await stmt("SELECT rev FROM studio WHERE k='crm'").first()).rev!==rev)throw Error()
  sending=true
  await post('emailCampaigns/'+c.id+'/sendNow')
  const log={...snapshot,status:'accepted',providerId:c.id}
  await store.setJSON(key,log)
  return reply({accepted:true,log})
 }catch{
  if(!sending)await store.delete(key)
  return reply({},502)
 }
}
if(op==='review-preview'||op==='review-send'){
 const {id,rev,to,confirmed}=await req.json()
 const state=await stmt("SELECT v,rev FROM studio WHERE k='crm'").first()
 if(!state||state.rev!==rev)return reply({},409)
 const rows=JSON.parse(state.v),job=rows.find(x=>x.id===id&&x.status==='Afgewerkt')
 if(!job||typeof id!=='string')return reply({},400)
 const linked=rows.filter(x=>x.status==='Klant'&&x.bookingRefs?.includes(id))
 const email=String((linked.length===1&&linked[0].email)||job.email||'').trim().toLowerCase()
 if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email))return reply({error:'Vul een geldig e-mailadres in op de klantfiche of opdracht.'})
 const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('{','&#123;')
 const name=job.name.trim(),subject='Hoe was je ervaring bij Foamoré Detailing?'
 const url='https://search.google.com/local/writereview?placeid=ChIJ0S0rNwl8_AMRuMM4uIP5UdM'
 const html=foamMail({title:'Hoe was je bezoek?',category:'Bedankt voor je vertrouwen',body:'Dag '+escape(name)+',<br><br>Bedankt dat je je wagen aan mij hebt toevertrouwd. Wat vond je van de behandeling?<br><br>Met een korte, eerlijke review help je mij om mijn service te verbeteren en andere klanten om hun keuze te maken.',link:url,button:'Schrijf een Google-review',sign:'Joeri van Foamoré'})
 const key='review/'+id,previous=await read(key)
 if(previous)return reply({log:previous})
 if(op==='review-preview')return reply({email,subject,html})
 if(confirmed!==true||email!==to)return reply({},400)
 if(!await foamDomainReady(env))return reply({error:'Verzending gestopt. Verifieer foamoredetailing.be in Brevo.'})
 const folderId=Number(await store.get('brevoFolder'))
 if(!env.BREVO_API_KEY||!folderId)return reply({},503)
 const log={email,name,time:new Date().toISOString(),status:'processing'}
 const lock=await stmt("INSERT OR IGNORE INTO studio(k,v) VALUES(?,?)",key,JSON.stringify(log)).run()
 if(!lock.meta.changes)return reply({},409)
 const api=async(path,data)=>{
 const res=await fetch('https://api.brevo.com/v3/'+path,{method:data?'POST':'GET',headers:{'api-key':env.BREVO_API_KEY,'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!res.ok)throw Error('Brevo')
 const body=await res.text();return body?JSON.parse(body):{}
 }
 let sending=false
 try{
 const list=await api('contacts/lists',{name:'Foamoré review '+randomUUID(),folderId})
 if(!list.id)throw Error()
 await api('contacts',{email,listIds:[list.id],updateEnabled:true})
 const check=await api('contacts/lists/'+list.id+'/contacts?limit=2')
 if(check.count!==1||check.contacts.length!==1||check.contacts[0].email.toLowerCase()!==email||check.contacts[0].emailBlacklisted)throw Error()
 const campaign=await api('emailCampaigns',{name:'Foamoré review '+list.id,subject,...foamIdentity,htmlContent:html,recipients:{listIds:[list.id]}})
 await checkFoamDraft(env,campaign.id)
 if(!campaign.id||(await stmt("SELECT rev FROM studio WHERE k='crm'").first()).rev!==rev)throw Error()
 sending=true
 await api('emailCampaigns/'+campaign.id+'/sendNow')
 log.status='accepted';log.providerId=campaign.id
 await store.setJSON(key,log)
 return reply({log})
 }catch{
 if(!sending){await store.delete(key);return reply({error:'Niet verzonden. Controleer het adres, de afmeldstatus en de mailkoppeling.'})}
 return reply({log:{...log,status:'processing'}})
 }
}
if(op==='crm'){
 const reviews=await stmt("SELECT k,v FROM studio WHERE k GLOB 'review/*' ORDER BY rowid DESC").all()
 const sent=await stmt("SELECT k,v FROM studio WHERE k LIKE ?","campaign/%").all()
 const state=await stmt("SELECT v,rev FROM studio WHERE k='crm'").first()
 const inbox=await stmt("SELECT k,v FROM studio WHERE k LIKE 'inbox/%' ORDER BY rowid DESC LIMIT 500").all()
 return reply({reviews:Object.fromEntries(reviews.results.map(x=>[x.k.slice(7),JSON.parse(x.v)])),mailReady:!!(env.BREVO_API_KEY&&Number(await store.get('brevoFolder'))&&await foamDomainReady(env)),mailLog:Object.fromEntries(sent.results.map(a=>[a.k.slice(9),a.v.startsWith("{")?JSON.parse(a.v):a.v])),rev:state?.rev||0,rows:state?JSON.parse(state.v):[],inbox:inbox.results.map(r=>({...JSON.parse(r.v),id:r.k}))})
}
if(op==='savecrm'){
 const {rows,rev}=await req.json(),v=JSON.stringify(rows)
 if(!Array.isArray(rows)||new TextEncoder().encode(v).length>1700000||!rows.every(r=>typeof r?.id==='string'&&typeof r.name==='string'&&['price','hours','cost','extra'].every(k=>Number.isFinite(r[k])&&r[k]>=0)))return reply({},400)
 const res=rev?await stmt("UPDATE studio SET v=?,rev=rev+1 WHERE k='crm' AND rev=?",v,rev).run():await stmt("INSERT OR IGNORE INTO studio(k,v) VALUES('crm',?)",v).run()
 if(!res.meta.changes)return reply({},409)
 return reply({rev:rev+1})
}
if(op==='logout'){await store.delete(key);return reply({},200,cookie(''))}
if(op==='load')return reply({crmEnabled:true,draft:await read('draft'),live:await read('live')})
if(op==='photo-add'){
 const data=await req.arrayBuffer(),b=Buffer.from(data)
 if(b.length>1800000||b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')return reply({},400)
 const id=randomUUID();await store.set('img/'+id,data);return reply({id})
}
if(op==='draft'||op==='live-save'){
 const data=await req.json()
 if(!data||JSON.stringify(data).length>600000||!Object.values(data).every(v=>typeof v==='string'&&v.length<10000))return reply({},400)
 await store.setJSON(op==='draft'?'draft':'live',data)
 return reply({})
}
return reply({},400)
}


