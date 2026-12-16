/* Foamoré PPF: 3D Porsche Cayenne — film zones, stone impacts, self-healing, gloss/matte */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const root = document.getElementById('p3');
if (root) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); init(); } }, { rootMargin: '700px 0px' }).observe(root);

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* zones in normalized car space: u = length (-1 rear … +1 front), v = height (0 … 1), w = |width| (0 … 1) */
const ZT = { front: .55, full: .2 };
const mirrorJS = (u, v, w) => u > .12 && u < .4 && v > .5 && v < .74 && w > .82;
function zoneJS(u, v, w, k) {
  if (k <= 0) return 0; if (k >= 4) return 1;
  if (k === 1) return u > ZT.front || mirrorJS(u, v, w) ? 1 : 0;
  const full = u > ZT.full || mirrorJS(u, v, w);
  if (k === 2) return full ? 1 : 0;
  return full || v < .3 || (u < -.42 && u > -.85 && v < .58 && w > .8) ? 1 : 0;
}
const GLSL = `
uniform vec3 uC; uniform vec3 uS;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float sx(float e,float x){return smoothstep(e-.012,e+.012,x);}
vec3 nrm(vec3 p){vec3 q=(p-uC)/uS; return vec3(q.x,q.y,abs(q.z));}
float mirr(vec3 q){return sx(.12,q.x)*(1.-sx(.4,q.x))*sx(.5,q.y)*(1.-sx(.74,q.y))*sx(.82,q.z);}
float zone(vec3 q,float k){
  if(k<.5) return 0.; if(k>3.5) return 1.;
  if(k<1.5) return max(sx(${ZT.front},q.x),mirr(q));
  float full=max(sx(${ZT.full},q.x),mirr(q));
  if(k<2.5) return full;
  float sill=1.-sx(.3,q.y);
  float arch=(1.-sx(-.42,q.x))*sx(-.85,q.x)*(1.-sx(.58,q.y))*sx(.8,q.z);
  return max(full,max(sill,arch));
}
float hood(vec3 q){return sx(.2,q.x)*(1.-sx(.86,q.x))*sx(.6,q.y)*(1.-sx(.8,q.z));}
float scratches(vec3 p){
  vec2 q=p.xz; float s=0.;
  for(int j=0;j<7;j++){ float a=float(j)*.9+.3; vec2 d=vec2(cos(a),sin(a));
    float v=dot(q,d)*9.+n3(vec3(q*1.4,float(j)))*5.; float l=abs(fract(v)-.5);
    s+=smoothstep(.03,.0,l)*smoothstep(.55,.7,n3(vec3(q*3.2,float(j)*7.1)));}
  float sw=0.; for(int j=0;j<3;j++){ vec2 c=vec2(float(j)*.37-.3,float(j)*.21-.2)*uS.xz+uC.xz+vec2(uS.x*.45,0.); float r=length(q-c); sw+=smoothstep(.012,.0,abs(fract(r*14.+n3(vec3(q*3.,9.))*.6)-.5)-.47)*smoothstep(.45,.05,r); }
  return clamp(s+sw*.7,0.,1.);
}`;

function showFallback(message) {
  const canvas = document.getElementById('p3c');
  canvas.style.background = 'center / cover no-repeat url(/img/w/cayenne-studio-optimized.webp)';
  document.getElementById('p3load').classList.add('done');
  document.getElementById('p3hint').textContent = message;
  document.querySelectorAll('#p3 button, #p3 [role=tab]').forEach(button => { button.disabled = true; });
}

function init() {
  const canvas = document.getElementById('p3c'), stage = canvas.parentElement, load = document.getElementById('p3load'), pct = document.getElementById('p3pct');
  const msg = document.getElementById('p3msg'), hint = document.getElementById('p3hint'), capT = document.getElementById('p3capT'), capD = document.getElementById('p3capD'), cap = document.getElementById('p3cap');
  const labWrap = document.getElementById('p3labels');
  const mobile = matchMedia('(max-width:760px)').matches, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (error) { showFallback('Interactieve 3D is niet beschikbaar in deze browser.'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0;
  const scene = new THREE.Scene(), BG = 0x141417;
  scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 13, 28);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studioEnv(), .02).texture; scene.environmentIntensity = 1.35;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 80);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: BG, roughness: .42, metalness: .4, envMapIntensity: .22 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.4), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(0,0,0,.95)'], [.5, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .003; scene.add(shadow);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: radialTex([[0, 'rgba(208,170,98,.14)'], [.45, 'rgba(208,170,98,.035)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = .004; scene.add(pool);
  scene.add(new THREE.HemisphereLight(0xc8ccd8, 0x202024, .8));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 6, 4); scene.add(key);
  const rim = new THREE.SpotLight(0xfff0dc, 40, 20, .5, .8); rim.position.set(-4.5, 4.4, -4.5); scene.add(rim);

  const U = { uC: { value: new THREE.Vector3() }, uS: { value: new THREE.Vector3(1, 1, 1) }, uK: { value: 1 }, uEdge: { value: 3 }, uShow: { value: 1 },
    uHit: { value: new THREE.Vector4(0, -9, 0, 1) }, uHitOk: { value: 1 }, uChips: { value: Array.from({ length: 14 }, () => new THREE.Vector4(0, -9, 0, 0)) },
    uScr: { value: 0 }, uHealX: { value: 9 }, uHeat: { value: 0 }, uMatte: { value: 0 }, uTime: { value: 0 } };
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0c, metalness: .5, roughness: .28, clearcoat: 1, clearcoatRoughness: .03 });
  paint.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vWP;\nuniform float uK,uEdge,uShow,uHitOk,uScr,uHealX,uHeat,uMatte,uTime;uniform vec4 uHit;uniform vec4 uChips[14];\n' + GLSL + '\n' + sh.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec3 q = nrm(vWP);
        float zn = zone(q,uK);
        float film = zn*step(uEdge,q.x);
        float sc = scratches(vWP)*uScr*hood(q)*step(uHealX,q.x)*film;
        { vec3 gold=vec3(1.,.74,.32);
          float fres=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),3.);
          float sh=smoothstep(.0,.05,.05-abs(fract(q.x*.8+q.y*.4-uTime*.12)-.5));
          totalEmissiveRadiance += gold*(fres*.4+.018+sh*.1)*film*uShow;
          float el=exp(-pow((q.x-uEdge)/.012,2.))*zn; totalEmissiveRadiance += vec3(1.,.86,.55)*el*3.;
          float hd=length(vWP-uHit.xyz), ht=uHit.w;
          float ring=exp(-pow((hd-ht*.3)/.016,2.))*(1.-ht);
          totalEmissiveRadiance += mix(vec3(1.,.3,.22),gold,uHitOk)*ring*3.5;
          float hb=exp(-pow((q.x-uHealX)/.07,2.))*hood(q)*uHeat;
          totalEmissiveRadiance += vec3(1.,.42,.1)*(hb*1.2+uHeat*.12*hood(q))*(.6+.4*n3(vWP*5.+uTime));
          totalEmissiveRadiance += vec3(.9)*sc*.06; }`)
      .replace('#include <lights_physical_fragment>', `
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb+vec3(.018,.012,.003), film*uShow);
        float chip=0.,rimc=0.;
        for(int i=0;i<14;i++){ vec4 c=uChips[i]; if(c.w<=0.) continue; float d=length(vWP-c.xyz);
          float r=c.w*(.7+.6*n3((vWP-c.xyz)*60.+c.xyz*9.));
          chip=max(chip,1.-smoothstep(r*.8,r,d)); rimc=max(rimc,exp(-pow((d-r)/(r*.22),2.))); }
        vec3 primer=mix(vec3(.62,.6,.56),vec3(.38,.37,.35),smoothstep(.2,1.,chip));
        diffuseColor.rgb = mix(diffuseColor.rgb, primer, chip);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5), sc*.5);
        #include <lights_physical_fragment>
        material.roughness = mix(material.roughness, 1., max(chip,sc*.7));
        material.roughness = mix(material.roughness, .5, film*uMatte);
        #ifdef USE_CLEARCOAT
          material.clearcoat *= (1.-max(chip,sc*.8))*(1.-film*uMatte*.92);
        #endif`);
  };

  const car = new THREE.Group(); scene.add(car); const paintMeshes = [], allMeshes = [];
  const stoneGeo = new THREE.IcosahedronGeometry(.032, 1), stoneMat = new THREE.MeshStandardMaterial({ color: 0x8a857c, roughness: .9, flatShading: true });
  const st = { ready: false, tLoad: 0, mode: 'zones', drag: 0, dragV: 0, ca: -.7, cr: 9, ch: 1.8, cty: .7, ctx: 0, visible: true, k: 1, dmg: 0, chipN: 0, hitT: 1, stones: [], healing: 0, user: false, len: 4.9 };
  const MODES = { zones: { a: -.62, r: 7.4, h: 1.9, ty: .72, tx: 0 }, stone: { a: -.3, r: 6.2, h: 1.5, ty: .72, tx: .7 }, heal: { a: -.02, r: 4.6, h: 3.4, ty: .7, tx: 1.45 }, finish: { a: -2.3, r: 7.4, h: 1.6, ty: .72, tx: 0 } };

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(new URL('../models/cayenne.glb', import.meta.url).href, g => {
    const m = g.scene; let frontC = null;
    m.updateMatrixWorld(true);
    m.traverse(o => {
      if (!o.isMesh) return; allMeshes.push(o);
      const mn = (o.material && o.material.name) || '';
      if (/Porsche_Cayenne1$/.test(mn)) { o.material = paint; paintMeshes.push(o); }
      else if (/Glass/i.test(mn)) { o.material = new THREE.MeshPhysicalMaterial({ color: 0x08090b, roughness: 0, transparent: true, opacity: .5, envMapIntensity: 1.8, depthWrite: false }); o.renderOrder = 2; }
      else if (/Wheel1A/i.test(mn)) { const mt = o.material; mt.transparent = false; mt.opacity = 1; mt.alphaTest = 0; mt.depthWrite = true; mt.blending = THREE.NormalBlending; mt.envMapIntensity = 1.1; mt.needsUpdate = true; }
      else if (o.material) { o.material.envMapIntensity = 1; if (/Light/i.test(mn)) { o.material.emissive = new THREE.Color(0x222222); } }
      if (/FrontKit/i.test(o.name)) frontC = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    });
    let box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    if (size.z > size.x) { m.rotation.y = Math.PI / 2; if (frontC) frontC.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), c.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2); }
    if (!frontC || frontC.x > c.x) m.rotation.y += Math.PI;
    m.updateMatrixWorld(true); box.setFromObject(m); size = box.getSize(new THREE.Vector3());
    m.scale.setScalar(st.len / size.x); m.updateMatrixWorld(true);
    box.setFromObject(m); c = box.getCenter(new THREE.Vector3()); m.position.set(-c.x, -box.min.y, -c.z);
    car.add(m); car.updateMatrixWorld(true);
    box.setFromObject(car); size = box.getSize(new THREE.Vector3()); c = box.getCenter(new THREE.Vector3());
    U.uC.value.set(c.x, box.min.y, c.z); U.uS.value.set(size.x / 2, size.y, size.z / 2);
    shadow.scale.set(size.x / 4.4, size.z / 2.1, 1);
    const go = () => { st.ready = true; st.tLoad = performance.now(); load.classList.add('done'); setPack(1, true); };
    (renderer.compileAsync ? renderer.compileAsync(scene, camera).catch(() => {}) : Promise.resolve()).then(go);
  }, e => { if (e.total) pct.textContent = '3D model laden · ' + Math.round(e.loaded / e.total * 100) + '%'; }, () => { showFallback('Het 3D-model is tijdelijk niet beschikbaar.'); });

  /* labels anchored to the car (normalized coords) */
  const LABELS = [
    ['Voorbumper', [1, .3, 0], [1, 2, 3, 4]], ['Motorkap', [.5, .74, 0], [1, 2, 3, 4]], ['Koplampen', [.93, .52, .7], [1, 2, 3, 4]], ['Spiegels', [.27, .66, 1.02], [1, 2, 3, 4]],
    ['Voorschermen', [.6, .55, 1], [2, 3, 4]], ['Dorpels', [-.1, .2, 1], [3, 4]], ['Achter de wielen', [-.62, .42, 1], [3, 4]],
    ['Portieren', [-.05, .5, 1], [4]], ['Dak', [-.2, 1, 0], [4]], ['Achterklep', [-1, .62, 0], [4]]];
  const labs = LABELS.map(([t, p, ks]) => { const d = document.createElement('div'); d.className = 'p3-lab off'; d.innerHTML = '<span>' + t + '</span>'; labWrap.appendChild(d); return { d, p, ks, v: new THREE.Vector3() }; });

  /* ---------- UI ---------- */
  const PACKS = { 1: ['Front', 'Voorbumper, koplampen, spiegelkappen en de eerste 30 à 40 cm van motorkap en voorschermen: de zones die het meeste steenslag vangen.'],
    2: ['Full front', 'De volledige motorkap en voorschermen in één stuk film, dus zonder zichtbare overgang. Aanrader als je veel snelweg rijdt.'],
    3: ['Track', 'Full front plus de dorpels en de zones achter de wielen, waar steentjes van onderuit tegen de lak slaan.'],
    4: ['Full body', 'Elke gelakte zone van de wagen in film. Maximale bescherming, en ideaal om in één keer van glans naar mat te gaan.'] };
  const pd = document.getElementById('p3pd');
  const caption = (t, d) => { capT.textContent = t; capD.textContent = d; cap.classList.toggle('off', !t); };
  const setPack = (k, auto) => { st.k = k; U.uK.value = k; U.uEdge.value = 1.4; st.apply = performance.now(); pd.textContent = PACKS[k][1];
    caption('Film wordt aangebracht…', PACKS[k][0] + ': van voor naar achter, paneel per paneel.');
    document.querySelectorAll('#p3packs button').forEach(b => b.classList.toggle('on', +b.dataset.k === k)); if (!auto) st.user = true; };
  document.querySelectorAll('#p3packs button').forEach(b => b.addEventListener('click', () => setPack(+b.dataset.k)));
  const flash = (t, cls) => { msg.textContent = t; msg.className = 'p3-msg on ' + cls; clearTimeout(flash.t); flash.t = setTimeout(() => msg.classList.remove('on'), 2400); };
  const clearChips = () => { U.uChips.value.forEach(v => v.set(0, -9, 0, 0)); st.chipN = 0; st.dmg = 0; document.getElementById('p3dmg').textContent = 0; };
  const setFilm = on => { U.uK.value = on ? 4 : 0; U.uEdge.value = -2; document.querySelectorAll('#p3film button').forEach(b => b.classList.toggle('on', (b.dataset.f === '1') === on));
    caption(on ? 'Met PPF' : 'Zonder PPF', on ? 'De hele wagen zit in film. Tik op de wagen.' : 'Kale lak, geen bescherming. Tik op de wagen.'); };
  document.querySelectorAll('#p3film button').forEach(b => b.addEventListener('click', () => { setFilm(b.dataset.f === '1'); clearChips(); clearTimeout(st.autoT); st.autoT = setTimeout(autoStones, 450); }));
  const heatBtn = document.getElementById('p3heat');
  heatBtn.addEventListener('click', () => { if (st.healing) return; if (st.healed) { resetScr(); return; } st.healing = performance.now(); caption('Warmte…', 'De zachte toplaag vloeit terug, de krasjes trekken dicht.'); });
  const resetScr = () => { st.healed = false; U.uScr.value = 1; U.uHealX.value = -9; heatBtn.textContent = 'Verwarm de motorkap'; caption('Krasjes in de film', 'Zo ziet een motorkap eruit na een paar maanden wasstraat.'); };
  document.querySelectorAll('#p3fin button').forEach(b => b.addEventListener('click', () => { st.matteT = +b.dataset.x; document.querySelectorAll('#p3fin button').forEach(x => x.classList.toggle('on', x === b));
    caption(st.matteT ? 'Matte film' : 'Glanzende film', st.matteT ? 'Satijnen look over de hele wagen, lak eronder blijft origineel.' : 'Onzichtbare bescherming, glans blijft zoals hij is.'); }));
  const setMode = m => { st.mode = m; stage.classList.toggle('stone', m === 'stone'); st.drag = 0; msg.classList.remove('on'); clearTimeout(st.autoT); st.run = (st.run || 0) + 1;
    document.querySelectorAll('.p3-modes button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    document.querySelectorAll('.p3-pane').forEach(p => p.classList.toggle('on', p.dataset.p === m));
    U.uScr.value = 0; U.uHeat.value = 0; st.healing = 0; clearChips(); st.matteT = m === 'finish' ? (st.matteT || 0) : 0;
    if (m === 'zones') { U.uShow.value = 1; setPack(st.k || 1, true); hint.textContent = 'Sleep om de wagen te draaien'; }
    if (m === 'stone') { U.uShow.value = .5; setFilm(true); hint.textContent = 'Tik op de wagen'; st.autoT = setTimeout(autoStones, 900); }
    if (m === 'heal') { U.uShow.value = .12; U.uK.value = 2; U.uEdge.value = -2; resetScr(); hint.textContent = 'Druk op verwarm'; }
    if (m === 'finish') { U.uShow.value = 0; U.uK.value = 4; U.uEdge.value = -2; document.querySelectorAll('#p3fin button').forEach(x => x.classList.toggle('on', +x.dataset.x === st.matteT));
      caption(st.matteT ? 'Matte film' : 'Glanzende film', 'Kies glanzend of mat in het menu.'); hint.textContent = 'Sleep om de wagen te draaien'; }
  };
  document.querySelectorAll('.p3-modes button').forEach(b => b.addEventListener('click', () => { st.user = true; setMode(b.dataset.m); }));

  /* ---------- stones ---------- */
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  const qOf = p => [(p.x - U.uC.value.x) / U.uS.value.x, (p.y - U.uC.value.y) / U.uS.value.y, Math.abs((p.z - U.uC.value.z) / U.uS.value.z)];
  function impact(point, isPaint) {
    const [u, v, w] = qOf(point), ok = !isPaint || (zoneJS(u, v, w, U.uK.value) > 0 && u > U.uEdge.value);
    const dir = camera.position.clone().sub(point).normalize(), mm = new THREE.Mesh(stoneGeo, stoneMat); scene.add(mm);
    st.stones.push({ m: mm, p: point.clone(), from: point.clone().add(dir.multiplyScalar(2.2)).add(new THREE.Vector3(.6, .5, 0)), t0: performance.now(), ok, isPaint, spin: Math.random() * 6 });
  }
  function land(s) {
    U.uHit.value.set(s.p.x, s.p.y, s.p.z, 0); U.uHitOk.value = s.ok ? 1 : 0; st.hitT = 0; st.shake = performance.now();
    if (s.isPaint && !s.ok) { U.uChips.value[st.chipN % 14].set(s.p.x, s.p.y, s.p.z, .02 + Math.random() * .016); st.chipN++; st.dmg++; document.getElementById('p3dmg').textContent = st.dmg; flash('Lakschade: schilfer tot op de primer', 'bad'); }
    else if (s.isPaint) flash('Film vangt de klap op · lak blijft heel', 'good');
  }
  function autoStones() {
    if (st.mode !== 'stone' || !st.ready) return; const run = st.run;
    const pts = [[.85, .15], [.6, -.35], [.4, .25], [.95, -.6]]; let i = 0;
    const one = () => { if (st.mode !== 'stone' || i >= pts.length || run !== st.run) return; const [u, w] = pts[i++];
      const x = U.uC.value.x + u * U.uS.value.x, z = U.uC.value.z + w * U.uS.value.z;
      ray.set(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObjects(paintMeshes, false)[0];
      if (h) impact(h.point, true); st.autoT = setTimeout(one, 800); };
    one();
  }
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, lx: e.clientX }; st.user = true; });
  canvas.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.lx; down.lx = e.clientX; st.dragV = dx * .005; st.drag += st.dragV; });
  addEventListener('pointerup', e => {
    if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
    if (moved > 6 || st.mode !== 'stone' || !st.ready || e.target !== canvas) return;
    const b = canvas.getBoundingClientRect(); v2.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
    ray.setFromCamera(v2, camera); const h = ray.intersectObjects(allMeshes, false)[0];
    if (h) impact(h.point, paintMeshes.includes(h.object));
  });

  /* ---------- loop ---------- */
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 40 : 30; camera.updateProjectionMatrix(); }
  resize(); addEventListener('resize', resize);
  new IntersectionObserver(([e]) => st.visible = e.isIntersecting).observe(canvas);
  const tgt = new THREE.Vector3(), tmp = new THREE.Vector3(); let last = performance.now(), tour = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!st.visible) return;
    const dt = clamp((now - last) / 1000, 0, .1); last = now; U.uTime.value = now / 1000;
    const tl = st.ready ? (now - st.tLoad) / 1000 : 0, ei = 1 - Math.pow(1 - clamp(tl / 1.8, 0, 1), 3);
    renderer.toneMappingExposure = st.ready ? 1.25 * ei : 0;
    // auto tour through packs until the visitor interacts
    if (st.ready && !st.user && st.mode === 'zones' && !st.apply && !reduce) { tour += dt; if (tour > 2.6) { tour = 0; setPack(st.k % 4 + 1, true); } }
    const M = MODES[st.mode], k = 1 - Math.exp(-dt * 2.4), port = camera.aspect < 1;
    st.ca = lerp(st.ca, M.a, k); st.cr = lerp(st.cr, M.r * (port ? .98 : 1), k); st.ch = lerp(st.ch, M.h, k); st.cty = lerp(st.cty, M.ty, k); st.ctx = lerp(st.ctx, port ? M.tx * .5 : M.tx, k);
    if (!down) { st.dragV *= .94; st.drag += st.dragV; if (st.mode !== 'zones' && st.mode !== 'finish') st.drag *= .985; }
    const auto = st.mode === 'zones' || st.mode === 'finish' ? (reduce ? 0 : now / 26000) : 0;
    let ang = st.ca + st.drag + auto + (reduce ? 0 : Math.sin(now / 9000) * .05);
    let shk = 0; if (st.shake) { const s = (now - st.shake) / 300; if (s < 1) shk = Math.sin(s * 40) * .012 * (1 - s); else st.shake = 0; }
    camera.position.set(st.ctx + Math.cos(ang) * st.cr, st.ch + shk, Math.sin(ang) * st.cr); tgt.set(st.ctx, st.cty, 0); camera.lookAt(tgt);
    if (st.apply) { const p = clamp((now - st.apply) / 2000, 0, 1); U.uEdge.value = lerp(1.15, -1.15, p); if (p >= 1) { st.apply = 0; U.uEdge.value = -2; if (st.mode === 'zones') caption(PACKS[st.k][0] + ' beschermd', 'De gouden delen zitten nu onder film.'); } }
    st.stones = st.stones.filter(s => { const p = (now - s.t0) / 260;
      if (p < 1) { s.m.position.lerpVectors(s.from, s.p, p * p); s.m.rotation.set(p * 9 + s.spin, p * 7, 0); return true; }
      if (!s.landed) { s.landed = true; land(s); } const q = (now - s.t0 - 260) / 700;
      if (s.ok) { tmp.copy(s.from).sub(s.p).normalize(); s.m.position.copy(s.p).addScaledVector(tmp, q * 1.4).add(new THREE.Vector3(0, -q * q * 1.2, 0)); }
      else s.m.position.y -= dt * 1.2 * (q > .1 ? 1 : 0);
      if (q > 1) { scene.remove(s.m); return false; } return true; });
    if (st.hitT < 1) { st.hitT = Math.min(1, st.hitT + dt * 1.3); U.uHit.value.w = st.hitT; }
    if (st.healing) { const p = clamp((now - st.healing) / 3200, 0, 1); U.uHeat.value = Math.sin(Math.PI * Math.min(1, p * 1.1)) * .95; U.uHealX.value = lerp(-.1, 1.05, sm(.05, .9, p)) ;
      if (p >= 1) { st.healing = 0; U.uHeat.value = 0; U.uScr.value = 0; st.healed = true; heatBtn.textContent = 'Opnieuw krassen'; caption('Krasjes verdwenen', 'De film is weer glad en glanzend.'); flash('Krasjes verdwenen', 'good'); } }
    U.uMatte.value = lerp(U.uMatte.value, st.matteT || 0, k * 1.5);
    // labels
    const showLab = st.mode === 'zones' && st.ready;
    const placed = [];
    labs.forEach(l => {
      const on = showLab && l.ks.includes(st.k) && !st.apply;
      if (!on) { l.d.classList.add('off'); return; }
      const [u, v, w] = l.p; const side = Math.sin(ang) < 0 ? -1 : 1;
      l.v.set(U.uC.value.x + u * U.uS.value.x, U.uC.value.y + v * U.uS.value.y, U.uC.value.z + w * U.uS.value.z * side).project(camera);
      const x = (l.v.x * .5 + .5) * canvas.clientWidth, y = (-l.v.y * .5 + .5) * canvas.clientHeight, lw = l.d.offsetWidth || 90;
      let vis = l.v.z < 1 && x > 4 && x + lw < canvas.clientWidth - 4 && y > 60 && y < canvas.clientHeight - 70 && !(u < -.95 && Math.cos(ang) > .3) && !(u > .95 && Math.cos(ang) < -.3);
      if (vis && placed.some(r => Math.abs(r[1] - y) < 26 && x < r[0] + r[2] + 6 && x + lw > r[0] - 6)) vis = false;
      if (vis) placed.push([x, y, lw]);
      l.d.style.transform = `translate(${x - 4}px,${y - 10}px)`; l.d.classList.toggle('off', !vis);
    });
    if (scene.environmentRotation) scene.environmentRotation.y = now / 22000;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

function studioEnv() {
  const sc = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: 0x2a2a2e, side: THREE.BackSide })); room.position.y = 5; sc.add(room);
  const strip = (w, d, col, k, x, y, z, rx = Math.PI / 2, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); sc.add(m); };
  strip(16, 1.2, 0xffffff, 7, 0, 9, -1.4); strip(16, 1.2, 0xffffff, 7, 0, 9, 1.4); strip(16, .45, 0xfff6ea, 4, 0, 8.5, 4.2); strip(16, .45, 0xfff6ea, 4, 0, 8.5, -4.2);
  strip(1.4, 5, 0xffffff, 3, -13, 3, 0, 0, Math.PI / 2); strip(1.4, 5, 0xffe2b4, 3, 13, 3, 0, 0, -Math.PI / 2); strip(9, 1.2, 0xffffff, 2, 0, 2.4, -14, 0, 0); strip(9, 1.2, 0xffe6c0, 1.6, 0, 2.4, 14, 0, Math.PI);
  return sc;
}
function radialTex(stops, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
