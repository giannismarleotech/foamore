const feedback=(()=>{
 let ctx,enabled=true,lastTap=-Infinity
 const key='foamore.sound.v1'
 try{enabled=localStorage.getItem(key)!=='off'}catch{}
 const notes={ok:[[554,0,.19],[831,.085,.23]],error:[[294,0,.21]],tap:[[660,0,.085]]}
 function prepare(){
  if(!enabled)return
  try{
   if(!ctx||ctx.state==='closed'){
    try{if(navigator.audioSession)navigator.audioSession.type='ambient'}catch{}
    ctx=new (window.AudioContext||window.webkitAudioContext)()
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
  }catch{}
 }
 function play(kind){
  if(!enabled||document.hidden)return false
  prepare()
  if(!ctx)return false
  const started=performance.now()
  if(kind==='tap'){
   if(started-lastTap<130)return
   lastTap=started
  }
  const render=()=>{
   if(!enabled||document.hidden||ctx.state!=='running'||performance.now()-started>800)return false
   for(const [hz,delay,length] of notes[kind]){
    const t=ctx.currentTime+delay+.006,voice=ctx.createOscillator(),gain=ctx.createGain()
    voice.frequency.value=hz
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(kind==='tap'?.085:.16,t+.007)
    gain.gain.exponentialRampToValueAtTime(.0001,t+length)
    voice.connect(gain).connect(ctx.destination)
    voice.start(t);voice.stop(t+length+.01)
   }
   return true
  }
  try{return ctx.state==='running'?render():ctx.resume().then(render).catch(()=>false)}catch{return false}
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('.soundSwitch,.testSound'))return
  if(e.target.closest('.biz [data-tab],.dock button,#add,#expense,#quickbook,#quickcost,[data-key]'))play('tap')
  else if(e.target.closest('button'))prepare()
 },true)
 document.addEventListener('submit',prepare,true)
 function paint(){
  document.querySelectorAll('.soundSwitch').forEach(b=>{
   b.setAttribute('aria-checked',String(enabled))
   b.lastChild.textContent=enabled?'Aan':'Uit'
  })
  document.querySelectorAll('.testSound').forEach(b=>b.disabled=!enabled)
 }
 function control(){
  const group=document.createElement('div')
  group.className='soundControls'
  group.innerHTML='<button type="button" class="soundSwitch" role="switch"><span>Appgeluiden</span><b aria-hidden="true"></b></button><button type="button" class="testSound">Test geluid</button><small role="status"></small>'
  const [toggle,test,status]=group.children
  toggle.onclick=()=>{
   enabled=!enabled;paint()
   try{localStorage.setItem(key,enabled?'on':'off')}catch{}
   status.textContent=''
   if(enabled)play('ok')
  }
  test.onclick=async()=>{
   const ok=await Promise.race([play('ok'),new Promise(r=>setTimeout(()=>r(false),900))])
   status.textContent=ok?'Niets gehoord? Controleer je mediavolume, stille stand en bluetooth.':'Audio geblokkeerd. Open de app opnieuw en probeer nog eens.'
  }
  queueMicrotask(paint)
  return group
 }
 return {play,control}
})()
