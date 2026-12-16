;(()=>{
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const today=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Brussels'})
const cash=x=>x.toLocaleString('nl-BE',{style:'currency',currency:'EUR'}),sum=(a,f)=>a.reduce((s,r)=>s+f(r),0),cost=r=>r.cost+r.extra,margin=r=>r.price-cost(r)
const tabs=['Overzicht','Opdrachten','Klanten','Uitgaven','Aanvragen','Koppelingen'],states=['Aanvraag','Gepland','Afgewerkt','Uitgave','Geannuleerd']
let rows=[],rev,inbox=[],tab=0,year=today().slice(0,4),month='',p=$('panel')
const opts=(a,v)=>a.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')
document.querySelectorAll('nav button').forEach(b=>b.addEventListener('click',()=>{p.classList.toggle('biz',b.id==='business');$('tools').hidden=b.id==='business'}))
$('business').onclick=async()=>{
 show('business','').textContent='Gegevens ophalen…'
 const d=await call('crm')
 rows=d.rows;rev=d.rev;inbox=d.inbox.map(x=>({id:x.id,date:x.date,name:x.naam,car:x.wagen,service:[x.dienst,x.coatingpakket].filter(Boolean).join(' '),phone:x.telefoon,email:x.email,notes:x.bericht,source:'Website',status:states[0],price:0,hours:0,cost:0,extra:0}))
 if(p.classList.contains('biz'))draw()
}
async function save(next){
 try{
 const d=await call('savecrm',JSON.stringify({rows:next,rev}))
 rev=d.rev;rows=next;if(p.classList.contains('biz'))draw();note('Bewaard')
 }catch(e){alert(e.message.includes('409')?'Elders gewijzigd. Open Klanten & opdrachten opnieuw.':e.message)}
}
const group=(a,f)=>Array.from(Map.groupBy(a,f))
function draw(){
 const all=[...rows,...inbox.filter(x=>!rows.some(r=>r.id===x.id))].sort((a,b)=>b.date.localeCompare(a.date))
 const period=all.filter(r=>r.date.startsWith(year+(month?'-'+month:''))),done=period.filter(r=>r.status===states[2]),paid=period.filter(r=>[states[2],states[3]].includes(r.status))
 const sales=sum(done,r=>r.price),out=sum(paid,cost),hours=sum(done,r=>r.hours),pending=all.filter(r=>r.status===states[0])
 const months=Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0'))
 const bars=months.map(m=>{const a=all.filter(r=>r.date.startsWith(year+'-'+m)&&[states[2],states[3]].includes(r.status));return [sum(a,r=>r.price),sum(a,cost)]}),max=Math.max(1,...bars.flat())
 const services=group(done,r=>r.service).map(([k,a])=>[k,sum(a,r=>r.price)]).sort((a,b)=>b[1]-a[1])
 p.innerHTML=`<div class="bar"><div><small>FOAMORÉ   /   BUSINESS</small><h1>${tabs[tab]}</h1></div><div class="actions"><button id="expense">+ Uitgave</button><button class="gold" id="add">+ Opdracht</button></div></div>
 <div class="tabs">${tabs.map((t,i)=>`<button class="${i===tab?'chosen':''}">${t}${i===4?' · '+pending.length:''}</button>`).join('')}</div>
 <div class="bar"><div class="actions">${[0,1,3].includes(tab)?`<select aria-label="Jaar" id="yr">${opts([...new Set([year,today().slice(0,4),...all.map(r=>r.date.slice(0,4))])].sort(),year)}</select><select id="mo" aria-label="Maand"><option value="">Heel het jaar</option>${opts(months,month)}</select>`:'Alle periodes'}</div><button id="csv">Exporteer CSV ↓</button></div>
 ${tab===0?`<div class="stats">${[['Omzet',cash(sales)],['Kosten',cash(out)],['Marge',cash(sales-out)],['Gewerkt',+hours.toFixed(2)+' u'],['Afgewerkt',done.length]].map(([k,v])=>`<article>${k}<strong>${v}</strong></article>`).join('')}</div>
 <p class="muted">Omzet afgewerkte opdrachten min producten, directe kosten en uitgaven. Vóór belastingen en eigen loon. · Per uur ${hours?cash((sales-out)/hours):'—'}</p>
 <div class="split"><article class="chartbox"><h3>Jaarverloop · ${year}</h3><p style="color:#dab879">● Omzet　<span class="pos">● Kosten</span></p><div class="plot">${bars.map((a,i)=>`<div title="${a.map(cash).join(' / ')}">${a.map(v=>`<i style="height:${100*v/max}%"></i>`).join('')}<span>${'jan feb mrt apr mei jun jul aug sep okt nov dec'.split(' ')[i]}</span></div>`).join('')}</div></article>
 <article><h3>Omzet per behandeling</h3>${services.map(([k,v])=>`<div class="bar compact">${esc(k)}<b>${cash(v)}</b></div><div class="track"><div style="width:${100*v/(sales||1)}%"></div></div>`).join('')||'<p>Nog geen afgewerkte opdrachten.</p>'}</article></div>`:''}
 ${tab===5?`<article><h3>Contacten importeren</h3><p>Exporteer leads als CSV met kolomkoppen name, email en phone of de Nederlandse varianten. Controleer het aantal voor import. Dubbele e-mails en telefoonnummers worden overgeslagen.</p><select id="src">${opts(['Facebook','Instagram','Google','Andere'])}</select><br><input type="file" id="file" accept=".csv,text/csv"><p><a href="https://business.facebook.com/" target="_blank" rel="noopener">Meta Business Suite ↗</a>　<a href="https://ads.google.com/" target="_blank" rel="noopener">Google Ads ↗</a></p>Handmatige import. Open een opdracht om ze in Google Agenda te zetten.</article>`:`<article><div class="bar"><h3>${['Recente opdrachten','Alle opdrachten','Klanten en historiek','Losse uitgaven','Open aanvragen'][tab]}</h3><input id="q" placeholder="Zoek klant, wagen, dienst…" type="search"></div><div class="scroll" id="listbiz"></div></article>`}<dialog id="modal"></dialog>`
 p.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>{tab=i;draw()})
 if($('yr')){$('yr').onchange=e=>{year=e.target.value;draw()};$('mo').onchange=e=>{month=e.target.value;draw()}}
 $('add').onclick=()=>edit({});$('expense').onclick=()=>edit({status:states[3]})
 let visible=all
 $('csv').onclick=()=>{
 const keys=['date','name','car','service','status','price','cost','extra','hours','phone','email','source','notes']
 const csv=[keys,...visible.map(r=>keys.map(k=>r[k]??''))].map(a=>a.map(v=>'"'+String(v).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n')
 const a=document.createElement('a');a.download='Foamore-'+today()+'.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+csv]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 if(tab===5){$('file').onchange=async e=>{const f=e.target.files[0];if(f)importFile(await f.text(),all)};return}
 function list(){
 const q=$('q').value.toLowerCase(),exp=tab===3
 visible=(tab===4?pending:tab===2?all:period).filter(r=>(r.status===states[3])===exp&&Object.values(r).join(' ').toLowerCase().includes(q))
 const link=r=>`<button class="link" data-n="${all.indexOf(r)}">${esc(r.name)}</button>`
 const headers=tab===2?['Klant','Telefoon','E-mail','Historiek','Omzet']:exp?['Omschrijving','Datum','Categorie','Kost']:['Klant','Datum','Wagen','Dienst','Status','Uren','Prijs','Product','Extra','Marge','Per uur']
 const body=tab===2?group(visible,r=>(r.email||r.phone||r.name).toLowerCase()).map(([,a])=>[link(a[0]),esc(a[0].phone),esc(a[0].email),a.map(r=>`<button data-n="${all.indexOf(r)}">${esc(r.date+' '+r.service)}</button>`).join(' '),cash(sum(a.filter(r=>r.status===states[2]),r=>r.price))]):visible.slice(0,tab===0?8:Infinity).map(r=>exp?[link(r),esc(r.date),esc(r.service),cash(cost(r))]:[link(r),esc(r.date),esc(r.car),esc(r.service),esc(r.status),r.hours,cash(r.price),cash(r.cost),cash(r.extra),`<b class="${margin(r)<0?'neg':'pos'}">${cash(margin(r))}</b>`,r.hours?cash(margin(r)/r.hours):'—'])
 $('listbiz').innerHTML=body.length?'<table><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+body.map(a=>'<tr>'+a.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table>':'<p>Geen gegevens voor deze selectie.</p>'
 $('listbiz').querySelectorAll('button').forEach(b=>b.onclick=()=>edit(all[b.dataset.n]))
 }
 $('q').oninput=list;list()
}
function edit(r){
 const x=r.status===states[3],d=$('modal'),field=(k,l,t='text')=>`<label>${l}<input name="${k}" type="${t}" value="${esc(r[k]??(t==='date'?today():t==='number'?0:''))}" ${['date','name','service'].includes(k)?'required':''} ${t==='number'?'min="0" step="0.01" required':''}></label>`
 d.innerHTML=`<form><div class="bar"><h3>${x?'Uitgave':'Opdracht'}</h3><button type="button" id="closebiz">Sluiten</button></div><div class="fields">${field('name',x?'Omschrijving':'Klant')+field('date','Datum','date')+field('service',x?'Categorie':'Behandeling')}${x?'':`<label>Status<select name="status">${opts(states.filter(a=>a!==states[3]),r.status||states[1])}</select></label>${field('car','Wagen')+field('source','Herkomst')+field('phone','Telefoon','tel')+field('email','E-mail','email')+field('price','Prijs (€)','number')+field('hours','Uren (1,5 = 90 minuten)','number')+field('cost','Producten (€)','number')}`}${field('extra',x?'Bedrag (€)':'Andere kosten (€)','number')}</div><label>Notities<textarea name="notes">${esc(r.notes)}</textarea></label><div class="result"></div><div class="actions"><button class="gold">Bewaren</button>${r.id?'<button type="button" id="delbiz">Verwijder</button>':''}${x?'':'<button type="button" id="agenda">Google Agenda ↗</button><button type="button" id="repeat">Nieuwe opdracht voor klant</button>'}</div></form>`
 d.showModal();$('closebiz').onclick=()=>d.close()
 const form=d.querySelector('form'),get=()=>{let a=Object.fromEntries(new FormData(form));for(const k of ['price','hours','cost','extra'])a[k]=Number(a[k]||0);if(x)a.status=states[3];return a}
 form.oninput=()=>{const a=get();d.querySelector('.result').textContent=x?cash(a.extra):'Marge '+cash(margin(a))+'   ·   Per uur '+(a.hours?cash(margin(a)/a.hours):'—')}
 form.oninput()
 const rest=rows.filter(a=>a.id!==r.id)
 form.onsubmit=e=>{e.preventDefault();const a=get();if(!a.name.trim()||!a.service.trim())return alert('Vul beide tekstvelden in.');save([...rest,{...a,id:r.id||crypto.randomUUID()}])}
 if(r.id)$('delbiz').onclick=()=>{if(confirm('Verwijderen? Een oorspronkelijke webaanvraag verschijnt opnieuw.'))save(rest)}
 if(!x){
 $('repeat').onclick=()=>{const {name,phone,email,car,source}=get();d.close();edit({name,phone,email,car,source})}
 $('agenda').onclick=()=>{const a=get(),b=new Date(a.date+'T00:00:00Z');b.setUTCDate(b.getUTCDate()+1);window.open('https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:[a.service,a.car,a.name].join(' · '),dates:(a.date+'/'+b.toISOString().slice(0,10)).replaceAll('-','')}),'_blank','noopener')}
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
