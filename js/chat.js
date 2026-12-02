/* ------------------------------------------------------------------
   chat.js — talking to the avatar.

   Two ways in, one conversation:
     • Mic button (centre): tap to talk, tap again to stop. Uses the
       browser's built-in speech recognition (Chrome, Edge, Safari).
       Note: in Chrome this sends the audio to Google to transcribe.
     • Chat button (left): opens a small panel to type messages; voice
       messages appear there too.

   The avatar reacts through window.stageAvatar: listening → thinking →
   talking → idle.

   REPLIES ARE A PLACEHOLDER until an AI is connected. Plug one in with
     window.stageChat.setResponder(async (text, history) => 'reply text')
   (history = [{ role: 'user'|'avatar', text }]).
------------------------------------------------------------------- */
(() => {
  const chatBtn = document.getElementById('chat-btn');
  const panel = document.getElementById('chat-panel');
  const log = document.getElementById('chat-log');
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');
  const send = form.querySelector('.chat-send');
  const micBtn = document.getElementById('mic-btn');
  const caption = document.getElementById('voice-caption');
  const avatar = (state) => window.stageAvatar?.set(state);

  const history = [];
  let responder = async () =>
    "I can't think for myself yet — once I'm connected to an AI I'll answer properly. But I heard you!";

  /* ---------- Chat panel ---------- */
  function openChat() {
    window.stageMenu?.close({ focusButton: false });
    panel.hidden = false;
    chatBtn.setAttribute('aria-expanded', 'true');
    chatBtn.classList.remove('has-unread');
    chatBtn.setAttribute('aria-label', 'Close chat');
    log.scrollTop = log.scrollHeight;
    if (!caption.hidden) placeCaption();
    input.focus();
  }
  function closeChat({ focusButton = true } = {}) {
    if (panel.hidden) return;
    panel.hidden = true;
    chatBtn.setAttribute('aria-expanded', 'false');
    chatBtn.setAttribute('aria-label', 'Chat');
    if (!caption.hidden) placeCaption();
    if (focusButton) chatBtn.focus();
  }
  chatBtn.addEventListener('click', () => (panel.hidden ? openChat() : closeChat()));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) closeChat(); });
  document.addEventListener('pointerdown', (e) => {
    if (panel.hidden || panel.contains(e.target) || chatBtn.contains(e.target) || micBtn.contains(e.target)) return;
    closeChat({ focusButton: false });
  });
  // Opening the menu closes the chat (only one panel at a time).
  document.getElementById('menu-btn')?.addEventListener('click', () => closeChat({ focusButton: false }));

  /* ---------- Messages ---------- */
  function addMessage(role, text) {
    log.querySelector('.chat-empty')?.remove();
    const li = document.createElement('li');
    li.className = `msg msg-${role}`;
    li.textContent = text;
    log.appendChild(li);
    log.scrollTop = log.scrollHeight;
    if (role !== 'typing') history.push({ role, text });
    if (panel.hidden && role === 'avatar') chatBtn.classList.add('has-unread');
    return li;
  }

  let busy = false;
  async function sendMessage(text) {
    text = text.trim();
    if (!text || busy) return;
    busy = true;
    addMessage('user', text);
    avatar('thinking');
    const typing = addMessage('typing', '•••');
    typing.classList.add('msg-avatar');
    let reply;
    try {
      [reply] = await Promise.all([responder(text, history.slice()), wait(700)]);
    } catch (err) {
      reply = null;
    }
    typing.remove();
    if (!reply) {
      addMessage('avatar', "Sorry — something went wrong. Try again?");
      avatar('error');
      setTimeout(() => avatar('idle'), 1800);
    } else {
      addMessage('avatar', reply);
      // Talk for roughly as long as the reply would take to say (a stand-in
      // until real voice audio drives the mouth).
      avatar('talking');
      await wait(Math.min(6000, 600 + reply.length * 45));
      avatar('idle');
    }
    busy = false;
    updateSend();
  }
  const wait = (ms) => new Promise(r => setTimeout(r, ms));

  const updateSend = () => { send.disabled = busy || !input.value.trim(); };
  input.addEventListener('input', updateSend);
  updateSend();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value;
    input.value = '';
    updateSend();
    sendMessage(text);
  });

  /* ---------- Voice ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micWrap = micBtn.closest('.mic-wrap');
  const phone = window.matchMedia('(max-width: 600px)');
  let rec = null, listening = false, heard = '', errorPose = false;
  let captionTimer = null;

  // On phones the chat floats right above the mic, so lift the caption
  // above the chat instead of letting the two overlap.
  function placeCaption() {
    if (phone.matches && !panel.hidden) {
      const lift = micWrap.getBoundingClientRect().bottom - panel.getBoundingClientRect().top + 12;
      caption.style.bottom = `${Math.round(lift)}px`;
    } else caption.style.bottom = '';
  }
  function showCaption(text, ms) {
    clearTimeout(captionTimer);
    caption.textContent = text;
    caption.hidden = false;
    placeCaption();
    if (ms) captionTimer = setTimeout(() => { caption.hidden = true; }, ms);
  }
  function setListening(on) {
    listening = on;
    micBtn.setAttribute('aria-pressed', String(on));
    micBtn.setAttribute('aria-label', on ? 'Stop listening' : 'Talk');
  }

  if (SR) {
    rec = new SR();
    rec.lang = navigator.language || 'en-US';
    rec.interimResults = true;
    rec.continuous = false;
    rec.onstart = () => { heard = ''; errorPose = false; setListening(true); avatar('listening'); showCaption('Listening…'); };
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) heard += r[0].transcript; else interim += r[0].transcript;
      }
      showCaption((heard + interim).trim() || 'Listening…');
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        // Mic blocked: worried face + how to fix it.
        try { localStorage.removeItem('stage-mic-ok'); } catch (err) {}
        showCaption('Microphone blocked — check browser settings', 4000);
        errorPose = true; avatar('error');
        setTimeout(() => { errorPose = false; avatar('idle'); }, 2600);
      } else {
        showCaption(e.error === 'no-speech' ? "Didn't catch that — try again" : 'Voice input stopped', 3000);
      }
    };
    rec.onend = () => {
      setListening(false);
      const text = heard.trim();
      if (text) { caption.hidden = true; sendMessage(text); }
      else {
        if (!caption.hidden && caption.textContent === 'Listening…') caption.hidden = true;
        if (!errorPose) avatar('idle');
      }
    };
  }

  /* ---------- Mic permission explainer ----------
     The first time the mic is tapped (and the browser hasn't already
     granted it), explain what happens before the browser's own prompt.
     "Allow mic" starts listening (still inside the click, so the browser
     accepts it); "Not now" opens the chat instead.                       */
  const perm = document.getElementById('perm-card');
  let micGranted = false;
  try { micGranted = localStorage.getItem('stage-mic-ok') === '1'; } catch (e) {}
  navigator.permissions?.query({ name: 'microphone' })
    .then(s => { if (s.state === 'granted') micGranted = true; s.onchange = () => { micGranted = s.state === 'granted'; }; })
    .catch(() => {});

  function startListening() { try { rec.start(); } catch (e) { /* already starting */ } }
  function showPerm() { perm.hidden = false; document.getElementById('perm-allow').focus(); }
  function hidePerm({ focusMic = false } = {}) { if (perm.hidden) return; perm.hidden = true; if (focusMic) micBtn.focus(); }
  document.getElementById('perm-allow').addEventListener('click', () => {
    hidePerm();
    try { localStorage.setItem('stage-mic-ok', '1'); } catch (e) {}
    micGranted = true;
    startListening();
  });
  document.getElementById('perm-later').addEventListener('click', () => { hidePerm(); openChat(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hidePerm({ focusMic: true }); });
  document.addEventListener('pointerdown', (e) => { if (!perm.hidden && !perm.contains(e.target) && !micBtn.contains(e.target)) hidePerm(); });

  micBtn.addEventListener('click', () => {
    dismissGreeting();
    if (!rec) {
      openChat();
      showCaption("Voice isn't supported here — type instead", 4000);
      return;
    }
    if (listening) { rec.stop(); return; }
    if (!perm.hidden) { hidePerm(); return; }
    if (micGranted) startListening(); else showPerm();
  });

  /* ---------- First visit ----------
     Once per browser (or with ?greet in the URL): a "Tap to talk" hint
     sits above the mic until the first tap/key or ~9 s.

     SPEECH_BUBBLES is OFF for now. The old greeting sat on top of the
     character and looked out of place. Planned instead: a thought cloud
     that pops up near the head (not over it), playfully saying random
     thoughts after first use, with a properly placed hello on first use.
     The bubble code below is kept for that — flip the flag to try it.  */
  const SPEECH_BUBBLES = false;
  let greetingActive = false, greeting = null, greetTimer = null;
  function dismissGreeting() {
    if (!greetingActive) return;
    greetingActive = false; clearTimeout(greetTimer);
    if (greeting) { const g = greeting; greeting = null; g.classList.add('is-hidden'); setTimeout(() => g.remove(), 450); }
    if (caption.textContent === 'Tap to talk') caption.hidden = true;
  }
  function greet() {
    greetingActive = true;
    if (SPEECH_BUBBLES) {
      const slot = document.getElementById('avatar-slot');
      greeting = document.createElement('div');
      greeting.className = 'greeting is-hidden';
      greeting.setAttribute('role', 'status');
      for (const t of ["Hi, I'm Organiser!", 'Tap the mic to talk, or type to me.']) {
        const b = document.createElement('p'); b.className = 'msg msg-avatar'; b.textContent = t; greeting.appendChild(b);
      }
      slot.appendChild(greeting);
      requestAnimationFrame(() => greeting?.classList.remove('is-hidden'));
      avatar('talking');
      setTimeout(() => { if (window.stageAvatar?.get() === 'talking' && !busy) avatar('idle'); }, 2200);
    }
    showCaption('Tap to talk');
    greetTimer = setTimeout(dismissGreeting, 9000);
    ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, dismissGreeting, { once: true }));
  }
  function onAvatarReady() {
    let seen = false;
    try { seen = localStorage.getItem('stage-greeted') === '1'; localStorage.setItem('stage-greeted', '1'); } catch (e) {}
    if (!seen || new URLSearchParams(location.search).has('greet')) setTimeout(greet, 400);
  }
  if (window.stageAvatar?.ready) onAvatarReady();
  else window.addEventListener('stage:avatar-ready', onAvatarReady, { once: true });

  window.stageChat = {
    open: openChat,
    close: closeChat,
    send: sendMessage,
    setResponder(fn) { responder = fn; },
    history: () => history.slice(),
  };
})();
