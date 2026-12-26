// Reading tools for the guide pages: bigger text and "read this page aloud" (the Alba voice from the Chapter & Verse reader, which runs on the reader's own device, or the browser's own voice if that can't start; nothing is sent anywhere).
const KEY = 'bitcoin-garden-textsize';
const STEPS = [1, 1.2, 1.4];
const main = document.querySelector('main');
if (main) {
  let step = 0;
  try { const saved = Number(localStorage.getItem(KEY)); if (saved >= 0 && saved < STEPS.length) step = saved; } catch {}
  const bar = document.createElement('div');
  bar.className = 'rt-bar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Reading tools');
  const mk = (text, label) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', label); return b; };
  const smaller = mk('A−', 'Make the text smaller'), bigger = mk('A+', 'Make the text bigger'), say = mk('🔊 Read this page to me', 'Read this page aloud');
  const apply = () => {
    main.style.fontSize = STEPS[step] === 1 ? '' : STEPS[step] + 'em';
    smaller.disabled = step === 0; bigger.disabled = step === STEPS.length - 1;
    try { localStorage.setItem(KEY, String(step)); } catch {}
  };
  smaller.addEventListener('click', () => { step = Math.max(0, step - 1); apply(); });
  bigger.addEventListener('click', () => { step = Math.min(STEPS.length - 1, step + 1); apply(); });
  // The voice: Piper "Alba" (British), the first voice in the Chapter & Verse reader. It downloads once (about 60 MB), is saved by the browser,
  // and runs on this device. If it cannot start, the browser's own voice is used instead.
  const VOICE = 'piper:en_GB-alba-medium', IDLE = '🔊 Read this page to me';
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  const canAI = typeof Worker !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  let run = 0, worker = null, ready = false, ctx = null, source = null, nextId = 1;
  const waiting = new Map();
  const note = document.createElement('p');
  note.className = 'rt-note'; note.hidden = true; note.setAttribute('role', 'status');
  const say_ = (t) => { note.hidden = !t; note.textContent = t || ''; };
  const pageLines = () => {
    const nodes = [...main.querySelectorAll('h1,h2,h3,p,li,summary')].filter((n) => !n.closest('.rt-bar,nav,.skip,footer,[hidden]') && n.textContent.trim());
    const seen = new Set(), lines = [];
    for (const n of nodes) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (!seen.has(t)) { seen.add(t); lines.push(t); } }
    // keep each piece short enough for the voice (about two sentences at a time)
    const out = [];
    for (const t of lines) {
      let cur = '';
      for (const sent of t.match(/[^.!?]+[.!?]*\s*/g) || [t]) {
        if ((cur + sent).length > 260 && cur) { out.push(cur.trim()); cur = ''; }
        cur += sent;
      }
      if (cur.trim()) out.push(cur.trim());
    }
    return out;
  };
  const finish = () => {
    run++; if (source) { try { source.stop(); } catch {} source = null; }
    if (synth) synth.cancel();
    for (const w of waiting.values()) w(null); waiting.clear();
    say.textContent = IDLE; say_('');
  };
  const startWorker = () => {
    worker = new Worker('./reading-voice-worker.js?v=1.14.32');
    worker.onmessage = (ev) => {
      const m = ev.data;
      if (m.type === 'stage') say_(m.stage === 'library' ? 'Fetching the voice engine…' : m.stage === 'model' ? 'Downloading the voice, one time only…' : 'Preparing the voice…');
      else if (m.type === 'progress') say_('Downloading the voice, one time only: ' + (m.total ? Math.round(m.loaded / m.total * 100) : 0) + '%');
      else if (m.type === 'ready') { ready = true; say_(''); }
      else if (m.type === 'audio') { const w = waiting.get(m.id); waiting.delete(m.id); if (w) w(m); }
      else if (m.type === 'error') { const w = waiting.get(m.id); waiting.delete(m.id); if (w) w(null); }
      else if (m.type === 'piper-init-error') { worker.terminate(); worker = null; ready = false; for (const w of waiting.values()) w(null); waiting.clear(); }
    };
    worker.onerror = () => { try { worker.terminate(); } catch {} worker = null; ready = false; for (const w of waiting.values()) w(null); waiting.clear(); };
    worker.postMessage({ type: 'init', voice: VOICE });
  };
  const generate = (text) => new Promise((resolve) => {
    if (!worker) return resolve(null);
    const id = nextId++; waiting.set(id, resolve);
    worker.postMessage({ type: 'generate', id, text, voice: VOICE, speed: 0.95 });
  });
  const playBuffer = (m, my) => new Promise((resolve) => {
    if (my !== run) return resolve();
    const buf = ctx.createBuffer(1, m.samples.length, m.rate);
    buf.getChannelData(0).set(m.samples);
    source = ctx.createBufferSource(); source.buffer = buf; source.connect(ctx.destination);
    source.onended = () => resolve(); source.start();
  });
  const readWithBrowserVoice = (lines, my) => {
    if (!synth) { finish(); return; }
    say_('');
    synth.cancel();
    lines.forEach((t, i) => {
      const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = 0.92;
      if (i === lines.length - 1) u.onend = () => { if (my === run) finish(); };
      u.onerror = () => { if (my === run) finish(); };
      synth.speak(u);
    });
  };
  const readAloud = async (lines, my) => {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (!worker) startWorker();
    if (!ready) say_('Getting the voice ready. The first time takes a minute or two; after that it starts quickly.');
    const AHEAD = 2, queue = [];
    const fill = (i) => { while (queue.length < AHEAD && i + queue.length < lines.length) queue.push(generate(lines[i + queue.length])); };
    for (let i = 0; i < lines.length; i++) {
      if (my !== run) return;
      fill(i);
      const m = await queue.shift();
      if (my !== run) return;
      if (!m) { readWithBrowserVoice(lines.slice(i), my); return; } // the AI voice could not start: carry on in the browser's voice
      if (i === 0) say_('');
      await playBuffer(m, my);
    }
    if (my === run) finish();
  };
  say.addEventListener('click', () => {
    if (say.textContent !== IDLE) { finish(); return; }
    const lines = pageLines();
    if (!lines.length) return;
    const my = ++run;
    say.textContent = '⏹ Stop reading';
    if (canAI) readAloud(lines, my); else readWithBrowserVoice(lines, my);
  });
  bar.append(smaller, bigger);
  if (synth || canAI) bar.append(say);
  const nav = main.querySelector('nav');
  (nav ? nav : main.firstElementChild).insertAdjacentElement('afterend', bar);
  bar.insertAdjacentElement('afterend', note);
  addEventListener('pagehide', () => { run++; if (synth) synth.cancel(); if (worker) worker.terminate(); });
  apply();
}
