/* ------------------------------------------------------------------
   menu.js — the menu button's dropdown. One panel, three views:
     main        Characters · Settings
     characters  character picker (replaces the old prev/next arrows)
     settings    background scene + Light/Dark (replaces the old swatches)
   Scene buttons (.swatch[data-bg]) are handled by background.js and the
   Light/Dark buttons ([data-theme-set]) by the theme code there too.

   Closes on Escape (or goes back a level), outside click, and after the
   panel loses focus. On phones (≤600px) the sub-views are a bottom sheet
   with a scrim — CSS does the layout, this sets .sheet-open on .ui.
------------------------------------------------------------------- */
(() => {
  const ui = document.querySelector('.ui');
  const btn = document.getElementById('menu-btn');
  const panel = document.getElementById('menu-panel');
  if (!btn || !panel) return;
  const views = [...panel.querySelectorAll('.panel-view')];
  const phone = window.matchMedia('(max-width: 600px)');

  function show(view) {
    panel.dataset.view = view;
    views.forEach(v => { v.hidden = v.dataset.view !== view; });
    ui.classList.toggle('sheet-open', !panel.hidden && view !== 'main' && phone.matches);
    const target = panel.querySelector(`.panel-view[data-view="${view}"]`)
      .querySelector(view === 'main' ? '.menu-item' : '.panel-back');
    target?.focus();
  }

  function open(view = 'main') {
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    show(view);
  }

  function close({ focusButton = true } = {}) {
    if (panel.hidden) return;
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    ui.classList.remove('sheet-open');
    if (focusButton) btn.focus();
  }

  btn.addEventListener('click', () => (panel.hidden ? open() : close()));

  panel.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    if (go) show(go.dataset.go);
  });

  // Picking a character confirms it and closes the menu.
  panel.querySelectorAll('.char-tile').forEach(tile => tile.addEventListener('click', () => {
    panel.querySelectorAll('.char-tile').forEach(t => t.setAttribute('aria-pressed', String(t === tile)));
    close();
  }));

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || panel.hidden) return;
    if (panel.dataset.view !== 'main') show('main'); else close();
  });

  // Outside click (including the phone scrim) closes it.
  document.addEventListener('pointerdown', (e) => {
    if (panel.hidden || panel.contains(e.target) || btn.contains(e.target)) return;
    close({ focusButton: false });
  });

  // Rotating / resizing across the phone breakpoint re-applies the sheet.
  phone.addEventListener('change', () => { if (!panel.hidden) show(panel.dataset.view); });

  window.stageMenu = { open, close, show };
})();
