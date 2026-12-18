;(()=>{
 if(window.top!==window||navigator.webdriver||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
 const page=location.pathname.split('/')[1].replace(/\.html$/,'')||'home'
 let origin=''
 try{origin=new URL(document.referrer).hostname}catch{}
 const source=origin===location.hostname?'Intern':/facebook\.|fb\.com/.test(origin)?'Facebook':origin.includes('instagram.')?'Instagram':origin.includes('google.')?'Google':origin?'Overige':'Direct'
 const hit=event=>fetch('/api/cms?op=hit',{method:'POST',credentials:'omit',keepalive:true,referrerPolicy:'origin',body:JSON.stringify({page,source,event})}).catch(()=>{})
 hit('view')
 document.addEventListener('click',e=>{
 const href=e.target.closest?.('a')?.href||''
 if(href.startsWith('tel:'))hit('tel')
 else if(href.startsWith('mailto:'))hit('mail')
 else if(/^https:\/\/(wa\.me|([a-z]+\.)?whatsapp\.com)\//i.test(href))hit('whatsapp')
 },true)
})()
/* Foamoré versie C */
(() => {
document.documentElement.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width:900px)').matches;
const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const yearLabel = $('#yr');
if (yearLabel) yearLabel.textContent = new Date().getFullYear();

/* Navigation is shared via navigation.js. */

/* prefill + form */
$$('[data-pick]').forEach(a => a.addEventListener('click', () => { const p = a.dataset.pick.split(','); $$('#chips input').forEach(i => i.checked = p.includes(i.value)); }));
const form = $('.cf');
const coatingPackage = form?.elements.namedItem('coatingpakket');
$$('[data-coating-package]').forEach(link => link.addEventListener('click', () => {
  if (coatingPackage) coatingPackage.value = link.dataset.coatingPackage;
}));
coatingPackage?.addEventListener('change', () => {
  if (coatingPackage.value) $('#chips input[value="Coatings"]').checked = true;
});
const coatingChoice = form?.querySelector('input[value="Coatings"]');
if (coatingChoice && coatingPackage && form.id === 'offerte') {
  const years = new URLSearchParams(location.search).get('coating');
  if (['2', '3', '4', '5', '6'].includes(years)) {
    coatingChoice.checked = true;
    coatingPackage.value = years + ' jaar';
  }
  const packageField = coatingPackage.closest('label');
  const updatePackage = () => {
    packageField.hidden = !coatingChoice.checked;
    coatingPackage.disabled = !coatingChoice.checked;
  };
  coatingChoice.addEventListener('change', updatePackage);
  window.addEventListener('pageshow', updatePackage);
  updatePackage();
}
form && form.addEventListener('submit', e => {
  e.preventDefault(); const b = $('[type=submit]', form); b.disabled = true; b.textContent = 'Versturen...';
  fetch('/api/cms?op=inquiry', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(form)).toString() })
    .then(r => { if (!r.ok) throw 0; form.classList.add('sent'); })
    .catch(() => { b.disabled = false; b.textContent = 'Verstuur'; alert('Versturen lukte niet. Bel of mail ons: +32 468 59 96 97, info@foamoredetailing.be'); });
});

/* headings split into lines (on <br>) */
$$('.h').forEach(h => { h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map(t => `<span class="ln"><span>${t}</span></span>`).join(''); });
$$('.tag,.row,.stat,.proc li,.strip figure,.prod-tx p,.prod-tx dl,.faq-list,.c-tel,.c-list,.cf,.steps3>div,.benefits>div,.rc,.pc-explain,.ba-wrap,.wash-tx .lead,.wash-tx .ticks,.ct-tx .lead,.pc-cta,.g-score,.hours').forEach(el => el.classList.add('rv'));
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
$$('.rv,.h').forEach(el => io.observe(el));

/* intro words light up while scrolling */
const big = $('.big');
if (big) big.innerHTML = big.textContent.trim().split(/\s+/).map(w => `<span class="wd">${w}</span>`).join(' ');
const words = big ? $$('.wd', big) : [];
const lightWords = () => { if (!big) return; const r = big.getBoundingClientRect(), k = (innerHeight * .85 - r.top) / (r.height + innerHeight * .35); const n = Math.round(Math.max(0, Math.min(1, k)) * words.length); words.forEach((w, i) => w.classList.toggle('on', i < n)); };

/* counters */
$$('[data-count]').forEach(b => new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); const end = +b.dataset.count, t0 = performance.now();
  const run = n => { const k = Math.min(1, (n - t0) / 1500); b.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(run); }; reduce ? b.textContent = end : requestAnimationFrame(run); }).observe(b));

/* services: sticky image follows active row */
const rows = $$('.row'), frames = $$('.frame img'), num = $('#frameNum'); let act = 0;
const setAct = i => { if (i === act) return; frames.forEach(f => f.classList.remove('out')); frames[act].classList.add('out'); frames[act].classList.remove('on'); frames[i].classList.add('on'); act = i; num.textContent = String(i + 1).padStart(2, '0'); };
const pickRow = () => { if (!rows.length) return; let best = 0, bd = 1e9; rows.forEach((r, i) => { const b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - innerHeight / 2); if (d < bd) { bd = d; best = i; } }); rows.forEach((r, i) => r.classList.toggle('on', i === best)); if (!mobile) setAct(best); };

/* strip: drag to scroll with inertia */
const strip = $('#strip') || document.createElement('div'); let down = false, sx = 0, sl = 0, v = 0, lastX = 0;
strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = strip.scrollLeft; lastX = e.clientX; strip.classList.add('drag'); });
addEventListener('pointermove', e => { if (!down) return; strip.scrollLeft = sl - (e.clientX - sx); v = e.clientX - lastX; lastX = e.clientX; });
addEventListener('pointerup', () => { if (!down) return; down = false; strip.classList.remove('drag'); const glide = () => { v *= .94; strip.scrollLeft -= v; if (Math.abs(v) > .5) requestAnimationFrame(glide); }; requestAnimationFrame(glide); });
strip.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.shiftKey) { strip.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

const onScroll = () => { lightWords(); pickRow(); };
addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true }); onScroll();

function Drops(host) {
  const img = $('img', host); if (!img) return;
  const cv = document.createElement('canvas'); cv.className = 'drops'; host.appendChild(cv);
  const ctx = cv.getContext('2d');
  const bg = document.createElement('canvas'), bctx = bg.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  let W = 0, H = 0, drops = [], visible = false, ptr = null, last = performance.now(), ready = false;
  const density = +(host.dataset.drops || 1);
  const foamOn = host.hasAttribute('data-foam');
  const fc = document.createElement('canvas'), fctx = fc.getContext('2d'), fp = document.createElement('canvas'), fpx = fp.getContext('2d');
  let lastWipe = 0, prevPtr = null, hinted = false;
  function makeFoam() {
    fp.width = fc.width = cv.width; fp.height = fc.height = cv.height;
    const w = fp.width, h = fp.height, k = dpr;
    fpx.fillStyle = 'rgba(233,232,228,.94)'; fpx.fillRect(0, 0, w, h);
    // shading blotches
    for (let i = 0; i < 60; i++) { const x = Math.random() * w, y = Math.random() * h, r = (60 + Math.random() * 160) * k;
      const g = fpx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      if (Math.random() < .4) { g.addColorStop(0, 'rgba(170,170,165,.25)'); }
      fpx.fillStyle = g; fpx.fillRect(x - r, y - r, r * 2, r * 2); }
    // bubbles
    const n = Math.round(w * h / (90 * k * k));
    for (let i = 0; i < n; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = (Math.pow(Math.random(), 2.6) * 5.5 + .8) * k;
      fpx.beginPath(); fpx.arc(x, y, r, 0, Math.PI * 2);
      fpx.fillStyle = 'rgba(210,210,206,.35)'; fpx.fill();
      fpx.lineWidth = Math.max(.5, r * .14); fpx.strokeStyle = 'rgba(255,255,255,.55)'; fpx.stroke();
      fpx.beginPath(); fpx.arc(x - r * .35, y - r * .35, r * .25, 0, Math.PI * 2); fpx.fillStyle = 'rgba(255,255,255,.8)'; fpx.fill();
    }
    // foam slides down: thin at the top, thick lower, with drip edges and open patches where the paint shows
    fpx.globalCompositeOperation = 'destination-out';
    const top = fpx.createLinearGradient(0, 0, 0, h); top.addColorStop(0, 'rgba(0,0,0,.92)'); top.addColorStop(.38, 'rgba(0,0,0,.55)'); top.addColorStop(.62, 'rgba(0,0,0,.08)'); top.addColorStop(1, 'rgba(0,0,0,0)');
    fpx.fillStyle = top; fpx.fillRect(0, 0, w, h);
    for (let i = 0; i < 28; i++) { const x = Math.random() * w, y = Math.random() * h * .75, r = (40 + Math.random() * 120) * k;
      const g = fpx.createRadialGradient(x, y, r * .2, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)'); fpx.fillStyle = g; fpx.fillRect(x - r, y - r, r * 2, r * 2); }
    fpx.globalCompositeOperation = 'source-over';
    fctx.clearRect(0, 0, fc.width, fc.height); fctx.globalCompositeOperation = 'source-over'; fctx.globalAlpha = 1; fctx.drawImage(fp, 0, 0);
  }
  function wipe(a, b) {
    const R = (mobile ? 58 : 84) * dpr, steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 8));
    fctx.globalCompositeOperation = 'destination-out'; fctx.globalAlpha = 1;
    for (let i = 0; i <= steps; i++) {
      const x = (a.x + (b.x - a.x) * i / steps) * dpr, y = (a.y + (b.y - a.y) * i / steps) * dpr;
      const g = fctx.createRadialGradient(x, y, R * .35, x, y, R);
      g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      fctx.fillStyle = g; fctx.beginPath(); fctx.arc(x, y, R, 0, Math.PI * 2); fctx.fill();
    }
    lastWipe = performance.now();
    if (!hinted) { hinted = true; const hn = host.querySelector('.hint'); hn && setTimeout(() => hn.classList.add('off'), 600); }
  }

  function layout() {
    const r = host.getBoundingClientRect(); W = r.width; H = r.height; if (!W || !H) return;
    cv.width = bg.width = Math.round(W * dpr); cv.height = bg.height = Math.round(H * dpr);
    // draw image "cover" into bg buffer, honoring object-position
    const iw = img.naturalWidth, ih = img.naturalHeight; if (!iw) return;
    const s = Math.max(W / iw, H / ih), dw = iw * s, dh = ih * s;
    const pos = (getComputedStyle(img).objectPosition || '50% 50%').split(' ').map(v => parseFloat(v) / 100);
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bctx.drawImage(img, (W - dw) * (pos[0] ?? .5), (H - dh) * (pos[1] ?? .5), dw, dh);
    ready = true;
    if (!drops.length) seed();
    if (foamOn) makeFoam();
  }
  const rand = (a, b) => a + Math.random() * (b - a);
  function bead(x, y, r) { return { x, y, r, vy: 0, big: false, life: 0 }; }
  function seed() {
    drops = [];
    const n = Math.round((W * H) / (mobile ? 4200 : 3400) * density);
    for (let i = 0; i < n; i++) drops.push(bead(rand(0, W), rand(0, H), Math.pow(Math.random(), 2.2) * 6.5 + 1.4));
    for (let i = 0; i < (mobile ? 6 : 12) * density; i++) { const d = bead(rand(0, W), rand(0, H * .7), rand(7, 14)); d.big = true; drops.push(d); }
  }
  function drawDrop(d) {
    const r = d.r, ry = r * (d.vy > 5 ? 1.18 : 1.04);
    // refraction: flipped, magnified view of the scene around the drop
    const m = 3.2, sw = r * 2 * m, sx = (d.x - r * m) * dpr, sy = (d.y - r * m) * dpr;
    ctx.save();
    ctx.beginPath(); ctx.ellipse(d.x, d.y, r, ry, 0, 0, Math.PI * 2); ctx.clip();
    ctx.translate(d.x, d.y); ctx.scale(1, -1);
    ctx.drawImage(bg, Math.max(0, sx), Math.max(0, sy), sw * dpr, sw * dpr, -r, -ry, r * 2, ry * 2);
    ctx.restore();
    // edge shading + specular
    const g = ctx.createRadialGradient(d.x - r * .25, d.y - ry * .3, r * .1, d.x, d.y, r * 1.02);
    g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(d.x, d.y, r, ry, 0, 0, Math.PI * 2); ctx.fill();
    if (r > 1.6) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(d.x - r * .32, d.y - ry * .42, r * .2, r * .14, -.5, 0, Math.PI * 2); ctx.fill(); }
    if (r > 4) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(d.x + r * .35, d.y + ry * .45, r * .12, 0, Math.PI * 2); ctx.fill(); }
  }
  function step(dt) {
    // big drops slide when heavy enough, swallow beads, leave trail
    for (const d of drops) {
      if (!d.big) continue;
      if (d.r > 9.5 || d.vy > 0) {
        d.vy = Math.min(d.vy + dt * 60 * (d.r / 12), 60 + d.r * 6);
        if (Math.random() < dt * 1.5) d.vy *= .35;          // stick-slip, like real water
        d.y += d.vy * dt; d.x += Math.sin(d.y * .05 + d.r) * .25;
        if (Math.random() < dt * 14) drops.push(bead(d.x + rand(-1, 1), d.y - d.r * 1.3, rand(1, 2.4)));
        d.r = Math.max(5, d.r - dt * .5);
      } else d.r += dt * rand(.05, .4);                     // slowly grows by condensation
      if (d.y - d.r > H) { d.y = -20; d.x = rand(0, W); d.r = rand(6, 11); d.vy = 0; }
    }
    // merge beads touched by sliding drops
    const big = drops.filter(d => d.big && d.vy > 4);
    if (big.length) drops = drops.filter(b => { if (b.big) return true; for (const d of big) { const dx = b.x - d.x, dy = b.y - d.y; if (dx * dx + dy * dy < (d.r + b.r) * (d.r + b.r) * .8) { d.r = Math.min(16, d.r + b.r * .05); return false; } } return true; });
    // wipe with pointer
    if (ptr && !foamOn) {
      const R = mobile ? 46 : 64;
      drops = drops.filter(d => { const dx = d.x - ptr.x, dy = d.y - ptr.y; return dx * dx + dy * dy > R * R; });
    }
    // refill slowly
    const target = Math.round((W * H) / (mobile ? 4200 : 3400) * density);
    let small = 0; for (const d of drops) if (!d.big) small++;
    if (small < target && Math.random() < .6) drops.push(bead(rand(0, W), rand(0, H), Math.pow(Math.random(), 2.2) * 6.5 + 1.4));
    if (drops.filter(d => d.big).length < (mobile ? 6 : 12) * density && Math.random() < dt) { const d = bead(rand(0, W), rand(0, H * .6), rand(6, 9)); d.big = true; drops.push(d); }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || !ready) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!reduce) step(dt);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(bg, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const d of drops) drawDrop(d);
    if (foamOn) {
      if (ptr) { wipe(prevPtr || ptr, ptr); prevPtr = ptr; } else prevPtr = null;
      if (!reduce && now - lastWipe > 2500) { fctx.globalCompositeOperation = 'source-over'; fctx.globalAlpha = dt * .05; fctx.drawImage(fp, 0, 0); fctx.globalAlpha = 1; }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(fc, 0, 0);
    }
  }
  // intro: one automatic wash stroke so visitors see what happens
  if (foamOn && !reduce) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect();
    setTimeout(() => { const t0 = performance.now(), D = 1900; let p0 = null;
      const run = now => { const k = Math.min(1, (now - t0) / D), x = W * (mobile ? .1 + .8 * k : .45 + .5 * k), y = H * (mobile ? .4 + .1 * Math.sin(k * 7) : .55 + .14 * Math.sin(k * Math.PI * 2.2));
        if (ready) { wipe(p0 || { x, y }, { x, y }); p0 = { x, y }; } if (k < 1) requestAnimationFrame(run); else { hinted = false; lastWipe = performance.now(); } };
      requestAnimationFrame(run); }, 700); }, { threshold: .4 }).observe(host);
  const at = e => { const r = host.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  host.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) ptr = at(e); });
  host.addEventListener('pointerdown', e => ptr = at(e));
  host.addEventListener('pointerleave', () => ptr = null);
  host.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') ptr = null; });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = performance.now(); }).observe(host);
  const go = () => { layout(); requestAnimationFrame(frame); };
  img.complete && img.naturalWidth ? go() : img.addEventListener('load', go, { once: true });
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { const ow = W; layout(); if (Math.abs(ow - W) > 40) seed(); }, 200); });
}

$$('[data-drops]').forEach(Drops);

/* ===== before / after slider ===== */
const ba = $('#ba');
if (ba) {
  const after = $('.ba-after', ba), before = $('.ba-before img', ba);
  let dragging = false, p = 50;
  const set = v => { p = Math.max(0, Math.min(100, v)); ba.style.setProperty('--p', p + '%'); ba.setAttribute('aria-valuenow', Math.round(p)); };
  const fromE = e => { const r = ba.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
  ba.addEventListener('pointerdown', e => { dragging = true; ba.setPointerCapture(e.pointerId); fromE(e); });
  ba.addEventListener('pointermove', e => { if (dragging || e.pointerType === 'mouse' && e.buttons) fromE(e); });
  ba.addEventListener('pointerup', () => dragging = false);
  ba.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') set(p - 5); if (e.key === 'ArrowRight') set(p + 5); });
  const sweep = () => { if (reduce) return; const t0 = performance.now(); const run = n => { const k = Math.min(1, (n - t0) / 1600); if (!dragging) set(50 + Math.sin(k * Math.PI * 2) * 32 * (1 - k)); if (k < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); };
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); sweep(); } }, { threshold: .5 }).observe(ba);
  $$('.ba-tabs button').forEach(b => b.addEventListener('click', () => {
    $$('.ba-tabs button').forEach(x => x.classList.toggle('on', x === b));
    const k = b.dataset.ba, a = new Image(), bb = new Image(); let n = 0; ba.classList.add('loading');
    const done = () => { if (++n < 2) return; after.src = a.src; before.src = bb.src; ba.classList.remove('loading'); set(50); sweep(); };
    a.onload = bb.onload = done; a.src = `/img/ba/${k}-na-optimized.webp`; bb.src = `/img/ba/${k}-voor-optimized.webp`;
  }));
  // preload others when visible
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); $$('.ba-tabs button').forEach(b => { ['na', 'voor'].forEach(s => { const i = new Image(); i.src = `/img/ba/${b.dataset.ba}-${s}-optimized.webp`; }); }); }, { rootMargin: '300px' }).observe(ba);
}

/* ===== coating layers: separate while scrolling through section ===== */
const stack = $('#stack'), pin = $('#ctPin');
if (stack) {
  const lys = [...stack.children], lis = $$('#lyl li');
  let hoverK = -1;
  const apply = () => {
    const r = pin.getBoundingClientRect(), H = innerHeight;
    const p = Math.max(0, Math.min(1, (H * .9 - r.top) / (r.height * .9)));
    const gap = 8 + Math.min(1, p / .45) * (mobile ? 34 : 54);
    stack.style.setProperty('--gap', gap + 'px');
    const auto = p < .45 ? -1 : 4 - Math.min(4, Math.floor((p - .45) / .1));
    const k = hoverK >= 0 ? hoverK : auto;
    stack.classList.toggle('focus', k >= 0);
    lys.forEach(l => l.classList.toggle('on', +l.dataset.k === k)); lis.forEach(l => l.classList.toggle('on', +l.dataset.k === k));
    if (!reduce) stack.style.transform = `rotateX(${58 - p * 8}deg) rotateZ(${-36 + p * 14}deg)`;
  };
  lis.forEach(li => { li.addEventListener('mouseenter', () => { hoverK = +li.dataset.k; apply(); }); li.addEventListener('mouseleave', () => { hoverK = -1; apply(); }); li.addEventListener('click', () => { hoverK = hoverK === +li.dataset.k ? -1 : +li.dataset.k; apply(); }); });
  addEventListener('scroll', () => requestAnimationFrame(apply), { passive: true }); apply();
}

/* Review navigation */
const rt = $('#revTrack');
if (rt && rt.firstElementChild) {
  const step = direction => {
    const max = rt.scrollWidth - rt.clientWidth;
    const target = direction > 0 && rt.scrollLeft >= max - 5 ? 0 :
      direction < 0 && rt.scrollLeft <= 5 ? max :
      rt.scrollLeft + direction * (rt.firstElementChild.offsetWidth + 16);
    rt.scrollTo({ left: target, behavior: reduce ? 'instant' : 'smooth' });
  };
  $('#revPrev')?.addEventListener('click', () => step(-1));
  $('#revNext')?.addEventListener('click', () => step(1));

}

/* ================= HERO: water surface over photo slideshow ================= */
/* gallery filter + lightbox */
const gal = $('.gal');
if (gal) {
  const figs = $$('figure', gal);
  $$('.gal-filter button').forEach(b => b.addEventListener('click', () => { $$('.gal-filter button').forEach(x => x.classList.toggle('on', x === b)); figs.forEach(f => f.classList.toggle('hide', b.dataset.f !== 'all' && f.dataset.c !== b.dataset.f)); }));
  const lb = $('#lb'), li = $('img', lb), lc = $('.lc', lb); let cur = 0;
  const pics = () => figs.filter(f => !f.classList.contains('hide') && !f.classList.contains('pair'));
  const show = i => { const v = pics(); cur = (i + v.length) % v.length; const im = $('img', v[cur]); li.src = im.src; lc.textContent = im.alt; };
  figs.filter(f => !f.classList.contains('pair')).forEach(f => f.addEventListener('click', () => { show(pics().indexOf(f)); lb.classList.add('on'); }));
  $('.x', lb).onclick = () => lb.classList.remove('on'); $('.pv', lb).onclick = () => show(cur - 1); $('.nx', lb).onclick = () => show(cur + 1);
  lb.addEventListener('click', e => e.target === lb && lb.classList.remove('on'));
  addEventListener('keydown', e => { if (!lb.classList.contains('on')) return; if (e.key === 'Escape') lb.classList.remove('on'); if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let sx = 0; lb.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true }); lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });
}

/* WhatsApp button hides over the footer */
const wa = $('.wa-float'), ft = $('.foot');
if (wa) {
  const zones = ['.hero', '#contact', '.foot', '.lb.on'].map(q => $(q)).filter(Boolean);
  const hit = new Set();
  const io3 = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? hit.add(e.target) : hit.delete(e.target)); wa.classList.toggle('hidden', hit.size > 0); }, { threshold: 0, rootMargin: '0px 0px -90px 0px' });
  zones.forEach(z => io3.observe(z));
}

const cv = $('#water');
if (!cv) return;
const gl = cv.getContext('webgl', { antialias: false, alpha: false });
if (!gl) { cv.hidden=true; return; }
const HS = mobile ? '-m' : '';
const SLIDES = [[`img/hero/cayenne-studio${HS}-optimized.webp`, 'Porsche Cayenne', [.5, .7]], [`img/hero/ferrari-zij${HS}-optimized.webp`, 'Ferrari 296 GTS', [.5, .48]], [`img/hero/bmw-ix${HS}-optimized.webp`, 'BMW iX', [.5, .62]], [`img/hero/gt3rs-achter${HS}-optimized.webp`, 'Porsche GT3 RS', [.5, .6]], [`img/hero/targa-rear${HS}-optimized.webp`, 'Porsche 911 Targa', [.5, .45]]];
const FS = `precision highp float;
uniform sampler2D uA,uB; uniform vec2 uRes,uSizeA,uSizeB,uFocA,uFocB,uMouse; uniform float uT,uMix,uZa,uZb,uIntro,uSweep;
vec2 cover(vec2 uv, vec2 s, vec2 f, float z){ float ra=uRes.x/uRes.y, ri=s.x/s.y; vec2 sc = ra>ri ? vec2(1., ri/ra) : vec2(ra/ri, 1.); sc/=z; vec2 c = mix(vec2(.5), f, 1.-max(sc.x,sc.y)); return (uv-.5)*sc + c; }
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
float cells(vec2 p){vec2 i=floor(p),f=fract(p);float d=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=vec2(h(i+g),h(i+g+3.7));d=min(d,length(g+o-f));}return d;}
void main(){
  vec2 uv = gl_FragCoord.xy/uRes; uv.y = 1.-uv.y;
  float asp = uRes.x/uRes.y;
  vec2 par = (uMouse-.5)*.012;
  vec3 ca = texture2D(uA, cover(uv+par, uSizeA, uFocA, uZa)).rgb;
  vec3 cb = texture2D(uB, cover(uv+par*1.2, uSizeB, uFocB, uZb)).rgb;
  // snowfoam wipe: foam slides down the screen and rinses away to reveal the next car
  vec2 q = uv*vec2(asp,1.);
  float f = fbm(q*3.+vec2(0.,uT*.25));
  float front = uMix*1.5 - .25;                      // moves top -> bottom
  float y = uv.y + (f-.5)*.35;
  float d = y - front;                                // <0 revealed (new car), >0 still old
  float foamBand = smoothstep(.0,.08,d+.3) * (1.-smoothstep(-.01,.04,d));
  float foam = foamBand * step(.001,uMix) * step(uMix,.999);
  vec3 c = d < 0. ? ca : cb;
  float b1 = smoothstep(.0,.35,cells(q*38.)), b2 = smoothstep(.0,.4,cells(q*90.+5.));
  vec3 fc = vec3(1.,1.,.97)*(.9+.07*b1+.05*b2) * (.92+.1*f);
  c = mix(c, fc, foam*.96);
  // studio light sweep (diagonal soft bar)
  float s = (uv.x*.8 + uv.y*.45) - uSweep;
  float bar = exp(-s*s*90.);
  float lum = dot(c, vec3(.3,.59,.11));
  c += bar * (.08 + lum*.35) * vec3(1.,.95,.85);
  // intro: lights on from left to right
  float il = smoothstep(uIntro*1.6-.35, uIntro*1.6-.05, uv.x*.85+ (1.-uv.y)*.15);
  c *= mix(1., .04, il);
  float edge = exp(-pow((uv.x*.85+(1.-uv.y)*.15 - (uIntro*1.6-.2))*9.,2.)) * (1.-uIntro);
  c += edge*vec3(1.,.9,.7)*.55;
  // vignette + grain
  vec2 v = uv-.5; c *= 1.-dot(v,v)*.6;
  c += (h(gl_FragCoord.xy+fract(uT)*91.)-.5)*.025;
  gl_FragColor = vec4(c,1.);
}`;
const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
const pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.hidden=true; return; }
gl.useProgram(pr);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
const U = n => gl.getUniformLocation(pr, n);
const uRes = U('uRes'), uT = U('uT'), uMix = U('uMix'), uSA = U('uSizeA'), uSB = U('uSizeB'), uFA = U('uFocA'), uFB = U('uFocB'), uZa = U('uZa'), uZb = U('uZb'), uIntro = U('uIntro'), uSweep = U('uSweep'), uMouse = U('uMouse');
gl.uniform1i(U('uA'), 0); gl.uniform1i(U('uB'), 1);
const texs = [], sizes = [];
const mkTex = (img, i) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); texs[i] = t; sizes[i] = [img.naturalWidth, img.naturalHeight]; };
let loaded = 0, firstAt = 0;
const sources=SLIDES.map(a=>a[0]), current=[]; window.fmSlides=arr=>sources.forEach((base,i)=>{const src=arr[i]||base;if(current[i]===src)return;current[i]=src; const im=new Image();im.onload=()=>{if(current[i]!==src)return;if(texs[i])gl.deleteTexture(texs[i]);mkTex(im,i);if(!i)firstAt=performance.now()};im.src=src});window.fmSlides([]);

const t0 = performance.now(); const now = () => (performance.now() - t0) / 1000;
let mx = .5, my = .5, tmx = .5, tmy = .5;
addEventListener('pointermove', e => { tmx = e.clientX / innerWidth; tmy = e.clientY / innerHeight; }, { passive: true });
const HOLD = 7, TR = 2.2;
let cur = 0, nxt = 0, mixT = 0, transStart = -1, slideStart = 0, vis = true, started = false;
new IntersectionObserver(([e]) => vis = e.isIntersecting).observe(cv);
const dots = $$('.dots i'), name = $('#slideName');
const dpr = Math.min(devicePixelRatio || 1, mobile ? 2 : 2);
function frame() {
  requestAnimationFrame(frame);
  if (!vis || !texs[0]) return;
  const t = now();
  if (!started) { started = true; slideStart = t; }
  const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  mx += (tmx - mx) * .05; my += (tmy - my) * .05;
  const intro = reduce ? 1 : Math.max(0, Math.min(1, (performance.now() - firstAt - 300) / 3000));
  if (!reduce && transStart < 0 && t - slideStart > HOLD && texs[(cur + 1) % SLIDES.length]) { nxt = (cur + 1) % SLIDES.length; transStart = t; name.textContent = SLIDES[nxt][1]; dots.forEach((d, i) => { d.classList.remove('on'); if (i === nxt) { void d.offsetWidth; d.classList.add('on'); } }); }
  let zNew = 1;
  if (transStart >= 0) { mixT = Math.min(1, (t - transStart) / TR); zNew = 1 + .02 * (t - transStart) / TR; if (mixT >= 1) { cur = nxt; transStart = -1; mixT = 0; slideStart = t - TR; } }
  const a = transStart >= 0 ? nxt : cur, b = cur;
  const zb = reduce ? 1.02 : 1.02 + .07 * Math.min(1, (t - slideStart) / (HOLD + TR));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[a]);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texs[b]);
  gl.uniform2f(uSA, ...sizes[a]); gl.uniform2f(uSB, ...sizes[b]);
  gl.uniform2f(uFA, ...SLIDES[a][2]); gl.uniform2f(uFB, ...SLIDES[b][2]);
  gl.uniform1f(uZa, transStart >= 0 ? zNew : zb); gl.uniform1f(uZb, zb);
  gl.uniform2f(uRes, w, h); gl.uniform1f(uT, t); gl.uniform1f(uMix, transStart >= 0 ? mixT * mixT * (3 - 2 * mixT) : 0);
  gl.uniform1f(uIntro, 1 - Math.pow(1 - intro, 3));
  const sw = ((t - slideStart) % HOLD) / HOLD; gl.uniform1f(uSweep, reduce ? -9 : -0.4 + sw * 2.2);
  gl.uniform2f(uMouse, mx, my);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
requestAnimationFrame(frame);
})();

