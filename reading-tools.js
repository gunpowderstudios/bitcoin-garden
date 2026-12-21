// Reading tools for the guide pages: bigger text and "read this page aloud" (the browser's own voice; nothing is sent anywhere).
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
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let speaking = false;
  const stop = () => { speaking = false; if (synth) synth.cancel(); say.textContent = '🔊 Read this page to me'; };
  say.addEventListener('click', () => {
    if (!synth) return;
    if (speaking) { stop(); return; }
    const nodes = [...main.querySelectorAll('h1,h2,h3,p,li,summary')].filter(n => !n.closest('.rt-bar,nav,.skip') && n.textContent.trim());
    const seen = new Set(), lines = [];
    for (const n of nodes) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (!seen.has(t)) { seen.add(t); lines.push(t); } }
    speaking = true; say.textContent = '⏹ Stop reading';
    synth.cancel();
    lines.forEach((t, i) => {
      const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = 0.92;
      if (i === lines.length - 1) u.onend = stop;
      u.onerror = () => { if (speaking) stop(); };
      synth.speak(u);
    });
  });
  bar.append(smaller, bigger);
  if (synth) bar.append(say);
  const nav = main.querySelector('nav');
  (nav ? nav : main.firstElementChild).insertAdjacentElement('afterend', bar);
  addEventListener('pagehide', () => { if (synth) synth.cancel(); });
  apply();
}
