/* ------------------------------------------------------------------
   sprite-avatar.js — shows the 2D character (avatar/states/*.png) in
   #avatar-slot until the Rive version exists. Blinks on its own;
   js/chat.js drives listening / thinking / talking.

   Every frame is its own <img>, stacked in one box and decoded up
   front; changing frame only flips which one is visible. (Swapping a
   single <img>'s src made the browser decode a 1 MB PNG mid-animation,
   so the character blanked out for a frame or two — the "glitch".)

   Use window.stageAvatar.set('thinking') etc. from other code.
   States: idle listening thinking talking happy error
------------------------------------------------------------------- */
(() => {
  const slot = document.getElementById('avatar-slot');
  const SIZE = 1024;
  const FRAMES = ['idle', 'blink', 'listening', 'thinking',
                  'talk_small', 'talk_wide', 'talk_o', 'happy', 'error'];

  const box = document.createElement('div');
  box.className = 'avatar-sprite';
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', 'Character');

  const layers = {};
  for (const f of FRAMES) {
    const img = new Image();
    img.src = `avatar/states/avatar_${f}_${SIZE}.png`;
    img.alt = '';
    img.draggable = false;
    img.dataset.frame = f;
    box.appendChild(img);
    layers[f] = img;
  }

  let current = null;
  function show(frame) {
    if (frame === current) return;
    layers[current]?.classList.remove('on');
    layers[frame].classList.add('on');
    current = frame;
  }

  let state = 'idle';
  let talkTimer = null;
  let blinkTimer = null;

  function set(next) {
    state = next;
    clearInterval(talkTimer);
    clearTimeout(blinkTimer);
    if (next === 'talking') return startTalking();
    show(next);
    if (next === 'idle' || next === 'listening') scheduleBlink();
  }

  function startTalking() {
    const mouths = ['talk_small', 'talk_wide', 'idle', 'talk_o', 'talk_wide', 'talk_small'];
    let i = 0;
    show(mouths[0]);
    talkTimer = setInterval(() => {
      i = (i + 1 + (Math.random() < 0.3 ? 1 : 0)) % mouths.length;
      show(mouths[i]);
    }, 110);
  }

  function scheduleBlink() {
    blinkTimer = setTimeout(() => {
      const back = state;
      show('blink');
      setTimeout(() => {
        if (state === back) { show(back); scheduleBlink(); }
      }, 130);
    }, 2000 + Math.random() * 4000);
  }

  /* ---------- Loading state ----------
     While frames decode (or a future character swap loads), show the
     spinner + "Loading …" caption and dim the mic/chat (.ui.is-loading).
     Fires 'stage:avatar-ready' when the character is on screen.        */
  const ui = document.querySelector('.ui');
  const loading = slot.querySelector('.avatar-loading');
  function setLoading(on, label = 'Loading Organiser…') {
    if (loading) {
      loading.hidden = !on;
      const cap = loading.querySelector('.loading-caption');
      if (cap) cap.textContent = label;
    }
    box.style.opacity = on ? '0.15' : '';
    ui?.classList.toggle('is-loading', on);
  }

  // Show the character only once every frame is decoded, so the very
  // first blink or mouth change can't flash either.
  setLoading(true);
  Promise.all(Object.values(layers).map((img) => img.decode().catch(() => {})))
    .then(() => {
      slot.appendChild(box);
      set('idle');
      setLoading(false);
      window.stageAvatar.ready = true;   // for scripts that load after this point
      window.dispatchEvent(new CustomEvent('stage:avatar-ready'));
    });

  window.stageAvatar = { set, get: () => state, setLoading };
})();
