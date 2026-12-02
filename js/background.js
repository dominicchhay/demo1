/* ------------------------------------------------------------------
   background.js — scene switcher + pointer parallax.
   Classic script (not a module) so the background works even when
   index.html is opened straight from disk.
------------------------------------------------------------------- */

/* ---------- Colour theme ----------
   paper (default, light) or navy (original dark).
   The dark mode button (#theme-toggle) flips between them; ?theme=navy
   in the URL or window.stageTheme.set('navy') also work. Every page load
   starts on paper unless the URL says otherwise (not remembered).
   Fires a 'stage:theme' event so avatar.js can re-light the model. */
(() => {
  const root = document.documentElement;
  const themes = ['paper', 'navy'];
  const toggle = document.getElementById('theme-toggle');
  function setTheme(name) {
    if (!themes.includes(name)) return;
    root.dataset.theme = name;
    if (toggle) {
      const dark = name === 'navy';
      toggle.setAttribute('aria-pressed', String(dark));
      toggle.title = dark ? 'Light mode' : 'Dark mode';
    }
    // Settings → Appearance (Light / Dark) mirrors the same state.
    document.querySelectorAll('[data-theme-set]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.themeSet === name)));
    window.dispatchEvent(new CustomEvent('stage:theme', { detail: name }));
  }
  toggle?.addEventListener('click', () =>
    setTheme(root.dataset.theme === 'navy' ? 'paper' : 'navy'));
  document.querySelectorAll('[data-theme-set]').forEach(b =>
    b.addEventListener('click', () => setTheme(b.dataset.themeSet)));
  setTheme(new URLSearchParams(location.search).get('theme') || 'paper');
  window.stageTheme = { set: setTheme, get: () => root.dataset.theme, list: themes };
})();

/* ---------- Background switcher ----------
   Ways to choose a scene:
     - Menu → Settings → Background (.swatch[data-bg] buttons)
     - the B key (cycles)
     - ?bg=mist | fog | contour in the URL
     - window.stageBg.set('fog') from other code
   The last choice is remembered per visitor (localStorage).        */
(() => {
  const stage = document.getElementById('stage');
  const swatches = [...document.querySelectorAll('.swatch')];
  const scenes = swatches.map(s => s.dataset.bg);

  function setBg(name) {
    if (!scenes.includes(name)) return;
    stage.dataset.bg = name;
    swatches.forEach(s => s.setAttribute('aria-pressed', String(s.dataset.bg === name)));
    try { localStorage.setItem('stage-bg', name); } catch (e) { /* storage blocked */ }
    window.dispatchEvent(new CustomEvent('stage:bg', { detail: name }));
  }

  const fromUrl = new URLSearchParams(location.search).get('bg');
  let saved = null;
  try { saved = localStorage.getItem('stage-bg'); } catch (e) { /* storage blocked */ }
  setBg(fromUrl || saved || 'mist');

  swatches.forEach(s => s.addEventListener('click', () => setBg(s.dataset.bg)));

  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'b' || e.target.closest('input, textarea')) return;
    const i = scenes.indexOf(stage.dataset.bg);
    setBg(scenes[(i + 1) % scenes.length]);
  });

  window.stageBg = { set: setBg, get: () => stage.dataset.bg, list: scenes };
})();

/* ---------- Gentle pointer parallax ----------
   Writes --px / --py (-1..1, smoothed) on the stage. Layers with
   .depth + .d-back / .d-mid / .d-front shift by different amounts.
   Also exposes window.stagePointer for avatar.js (face turning).  */
(() => {
  const stage = document.getElementById('stage');
  const pointer = { x: 0, y: 0, smoothX: 0, smoothY: 0 };
  window.stagePointer = pointer;

  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const tick = () => {
    pointer.smoothX += (pointer.x - pointer.smoothX) * 0.04;
    pointer.smoothY += (pointer.y - pointer.smoothY) * 0.04;
    stage.style.setProperty('--px', pointer.smoothX.toFixed(4));
    stage.style.setProperty('--py', pointer.smoothY.toFixed(4));
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
