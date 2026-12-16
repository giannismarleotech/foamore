const viewer = document.getElementById('p3');
const modes = viewer.querySelectorAll('[data-m]');
const panels = viewer.querySelectorAll('.p3-pane');
const descriptions = {
  1: 'Voorbumper, koplampen, spiegelkappen en het voorste deel van de motorkap en voorschermen.',
  2: 'De volledige voorzijde, inclusief motorkap en voorschermen.',
  3: 'Full front, de dorpels en de zones achter de wielen.',
  4: 'Alle gelakte delen van de wagen krijgen beschermfolie.'
};
let ready = false;
let selectedMode = 'zones';
let pendingChoice;
let timeout;

function selectMode(mode) {
  modes.forEach(button => {
    const active = button.dataset.m === mode;
    button.classList.toggle('on', active);
    button.setAttribute('aria-selected', String(active));
  });
  panels.forEach(panel => panel.classList.toggle('on', panel.dataset.p === mode));
}
selectMode(selectedMode);

function explain(button) {
  const title = viewer.querySelector('#p3capT');
  const detail = viewer.querySelector('#p3capD');
  viewer.querySelector('#p3cap').classList.remove('off');
  title.textContent = 'Fotoweergave';
  detail.textContent = 'De interactieve 3D-weergave is hier niet beschikbaar.';
  if (!button) return;
  if (button.dataset.k) detail.textContent = descriptions[button.dataset.k];
  if (button.dataset.f) detail.textContent = button.dataset.f === '1' ? 'De folie vangt lichte steenslag op.' : 'Steenslag kan de onbeschermde lak beschadigen.';
  if (button.dataset.x) detail.textContent = button.dataset.x === '1' ? 'Matte folie geeft een satijnen uitstraling.' : 'Glanzende folie behoudt de glans van de lak.';
  if (button.id === 'p3heat') detail.textContent = 'Warmte kan oppervlakkige krasjes in zelfherstellende folie laten verdwijnen.';
}

// Accept input even before WebGL and the car have finished loading.
viewer.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.m) {
    selectedMode = button.dataset.m;
    pendingChoice = null;
    selectMode(selectedMode);
  }
  if (ready) return;
  event.stopPropagation();
  if (!button.dataset.m) {
    pendingChoice = button;
    button.closest('.p3-tabs')?.querySelectorAll('button').forEach(item => item.classList.toggle('on', item === button));
    if (button.dataset.k) viewer.querySelector('#p3pd').textContent = descriptions[button.dataset.k];
  }
  if (viewer.classList.contains('p3-static')) explain(pendingChoice);
}, true);

function fallback() {
  clearTimeout(timeout);
  viewer.classList.add('p3-static');
  explain(pendingChoice);
}
viewer.addEventListener('viewer-failed', fallback);
viewer.addEventListener('viewer-ready', () => {
  clearTimeout(timeout);
  ready = true;
  viewer.classList.remove('p3-static');
  const choice = pendingChoice;
  if (selectedMode !== 'zones') viewer.querySelector('[data-m="' + selectedMode + '"]').click();
  choice?.click();
});
const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  timeout = setTimeout(fallback, 20000);
  import('./cayenne-3d.js?v=35').catch(fallback);
}, {rootMargin:'650px 0px'});
observer.observe(viewer);
