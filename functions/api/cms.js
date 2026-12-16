import {createHash,randomUUID} from 'node:crypto'
const digest=x=>createHash("sha256").update(x).digest("hex")
export async function onRequest({request:req,env}){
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
if(op==='live')return reply(await read('live')||{})
if(op==='photo'){
 const id=url.searchParams.get('id')
 if(!/^[a-f0-9-]{36}$/.test(id))return reply({},400)
 const file=await store.get('img/'+id,{type:'arrayBuffer'})
 return file?new Response(new Uint8Array(file),{headers:{'Content-Type':'image/webp','Cache-Control':'public,max-age=31536000,immutable','X-Content-Type-Options':'nosniff'}}):reply({},404)
}
if(req.method!=='POST'||req.headers.get('origin')!==url.origin)return reply({},403)
if(op==='inquiry'){
 const f=await req.formData()
 if(f.get('website'))return reply({})
 const data=Object.fromEntries(['naam','telefoon','email','wagen','bericht','coatingpakket','dienst'].map(k=>[k,f.getAll(k).join(', ').slice(0,2000)]))
 if(!data.naam.trim()||!(data.telefoon||data.email))return reply({},400)
 await store.setJSON('inbox/'+randomUUID(),{...data,date:new Date().toISOString().slice(0,10)})
 return reply({})
}
const cookie=v=>({'Set-Cookie':'__Host-studio='+v+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(v?28800:0)})
if(op==='login'){
 if(digest(await req.text())!==await store.get("auth"))return reply({},401)
 const token=randomUUID()+randomUUID()
 await store.setJSON('sessions/'+digest(token),Date.now()+28800000)
 return reply({},200,cookie(token))
}
const key='sessions/'+digest(req.headers.get('cookie')?.match(/(?:^|; )__Host-studio=([^;]+)/)?.[1]||'')
if(!(await read(key)>Date.now()))return reply({},401)
if(op==='crm'){
 const state=await stmt("SELECT v,rev FROM studio WHERE k='crm'").first()
 const inbox=await stmt("SELECT k,v FROM studio WHERE k LIKE 'inbox/%' ORDER BY rowid DESC LIMIT 500").all()
 return reply({rev:state?.rev||0,rows:state?JSON.parse(state.v):[],inbox:inbox.results.map(r=>({...JSON.parse(r.v),id:r.k}))})
}
if(op==='savecrm'){
 const {rows,rev}=await req.json(),v=JSON.stringify(rows)
 if(!Array.isArray(rows)||new TextEncoder().encode(v).length>1700000||!rows.every(r=>typeof r?.id==='string'&&typeof r.name==='string'&&['price','hours','cost','extra'].every(k=>Number.isFinite(r[k])&&r[k]>=0)))return reply({},400)
 const res=rev?await stmt("UPDATE studio SET v=?,rev=rev+1 WHERE k='crm' AND rev=?",v,rev).run():await stmt("INSERT OR IGNORE INTO studio(k,v) VALUES('crm',?)",v).run()
 if(!res.meta.changes)return reply({},409)
 return reply({rev:rev+1})
}
if(op==='logout'){await store.delete(key);return reply({},200,cookie(''))}
if(op==='load')return reply({draft:await read('draft'),live:await read('live')})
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
