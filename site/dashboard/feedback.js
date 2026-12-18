const feedback=(()=>{
 let ctx,enabled=false,ambient=false
 const key='foamore.sound.v1'
 try{
  if(navigator.audioSession){
   navigator.audioSession.type='ambient'
   ambient=navigator.audioSession.type==='ambient'
  }
 }catch{}
 enabled=ambient
 try{const value=localStorage.getItem(key);if(value!==null)enabled=value==='on'}catch{}
 function prepare(){
  if(!enabled)return
  try{
   ctx??=new (window.AudioContext||window.webkitAudioContext)()
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
  }catch{}
 }
 document.addEventListener('click',prepare,true)
 document.addEventListener('submit',prepare,true)
 function play(kind){
  if(!enabled||!ctx||document.hidden||ctx.state!=='running')return
  try{
   const notes=kind==='ok'?[[554,0,.14],[831,.065,.19]]:[[294,0,.16]]
   for(const [hz,delay,length] of notes){
    const t=ctx.currentTime+delay,voice=ctx.createOscillator(),gain=ctx.createGain()
    voice.frequency.value=hz
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(.052,t+.009)
    gain.gain.exponentialRampToValueAtTime(.0001,t+length)
    voice.connect(gain).connect(ctx.destination)
    voice.start(t);voice.stop(t+length+.01)
   }
  }catch{}
 }
 function control(){
  const b=document.createElement('button')
  b.type='button';b.className='soundSwitch';b.setAttribute('role','switch')
  b.innerHTML='<span>Appgeluiden</span><b aria-hidden="true"></b>'
  const paint=()=>{b.setAttribute('aria-checked',String(enabled));b.lastChild.textContent=enabled?'Aan':'Uit'}
  paint()
  b.onclick=()=>{
   enabled=!enabled;paint()
   try{localStorage.setItem(key,enabled?'on':'off')}catch{}
   if(enabled){prepare();if(ctx)ctx.resume().then(()=>play('ok')).catch(()=>{})}
  }
  return b
 }
 return {play,control}
})()
