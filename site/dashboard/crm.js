;(()=>{
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const mailPhotos=["porsche-achterzijde","corvette-front-optimized","jaguar-ftype-optimized","bmw-werkplaats-01","cayenne-studio-optimized","ferrari-interieur-optimized","porsche-werkplaats-01"]
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Brussels'})
const cash=x=>x.toLocaleString('nl-BE',{style:'currency',currency:'EUR'}),sum=(a,f)=>a.reduce((s,r)=>s+f(r),0),cost=r=>r.cost+r.extra,margin=r=>r.price-cost(r)
const tabs=['Dashboard','Boekingen','Klanten','Onkosten','Aanvragen','Koppelingen','Inkomsten','Winst & analyse','Uurregistratie','Voorraad & materialen','E-mailmarketing','Rapporten','Websitestatistieken','Herinneringen','Taken'],states=['Aanvraag','Gepland','Afgewerkt','Uitgave','Geannuleerd']
let reviews={},mailReady=false,mailLog={},rows=[],rev,inbox=[],tab=0,year=today().slice(0,4),month='',p=$('panel')
const opts=(a,v)=>a.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>{p.classList.toggle('biz',b.id==='business');$('tools').hidden=b.id==='business'}))
$('business').onclick=async()=>{
 show('business','').textContent='Gegevens ophalen…'
 let d
 try{d=await call('crm')}catch(error){
 if(p.classList.contains('biz')){p.innerHTML='<div style="padding:24px">Laden mislukt. <button id="retry">Opnieuw proberen</button></div>';$('retry').onclick=()=>$('business').click()}
 note(error.message);return
 }
 reviews=d.reviews||{};mailReady=d.mailReady;mailLog=d.mailLog||{};rows=d.rows;rev=d.rev;inbox=d.inbox.map(x=>({id:x.id,date:x.date,name:x.naam,car:x.wagen,service:[x.dienst,x.coatingpakket].filter(Boolean).join(' '),phone:x.telefoon,email:x.email,notes:x.bericht,source:'Website',status:states[0],price:0,hours:0,cost:0,extra:0}))
 if(p.classList.contains('biz'))draw()
}
async function save(next,after){
 const ids=new Map(next.map(r=>[r.id,r]))
 if(next.some(r=>r.job&&!['Afgewerkt','Gepland'].includes(ids.get(r.job)?.status)||r.material&&!ids.has(r.material)))return alert('Verwijder eerst gekoppelde uren of voorraadbewegingen.')
 if(next.some(r=>r.status==='Materiaal'&&round(qty(r,next))<0))return alert('Onvoldoende voorraad. Registreer eerst een aanvulling.')
 try{
 const d=await call('savecrm',JSON.stringify({rows:next,rev}))
 rev=d.rev;rows=next;after?.();if(p.classList.contains('biz'))draw();note('Bewaard')
 }catch(e){alert(e.message.includes('409')?'Elders gewijzigd. Open Klanten & opdrachten opnieuw.':e.message)}
}
const group=(a,f)=>{const result=new Map();for(const item of a){const key=f(item);if(!result.has(key))result.set(key,[]);result.get(key).push(item)}return Array.from(result)}
const types=['Klant','Materiaal','Verbruik','Uren','Campagne','Inkomst','Aanvulling']
const kind=k=>rows.filter(r=>r.status===k)
const jobs=()=>rows.filter(r=>['Gepland','Afgewerkt'].includes(r.status))
const by=id=>rows.find(r=>r.id===id)
const linked=(id,t)=>kind(t).filter(r=>r.job===id)
const qty=(r,list=rows)=>list.reduce((v,a)=>a.material===r.id?v+(a.status==='Aanvulling'?1:-1)*a.qty:v,r.qty)
const round=v=>+v.toFixed(3)
const totals=r=>({...r,hours:round(r.hours+sum(linked(r.id,'Uren'),a=>a.hours)),cost:Math.round((r.cost+sum(linked(r.id,'Verbruik'),a=>a.unitPrice*a.qty))*100)/100})
const email=r=>(r.email||'').trim().toLowerCase()
const audience=()=>[...new Set(kind('Klant').filter(r=>r.optin==='Ja'&&/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email(r))).map(email))].filter(e=>!kind('Klant').some(r=>email(r)===e&&r.optin!=='Ja'))
function csv(name,lines){
 const s=lines.map(row=>row.map(v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n')
 download(name+'.csv','text/csv','\ufeff'+s)
}
function download(name,mime,data){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([data],{type:mime}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
const table=(heads,lines)=>lines.length?'<div class="scroll"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+lines.map(a=>'<tr>'+a.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>Nog geen gegevens voor deze selectie.</p>'
const tone=v=>'<b class="'+(v<0?'neg':'pos')+'">'+cash(v)+'</b>'
const rowlink=(r,label=r.name)=>'<button class="link" data-key="'+esc(r.id)+'">'+esc(label)+'</button>'
const months='Jan Feb Mrt Apr Mei Jun Jul Aug Sep Okt Nov Dec'.split(' ')
const order=[0,14,13,1,2,4,6,3,7,8,9,10,11,12,5]
const icon=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M3 5h18v16H3z M3 10h18 M7 3v4 M17 3v4','M4 21v-2a7 5 0 0 1 14 0v2 M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0','M4 5l15 15m-12 0h12V8','M3 5h18v14H3z M3 6l9 7 9-7','M8 16l8-8 M11 7l3-3a5 5 0 0 1 7 7l-3 3 M13 17l-3 3a5 5 0 1 1-7-7l3-3','M4 19L19 4M7 4h12v12','M3 18l6-8 5 4 7-10 M3 21h18','M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2','M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10','M3 10v5h5l12 5V4L8 10z M8 10v5l2 6H6l-2-6','M4 3h16v18H4z M8 7h8 M8 11h8 M8 15h5']
icon[12]='M3 3v18h18M6 15l4-6 4 3 6-8'
icon[14]='M4 4h16v16H4z M7 12l3 3 7-7'
icon[13]='M5 10a7 7 0 0 1 14 0v5l2 3H3l2-3z M10 21h4'
const reminders=()=>rows.filter(r=>['Herinnering','Taak'].includes(r.status)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
const clock=()=>new Date().toLocaleTimeString('en-GB',{timeZone:'Europe/Brussels',hour:'2-digit',minute:'2-digit'})
const due=r=>r.date+r.time<=today()+clock()
const stamp=r=>(r.date===today()?'Vandaag':r.date.split('-').reverse().join('/'))+' om '+r.time
const label=r=>[r.action,r.name].filter(Boolean).join(' · ')
const shown=new Set()
function checkReminders(){
 if(document.hidden||$('app').hidden||!p.classList.contains('biz'))return
 const active=reminders().filter(r=>!r.done)
 const now=active.filter(due)
 const fresh=now.filter(r=>!shown.has(r.id+r.date+r.time))
 if(fresh.length){
 now.forEach(r=>shown.add(r.id+r.date+r.time))
 note(now.length===1?label(now[0]):now.length+' herinneringen om op te volgen')
 feedback.play('ok')
 }
 const tasks=active.filter(r=>r.status==='Taak')
 const taskBox=$('nextTask')
 if(taskBox)taskBox.textContent=tasks.length?tasks.length+' open · '+label(tasks[0])+' · '+stamp(tasks[0]):'Geen open taken'
 const b=$('nextFollow')
 const calls=active.filter(r=>r.status==='Herinnering')
 if(b)b.textContent=calls.length?(due(calls[0])?'Nu opvolgen · ':'')+label(calls[0])+' · '+stamp(calls[0]):'Plan een telefoontje, e-mail of ander contact'
 p.querySelectorAll('[data-when]').forEach(x=>{const r=by(x.dataset.when);if(r)x.textContent=(!r.done&&due(r)?'Nu opvolgen · ':'')+stamp(r)})
}
setInterval(checkReminders,15000)
document.addEventListener('visibilitychange',checkReminders)
function follow(r={},source={}){
 const task=r.status==='Taak',title=task?'Taak':'Herinnering'
 const d=$('modal')
 const clients=group([...kind('Klant'),...rows.filter(x=>states.includes(x.status)&&x.status!=='Uitgave'),...inbox],x=>x.name+'|'+(x.phone||'')).map(([,a])=>a[0])
 d.innerHTML=`<form class="follow"><div class="bar"><h3>${title}</h3><button type="button" id="cancelFollow">Sluiten</button></div>
 <label>Bestaande klant<select name="contact"><option value="">Zelf invullen</option>${clients.map((c,i)=>'<option value="'+i+'">'+esc(c.name)+' '+esc(c.phone)+'</option>').join('')}</select></label>
 <label>${task?"Klant (optioneel)":"Naam"}<input name="name" ${task?"":"required"} maxlength="100" value="${esc(r.name||source.name)}"></label>
 <label>Telefoon<input type="tel" name="phone" value="${esc(r.phone||source.phone)}"></label>
 <label>E-mail<input type="email" name="email" value="${esc(r.email||source.email)}"></label>
 ${task?'<label>Taak<input name="actionType" maxlength="140" placeholder="Bijv. coating bestellen" required value="'+esc(r.action)+'"></label>':'<label>Wat wil je doen?<select name="actionType">'+opts(['Bellen','E-mailen','Bericht sturen','Offerte opvolgen','Ander contact'],r.action)+'</select></label>'}
 <label>Datum<input name="date" type="date" required value="${esc(r.date||today())}"></label>
 <label>Tijdstip in België<input name="time" type="time" required value="${esc(r.time||'')}"></label>
 <label>Waarover?<textarea name="notes" rows="2" placeholder="Bijvoorbeeld prijs voor coating bespreken">${esc(r.notes)}</textarea></label>
 <p>Via het Apple-abonnement verschijnt dit in je agenda zodra die vernieuwt.</p>
 <button class="gold">${title} bewaren</button>${r.id?'<button type="button" id="deleteFollow">Verwijderen</button>':''}</form>`
 const f=d.querySelector('form')
 $('cancelFollow').onclick=()=>d.close()
 f.elements.contact.onchange=e=>{const c=clients[e.target.value];for(const k of ['name','phone','email'])f.elements[k].value=c?.[k]||''}
 if(r.id)$('deleteFollow').onclick=()=>{if(confirm('Verwijderen uit de CRM? Verwijder een eventuele agenda-afspraak ook apart.'))save(rows.filter(x=>x.id!==r.id))}
 f.onsubmit=e=>{
 e.preventDefault()
 const {name,phone,email,date,time,notes,actionType}=Object.fromEntries(new FormData(f))
 if(!task&&!name.trim()||!actionType.trim())return alert('Vul de verplichte velden in.')
 const a={id:r.id||crypto.randomUUID(),status:title,name:name.trim(),phone,email,date,time,notes,action:actionType,price:0,hours:0,cost:0,extra:0}
 shown.delete(a.id+date+time)
 save([...rows.filter(x=>x.id!==a.id),a],()=>{selectedDay=date;tab=task?14:13})
 }
 d.showModal();d.scrollTop=0
}
function calendar(r,google){
 const date=new Date(r.date+'T'+r.time+':00Z')
 const fmt=t=>new Date(t).toISOString().slice(0,19).replace(/[-:]/g,'')
 const start=fmt(date),end=fmt(+date+900000)
 const details=[r.phone,r.email,r.notes].filter(Boolean).join('\n')
 if(google)return window.open('https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:label(r),details,dates:start+'/'+end,ctz:'Europe/Brussels'}),'_blank','noopener')
 const safe=s=>s.replace(/\\/g,'\\\\').replace(/\r\n|\n|\r/g,'\\n').replace(/[,;]/g,'\\$&')
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Foamore//CRM//NL','BEGIN:VEVENT','UID:'+r.id+'@foamoredetailing.be','DTSTAMP:'+fmt(Date.now())+'Z','DTSTART;TZID=Europe/Brussels:'+start,'DTEND;TZID=Europe/Brussels:'+end,'SUMMARY:'+safe(label(r)),'DESCRIPTION:'+safe(details),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Foamore herinnering','TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR','']
 download('Foamore-'+r.date+'.ics','text/calendar;charset=utf-8',lines.map(l=>l.match(/.{1,18}/gu)?.join('\r\n ')||'').join('\r\n'))
}
function agendaBox(root){
 const box=document.createElement('details')
 box.className='agendaBox'
 box.innerHTML='<summary>Koppel Apple Agenda</summary><p>Eenmalig abonneren voor boekingen, afgewerkte opdrachten, open taken en herinneringen, aanvragen en campagnes. Zonder tijdstip komen ze bovenaan de dag. Een boeking zonder duur reserveert één uur.</p><p>Alleen lezen. Pas je planning aan in de CRM. Je agenda bepaalt wanneer ze vernieuwt en welke meldingen je krijgt. Zet meldingen daar aan. Voeg dezelfde afspraak niet nog eens apart toe.</p><p>Iedereen met de privélink ziet namen, behandelingen en tijdstippen. Deel hem niet.</p><div class="calendarSetup"></div>'
 root.prepend(box)
 const setup=box.lastChild
 function paint(active){
 setup.innerHTML=active?'<b>Privélink actief</b><p>Al geabonneerd? Je hoeft niets meer te doen. Vernieuwen maakt alle bestaande links ongeldig.</p><button>Link vernieuwen</button> <button>Link intrekken</button>':'<button>Andere agenda koppelen</button>'
 const [create,stop]=setup.querySelectorAll('button')
 const apple=document.createElement('button')
 apple.textContent='Verbind met Apple Agenda'
 apple.className='gold appleConnect'
 setup.prepend(apple)
 apple.onclick=async()=>{
 apple.disabled=true
 try{
 const {key}=await call('calendar','apple')
 paint(true)
 const link=document.createElement('a')
 link.className='appleLink'
 link.href='webcal://'+location.host+'/api/cms?op=planning&key='+key
 link.textContent='Open Apple Agenda ↗'
 setup.prepend(link)
 setup.querySelector('.appleConnect').remove()
 link.insertAdjacentHTML('afterend','<p>Tik op de knop hierboven en bevestig het abonnement op je iPhone. Controleer of meldingen aanstaan.</p>')
 }finally{apple.disabled=false}
 }
 if(stop)stop.onclick=async()=>{if(confirm('Alle agenda-abonnementen stoppen? Verwijder de agenda ook op je toestel.')){await call('calendar','stop');paint(false)}}
 create.onclick=async()=>{
 if(active&&!confirm('Oude link ongeldig maken? Voeg de nieuwe link daarna opnieuw toe in je agenda.'))return
 create.disabled=true
 try{
 const {key}=await call('calendar','create')
 const link=location.origin+'/api/cms?op=planning&key='+key
 paint(true)
 const info=document.createElement('div')
 info.innerHTML='<p>Kopieer de link nu. Hij wordt één keer getoond.</p><input readonly aria-label="Privélink"><button>Kopieer link</button> <a>Apple Agenda openen</a><p>Google Agenda op computer → Andere agenda’s → + → Via URL. Plak de link en voeg de agenda toe.</p>'
 info.querySelector('input').value=link
 info.querySelector('a').href=link.replace(/^https:/,'webcal:')
 info.querySelector('button').onclick=async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(link);b.textContent='Gekopieerd'}catch{info.querySelector('input').select();b.textContent='Kopieer handmatig'}}
 setup.prepend(info)
 }finally{create.disabled=false}
 }
 }
 box.ontoggle=async()=>{if(box.open&&!setup.children.length){setup.textContent='Controleren…';paint((await call('calendar','status')).active)}}
}
function followList(root){
 const all=reminders().filter(r=>r.status===(tab===14?'Taak':'Herinnering')),open=all.filter(r=>!r.done),past=all.filter(r=>r.done)
 function item(r){
 const tel=(r.phone||'').replace(/[^+0-9]/g,'')
 return `<section class="followItem"><strong>${esc(label(r))}</strong><div data-when="${esc(r.id)}"></div><p>${esc(r.notes)}</p><div class="actions">
 ${!r.done?((tel?'<a href="tel:'+tel+'">Bel nu</a>':'')+(r.email?'<a href="mailto:'+encodeURIComponent(r.email)+'">Mail</a>':'')+'<button data-op="google">Google Agenda</button><button data-op="ics">Apple Agenda (.ics)</button>'):''}
 <button data-op="edit">Bewerken</button><button class="gold" data-op="finish">${r.done?'Heropenen':'Afgehandeld'}</button></div></section>`
 }
 root.innerHTML='<p>Apple Agenda gekoppeld? Je planning wordt bijgewerkt bij de volgende verversing. Voeg afspraken dan niet apart toe.</p>'+(open.map(item).join('')||'<p>Alles opgevolgd. Tik op + Nieuw om iets te plannen.</p>')+'<details><summary>Afgehandeld ('+past.length+')</summary>'+past.map(item).join('')+'</details>'
 root.querySelectorAll('[data-op]').forEach(b=>b.onclick=()=>{
 const r=by(b.closest('section').querySelector('[data-when]').dataset.when)
 if(b.dataset.op==='edit')return follow(r)
 if(b.dataset.op==='finish')return save(rows.map(x=>x===r?{...x,done:!r.done}:x))
 calendar(r,b.dataset.op==='google')
 })
 checkReminders()
}

let selectedDay=''
function planner(all){
 const el=document.createElement('section')
 el.className='planner'
 p.querySelector('.stats').before(el)
 const items=all.filter(r=>!r.done&&['Taak','Herinnering','Gepland','Afgewerkt','Aanvraag','Campagne'].includes(r.status))
 const iso=d=>d.toISOString().slice(0,10)
 const pretty=(d,options)=>d.toLocaleDateString('nl-BE',{timeZone:'UTC',...options})
 const key=r=>r.date+'T'+(r.time||'00:00')
 function render(){
 const day=selectedDay||today(),d=new Date(day+'T12:00Z'),m=d.getUTCMonth(),y=d.getUTCFullYear()
 const date=i=>new Date(Date.UTC(y,m,i))
 const list=items.filter(r=>r.date===day).sort((a,b)=>key(a).localeCompare(key(b)))
 const cells=Array.from({length:new Date(Date.UTC(y,m+1,0)).getUTCDate()},(_,j)=>{
 const s=iso(date(j+1)),count=items.filter(r=>r.date===s).length
 return '<button data-day="'+s+'" aria-label="'+s+', '+count+' gepland" aria-pressed="'+(s===day)+'" class="'+(s===today()?'today ':'')+(count?'marked':'')+'">'+(j+1)+'</button>'
 })
 el.innerHTML='<div class="monthNav"><h3>'+pretty(d,{month:'long',year:'numeric'})+'</h3><button data-m="-1" aria-label="Vorige maand">‹</button><button id="nowDay">Vandaag</button><button data-m="1" aria-label="Volgende maand">›</button></div><div class="monthGrid">'+['Ma','Di','Wo','Do','Vr','Za','Zo'].map(x=>'<span>'+x+'</span>').join('')+'<i></i>'.repeat((date(1).getUTCDay()+6)%7)+cells.join('')+'</div><h4>'+pretty(d,{weekday:'long',day:'numeric',month:'long'})+'</h4>'+(list.map((r,j)=>'<button class="dayEvent" data-event="'+j+'"><b>'+esc(r.time||'Dag')+'</b><span>'+esc(['Herinnering','Taak'].includes(r.status)?label(r):[r.status,r.name,r.service].filter(Boolean).join(' · '))+'</span> ›</button>').join('')||'<p>Niets gepland</p>')+'<div class="dayAdd"><button>+ Taak</button><button>+ Bellen</button><button>+ Boeking</button></div>'
 const choose=s=>{selectedDay=s;render()}
 el.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>choose(b.dataset.day))
 el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>choose(iso(new Date(Date.UTC(y,m+Number(b.dataset.m),1)))))
 $('nowDay').onclick=()=>choose(today())
 el.querySelectorAll('[data-event]').forEach(b=>b.onclick=()=>{
 const r=list[+b.dataset.event]
 if(['Taak','Herinnering'].includes(r.status))follow(r)
 else if(r.status==='Campagne')special(r)
 else edit(r)
 })
 const [task,callClient,booking]=el.querySelectorAll('.dayAdd button')
 task.onclick=()=>follow({status:'Taak',date:day})
 callClient.onclick=()=>follow({date:day})
 booking.onclick=()=>edit({status:'Gepland',date:day})
 }
 render()
 const footer=document.createElement('div')
 el.before(footer)
 agendaBox(footer)
}
function adsReport(data){
 const panel=document.createElement('article')
 panel.className='googleStats'
 const fmt=n=>n.toLocaleString('nl-BE',{maximumFractionDigits:2})
 const euro=n=>n.toLocaleString('nl-BE',{style:'currency',currency:'EUR'})
 const card=c=>{
 let body='<p>Nog niet gepubliceerd. Er zijn nog geen advertentieresultaten.</p>'
 if(!c.draft){
 const totals=[['Vertoningen',fmt(c.impressions)],['Klikken',fmt(c.clicks)],['Klikratio',c.impressions?fmt(c.clicks*100/c.impressions)+'%':'—'],['Kosten',euro(c.cost)],['Per klik',c.clicks?euro(c.cost/c.clicks):'—'],['Conversies',c.conversions==null?'—':fmt(c.conversions)]]
 body='<div class="gTotals" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(126px,100%),1fr));gap:8px">'+totals.map(([k,v])=>'<div>'+k+'<strong>'+esc(v)+'</strong></div>').join('')+'</div>'
 if(c.trackingIncomplete)body+='<p>Google meet conversies nog niet volledig. Het aantal aanvragen kan dus hoger liggen.</p>'
 }
 return '<section style="border-top:1px solid #ffffff24;padding:14px 0;overflow-wrap:anywhere"><strong>'+esc(c.name)+'</strong><div style="color:#eac67e;margin:6px 0 12px">'+esc(c.status)+'</div>'+body+'</section>'
 }
 panel.innerHTML='<h3>Google Ads</h3><p>Eigen rapportperiode · '+esc(data.period)+'<br>Laatste controle op '+esc(data.asOf.split('-').reverse().join('-'))+'</p>'+data.campaigns.map(card).join('')
 return panel
}
function draw(){
 const all=[...rows,...inbox.filter(x=>!by(x.id))].sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')))
 const inPeriod=r=>r.date.startsWith(year+(month?'-'+month:''))
 const work=all.filter(r=>states.includes(r.status)&&r.status!=='Uitgave').map(totals)
 const accounts=all.filter(r=>['Afgewerkt','Inkomst','Uitgave'].includes(r.status)).map(totals)
 const period=accounts.filter(inPeriod),done=period.filter(r=>r.status==='Afgewerkt'),pending=work.filter(r=>r.status==='Aanvraag')
 const calc=a=>{const sales=sum(a,r=>r.price),out=sum(a,cost),hours=round(sum(a,r=>r.hours)),net=sales-out;return {sales,out,hours,net,rate:hours?cash(net/hours):'—',pct:sales?(100*net/sales).toFixed(1)+'%':'—'}}
 const {sales,out,hours,net,rate,pct}=calc(period)
 const bars=months.map((m,i)=>calc(accounts.filter(r=>r.date.startsWith(year+'-'+String(i+1).padStart(2,'0'))))),max=Math.max(1,...bars.map(r=>Math.max(r.sales,r.out)))
 const services=group(done,r=>r.service).map(([k,a])=>[k,calc(a),a.length]).sort((a,b)=>b[1].sales-a[1].sales)
 const stats='<div class="stats">'+[['Inkomsten',cash(sales)],['Onkosten',cash(out)],['Resultaat',cash(net)],['Gewerkte uren',hours+' u'],['Afgewerkt',done.length]].map(([k,v])=>'<article>'+k+'<strong>'+v+'</strong></article>').join('')+'</div>'
 const charts=`<div class="split"><article class="chartbox"><div class="bar"><h3>Jaarverloop · ${year}</h3><span style="color:#dab879">● Inkomsten　<span class="pos">● Kosten</span></span></div><div class="plot">${bars.map((a,i)=>`<div title="${cash(a.sales)} / ${cash(a.out)}">${[a.sales,a.out].map(v=>`<i style="height:${100*v/max}%"></i>`).join('')}<span>${months[i]}</span></div>`).join('')}</div></article>
 <article><h3>Omzet per behandeling</h3>${services.map(([k,a])=>`<div class="bar compact">${esc(k)}<b>${cash(a.sales)}</b></div><div class="track"><div style="width:${100*a.sales/(sales||1)}%"></div></div>`).join('')||'<p>Nog geen afgewerkte opdrachten.</p>'}</article></div>`
 const tools=['Boeking','Boeking','Klant','Uitgave','Aanvraag','','Inkomst','Boeking','Uren','Materiaal','Campagne','Boeking','','Herinnering','Taak']
 const dated=![2,4,5,9,10,13,14].includes(tab)
 p.innerHTML=`<div class="rail"><small>FOAMORÉ　/　HQ</small>${order.map(i=>`<button data-tab="${i}" class="${i===tab?'chosen':''}"><span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="${icon[i]}"/></svg></span>${tabs[i]}${i===4?' · '+pending.length:''}</button>`).join('')}<img src="/img/hero/cayenne-studio-m-optimized.webp" alt=""></div>
 <div class="desk"><div class="bar"><h1>${tabs[tab]}</h1><div class="actions">${dated?`<select aria-label="Jaar" id="yr">${opts([...new Set([year,today().slice(0,4),...all.map(r=>r.date.slice(0,4))])].sort(),year)}</select><select id="mo" aria-label="Maand"><option value="">Heel jaar</option>${months.map((m,i)=>{const v=String(i+1).padStart(2,'0');return '<option value="'+v+'" '+(month===v?'selected':'')+'>'+m+'</option>'}).join('')}</select>`:''}
 ${tab===0?'<button id="expense">+ Uitgave</button>':''}${tools[tab]?'<button class="gold" id="add">+ '+tools[tab]+'</button>':''}</div></div>
 ${[0,7,11].includes(tab)?stats+`<p class="muted">Marge ${pct}　·　${rate} per uur　·　Vóór eigen loon en belastingen. Alleen afgewerkte boekingen en losse inkomsten en kosten.</p>`+charts:''}
 <article><div class="bar"><h3>${['Recente opdrachten','Planning & historiek','Klantenbestand','Losse uitgaven','Open aanvragen','Leads importeren','Omzet & overige inkomsten','Per behandeling','Uren per werkdag','Producten','Campagnes','Maandrapporten · '+year,'Eigen meting · Cloudflare','Op te volgen','Takenlijst'][tab]}</h3><div class="actions" id="buttons"></div></div><div id="listbiz"></div></article><div id="morebiz"></div><dialog id="modal"></dialog></div>`
 if(tab===0){
 const desk=p.querySelector('.desk')
 desk.classList.add('board')
 const glyph=i=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true"><path d="${icon[i]}"/></svg>`
 const palette=['#e9bd73','#75a1ff','#bb94ed','#91ced7','#8990ac']
 const green='#58cb8b',red='#f27770',gold=palette[0]
 const point=(k,v,c)=>`<div class="metric"><span>${c?'<i style="background:'+c+'"></i>':''}${esc(k)}</span><b>${esc(v)}</b></div>`
 const ring=(label,value,segments)=>{
 let at=0
 const stops=segments.filter(([v])=>v>0).map(([v,c])=>{const start=at;at+=v;return c+' '+start+'% '+at+'%'})
 return `<div class="wheel" style="background:${stops.length?'conic-gradient('+stops.join(',')+')':'#36383e'}"><div><span>${label}</span><b>${value}</b></div></div>`
 }
 const header=(i,k)=>'<h3>'+glyph(i)+k+'</h3>'
 const revenue=calc(done).sales
 const slices=services.slice(0,services.length>5?4:5).map(([k,a])=>[k,a.sales])
 if(services.length>5)slices.push(['Overige',sum(services.slice(4),s=>s[1].sales)])
 const pctOf=n=>revenue?n*100/revenue:0
 const expenses=period.filter(r=>r.status==='Uitgave')
 const floor=Math.min(0,...bars.map(a=>a.net)),y=v=>Math.round(148-136*(v-floor)/(max-floor)),zero=y(0)
 const chart=`<svg class="annual" viewBox="0 0 600 178" role="img" aria-label="Maandelijks verloop van inkomsten, kosten en resultaat">${[0,.5,1].map(n=>{const v=floor+n*(max-floor);return '<path d="M56 '+y(v)+'H600" stroke="#36383c"/><text x="52" text-anchor="end" y="'+(y(v)+4)+'">'+Math.round(v).toLocaleString('nl-BE')+'</text>'}).join('')}${bars.map((a,i)=>`<g><title>${months[i]} · ${cash(a.sales)} inkomsten · ${cash(a.out)} kosten · ${cash(a.net)} resultaat</title>${[a.sales,a.out].map((v,j)=>`<rect x="${64+i*45+j*15}" y="${y(v)}" width="13" height="${zero-y(v)}" rx="2" fill="${j?red:green}"/>`).join('')}<text x="${78+i*45}" y="168" text-anchor="middle">${months[i]}</text></g>`).join('')}<path d="M56 ${zero}H600" stroke="#888"/><polyline points="${bars.map((a,i)=>[78+i*45,y(a.net)].join(',')).join(' ')}" fill="none" stroke="${gold}" stroke-width="2.5"/>${bars.map((a,i)=>`<circle cx="${78+i*45}" cy="${y(a.net)}" r="4" fill="${gold}"/>`).join('')}</svg>`
 const kpis=[['Inkomsten',cash(sales),green,6],['Onkosten',cash(out),red,3],['Resultaat',cash(net),gold,7],['Gewerkte uren',hours+' u','#79bbff',8],['Boekingen',work.filter(a=>inPeriod(a)&&['Gepland','Afgewerkt'].includes(a.status)).length,'#c29bfb',1]]
 desk.innerHTML=`<div class="bar"><h1>Overzicht</h1><div class="actions">${desk.querySelector('.actions').innerHTML}</div></div>
 <div class="stats">${kpis.map(([k,v,c,i])=>`<button data-tab="${i}" style="--ink:${c}">${glyph(i)}<span>${k}<strong>${v}</strong></span></button>`).join('')}</div>
 <div class="panels">
 <article class="latest"><div class="bar">${header(1,'Boekingen')}<button class="gold" id="quickbook">+ Boeking</button></div><div id="listbiz"></div><div id="buttons"></div></article>
 <article class="profit">${header(7,'Winstanalyse')}<div class="radial">${ring('Marge',pct.replace('.',','),sales?[[Math.max(0,net)/sales*100,gold],[Math.min(1,out/sales)*100,net<0?red:green]]:[])}<div>${point('Inkomsten',cash(sales),green)+point('Onkosten',cash(out),red)+point('Resultaat',cash(net),gold)}</div></div></article>
 <article class="expenses"><div class="bar">${header(3,'Onkosten')}<button class="gold" id="quickcost">+ Uitgave</button></div>${table(['Omschrijving','Datum','Bedrag'],expenses.slice(0,5).map(r=>[rowlink(r),esc(r.date),cash(cost(r))]))}</article>
 <article class="returns">${header(8,'Uren en rendement')}${point('Gewerkte uren',hours+' u')+point('Omzet per uur',hours?cash(revenue/hours):'—')+point('Resultaat per uur',rate)+point('Materiaal per opdracht',done.length?cash(sum(done,r=>r.cost)/done.length):'—')}</article>
 <article class="mix">${header(11,'Omzet per pakket')}<div class="radial">${ring('Behandelingen',cash(revenue),slices.map(([,v],i)=>[pctOf(v),palette[i]]))}<div>${slices.map(([k,v],i)=>point(k,Math.round(pctOf(v))+'%',palette[i])).join('')||'Geen omzet'}</div></div></article>
 <article class="evolution">${header(7,'Maandresultaten · '+year)}<div class="chartScroll" tabindex="0">${chart}</div><div class="legend"> <span>● Inkomsten</span> <span>● Kosten</span> <span>━ Resultaat</span></div></article>
 <article class="ranking">${header(6,'Topdiensten op omzet')}${services.slice(0,5).map(([k,a],i)=>point((i+1)+'. '+k,cash(a.sales))).join('')||'<p>Nog geen afgewerkte boekingen.</p>'}</article>
 </div><p class="muted">Resultaat vóór eigen loon en belastingen. Alleen afgewerkte boekingen en losse inkomsten en kosten tellen mee. De maandgrafiek toont het volledige jaar.</p><div id="morebiz"></div><dialog id="modal"></dialog>`
 }
 if(tab===0){
 const strip=document.createElement('div')
 strip.className='followStrip'
 strip.innerHTML='<button data-tab="13">Herinneringen ›<span id="nextFollow"></span></button><button class="gold" id="newFollow" aria-label="Nieuwe herinnering">+ Nieuw</button>'
 p.querySelector('.stats').before(strip)
 $('newFollow').onclick=()=>follow()
 const taskStrip=strip.cloneNode(false)
 taskStrip.innerHTML='<button data-tab="14">Taken ›<span id="nextTask"></span></button><button class="gold" id="newTask">+ Taak</button>'
 strip.after(taskStrip)
 const adsLink=document.createElement('button')
 adsLink.dataset.tab='12'
 adsLink.textContent='Google Ads · Campagnes bekijken ›'
 adsLink.style.cssText='width:100%;margin:8px 0;padding:12px;white-space:normal'
 taskStrip.after(adsLink)
 $('newTask').onclick=()=>follow({status:'Taak'})
 planner(all)
 const schedule=document.createElement("section")
 schedule.className="schedule"
 schedule.setAttribute("aria-label","Mijn planning")
 strip.before(schedule)
 const calendar=p.querySelector(".planner")
 schedule.append(strip,taskStrip,calendar.previousElementSibling,calendar)
 checkReminders()
 }
 const dock=document.createElement('div')
 dock.className='dock'
 dock.setAttribute('role','navigation')
 dock.setAttribute('aria-label','Snelmenu')
 const moreMenu=document.createElement('dialog')
 moreMenu.id='menuSheet'
 moreMenu.setAttribute('aria-label','Meer onderdelen')
 moreMenu.innerHTML='<div class="bar"><h3>Alle onderdelen</h3><button type="button">Sluiten</button></div><div class="choices"></div>'
 moreMenu.querySelector('button').onclick=()=>moreMenu.close()
 moreMenu.onclick=e=>{if(e.target===moreMenu)moreMenu.close()}
 const fast=[0,1,2,8]
 for(const i of [...fast,-1]){
 const b=document.createElement('button')
 b.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="'+(icon[i]||'M3 6h18M3 12h18M3 18h18')+'"/></svg>'+({0:'Overzicht',1:'Boekingen',2:'Klanten',8:'Uren','-1':'Meer'})[i]
 if(i===tab||i===-1&&!fast.includes(tab))b.setAttribute('aria-current','page')
 if(i===-1)b.setAttribute('aria-haspopup','dialog')
 if(i===-1)b.onclick=()=>{install.hidden=installer.hidden;moreMenu.showModal();moreMenu.scrollTop=0}
 else b.dataset.tab=i
 dock.append(b)
 }
 const choices=moreMenu.querySelector('.choices')
 for(const [title,ids] of [['Werkplaats',[14,13,4,9]],['Financiën',[6,3,7,11]],['Marketing en beheer',[10,12,5]]]){
 const heading=document.createElement('h4')
 heading.textContent=title
 choices.append(heading)
 for(const id of ids)choices.append(p.querySelector('.rail [data-tab="'+id+'"]').cloneNode(true))
 }
 const installer=document.querySelector('header .installApp')
 const install=document.createElement('button')
 install.textContent='App installeren'
 install.hidden=installer.hidden
 install.onclick=()=>{moreMenu.close();installer.click()}
 const settings=document.createElement('h4')
 settings.textContent='Op dit toestel'
 choices.append(settings,feedback.control(),install)
 p.querySelector('.rail').insertBefore(feedback.control(),p.querySelector('.rail img'))
 
 p.append(dock,moreMenu)
 const title=p.querySelector('h1')
 if($('add'))title.after($('add'))

 if(tab!==0&&$('add'))title.parentNode.classList.add('topline')
 function cards(){
 for(const table of p.querySelectorAll('table:not(.ready)')){
 table.classList.add('ready')
 const heads=Array.from(table.querySelectorAll('th'),h=>h.textContent)
 for(const tr of table.querySelectorAll('tbody tr')){
 const cells=Array.from(tr.cells)
 cells.forEach((c,i)=>c.dataset.label=heads[i])
 if(cells.length<7)continue
 const extra=document.createElement('td'),toggle=document.createElement('button')
 extra.className='expand'
 const keep=heads.length===11?[0,1,3,4,6,9]:[0,1,2,3]
 cells.forEach((c,i)=>{if(!keep.includes(i))c.classList.add('secondary')})
 toggle.textContent='Meer details  ＋'
 toggle.setAttribute('aria-expanded','false')
 toggle.onclick=()=>{const on=tr.classList.toggle('expanded');toggle.textContent=on?'Minder details  −':'Meer details  ＋';toggle.setAttribute('aria-expanded',String(on))}
 extra.append(toggle);tr.append(extra)
 }
 }
 }
 p.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{const direction=+b.dataset.tab<tab?'back':'next';tab=+b.dataset.tab;draw();p.querySelector('.desk').dataset.slide=direction;p.querySelector('.desk').scrollTop=0;scrollTo(0,0)})
 if(dated){$('yr').onchange=e=>{year=e.target.value;draw()};$('mo').onchange=e=>{month=e.target.value;draw()}}
 if($('expense'))$('expense').onclick=()=>edit({status:'Uitgave'})
 if($('add'))$('add').onclick=()=>openRow({status:tools[tab]==='Boeking'?'Gepland':tools[tab]})
 if(tab===0){$("quickbook").onclick=$("add").onclick;$("quickcost").onclick=$("expense").onclick}
 function openRow(r){types.includes(r.status)?special(r):edit(r)}
 const root=$('listbiz'),more=$('morebiz'),btn=(l,fn)=>{const b=document.createElement('button');b.textContent=l;b.onclick=fn;$('buttons').append(b)}
 function wire(){
 p.querySelectorAll('[data-review]').forEach(b=>b.onclick=()=>reviewRequest(by(b.dataset.review)))
 p.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>openRow(all.find(r=>r.id===b.dataset.key)))}
 if(tab===13||tab===14){$('add').textContent='+ Nieuw';$('add').onclick=()=>follow(tab===14?{status:'Taak'}:{});followList(root);agendaBox(root);return}
 if(tab===12){
 const filters=$('yr').closest('.actions')
 root.before(filters)
 const token=year+(month?'-'+month:'')
 root.textContent='Statistieken ophalen…'
 call('analytics',token).then(({hits,inquiries,google,ads})=>{
 if(!root.isConnected)return
 if(ads?.campaigns?.length)root.closest("article").before(adsReport(ads))
 if(google){
 const panel=document.createElement('article')
 panel.className='googleStats'
 root.closest('article').before(panel)
 panel.innerHTML='<h3>Google Search Console</h3><p>foamoredetailing.be · Web · tot 16 december 2026</p><div class="ranges"></div><div class="figures"></div>'
 const ranges=panel.querySelector('.ranges')
 function showGoogle(i){
 const [,date,clicks,views,ctr,rank,devices]=google.periods[i]
 const totals=[['Klikken',clicks],['Vertoningen',views.toLocaleString('nl-BE')],['Klikratio',ctr],['Gem. positie',rank]]
 const section=(name,h,data)=>[name,[h,'Klikken','Vertoningen'],data]
 const blocks=[section('Apparaten','Apparaat',devices.map((a,j)=>[['Mobiel','Desktop','Tablet'][j],...a]))]
 if(i===0)blocks.push(section('Top 10 zoekopdrachten','Zoekopdracht',google.queries),section('Top 10 pagina’s','Pagina',google.pages),section('Top 10 landen','Land',google.countries))
 if(i===2)blocks.push(section('Per dag','Datum',google.days.slice(0,7).map(([d,...a])=>[d+' dec',...a])))
 const profile=['Google Bedrijfsprofiel · november 2026',['Activiteit','Aantal','T.o.v. okt.'],google.profile]
 const format=([name,h,data])=>'<details><summary>'+esc(name)+'</summary>'+table(h,data.map(a=>a.map(esc)))+'</details>'
 const target=panel.querySelector('.figures')
 target.innerHTML='<p>'+esc(date)+'</p><div class="gTotals">'+totals.map(([k,v])=>'<div>'+k+'<strong>'+esc(v)+'</strong></div>').join('')+'</div><p>'+Math.round(devices[0][0]*100/clicks)+'% van de klikken via mobiel</p><div class="track"><div style="width:'+devices[0][0]*100/clicks+'%"></div></div>'+blocks.map(format).join('')+format(profile)+'<p>Momentopname van 18 december. Klikken zijn geen unieke bezoekers. Het bedrijfsprofiel heeft een eigen maandrapport.</p><div class="actions"><button>Google PDF</button><button>Google CSV</button></div><p><a target="_blank" rel="noopener" href="https://search.google.com/search-console/performance/search-analytics?resource_id=https%3A%2F%2Ffoamoredetailing.be%2F">Open Search Console ↗</a></p>'
 const [pdf,exportCsv]=target.querySelectorAll('button')
 pdf.onclick=()=>reportPDF('Google Search Console',date,totals,[...blocks,profile])
 exportCsv.onclick=()=>csv('Google-'+clicks,[['Google Search Console',date],...totals,...[...blocks,profile].flatMap(([name,h,a])=>[[name],h,...a])])
 Array.from(ranges.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 cards()
 }
 google.periods.forEach(([label],i)=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>showGoogle(i);ranges.append(b)})
 showGoogle(0)
 }
 const pages=new Map(),sources=new Map(),events={view:0,mail:0,tel:0,whatsapp:0}
 for(const {category,n} of hits){
 const [event,page,source]=category.split('/')
 events[event]+=n
 if(event==='view'){
 pages.set(page,(pages.get(page)||0)+n)
 sources.set(source,(sources.get(source)||0)+n)
 }
 }
 const sorted=m=>[...m].sort((a,b)=>b[1]-a[1]).map(([s,n])=>[esc(s),n])
 root.innerHTML='<p>Cloudflare-site (pages.dev) · '+token+' · gemeten vanaf de installatie. Weergaven zijn geen unieke bezoekers. Herkomst volgt de verwijzende website per pagina.</p>'+table(['Activiteit','Aantal'],[...(hits.length?[['Paginaweergaven',events.view],['WhatsApp-klikken',events.whatsapp],['Telefoonklikken',events.tel],['E-mailklikken',events.mail]]:[]),['Webaanvragen',inquiries]])
 more.innerHTML=hits.length?'<div class="split"><article><h3>Websiteonderdelen</h3>'+table(['Onderdeel','Weergaven'],sorted(pages))+'</article><article><h3>Herkomst</h3>'+table(['Bron','Weergaven'],sorted(sources))+'</article></div>':'<p>Voor deze periode zijn nog geen paginaweergaven of klikken gemeten.</p>'
 cards()
 }).catch(()=>{root.textContent='Ophalen mislukt. Open dit onderdeel opnieuw.'})
 return
 }
 if(tab===5){
 root.innerHTML='<p>Kies een CSV met naam, telefoon of e-mail. Nieuwe contacten worden aanvragen, zonder marketingtoestemming.</p><select id="src">'+opts(['Facebook','Instagram','Google','Andere'])+'</select><br><input type="file" id="file" accept=".csv,text/csv"><p><a href="https://business.facebook.com/" target="_blank" rel="noopener">Meta Business Suite ↗</a>　<a href="https://ads.google.com/" target="_blank" rel="noopener">Google Ads ↗</a></p>Handmatige import. Open een boeking voor Google Agenda.'
 agendaBox(root)
 $('file').onchange=async e=>{const f=e.target.files[0];if(f)importFile(await f.text(),all)};return}
 if(tab===9){
 btn('+ Aanvulling',()=>special({status:'Aanvulling'}));btn('Verbruik boeken',()=>special({status:'Verbruik'}))
 more.innerHTML='<article><h3>Voorraadbewegingen</h3>'+table(['Product','Datum','Beweging','Aantal','Opdracht','Waarde'],all.filter(r=>['Aanvulling','Verbruik'].includes(r.status)).map(r=>[rowlink(r,by(r.material)?.name),esc(r.date),r.status,r.qty,esc(by(r.job)?.name),cash(r.qty*r.unitPrice)]))+'<p>Voorraadwaarde op basis van de huidige eenheidsprijs. Verbruik telt aan het tarief bij registratie zodra de opdracht afgewerkt is. Boek aankopen niet ook als losse onkosten.</p></article>'
 }
 if(tab===1||tab===10)btn('Reviewgeschiedenis',reviewHistory)
 if(tab===1){const help=document.createElement('p');help.textContent='Zet een boeking op Afgewerkt en bewaar. Kies daarna bij de status ★ Review aanvragen.';root.before(help)}
 if(tab===2||tab===10)btn('Klanten importeren',customerImport)
 if(tab===10){
 btn('+ E-mailadressen',addEmails)
 const blankMail=()=>special({status:'Campagne',name:'',notes:'',photo:'',url:'',cta:''})
 if($('add')){$('add').textContent='+ Zelf een mail maken';$('add').onclick=blankMail}
 else btn('+ Zelf een mail maken',blankMail)
 btn('+ Klant toevoegen',()=>special({status:'Klant'}))
 btn('Klanten beheren',()=>{tab=2;draw()})
 btn('Ontvangers CSV · '+audience().length,()=>csv('Nieuwsbrief',[['EMAIL'],...audience().map(e=>[e])]))
 const templates=[
 ['Nieuwjaar','Een schitterend nieuwjaar van Foamoré',`Beste wensen voor het nieuwe jaar! Bedankt voor het vertrouwen in Foamoré. Het doet me plezier dat ik voor je wagen mocht zorgen.

Wil je het jaar starten met een fris interieur en een glanzende wagen? Laat me weten wanneer het voor jou past.

Tot binnenkort!
Joeri`],
 ['Car Reset','Tijd voor een Car Reset?',`Zand in de matten, vlekken op de zetels of een doffe lak? Met de Car Reset pakken we je wagen vanbinnen en vanbuiten aan voor €280.

Stuur me gerust een foto van je wagen. Dan bekijken we samen wat nodig is.

Groetjes, Joeri`],
 ['Polijsten','Zie je fijne krasjes in de zon?',`Bij helder zonlicht vallen kleine waskrassen extra op. Door de lak te polijsten kunnen we die krassen minder zichtbaar maken en de glans terugbrengen.

Wil je weten wat er bij jouw wagen mogelijk is? Stuur me een foto van de lak in het daglicht.

Joeri van Foamoré`],
 ['Keramische coating','Je wagen makkelijker onderhouden?',`Een keramische coating laat water makkelijker van de lak afrollen. Ook vuil hecht zich minder snel, waardoor je de wagen vlotter wast.

Vertel me hoe vaak je rijdt en waar je wagen meestal staat. Dan help ik je een passende coating te kiezen.

Groetjes, Joeri`],
 ['Beschermfolie','Bescherm je lak tegen steenslag',`Rijd je vaak op de snelweg? Vooral de bumper, motorkap en spiegels krijgen heel wat steentjes te verduren. Transparante PPF-folie helpt die delen te beschermen.

Stuur me het merk en model van je wagen voor een voorstel op maat.

Joeri van Foamoré`],
 ['Interieur-PPF · glans of mat','Bescherm je autoscherm met glanzende of matte PPF',`Dag,

Je gebruikt het scherm van je wagen elke rit. Bij het schoonmaken kan een klein stofdeeltje al fijne krasjes veroorzaken. Met een transparante beschermfolie krijgt je scherm een extra laagje bescherming.

Welke afwerking past bij jou?

Glans behoudt de glanzende uitstraling van je scherm en laat de kleuren helder uitkomen.

Mat helpt om hinderlijke weerspiegelingen te verminderen. Handig als je vaak last hebt van invallend zonlicht.

Ook voor gevoelige interieurdelen zoals de middenconsole bekijken we wat mogelijk is. Stuur me het merk, model en bouwjaar van je wagen, liefst met een foto van je dashboard. Dan bezorg ik je een prijs op maat.

Groetjes,
Joeri van Foamoré`],
 ['Resale Boost','Binnenkort je wagen verkopen?',`Een verzorgd interieur en een glanzende buitenkant maken een goede eerste indruk op je verkoopfoto’s. Met de Resale Boost maken we je wagen verkoopklaar voor €380.

Laat me weten wanneer je de foto’s wilt nemen. Dan bekijken we samen de planning.

Groetjes, Joeri`],
 ['Winteronderhoud','Strooizout op je wagen?',`Na een paar winterritten blijft er vaak een grijze laag achter op de lak, de velgen en in de wielkasten.

Ik reinig je wagen met de hand en besteed extra aandacht aan de plekken waar vuil zich ophoopt. Stuur me gerust een foto van je wagen voor advies.

Groetjes, Joeri`],
 ['Nieuwe wagen','Je nieuwe wagen ophalen in de komende weken?',`Een nieuwe wagen wil je graag zo houden. Met beschermfolie op de voorbumper, spiegels of motorkap bescherm je net de delen die onderweg veel steenslag opvangen.

Vertel me welk model je hebt besteld en hoe je de wagen gebruikt. Dan bekijken we samen welke delen je het best laat beschermen.

Joeri van Foamoré`]
 ]
 more.innerHTML='<article><h3>E-mailsjablonen</h3><p>Start bovenaan met een lege mail of kies hieronder een voorbeeld.</p><div id="mailChoices" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:10px"></div></article><article><h3>Nieuwsbrief · '+audience().length+' adressen</h3><p>'+(mailReady?'Verzenden vanuit het CRM · maximaal 500 adressen per campagne.':'Verzenden is momenteel niet beschikbaar. Je kunt wel concepten bewaren.')+' Alleen klanten met toestemming op hun klantfiche komen in aanmerking. De streefdatum is een geheugensteun. Je verstuurt zelf.</p></article>'
 const photos=[...mailPhotos,'bmw-werkplaats-01','cayenne-studio-optimized']
 const destinations=['/#diensten','/car-detailing/#car-reset','/lakcorrectie/','/keramische-coating/','/ppf/','/ppf/#interieur-ppf','/car-detailing/#resale-boost','/car-detailing/','/ppf/']
 const buttons=['Bekijk onze behandelingen','Ontdek Car Reset','Bekijk lakcorrectie','Vergelijk de coatings','Ontdek PPF','Bekijk interieur-PPF','Ontdek Resale Boost','Bekijk de behandelingen','Ontdek beschermfolie']
 for(const [i,[label,name,notes]] of templates.entries()){
 const photo='https://foamoredetailing.be/img/w/'+photos[i]+'.webp'
 const tile=document.createElement('button')
 tile.type='button'
 tile.style.cssText='display:block;width:100%;height:auto;text-align:left;white-space:normal;padding:0;overflow:hidden;line-height:1.45;background:#202021;color:#fff;border:1px solid #49433a;border-radius:12px'
 tile.innerHTML='<img loading="lazy" alt="" src="'+photo+'" style="display:block;width:100%;height:128px;object-fit:cover"><span style="display:block;padding:14px"><strong style="color:#e8c789">'+esc(label)+'</strong><br>'+esc(name)+'<span style="display:block;color:#e8c789;font-size:13px;margin-top:12px">Gebruik sjabloon →</span></span>'
 tile.onclick=()=>special({status:'Campagne',name,notes,photo,category:label,cta:buttons[i],url:'https://foamoredetailing.be'+destinations[i]})
 $('mailChoices').append(tile)
 }
 }
 if(tab===8)more.innerHTML='<article><h3>Uren op afgewerkte boekingen · '+hours+' u</h3>'+table(['Klant','Dienst','Handmatig','Via uurregistratie','Totaal'],done.map(r=>[rowlink(r),esc(r.service),by(r.id).hours,round(r.hours-by(r.id).hours),r.hours]))+'<p>Het dashboard telt uren in de maand van de afgewerkte boeking. Vul dezelfde uren maar één keer in.</p></article>'
 if([7,11,1,3,6,8,9].includes(tab)){
 btn('Download PDF',async e=>{
 const button=e.currentTarget
 button.disabled=true
 try{
 const when=(month?months[Number(month)-1]+' ':'')+year
 const summary=[['Inkomsten',cash(sales)],['Onkosten',cash(out)],['Resultaat',cash(net)],['Gewerkte uren',hours+' u']]
 const figures=a=>[cash(a.sales),cash(a.out),cash(a.net),a.hours,a.rate,a.pct.replace('.',',')]
 const titles=['Inkomsten','Kosten','Resultaat','Uren','Per uur','Marge']
 const sections=[]
 if(tab===11&&!month)sections.push(['Maandresultaten',['Maand',...titles],bars.map((a,i)=>[months[i],...figures(a)])])
 if(tab===7||tab===11){
 sections.push(['Kostenverdeling',['Soort','Bedrag'],[['Producten en verbruik',cash(sum(done,r=>r.cost))],['Andere opdrachtkosten',cash(sum(done,r=>r.extra))],['Losse onkosten',cash(sum(period.filter(r=>r.status==='Uitgave'),cost))]]])
 sections.push(['Behandelingen vóór losse onkosten',['Dienst',...titles],services.map(([k,a,n])=>[k+' × '+n,...figures(a)])])
 }else if(tab===1){
 sections.push(['Overzicht',['Datum','Klant','Dienst','Wagen','Prijs'],work.filter(inPeriod).filter(a=>Object.values(a).join(' ').toLowerCase().includes(search.value.toLowerCase())).map(a=>[a.date,a.name,a.service+' · '+a.status,a.car||'',cash(a.price)])])
 }else{
 const data=Array.from(root.querySelectorAll('tr'),tr=>Array.from(tr.cells).filter(c=>!c.classList.contains('expand')).map(c=>c.textContent))
 sections.push(['Overzicht',data.shift()||[],data])
 }
 await reportPDF(tabs[tab],tab===9?today():when,[7,11].includes(tab)?summary:[],sections)
 }finally{button.disabled=false}
 })
 }
 if(tab===11||tab===7){
 const selected=work.filter(inPeriod),planned=selected.filter(r=>r.status==='Gepland')
 const customers=group(done,r=>email(r)||r.phone||r.name.toLowerCase())
 const info=[['Gemiddelde opdracht',done.length?cash(calc(done).sales/done.length):'—'],['Gemiddelde duur',done.length?round(calc(done).hours/done.length)+' u':'—'],['Klanten met afgewerkte opdracht',customers.length],['Daarvan meerdere opdrachten',customers.filter(([,a])=>a.length>1).length],['Gepland',planned.length],['Waarde geplande opdrachten',cash(sum(planned,r=>r.price))],['Open aanvragen',selected.filter(r=>r.status==='Aanvraag').length],['Geannuleerd',selected.filter(r=>r.status==='Geannuleerd').length]]
 more.innerHTML='<article><h3>Opdrachten in deze periode</h3>'+table(['Kengetal','Waarde'],info)+table(['Herkomst','Opdrachten','Omzet afgewerkt'],group(selected,r=>r.source||'Onbekend').map(([k,a])=>[esc(k),a.length,cash(sum(a.filter(r=>r.status==='Afgewerkt'),r=>r.price))]))+'</article>'+'<article><h3>Kostenverdeling · geselecteerde periode</h3>'+table(['Soort','Bedrag'],[['Producten en verbruik',cash(sum(done,r=>r.cost))],['Andere opdrachtkosten',cash(sum(done,r=>r.extra))],['Losse onkosten',cash(sum(period.filter(r=>r.status==='Uitgave'),cost))],['Resultaat',tone(net)]])+'</article>'
 }
 const search=document.createElement('input');search.type='search';search.setAttribute('aria-label','Zoek in dit overzicht');search.placeholder='Zoeken…';if(![0,7,11].includes(tab))$('buttons').prepend(search)
 if(tab!==0)btn('CSV ↓',()=>csv(tabs[tab],Array.from(root.querySelectorAll('tr'),tr=>Array.from(tr.cells).filter(c=>!c.classList.contains('expand')).map(c=>c.textContent))))
 function list(){
 const q=search.value.toLowerCase(),filter=a=>a.filter(r=>[...Object.values(r),by(r.job)?.name].join(' ').toLowerCase().includes(q))
 const jobRows=tab===4?pending:work.filter(inPeriod)
 const report=a=>[cash(a.sales),cash(a.out),tone(a.net),a.hours,a.rate,a.pct]
 switch(tab){
 case 0:root.innerHTML=table(['Klant','Datum','Voertuig','Dienst','Product','Uren','Prijs','Marge'],jobRows.filter(r=>['Gepland','Afgewerkt'].includes(r.status)).slice(0,5).map(r=>[rowlink(r),esc(r.date),esc(r.car),esc(r.service)+(r.status==='Gepland'?' · gepland':''),cash(r.cost),r.hours,cash(r.price),tone(margin(r))]));break
 case 2:{
 const clients=kind('Klant'),owners=new Map(),addresses=new Map(),allowed=new Set(audience())
 for(const c of clients){
 if(email(c))addresses.set(email(c),c.id)
 for(const id of c.bookingRefs||[])owners.set(id,c.id)
 }
 const groups=group([...clients,...work],r=>r.status==='Klant'?r.id:owners.get(r.id)||addresses.get(email(r))||('work:'+(email(r)||r.phone||r.id)))
 const visible=groups.filter(([,a])=>filter(a).length)
 root.innerHTML='<p>Tik op de naam of de knop bij Nieuwsbrief om het e-mailadres en de toestemming te wijzigen.</p>'+table(['Klant','Telefoon','E-mail','Boekingen','Omzet','Nieuwsbrief'],visible.map(([,a],i)=>{
 const r=a[0],yes=allowed.has(email(r))&&r.status==='Klant'
 const link=(label,style)=>'<button type="button" data-client="'+i+'" style="min-height:44px;cursor:pointer;'+style+'">'+esc(label)+'</button>'
 return [link(r.name,'text-decoration:underline;color:#f0d496;background:transparent;border:none;text-align:left'),esc(r.phone),esc(r.email),a.filter(j=>j.status!=='Klant').map(j=>rowlink(j,j.date+' '+j.service)).join('<br>'),cash(sum(a.filter(j=>j.status==='Afgewerkt'),j=>j.price)),link(yes?'Ja · Wijzig':'Nee · Wijzig','white-space:nowrap;border:1px solid #aa9268;color:'+(yes?'#99edbb':'#ffe0ab')+';background:#232323;padding:8px 12px;border-radius:10px')]
 }))
 root.querySelectorAll('[data-client]').forEach(button=>button.onclick=()=>{
 const items=visible[Number(button.dataset.client)][1],r=items[0]
 const bookingRefs=[...new Set([...(r.bookingRefs||[]),...items.filter(x=>x.status!=='Klant').map(x=>x.id)])]
 special(r.status==='Klant'?{...r,bookingRefs}:{status:'Klant',name:r.name,email:r.email,phone:r.phone,car:r.car,bookingRefs})
 })
 break}
 case 3:root.innerHTML=table(['Uitgave','Datum','Categorie','Kost'],filter(period.filter(r=>r.status==='Uitgave')).map(r=>[rowlink(r),esc(r.date),esc(r.service),cash(cost(r))]));break
 case 6:root.innerHTML=table(['Klant / bron','Datum','Dienst','Bedrag'],filter(period.filter(r=>r.status!=='Uitgave')).map(r=>[rowlink(r),esc(r.date),esc(r.service),cash(r.price)]));break
 case 7:case 11:root.innerHTML=table([tab===7?'Dienst':'Maand','Inkomsten','Kosten','Resultaat','Uren','Per uur','Marge'],tab===7?services.map(([k,a,n])=>[esc(k)+' × '+n,...report(a)]):[...bars.map((a,i)=>[months[i],...report(a)]),['Jaar',...report(calc(accounts.filter(r=>r.date.startsWith(year))))]]);break
 case 8:{const a=filter(all.filter(r=>r.status==='Uren'&&inPeriod(r)));root.innerHTML=table(['Medewerker','Datum','Opdracht','Start','Stop','Pauze (min)','Uren'],a.map(r=>[rowlink(r),esc(r.date),esc(by(r.job)?.name),esc(r.start),esc(r.stop),r.pause,r.hours]))+'<p>Geregistreerd via tijdregels · '+round(sum(a,r=>r.hours))+' u</p>';break}
 case 9:root.innerHTML=table(['Product','Beschikbaar','Minimum','Prijs per eenheid','Waarde','Status'],filter(kind('Materiaal')).map(r=>[rowlink(r),round(qty(r))+' '+esc(r.unit),r.min,cash(r.unitPrice),cash(qty(r)*r.unitPrice),qty(r)<=r.min?'<b class="neg">Bestellen</b>':'<b class="pos">Op peil</b>']));break
 case 10:root.innerHTML=table(['Onderwerp','Streefdatum','Doelgroep','Status'],filter(kind('Campagne')).map(r=>[rowlink(r),esc(r.date),(mailLog[r.id]?.recipients||r.recipients||[]).length+' gekozen', (mailLog[r.id]?.status||mailLog[r.id])==='accepted'?'Aanvaard voor verzending':mailLog[r.id]?'Status nakijken':'Concept']));break
 default:root.innerHTML=table(['Klant','Datum','Wagen','Dienst','Status','Uren','Prijs','Product','Extra','Marge','Per uur'],filter(jobRows).slice(0,tab===0?6:Infinity).map(r=>[rowlink(r),esc(r.date+' '+(r.time||'')),esc(r.car),esc(r.service),esc(r.status)+(tab===1&&r.status==='Afgewerkt'?'<br><button type="button" class="gold" style="margin-top:5px;min-height:44px;white-space:normal;line-height:1.3;padding:8px 11px" data-review="'+esc(r.id)+'">'+(reviews[r.id]?'Bekijk reviewstatus':'★ Review aanvragen')+'</button>':''),r.hours,cash(r.price),cash(r.cost),cash(r.extra),tone(margin(r)),r.hours?cash(margin(r)/r.hours):'—']))
 }
 cards();wire()
 }
 search.oninput=list;list()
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

function readAddresses(raw){
 const unique=new Set(raw.toLowerCase().split(/[\s,;]+/).filter(Boolean))
 const invalid=[...unique].filter(e=>e.length>254||!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e))
 if(!unique.size||invalid.length)throw Error(invalid.length?'Controleer dit adres: '+invalid[0]:'Vul minstens één adres in.')
 return [...unique]
}
function addEmails(){
 const d=$('modal')
 d.innerHTML='<div class="bar"><h3>E-mailadressen toevoegen</h3><button type="button">Sluiten</button></div><p>Plak één of meer adressen. Gebruik een komma, spatie of nieuwe regel. Bestaande klanten blijven ongewijzigd.</p><label>Adressen<textarea rows="6" placeholder="naam@voorbeeld.be"></textarea></label><label style="display:flex;align-items:center;gap:12px"><input type="checkbox" style="width:22px;flex:none">Alle nieuwe contacten hebben toestemming gegeven voor nieuwsbrieven.</label><p role="status"></p><button class="gold">Adressen bewaren</button>'
 d.querySelector('button').onclick=()=>d.close()
 const box=d.querySelector('textarea'),check=d.querySelector('input'),status=d.querySelector('p[role]'),submit=d.querySelector('.gold')
 const known=new Set(kind('Klant').map(email))
 function inspect(){
 try{
 const all=readAddresses(box.value),fresh=all.filter(e=>!known.has(e))
 status.textContent=fresh.length+' nieuw · '+(all.length-fresh.length)+' bestaand · '+(check.checked?'met toestemming':'zonder nieuwsbrief')+'. Er wordt geen mail verstuurd.'
 submit.disabled=!fresh.length;return fresh
 }catch(e){status.textContent=e.message;submit.disabled=true;return []}
 }
 box.oninput=()=>{check.checked=false;inspect()};check.onchange=inspect;submit.disabled=true
 submit.onclick=async()=>{const fresh=inspect();if(!fresh.length)return
 submit.disabled=true
 await save([...rows,...fresh.map(email=>({id:crypto.randomUUID(),date:today(),name:email,email,status:'Klant',source:'Handmatig',optin:check.checked?'Ja':'Nee',phone:'',car:'',notes:'',price:0,hours:0,cost:0,extra:0}))],()=>d.close())
 submit.disabled=false}
 d.showModal();box.focus()
}
function special(r,review=false){
 const k=r.status,d=$('modal'),num=['price','qty','min','unitPrice','pause']
 const input=(key,label,type='text',v='',req=true)=>`<label>${label}<input name="${key}" type="${num.includes(key)?'number':type}" ${num.includes(key)?'step="0.001" min="0"':''} value="${esc(r[key]??v)}" ${req?'required':''}></label>`
 const select=(key,label,items)=>'<label>'+label+'<select required name="'+key+'"><option value="">Maak een keuze</option>'+items.map(a=>'<option value="'+esc(a.id)+'" '+(r[key]===a.id?'selected':'')+'>'+esc(a.name+(a.service?' · '+a.service+' · '+a.date:''))+'</option>').join('')+'</select></label>'
 let fields=input('date',k==='Campagne'?'Streefdatum':'Datum','date',today())
 if(k==='Klant')fields+=input('name','Naam')+input('phone','Telefoon','tel','',false)+input('email','E-mail','email','',false)+input('car','Wagen','text','',false)+'<label>Toestemming nieuwsbrief<select name="optin">'+opts(['Nee','Ja'],r.optin)+'</select></label>'
 if(k==='Inkomst')fields+=input('name','Bron')+input('service','Omschrijving')+input('price','Bedrag (€)')
 if(k==='Materiaal')fields+=input('name','Product')+input('unit','Eenheid','text','ml')+input('qty','Beginvoorraad','number',0)+input('min','Bestelgrens','number',0)+input('unitPrice','Prijs per eenheid (€)')
 if(['Uren','Verbruik'].includes(k))fields+=select('job','Boeking',jobs())
 if(k==='Uren')fields+=input('name','Medewerker','text','Joeri')+input('start','Start van het werk','time','09:00')+input('stop','Einde van het werk','time','10:00')+input('pause','Pauze in minuten','number',0)
 if(['Verbruik','Aanvulling'].includes(k))fields+=select('material','Materiaal',kind('Materiaal'))+input('qty','Aantal eenheden')
 if(k==='Campagne')fields+=input('name','Onderwerp','text','Een frisse start voor je wagen')+input('photo','Foto (https)','url','https://foamoredetailing.be/img/hero/cayenne-studio-m-optimized.webp',false)+input('url','Knoplink (optioneel, https://)','url','https://foamoredetailing.be/',false)+input('cta','Knoptekst (optioneel)','text','Plan je afspraak',false) 
 d.innerHTML='<form><div class="bar"><h3>'+k+'</h3><button type="button" id="cancelbiz">Sluiten</button></div><div class="fields">'+fields+'</div><label>'+(k==='Campagne'?'E-mailtekst':'Notities')+'<textarea rows="4" name="notes">'+esc(r.notes??(k==='Campagne'?'Zin om je wagen weer te laten blinken? Ontdek onze behandelingen en plan je volgende bezoek.':''))+'</textarea></label><div class="actions"><button class="gold">Bewaren</button>'+(r.id?'<button type="button" id="removebiz">Verwijder</button>':'')+'</div><div id="previewbiz"></div></form>'
 d.showModal();d.scrollTop=0;$('cancelbiz').onclick=()=>d.close()
 if(mailLog[r.id]){d.querySelectorAll('input,textarea,.gold,#removebiz').forEach(b=>b.disabled=true)}
 const f=d.querySelector('form'),get=()=>({...r,...Object.fromEntries(new FormData(f))}),rest=rows.filter(a=>a.id!==r.id)
 if(k==='Klant'){
 const addr=f.elements.email,choice=f.elements.optin
 choice.parentElement.insertAdjacentHTML('afterend','<small style="color:#e5cfaa;line-height:1.5">Kies alleen Ja als de klant toestemming gaf voor nieuwsbrieven op dit adres. Bewaren verstuurt geen mail.</small>')
 addr.addEventListener('input',()=>{choice.value='Nee'})
 }
 if(r.id)$('removebiz').onclick=()=>{if(confirm('Verwijderen?'))save(rest)}
 function action(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;f.querySelector('.actions').append(b)}
 if(k==='Klant'&&r.id)action('+ Taak',()=>{d.close();follow({status:'Taak'},r)})
 if(k==='Klant'&&r.id)action('+ Herinnering',()=>{d.close();follow({},r)})
 if(k==='Klant'&&r.id)action('+ Boeking',()=>{d.close();edit({name:r.name,email:r.email,phone:r.phone,car:r.car,status:'Gepland'})})
 let selected
 if(k==='Campagne'){
 const log=mailLog[r.id],eligible=audience(),names=new Map(kind('Klant').map(x=>[email(x),x.name]))
 const area=document.createElement('section')
 area.style.cssText='padding:14px 0;min-width:0;overflow-wrap:anywhere'
 const actions=f.querySelector('.actions')
 actions.before(area)
 const saved=Array.isArray(r.recipients)?r.recipients:[]
 selected=new Set(saved.filter(e=>eligible.includes(e)))
 const people=log?log.recipients||[]:eligible.map(e=>({email:e,name:names.get(e)})).sort((a,b)=>a.name.localeCompare(b.name,'nl'))
 area.innerHTML='<h3>Ontvangers <span id="mailCount"></span></h3>'+(log?'<p>'+((log.status||log)==='accepted'?'Aanvaard voor verzending':'Verzendstatus onzeker')+(log.time?' · '+new Date(log.time).toLocaleString('nl-BE'):'')+'</p>': '<p>Alleen klanten met nieuwsbrief­toestemming. Maximaal 500 per verzending.</p><input type="search" aria-label="Zoek ontvanger" placeholder="Zoek naam of e-mailadres" id="mailSearch"><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button type="button" id="pickAll">Selecteer zichtbare</button><button type="button" id="pickNone">Wis selectie</button></div>')+'<div id="mailPeople" style="max-height:230px;overflow:auto;margin:8px 0"></div><div id="mailSummary"></div>'
 $('mailSummary').style.cssText='max-height:180px;overflow:auto';const list=$('mailPeople')
 if(!people.length)list.textContent=log?'Geen historisch overzicht beschikbaar.':'Voeg eerst een klant met e-mailadres en toestemming toe via Klanten.'
 const refresh=()=>{
 if(review&&actions.querySelector('[data-send]'))actions.querySelector('[data-send]').textContent='Controleer en verstuur'
 $('mailCount').textContent=log?people.length:selected.size+' / 500'
 $('mailSummary').innerHTML=log?'':(saved.some(e=>!eligible.includes(e))?'<p>Een eerder gekozen adres is niet meer beschikbaar. Bewaar je selectie opnieuw.</p>':'')+Array.from(selected,e=>'<div style="padding:4px 0">'+esc(names.get(e))+' · '+esc(e)+'</div>').join('')
 }
 for(const person of people){
 const line=document.createElement('label')
 line.style.cssText='display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid #444;cursor:pointer'
 line.innerHTML='<span style="min-width:0;overflow-wrap:anywhere"><b>'+esc(person.name)+'</b><br>'+esc(person.email)+'</span>'
 if(!log){
 const box=document.createElement('input')
 box.type='checkbox';box.value=person.email;box.checked=selected.has(person.email)
 box.style.cssText='width:20px;height:20px;min-height:20px;flex:none;accent-color:#dfbf84'
 line.prepend(box)
 box.onchange=()=>{
 if(box.checked&&selected.size>=500){box.checked=false;return alert('Maximaal 500 ontvangers.')}
 if(box.checked)selected.add(person.email);else selected.delete(person.email)
 refresh()
 }
 }
 list.append(line)
 }
 refresh()
 if(!log){
 $('mailSearch').oninput=e=>{for(const l of list.children)l.style.display=l.textContent.toLowerCase().includes(e.target.value.toLowerCase().trim())?'flex':'none'}
 $('mailSearch').onkeydown=e=>{if(e.key==='Enter')e.preventDefault()}
 $('pickAll').onclick=()=>{
 const boxes=[...list.querySelectorAll('input')].filter(b=>b.parentNode.style.display!=='none'&&!b.checked)
 if(boxes.length+selected.size>500)return alert('Verfijn je zoekopdracht of kies maximaal 500 klanten.')
 for(const b of boxes){b.checked=true;selected.add(b.value)}refresh()
 }
 $('pickNone').onclick=()=>{selected.clear();for(const b of list.querySelectorAll('input'))b.checked=false;refresh()}
 f.querySelector('.gold').textContent='Concept bewaren'
 if(!mailReady)area.insertAdjacentHTML('beforeend','<p>De verzendkoppeling kon niet worden bevestigd. Open het CRM opnieuw. Je kunt je concept bewaren.</p>')
 }
 function html(){const a={url:'',photo:'',notes:'',cta:'',...get()};if(a.url&&!a.url.startsWith('https://')||a.photo&&!a.photo.startsWith('https://'))return ''
 const safe=v=>esc(v).replaceAll('{','&#123;')
 const parts=(a.notes||'').trim().split(/\n\s*\n/)
 const sign=parts.length>1&&/^(Groetjes|Tot binnenkort|Joeri van Foamoré)/.test(parts.at(-1))?parts.pop():''
 const format=t=>safe(t).replaceAll('\n','<br>')
 return foamMail({title:safe(a.name),body:parts.map(format).join('<br><br>'),category:safe(a.category||'Nieuws uit de werkplaats'),photo:safe(a.photo),link:safe(a.url),button:safe((a.cta||'').trim()||'Plan je afspraak'),sign:format(sign)})}
 if(!log&&mailReady){
 action('Controleer en verstuur',async()=>{
 if(!f.reportValidity())return
 const a=get(),addresses=[...selected],count=addresses.length
 if(!count)return alert('Kies minstens één ontvanger.')
 if(!html()||!a.notes.trim()||!a.name.trim())return alert('Controleer het onderwerp, de tekst en de https-links.')
 if(!r.id||JSON.stringify(addresses)!==JSON.stringify(r.recipients)||['name','notes','url','photo','date','cta'].some(k=>a[k]!==r[k])){
 review=true;f.requestSubmit();return
 }
 const body=html()
 if(!confirm('Nu verzenden?\\n'+a.name+'\\nVan info@foamoredetailing.be\\nNaar '+count+' ontvanger(s)\\n\\n'+addresses.map(e=>names.get(e)+' · '+e).join('\\n')))return
 send.disabled=true;send.textContent='Ontvangers controleren…'
 try{
 const result=await call('campaign',JSON.stringify({id:r.id,rev,count,addresses,html:body}))
 mailLog[r.id]=result.log||'accepted';draw();note('Campagne aanvaard voor verzending')
 }catch{send.textContent='Herlaad het CRM';alert('Verzending niet bevestigd. Herlaad het CRM en controleer de status voor je opnieuw probeert.')}
 })
 const send=actions.lastElementChild
 send.className='gold';send.dataset.send='yes'
 if(review){send.textContent='Nu verzenden · '+selected.size;send.scrollIntoView({block:'center'});note('Concept bewaard. Controleer je ontvangers en bevestig de verzending.')}
 }

 if(!log){
 const test=document.createElement('section')
 test.className='mailTest'
 test.innerHTML='<strong>Testmail naar één adres</strong><p>Alleen dit adres krijgt de test. Je klantenlijst en selectie blijven ongewijzigd.</p><input aria-label="Testadres" placeholder="jouw@email.be" type="text" inputmode="email" autocomplete="off"><button type="button">Testmail versturen</button><div role="status" aria-live="polite"></div>'
 area.before(test)
 const addr=test.querySelector('input'),go=test.querySelector('button'),msg=test.querySelector('[role]')
 addr.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go.click()}}
 go.onclick=async()=>{
 if(go.disabled)return
 const a=get(),to=addr.value.trim().toLowerCase()
 if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(to))return msg.textContent='Vul één geldig e-mailadres in.'
 if(!f.reportValidity()||!html()||!a.notes.trim()||!a.name.trim())return msg.textContent='Vul onderwerp en tekst in en controleer je links.'
 if(!confirm('Eén testmail sturen naar '+to+'?\nDe campagne wordt niet verstuurd.'))return
 go.disabled=true;addr.disabled=true;msg.textContent='Testmail wordt verstuurd…'
 try{
 const res=await fetch(api+'mail-test',{method:'POST',body:JSON.stringify({to,name:a.name,notes:a.notes,category:a.category||'',url:a.url,photo:a.photo,cta:a.cta})})
 const result=await res.json()
 msg.textContent=res.ok&&result.accepted?'Testmail aanvaard voor '+to+'. Controleer je inbox en spam.':result.error||(res.status===401?'Meld je opnieuw aan.':'Geen bevestiging ontvangen.')
 }catch{msg.textContent='Geen bevestiging. Controleer je inbox voordat je opnieuw probeert.'}
 finally{go.disabled=false;addr.disabled=false}
 }
 }
 const preview=$('previewbiz')
 preview.style.overflowWrap='anywhere'
 const renderMail=()=>{preview.innerHTML=html().replace('href="{{ unsubscribe }}"','aria-disabled="true"')||'Gebruik https-links voor je foto en knop.'}
 f.classList.add('foamEditor')
 f.querySelector('h3').textContent=log?'Campagne bekijken':'E-mail maken'
 f.elements.name.maxLength=150;f.elements.notes.maxLength=9000
 const toolbar=document.createElement('div')
 toolbar.className='mailLook'
 toolbar.innerHTML='<div><strong>Voorbeeld</strong> · info@foamoredetailing.be</div><button type="button">Mobiel</button><button type="button">Breed</button>'
 preview.before(toolbar)
 const modes=toolbar.querySelectorAll('button')
 modes.forEach((b,i)=>b.onclick=()=>{preview.style.maxWidth=i?'620px':'360px';modes.forEach(m=>m.setAttribute('aria-pressed',String(m===b)))})
 modes[1].click()
 if(!log){
 const choice=document.createElement('select')
 choice.setAttribute('aria-label','Kies een werkplaatsfoto')
 choice.innerHTML='<option value="">Kies een foto uit de werkplaats…</option>'+['Porsche','Corvette','Jaguar','BMW','Cayenne','Interieur','Atelier'].map((n,i)=>'<option value="'+(i+1)+'">'+n+'</option>').join('')+'<option value="none">Zonder foto</option>'
 f.elements.photo.parentNode.append(choice)
 choice.onchange=()=>{if(!choice.value)return;f.elements.photo.value=choice.value==='none'?'':'https://foamoredetailing.be/img/w/'+mailPhotos[Number(choice.value)-1]+'.webp';renderMail()}
 f.elements.photo.addEventListener('input',()=>choice.value='')
 }
 if(r.id)action('Als nieuwe mail gebruiken',()=>{const {id,recipients,...copy}=get();d.close();special({...copy,date:today(),recipients:[]})})
 f.elements.notes.rows=8
 f.elements.notes.required=true
 f.elements.notes.placeholder='Schrijf je bericht hier…'
 f.elements.name.placeholder='Onderwerp van je mail'
 f.elements.photo.placeholder='https://…'
 f.elements.cta.placeholder='Bijvoorbeeld Vraag een offerte'
 for(const key of ['notes','name','cta','url','photo'])f.elements[key].addEventListener(key==='photo'?'change':'input',renderMail)
 action('Voorbeeld',()=>{renderMail();preview.scrollIntoView({block:'start'})})
 action('HTML downloaden',()=>{if(html())download('Foamore.html','text/html','<!doctype html><meta charset="utf-8">'+html())})
 renderMail()
 }
 f.onsubmit=e=>{
 e.preventDefault();const a={price:0,hours:0,cost:0,extra:0,...get(),id:r.id||crypto.randomUUID()}
 for(const key of num)if(key in a)a[key]=Number(a[key])
 if(k==='Klant'&&a.optin==='Ja'&&!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email(a)))return alert('Vul een geldig e-mailadres in.')
 if(k==='Klant'&&email(a)&&rest.some(b=>b.status==='Klant'&&email(a)===email(b)))return alert('Er bestaat al een fiche voor dit adres.')
 if(k==='Uren'){
 const mins=s=>Number(s.slice(0,2))*60+Number(s.slice(3)),v=mins(a.stop)-mins(a.start)-a.pause
 if(v<=0)return alert('Controleer de begin- en eindtijd en pauze.')
 a.hours=round(v/60)
 }
 if(a.material){if(!a.qty)return alert('Geef een hoeveelheid groter dan nul op.');const m=by(a.material);a.name=m.name;a.unitPrice=r.material===a.material?r.unitPrice:m.unitPrice}
 if(!a.name.trim())return alert('Vul de naam in.')
 if(k==='Campagne'){
 if(mailLog[r.id])return
 a.recipients=[...selected]
 const reopen=review;review=false
 save([...rest,a],()=>{if(reopen)queueMicrotask(()=>special(a,true))})
 return
 }
 save([...rest,a])
 }
}
function reviewLabel(log){return log.status==='accepted'?'Aanvaard voor verzending':'Verzending in behandeling of onzeker · niet opnieuw versturen'}
function reviewDate(log){return new Date(log.time).toLocaleString('nl-BE',{timeZone:'Europe/Brussels'})}
function reviewHistory(){
 const d=$('modal')
 d.innerHTML='<div class="bar"><h3>Google-reviewaanvragen</h3><button type="button">Sluiten</button></div>'+(Object.values(reviews).map(log=>'<article style="overflow-wrap:anywhere"><b>'+esc(log.name)+'</b><br>'+esc(log.email)+'<br>'+esc(reviewDate(log))+'<br>'+reviewLabel(log)+'</article>').join('')||'<p>Nog geen aanvragen. Open een afgewerkte boeking en kies Review aanvragen.</p>')
 d.querySelector('button').onclick=()=>d.close()
 d.showModal()
}
async function reviewRequest(job){
 const d=$('modal'),version=rev
 d.innerHTML='<div class="bar"><h3>Google-review aanvragen</h3><button type="button">Sluiten</button></div><div style="overflow-wrap:anywhere" role="status">Mail ophalen…</div>'
 d.querySelector('button').onclick=()=>d.close()
 if(!d.open)d.showModal()
 d.scrollTop=0
 const area=d.querySelector('[role=status]')
 const showLog=log=>{reviews[job.id]=log;p.querySelectorAll('[data-review]').forEach(b=>{if(b.dataset.review===job.id)b.textContent='Bekijk reviewstatus'});area.innerHTML='<p>'+reviewLabel(log)+'</p><p>'+esc(log.email)+'<br>'+esc(reviewDate(log))+'</p>'}
 try{
 const data=await call('review-preview',JSON.stringify({id:job.id,rev:version}))
 if(data.log)return showLog(data.log)
 if(data.error){area.textContent=data.error;return}
 area.innerHTML='<p><strong>1. Controleer de ontvanger</strong><br>'+esc(job.name)+' · '+esc(data.email)+'<br>Van info@foamoredetailing.be</p><p><strong>2. Bekijk de voorbeeldmail</strong><br>'+esc(data.subject)+'</p>'+data.html.replace('href="{{ unsubscribe }}"','aria-disabled="true"')+'<button type="button" class="gold" style="margin-top:16px;min-height:44px">3. Reviewmail versturen</button>'
 const send=area.querySelector('button')
 send.onclick=async()=>{
 if(!confirm('Eén reviewaanvraag versturen naar '+data.email+'? Controleer of je deze klant hiervoor mag mailen.'))return
 send.disabled=true;send.textContent='Bezig met verzenden…'
 try{
 const result=await call('review-send',JSON.stringify({id:job.id,rev:version,to:data.email,confirmed:true}))
 if(result.log)showLog(result.log);else area.textContent=result.error||'Controleer de verzendstatus.'
 }catch{area.textContent='Status niet bevestigd. Herlaad het CRM en controleer de reviewgeschiedenis.'}
 }
 }catch{area.textContent='Herlaad het CRM en open de opgeslagen opdracht opnieuw.'}
}
function edit(r){
 const x=r.status===states[3],d=$('modal'),field=(k,l,t='text')=>`<label>${l}<input name="${k}" type="${t}" value="${esc(r[k]??(t==='date'?today():t==='number'?0:''))}" ${['date','name','service'].includes(k)?'required':''} ${t==='number'?'min="0" step="0.01" required':''}></label>`
 d.innerHTML=`<form><div class="bar"><h3>${x?'Uitgave':'Opdracht'}</h3><button type="button" id="closebiz">Sluiten</button></div><div class="fields">${field('name',x?'Omschrijving':'Klant')+field('date','Datum','date')+(x?'':field('time','Tijdstip van de afspraak','time'))+field('service',x?'Categorie':'Behandeling')}${x?'':`<label>Status<select name="status">${opts(states.filter(a=>a!==states[3]),r.status||states[1])}</select></label>${field('car','Wagen')+field('source','Herkomst')+field('phone','Telefoon','tel')+field('email','E-mail','email')+field('price','Prijs (€)','number')+field('hours','Gewerkte uren (handmatig)','number')+field('cost','Losse producten (€)','number')}`}${field('extra',x?'Bedrag (€)':'Andere kosten (€)','number')}</div><label>Notities<textarea name="notes">${esc(r.notes)}</textarea></label><div class="result"></div><div class="actions"><button class="gold">Bewaren</button>${r.id?'<button type="button" id="delbiz">Verwijder</button>':''}${x?'':'<button type="button" id="agenda">Google Agenda ↗</button><button type="button" id="repeat">Nieuwe opdracht voor klant</button>'}</div></form>`
 d.showModal();d.scrollTop=0;$('closebiz').onclick=()=>d.close()
 const form=d.querySelector('form'),get=()=>{let a=Object.fromEntries(new FormData(form));for(const k of ['price','hours','cost','extra'])a[k]=Number(a[k]||0);if(x)a.status=states[3];return a}
 const registered=round(sum(linked(r.id||'new','Uren'),a=>a.hours))
 if(!x){
 const hint=(name,txt)=>{
 const el=form.elements[name]
 el.setAttribute('aria-describedby',name+'Hint')
 el.insertAdjacentHTML('afterend','<span class="timeHint" id="'+name+'Hint">'+txt+'</span>')
 }
 hint('time','Bijvoorbeeld 09:00. Dit telt niet mee als werktijd.')
 hint('hours','Vul 5 in voor 5 uur werk. Registreer je alles via Uren? Laat dit dan op 0 staan.')
 form.elements.hours.parentElement.insertAdjacentHTML('afterend','<div class="workTotal" aria-live="polite"></div>')
 }
 form.oninput=()=>{const entry=get(),a=totals({...entry,id:r.id||"new"})
 if(!x){
 const fmt=v=>v.toLocaleString('nl-BE')+' u'
 const box=form.querySelector('.workTotal')
 box.innerHTML='<strong>Totale werktijd · '+fmt(a.hours)+'</strong><br>'+fmt(entry.hours)+' handmatig + '+fmt(registered)+' via uurregistratie'+(entry.hours&&registered?'<br><b>Controleer of je dezelfde uren niet dubbel telt.</b>':'')
 }
 d.querySelector('.result').textContent=x?cash(a.extra):'Marge '+cash(margin(a))+'   ·   Per uur '+(a.hours?cash(margin(a)/a.hours):'—')}
 form.oninput()
 const rest=rows.filter(a=>a.id!==r.id)
 form.onsubmit=e=>{e.preventDefault();const a=get();if(!a.name.trim()||!a.service.trim())return alert('Vul beide tekstvelden in.');const item={...a,id:r.id||crypto.randomUUID()};save([...rest,item],()=>{if(item.status==='Afgewerkt'&&r.status!=='Afgewerkt')queueMicrotask(()=>edit(item))})}
 if(r.id)$('delbiz').onclick=()=>{if(confirm('Verwijderen? Een oorspronkelijke webaanvraag verschijnt opnieuw.'))save(rest)}
 if(!x){
 if(r.id&&r.status==='Afgewerkt'){
 const box=document.createElement('div')
 box.style.cssText='padding:14px 0;overflow-wrap:anywhere'
 form.querySelector('.fields').before(box)
 const log=reviews[r.id]
 if(log)box.innerHTML='<strong>Google-review</strong><br>'+reviewLabel(log)+'<br>'+esc(log.email)+' · '+esc(reviewDate(log))
 else{
 const review=document.createElement('button');review.type='button';review.className='gold';review.textContent='★ Review aanvragen'
 const initial=JSON.stringify(get())
 review.onclick=()=>{if(initial!==JSON.stringify(get()))return alert('Bewaar eerst je wijzigingen en open de opdracht opnieuw.');reviewRequest(r)}
 box.innerHTML='<strong>Google-review</strong><p>Bekijk eerst de voorbeeldmail. Je verstuurt pas na bevestiging.</p>';box.append(review)
 }
 }
 if(r.id){const reminder=document.createElement('button');reminder.type='button';reminder.textContent='+ Herinnering';reminder.onclick=()=>{d.close();follow({},r)};form.querySelector('.actions').append(reminder)}
 const contact=kind('Klant').find(a=>email(r)&&email(r)===email(a)||r.phone&&r.phone===a.phone)
 const b=document.createElement('button');b.type='button';b.textContent='Klantfiche';b.onclick=()=>{const {name,email,phone,car}=get();d.close();special(contact||{status:'Klant',name,email,phone,car})};form.querySelector('.actions').append(b)
 if(r.id&&jobs().some(a=>a.id===r.id))for(const k of ['Uren','Verbruik']){const c=document.createElement('button');c.type='button';c.textContent='+ '+k;c.onclick=()=>{d.close();special({status:k,job:r.id,date:r.date})};form.querySelector('.actions').append(c)}
 $('repeat').onclick=()=>{const {name,phone,email,car,source}=get();d.close();edit({name,phone,email,car,source})}
 $('agenda').onclick=()=>{const a=get(),b=new Date(a.date+'T00:00:00Z');b.setUTCDate(b.getUTCDate()+1);window.open('https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:[a.service,a.car,a.name].join(' · '),ctz:'Europe/Brussels',dates:a.time?[0,Math.round((a.hours||1)*60)].map(n=>new Date(Date.parse(a.date+'T'+a.time+':00Z')+n*60000).toISOString().slice(0,19).replace(/[-:]/g,'')).join('/'):(a.date+'/'+b.toISOString().slice(0,10)).replaceAll('-','')}),'_blank','noopener')}
 }
}
async function readCustomerSheet(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer),u=i=>v.getUint32(i,true),w=i=>v.getUint16(i,true),decode=b=>new TextDecoder().decode(b)
 const fail=()=>{throw Error('Excel niet leesbaar. Plak de tabel of gebruik CSV.')}
 let end=bytes.length-22
 while(end>=0&&u(end)!==0x06054b50)end--
 if(end<0||w(end+10)>3000)fail()
 const files=new Map()
 for(let p=u(end+16),n=w(end+10);n--;){
 if(u(p)!==0x02014b50)fail()
 files.set(decode(bytes.subarray(p+46,p+46+w(p+28))),p)
 p+=46+w(p+28)+w(p+30)+w(p+32)
 }
 let budget=24000000
 async function xml(path){
 const p=files.get(path)
 if(p===undefined||u(p+24)>budget)fail()
 const h=u(p+42),start=h+30+w(h+26)+w(h+28)
 let data=bytes.subarray(start,start+u(p+20))
 if(w(p+10)===8){
 const reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
 const chunks=[];let total=0
 while(true){const {done,value}=await reader.read();if(done)break
 if((total+=value.length)>budget){await reader.cancel();fail()}
 chunks.push(value)}
 data=new Uint8Array(await new Blob(chunks).arrayBuffer())
 }else if(w(p+10)!==0)fail()
 budget-=data.length
 const src=decode(data)
 if(src.includes('<!DOCTYPE'))fail()
 const parsed=new DOMParser().parseFromString(src,'application/xml')
 if(parsed.querySelector('parsererror'))fail()
 return parsed
 }
 const tags=(e,k)=>Array.from(e.getElementsByTagNameNS('*',k)),txt=e=>tags(e,'t').map(t=>t.textContent).join('')
 const sheet=tags(await xml('xl/workbook.xml'),'sheet')[0]
 const rel=tags(await xml('xl/_rels/workbook.xml.rels'),'Relationship').find(r=>r.getAttribute('Id')===sheet.getAttribute('r:id'))
 if(!rel)fail()
 const path=rel.getAttribute('Target'),strings=files.has('xl/sharedStrings.xml')?tags(await xml('xl/sharedStrings.xml'),'si').map(txt):[]
 return tags(await xml(path.startsWith('/')?path.slice(1):'xl/'+path),'row').map(row=>{
 const values=[]
 for(const c of tags(row,'c')){
 const col=(c.getAttribute('r')||'').match(/^[A-Z]+/)?.[0]
 if(!col)fail()
 const i=Array.from(col).reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1
 if(i>255)continue
 const val=tags(c,'v')[0]?.textContent||'',type=c.getAttribute('t')
 values[i]=type==='s'?strings[Number(val)]:type==='inlineStr'?txt(c):val
 }
 return values
 })
}
function customerImport(){
 const d=$('modal')
 d.innerHTML='<div class="bar"><h3>Klanten importeren</h3><button id="icClose">Sluiten</button></div><p>Kies een Excel- of CSV-bestand, of plak je tabel met kolomnamen. Alleen het eerste werkblad wordt gelezen.</p><button id="icExample">Voorbeeldbestand ↓</button><label>Bestand<input id="icFile" type="file" accept=".xlsx,.csv,.tsv,.txt" style="max-width:100%"></label><label>Of plak uit Excel of een lijst e-mailadressen<textarea id="icPaste" rows="4" placeholder="Naam;E-mail;Telefoon;Wagen;Nieuwsbrief"></textarea></label><p>Minstens een e-mailadres of telefoonnummer per klant. Bestaande klantfiches blijven behouden.</p><label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="icOpt" style="width:22px;flex:none">Ik heb toestemming voor de adressen met expliciet Ja in de kolom Nieuwsbrief.</label><button id="icCheck">Controleer lijst</button><div id="icResult" aria-live="polite"></div><button class="gold" hidden id="icSave">Importeren</button>'
 d.showModal();d.scrollTop=0
 const file=$('icFile'),paste=$('icPaste'),opt=$('icOpt'),out=$('icResult'),commit=$('icSave'),check=$('icCheck')
 let pending=[],generation=0
 function reset(){generation++;pending=[];commit.hidden=true;out.textContent='';check.disabled=false}
 $('icClose').onclick=()=>d.close()
 $('icExample').onclick=()=>csv('Foamore-klanten',[['Naam','E-mail','Telefoon','Wagen','Nieuwsbrief','Notities']])
 paste.oninput=()=>{file.value='';reset()}
 file.onchange=()=>{paste.value='';reset();check.click()}
 opt.onchange=()=>{reset();if(file.files.length||paste.value.trim())check.click()}
 check.onclick=async()=>{
 reset();const token=generation,doc=file.files[0]
 check.disabled=true;out.textContent='Lijst controleren…'
 try{
 let lines
 if(doc&&doc.size>8*1024*1024)throw Error('Splits dit bestand in delen kleiner dan 8 MB.')
 if(doc&&/\.xlsx$/i.test(doc.name)){
 lines=await readCustomerSheet(doc)
 }else{
 let raw=paste.value
 if(doc){const buf=await doc.arrayBuffer(),bytes=new Uint8Array(buf);raw=new TextDecoder(bytes[0]===255&&bytes[1]===254?'utf-16le':'utf-8').decode(buf);if(raw.includes('\ufffd'))raw=new TextDecoder('windows-1252').decode(buf)}
 raw=raw.trim().replace(/\r\n?/g,'\n').replace(/^sep=.\n/i,'')
 const first=raw.split('\n')[0],sep=first.includes('\t')?'\t':first.includes(';')?';':','
 lines=[['']];let quoted=false
 for(let i=0;i<raw.length;i++){
 const a=lines.at(-1),ch=raw[i]
 if(ch==='"'){if(quoted&&raw[i+1]==='"'){a[a.length-1]+='"';i++}else quoted=!quoted}
 else if(!quoted&&ch===sep)a.push('')
 else if(!quoted&&ch==='\n')lines.push([''])
 else a[a.length-1]+=ch
 }
 if(quoted)throw Error('Controleer de aanhalingstekens in je CSV.')
 }
 if(token!==generation)return
 lines=lines.map(r=>Array.from(r,x=>String(x??'').trim())).filter(r=>r.some(Boolean))
 if(!lines.length)throw Error('Kies een bestand of plak eerst je klanten.')
 if(lines[0].length===1&&lines[0][0].includes('@'))lines.unshift(['email'])
 const keys=lines.shift().map(x=>x.toLowerCase().replace(/[^a-z]/g,''))
 const col=(...names)=>keys.findIndex(x=>names.includes(x))
 const ei=col('email','emailadres','emailaddress','mail','mailadres','emailvalue','emailvaluehome'),pi=col('telefoon','tel','phone','telefoonnummer','gsm','mobiel','phonenumber','mobilephone','mobile','phonevalue')
 if(ei<0&&pi<0)throw Error('Zet E-mail of Telefoon boven de juiste kolom.')
 const norm=v=>v.replace(/\D/g,'').replace(/^(0032|32)(?=\d{8,9}$)/,'0')
 const emails=new Set(kind('Klant').map(email)),phones=new Set(kind('Klant').map(x=>norm(x.phone||'')))
 const skipped=[],added=[]
 let dup=0,bad=0
 for(const [i,r] of lines.entries()){
 const get=(...names)=>r[col(...names)]||''
 const address=(r[ei]||'').toLowerCase(),phone=(r[pi]||'').replace(/^p:|^'(?=\+)/,'')
 const name=get('naam','name','fullname','volledigenaam','klant','bedrijfsnaam')||[get('voornaam','firstname','givenname'),get('achternaam','familienaam','lastname','surname','familyname')].filter(Boolean).join(' ')||address||phone
 if(address?!/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(address):norm(phone).length<6){bad++;skipped.push('Rij '+(i+2)+' · controleer e-mail of telefoon');continue}
 if(address&&emails.has(address)||norm(phone).length>=6&&phones.has(norm(phone))){dup++;skipped.push('Rij '+(i+2)+' · dubbel');continue}
 const optin=address&&opt.checked&&get('nieuwsbrief','optin','toestemmingnieuwsbrief').toLowerCase()==='ja'?'Ja':'Nee'
 added.push({id:crypto.randomUUID(),date:today(),name,email:address,phone,car:get('wagen','auto','voertuig','car'),notes:get('notities','notes','opmerkingen'),status:'Klant',source:'Import',optin,price:0,hours:0,cost:0,extra:0})
 emails.add(address);phones.add(norm(phone))
 }
 if(new TextEncoder().encode(JSON.stringify([...rows,...added])).length>1700000)throw Error('Deze import overschrijdt de opslagruimte van het CRM. Er is niets gewijzigd.')
 pending=added
 out.innerHTML='<p>'+added.length+' nieuw · '+dup+' dubbel · '+bad+' ongeldig<br>'+added.filter(x=>x.optin==='Ja').length+' voor de nieuwsbrief</p><div style="max-height:210px;overflow:auto;overflow-wrap:anywhere">'+added.slice(0,30).map(x=>'<p><b>'+esc(x.name)+'</b><br>'+esc(x.email)+' '+esc(x.phone)+' · Nieuwsbrief '+x.optin+'</p>').join('')+'</div>'+(added.length>30?'<p>Voorbeeld van de eerste 30.</p>':'')+(skipped.length?'<details><summary>Overgeslagen rijen</summary><div style="max-height:140px;overflow:auto">'+skipped.join('<br>')+'</div></details>':'')
 commit.textContent=added.length+' klanten importeren';commit.hidden=!added.length
 }catch(e){if(token===generation)out.textContent=e.message||'Bestand niet leesbaar. Probeer CSV.'}
 finally{if(token===generation)check.disabled=false}
 }
 commit.onclick=async()=>{
 if(!pending.length||commit.disabled)return
 const batch=pending
 commit.disabled=true
 await save([...rows,...batch],()=>{d.close();tab=2})
 commit.disabled=false
 }
}
function importFile(s,all){
 const sep=s.split(/\r?\n/)[0].includes(';')?';':','
 const table=[['']];let quoted=false
 for(let i=0;i<s.length;i++){let a=table.at(-1),c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){a[a.length-1]+='"';i++}else quoted=!quoted}else if(!quoted&&c===sep)a.push('');else if(!quoted&&c==='\n')table.push(['']);else if(c!=='\r')a[a.length-1]+=c}
 if(quoted)return alert('Controleer de aanhalingstekens in het bestand.')
 const keys=table.shift().map(k=>k.toLowerCase().replace(/[^a-z]/g,'')),added=[]
 for(const a of table){
 const read=re=>(a[keys.findIndex(k=>re.test(k))]||'').trim()
 const email=read(/^(email|emailadres|emailaddress)$/),phone=read(/^(phone|telefoon|telefoonnummer|phonenumber|mobilephone)$/).replace(/^p:/,'')
 if(!(email||phone)||[...all,...added].some(r=>email&&r.email?.toLowerCase()===email.toLowerCase()||phone&&r.phone?.replace(/\D/g,'')===phone.replace(/\D/g,'')))continue
 added.push({id:crypto.randomUUID(),date:today(),name:read(/^(name|naam|fullname|volledigenaam)$/)||email||phone,email,phone,source:$('src').value,service:'Te bespreken',status:states[0],price:0,cost:0,hours:0,extra:0})
 }
 if(!added.length)return alert('Geen nieuwe contacten. Controleer de kolomnamen en dubbele gegevens.')
 if(confirm(added.length+' nieuwe aanvragen toevoegen?'))save([...rows,...added])
}
})()


