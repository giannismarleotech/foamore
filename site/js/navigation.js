(() => {
  const menu = document.querySelector('.mobile-nav');
  if (!menu) return;
  const trigger = menu.querySelector('summary');

  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      trigger.focus();
    }
  });
  document.addEventListener('click', event => {
    if (menu.open && (!menu.contains(event.target) || event.target.closest('a'))) {
      menu.open = false;
    }
  });
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target)) menu.open = false;
  });
  matchMedia('(min-width: 801px)').addEventListener('change', () => { menu.open = false; });
  document.querySelectorAll('.calm-bar nav a').forEach(link => {
    if (!link.hash && link.pathname.replace(/\/$/, '') === location.pathname.replace(/\/$/, '')) {
      link.setAttribute('aria-current', 'page');
    }
  });
})();

;(()=>{
const api='/api/cms?op=',edit=parent!==window&&location.search==='?studio'&&(() => {try{return parent.location.pathname==='/dashboard/'&&!!parent.ready}catch{return false}})()
const path=location.pathname.replace(/(index)?\.html$/,'').replace(/\/$/,'')+'/'
const photo=id=>api+'photo&id='+encodeURIComponent(id)
const addr=e=>e===document.body?'':addr(e.parentElement)+'.'+Array.prototype.indexOf.call(e.parentElement.children,e)
const items=[],nodes=new Map()
function add(el,type,v,apply,suffix=''){
const id=path+addr(el)+suffix
items.push({id,type,v,apply,el})
if(!nodes.has(el))nodes.set(el,id)
}
const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
while(walk.nextNode()){
const t=walk.currentNode,e=t.parentElement,v=t.data.trim()
if(!/[\p{L}\d]/u.test(v)||e.closest('script,style,noscript,svg,canvas,.hours,.rev-track,template,[aria-hidden=true]'))continue
const raw=t.data
add(e,'text',v,s=>t.data=raw.replace(v,()=>s),':'+Array.prototype.indexOf.call(e.childNodes,t))
}
for(const img of document.querySelectorAll('img[src]')){
if(/\.svg|^data:/.test(img.getAttribute('src')))continue
const orig=img.src,alt=img.alt,ss=img.srcset
add(img,'img',alt,id=>{
if(id){img.removeAttribute('srcset');if(img.getAttribute('src')!==photo(id))img.src=photo(id)}
else if(img.src!==orig){img.src=orig;if(ss)img.srcset=ss}
},'img')
}
const table=document.querySelector('.hours'),original=table?.innerHTML
const metadata=[...document.querySelectorAll('meta[content],script[type="application/ld+json"]')].map(e=>[e,e.content||e.textContent])
function render(d){
const price=v=>v.replace(/€(\d+(?:\.\d{3})*)/g,(m,n)=>d['p'+n]?'€'+d['p'+n]:m)
for(const {id,type,v,apply,el} of items){
if(type==='img'){apply(d[id]);el.alt=d[id+'alt']??v}
else apply(price(d[id]??v))
}
const days=['Maandag','Dinsdag','Woensdag','Donderdag','Vrijdag','Zaterdag','Zondag']
const custom=days.some((_,i)=>d['h'+i])
if(table){
if(custom){table.replaceChildren();days.forEach((day,i)=>{const r=table.insertRow();r.insertCell().textContent=day;r.insertCell().textContent=d['h'+i]})}
else if(edit)table.innerHTML=original
}
for(const [e,v] of metadata){
if(e.tagName==='META'){e.content=price(v);continue}
try{
const data=JSON.parse(price(v),(key,val)=>key==='openingHoursSpecification'&&custom?days.flatMap((_,i)=>{
const parts=d['h'+i]?.split(' tot ')
return parts?.length===2?[{'@type':'OpeningHoursSpecification',dayOfWeek:'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ')[i],opens:parts[0],closes:parts[1]}]:[]
}):val)
e.textContent=JSON.stringify(data)
}catch{}
}
if(d.hero0||edit)document.querySelector(".hero-fallback")?.style.setProperty("background-image",d.hero0?"url("+photo(d.hero0)+")":"url(/img/w/cayenne-studio-optimized.webp)");window.fmSlides?.(Array.from({length:5},(_,i)=>d['hero'+i]?photo(d['hero'+i]):null))
}
if(edit){
window.fmRender=render
const styl=document.createElement('style');styl.textContent='[data-editable]{pointer-events:auto!important;opacity:1!important;transform:none!important;animation:none!important;transition:none!important}.hero-mid{pointer-events:auto!important;animation:none!important;opacity:1!important}.hero-fallback,.hero-shade,#water{pointer-events:none!important}[data-editable]:hover,.picked{outline:2px solid #dcb967!important;outline-offset:3px;cursor:pointer!important}.rv,.h,.ln>span{opacity:1!important;transform:none!important}';document.head.append(styl)
nodes.forEach((_,e)=>e.dataset.editable='')
document.addEventListener('submit',e=>{e.preventDefault();e.stopImmediatePropagation()},true)
document.addEventListener('click',e=>{
const el=e.target.closest('[data-editable]')
if(el||e.target.closest('a,button,.hours')){e.preventDefault();e.stopImmediatePropagation()}
if(e.target.closest('.hours'))parent.hours()
else if(el)parent.selectItem(nodes.get(el))
},true)
window.fmPick=id=>{document.querySelector('.picked')?.classList.remove('picked');const el=items.find(a=>a.id===id)?.el;if(el){el.classList.add('picked');el.scrollIntoView({block:'center'})}}
parent.ready(items.map(({id,type,v})=>({id,type,v})))
}else {
let last
async function refresh(){
 try{
 const r=await fetch(api+'live',{cache:'no-store'})
 if(!r.ok)return
 const d=await r.json(),key=JSON.stringify(d)
 if(key!==last&&(last!==undefined||Object.keys(d).length))render(d)
 last=key
 }catch{}
}
refresh()
addEventListener('pageshow',e=>{if(e.persisted)refresh()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
}
})()
