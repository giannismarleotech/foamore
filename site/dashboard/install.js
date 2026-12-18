;(()=>{
 if('serviceWorker' in navigator)navigator.serviceWorker.register('/dashboard/sw.js').catch(()=>{})
 let prompt
 const installed=()=>navigator.standalone||matchMedia('(display-mode:standalone)').matches
 const update=()=>document.querySelectorAll('.installApp').forEach(b=>b.hidden=!!installed())
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;update()})
 window.addEventListener('appinstalled',()=>{prompt=null;document.querySelectorAll('.installApp').forEach(b=>b.hidden=true)})
 document.querySelectorAll('.installApp').forEach(b=>b.onclick=async()=>{
 if(prompt){const saved=prompt;prompt=null;await saved.prompt();return}
 $('installHelp').showModal()
 })
 update()
})()
