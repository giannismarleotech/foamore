const $=id=>document.getElementById(id),api='/api/cms?op='
let crmEnabled=false
const notice='<article style="border-color:#80683d;margin:0 0 18px;padding:18px;background:#262219"><small>BUSINESS CRM · VERGRENDELD</small><h2 style="margin:8px 0;font-size:19px">Extra functies beschikbaar na betaling</h2><p style="margin:0">Je kan je website, foto’s, prijzen en openingsuren gewoon aanpassen. Na ontvangst van de betaling activeert Marleo Tech ook klantenbeheer, boekingen, aanvragen, uren, voorraad, inkomsten, onkosten, winstanalyses, rapporten, websitestatistieken, e-mailmarketing en koppelingen.</p></article>'
function access(value){
 crmEnabled=value===true
 $('business').textContent=crmEnabled?'Business CRM':'🔒 Business CRM'
}
let data={},saved={},live={},items=[],timer,busy=false
function note(t){$('msg').hidden=false;$('msg').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('msg').hidden=true,4200)}
async function call(op,body=''){
 const r=await fetch(api+op+(op==='login'&&$('remember').checked?'&remember=1':''),{method:'POST',body})
 if(r.status===401){document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('login').hidden=false;$('app').hidden=true;throw Error(op==='login'?'Controleer je toegangscode.':'Meld je opnieuw aan.')}
 if(r.status===402){access(false);$('home').click();throw Error('Business CRM is beschikbaar na betaling.')}
 if(!r.ok)throw Error('Actie mislukt. Probeer opnieuw ('+r.status+').')
 return r.json()
}
window.onunhandledrejection=e=>note(e.reason.message)
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function change(){
 $('state').textContent=!equal(data,saved)?'Niet opgeslagen':!equal(data,live)?'Concept · nog niet live':'Gelijk aan live'
 if(!$('studio').hidden)$('screen').contentWindow.fmRender?.(data)
}
window.onbeforeunload=e=>{if(!equal(data,saved)){e.preventDefault();e.returnValue=true}}
async function init(){
 const r=await call('load')
 access(r.crmEnabled)
 live=r.live||{};saved=r.draft||live;data={...saved}
 $('login').hidden=true;$('app').hidden=false;change();if(crmEnabled)$('business').click();else overview()
}
$('login').onsubmit=async e=>{e.preventDefault();await call('login',$('pw').value.trim());$('pw').value='';await init()}
$('exit').onclick=async()=>{if(!equal(data,saved)&&!confirm('Niet-opgeslagen wijzigingen verlaten?'))return;await call('logout');window.onbeforeunload=null;location.reload()}
async function persist(publish){
 if(busy)return note('Even wachten tot het opslaan klaar is.')
 if(!$('panel').hidden&&$('panel').querySelector(':invalid'))return $('panel').querySelector(':invalid').reportValidity()
 if(publish&&!confirm('Alle wijzigingen nu zichtbaar maken op foamoredetailing.be?'))return
 busy=true
 $('pub').disabled=$('save').disabled=true
 $('state').textContent=publish?'Publiceren…':'Opslaan…'
 try{
 const snapshot=JSON.stringify(data)
 await call('draft',snapshot);saved=JSON.parse(snapshot)
 if(publish){
 await call('live-save',snapshot)
 $('state').textContent='Publicatie controleren…'
 const check=await fetch(api+'live&check='+Date.now(),{cache:'no-store'})
 if(!check.ok||!equal(await check.json(),saved))throw Error('Publicatie niet bevestigd. Controleer de site en probeer opnieuw.')
 live={...saved}
 }
 note(publish?'Website gepubliceerd':'Concept bewaard')
 }finally{busy=false;$('pub').disabled=$('save').disabled=false;change()}
}
$('save').onclick=()=>persist(false);$('pub').onclick=()=>persist(true)
$('undo').onclick=()=>{if(confirm('Alle wijzigingen sinds de laatste publicatie terugzetten? Bewaar daarna je concept.')){data={...live};change();document.querySelector('nav .active').click()}}
function show(id,title){
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.id===id))
 $('studio').hidden=id!=='edit';$('panel').hidden=id==='edit'
 $('panel').innerHTML=title?'<small>FOAMORÉ   /   STUDIO</small><h1>'+title+'</h1>':''
 return $('panel')
}
function overview(){
 const p=show('home','Website beheren')
 p.innerHTML+=(crmEnabled?'':notice)+'<div class="grid"><article><h2>Website</h2><p>Pas teksten en foto’s aan op de pagina.</p><button id="open" class="gold">Website bewerken →</button></article><article><h2>Prijzen</h2><p>Wijzig de tarieven voor alle pagina’s.</p><button id="rates">Prijzen aanpassen</button></article><article><h2>Openingsuren</h2><p>Kies per dag de uren of sluitingsdag.</p><button id="days">Uren aanpassen</button></article></div><a href="/" target="_blank" rel="noopener">Bekijk de live website ↗</a>'
 $('open').onclick=editor
 $('rates').onclick=()=>$('prices').click()
 $('days').onclick=hours
}
$('home').onclick=overview
const amounts={'280':'Car Reset','380':'Resale Boost','350':'Lakcorrectie','950':'New Car Protection','1.050':'Coating · 2 jaar','1.200':'Coating · 3 jaar','1.350':'Coating · 4 jaar','1.525':'Coating · 5 jaar','1.700':'Coating · 6 jaar'}
$('prices').onclick=()=>{
 const p=show('prices','Prijzen')
 p.innerHTML+='<p>Bedragen in euro, inclusief btw. Een wijziging geldt op alle pagina’s waar dit tarief staat.</p><div class="grid"></div>'
 for(const [k,v] of Object.entries(amounts)){
 const a=document.createElement('article')
 a.innerHTML='<label>'+v+' (€)<input type="number" min="1" max="999999" step="1" required></label>'
 const i=a.querySelector('input');i.value=(data['p'+k]||k).replaceAll('.','')
 i.oninput=()=>{if(i.validity.valid){data['p'+k]=Number(i.value).toLocaleString('nl-BE');change()}}
 p.lastElementChild.append(a)
 }
}
function hours(){
 const p=show('times','Openingsuren')
 const fields=[]
 for(const [i,name] of ['Maandag','Dinsdag','Woensdag','Donderdag','Vrijdag','Zaterdag','Zondag'].entries()){
 const a=document.createElement('article'),v=data['h'+i]||'08:00 tot '+(i===3?'22:00':i>=5?'12:00':'20:00')
 a.innerHTML='<b>'+name+'</b><div class="row"><label>Van<input type="time" required></label><label>Tot<input type="time" required></label><label><input type="checkbox"> Gesloten</label></div>'
 const [x,y,z]=a.querySelectorAll('input')
 ;[x.value,y.value]=v==='Gesloten'?['08:00','20:00']:v.split(' tot ')
 x.disabled=y.disabled=z.checked=v==='Gesloten'
 fields.push(()=>z.checked?'Gesloten':x.value+' tot '+y.value)
 a.oninput=()=>{x.disabled=y.disabled=z.checked;y.setCustomValidity(!z.checked&&x.value>=y.value?'Kies een later sluitingsuur.':'');if(!p.querySelector(':invalid')){fields.forEach((f,j)=>data['h'+j]=f());change()}}
 p.append(a)
 }
}
$('times').onclick=hours
let paths=[]
async function editor(){
 show('edit')
 if(!paths.length){
 const xml=new DOMParser().parseFromString(await (await fetch('/sitemap.xml')).text(),'application/xml')
 paths=[...new Set(['/',...Array.from(xml.querySelectorAll('loc'),l=>new URL(l.textContent).pathname)])]
 paths.forEach(path=>$('pages').add(new Option(path==='/'?'Home':decodeURI(path).replaceAll('-',' ').replaceAll('/',' › ').trim(),path)))
 }
 if(!$('pages').value){$('find').value='';$('find').oninput();$('pages').value='/' };loadPage()
}
$('edit').onclick=editor
function loadPage(){
 $('list').replaceChildren();$('field').textContent='Voorbeeld laden…'
 $('screen').src=$('pages').value+'?studio'
}
$('pages').onchange=()=>{if($('pages').value)loadPage()}
$('mobile').onclick=()=>{$('mobile').textContent=$('screen').classList.toggle('slim')?'Desktop':'Mobiel'}
function ready(arr){
 items=arr
 if($('pages').value==='/')items=items.concat(['Porsche Cayenne','Ferrari','BMW','Porsche GT3 RS','Porsche Targa'].map((v,i)=>({id:'hero'+i,type:'img',v:'Startbeeld '+(i+1)+' · '+v})))
 $('field').textContent='Klik op tekst of een foto in het voorbeeld, of kies hieronder.'
 change();list('text')
}
function list(type){
 $('list').replaceChildren()
 for(const a of items.filter(i=>i.type===type)){
 const b=document.createElement('button')
 b.textContent=(a.type==='text'?data[a.id]:data[a.id+'alt'])||a.v||'Foto'
 b.onclick=()=>selectItem(a.id);$('list').append(b)
 }
}
$('photos').onclick=()=>list('img');$('texts').onclick=()=>list('text')
function selectItem(id){
 const a=items.find(i=>i.id===id),f=$('field')
 $('screen').contentWindow.fmPick(id)
 $('field').parentElement.scrollTop=0
 f.innerHTML=''
 if(a.type==='text'){
 if(/€\d/.test(a.v)){f.innerHTML='<button>Wijzig in de prijslijst →</button>';f.firstChild.onclick=$('prices').onclick;return}
 f.innerHTML='<label>Tekst<textarea maxlength="3000" rows="5"></textarea></label>'
 const t=f.querySelector('textarea');t.value=data[id]??a.v;t.oninput=()=>{data[id]=t.value;change()}
 }else{
 f.innerHTML='<label>Foto vervangen<input type="file" accept="image/jpeg,image/png,image/webp"></label>'
 const input=f.querySelector('input')
 if(data[id]){const img=new Image();img.src=api+'photo&id='+data[id];f.prepend(img)}
 if(!id.startsWith('hero')){
 const alt=document.createElement('input');alt.placeholder='Fotobeschrijving';alt.value=data[id+'alt']??a.v;alt.oninput=()=>{data[id+'alt']=alt.value;change()};f.append(alt)
 }
 input.onchange=async()=>{
 if(!input.files.length||busy)return
 busy=true;note('Foto verwerken…')
 try{
 const im=await createImageBitmap(input.files[0]),c=document.createElement('canvas'),s=Math.min(1,1800/Math.max(im.width,im.height))
 c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close()
 const blob=await new Promise(r=>c.toBlob(r,'image/webp',.84))
 if(!blob||blob.type!=='image/webp')throw Error('Gebruik Chrome voor deze foto.')
 data[id]=(await call('photo-add',blob)).id;change();if(items.includes(a))selectItem(id);note('Foto toegevoegd aan het voorbeeld')
 }finally{busy=false}
 }
 }
 const reset=document.createElement('button');reset.textContent='Origineel herstellen';reset.onclick=()=>{delete data[id];delete data[id+'alt'];change();selectItem(id)};f.append(reset)
}
window.addEventListener('DOMContentLoaded',()=>init().catch(e=>{$('login').hidden=false;if(!e.message.includes('Meld je'))note(e.message)}))
$('find').oninput=()=>{
 const q=$('find').value.toLowerCase().trim().split(/\s+/)
 const all=paths.filter(path=>q.every(word=>decodeURI(path).toLowerCase().includes(word)))
 $('pages').replaceChildren(new Option(all.length?'Kies pagina ('+all.length+')':'Geen resultaten',''))
 all.forEach(path=>$('pages').add(new Option(path==='/'?'Home':decodeURI(path).replaceAll('-',' ').replaceAll('/',' › ').trim(),path)))
}


