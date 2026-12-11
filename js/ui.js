// ============ DARK NIGHT — DOM UI layer ============
import { TOKEN_ORDER, TOKEN_GLYPH, TOKEN_NAME, state, tokensHeld } from './state.js';

const $ = id => document.getElementById(id);

let toastTimer = null;
let endTyping = false;

export function el(id) { return $(id); }

export function initUI(cb) {
  $('btn-begin').addEventListener('click', cb.onBegin);
  $('btn-continue').addEventListener('click', cb.onContinue);
  $('btn-resume').addEventListener('click', cb.onResume);
  $('btn-reset').addEventListener('click', cb.onReset);
  $('btn-title').addEventListener('click', cb.onTitle);
  $('btn-again').addEventListener('click', cb.onAgain);
  $('rng-volume').addEventListener('input', e => cb.onVolume(e.target.value / 100));
  $('rng-sens').addEventListener('input', e => cb.onSens(e.target.value / 100));
}

export function showScreen(name) {
  for (const s of ['title-screen', 'pause-screen', 'end-screen']) {
    $(s).classList.toggle('hidden', s !== name);
  }
  // name === null means in-game
  $('hud').classList.toggle('hidden', name !== null);
}

export function showToast(text, dur = 5200) {
  const t = $('toast');
  t.textContent = text;
  t.classList.remove('hidden', 'fadeout');
  // restart animation
  t.style.animation = 'none';
  void t.offsetWidth;
  t.style.animation = '';
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.add('fadeout');
    setTimeout(() => t.classList.add('hidden'), 1250);
  }, dur * 1000);
}

export function setObjective(text) {
  $('objective-text').textContent = text;
}

export function buildInventory() {
  const inv = $('inventory');
  inv.innerHTML = '';
  for (const kind of TOKEN_ORDER) {
    const slot = document.createElement('div');
    slot.className = 'inv-slot' + (state.tokens[kind] ? ' got' : '');
    slot.id = `inv-${kind}`;
    slot.innerHTML = `${state.tokens[kind] ? TOKEN_GLYPH[kind] : '·'}<small>${TOKEN_NAME[kind].toUpperCase()}</small>`;
    inv.appendChild(slot);
  }
}

export function addToken(kind) {
  const slot = $(`inv-${kind}`);
  if (slot) {
    slot.classList.add('got');
    slot.innerHTML = `${TOKEN_GLYPH[kind]}<small>${TOKEN_NAME[kind].toUpperCase()}</small>`;
  }
}

export function setLore(n, total) {
  const lc = $('lore-count');
  if (n > 0) {
    lc.classList.remove('hidden');
    lc.textContent = `MEMORIES ${n}/${total}`;
  }
}

export function setHint(visible) {
  $('hint-bar').classList.toggle('hidden', !visible);
}

export function setDebug(text) {
  const d = $('debug');
  if (!text) { d.classList.add('hidden'); return; }
  d.classList.remove('hidden');
  d.textContent = text;
}

export function setCrosshairHot(hot) {
  $('crosshair').classList.toggle('hot', hot);
}

export function setInteractLabel(name) {
  const l = $('interact-label');
  if (!name) { l.classList.add('hidden'); return; }
  l.classList.remove('hidden');
  l.innerHTML = `<b>◈</b> ${name} <span style="opacity:.55;font-size:12px">— click</span>`;
}

// ---------- fade transitions ----------
export function fade(on, { white = false, dur = 1200 } = {}) {
  const f = $('fade');
  f.classList.toggle('white', white);
  f.style.transitionDuration = `${dur}ms`;
  f.classList.toggle('on', on);
}

// ---------- ending ----------
const END_LINES = [
  'You step through the doorway into the snow.',
  'The lantern burns low. The storm is thinning to a whisper.',
  'Behind you the house stands dark and patient —',
  'windows bright with nothing, a clock striking nine to an empty room.',
  'You do not look back. You know what you would find there:',
  'every light out, every door open, and the table still set.',
];

export async function showEnding(loreAll) {
  const box = $('end-text');
  box.innerHTML = '';
  endTyping = true;
  for (const line of END_LINES) {
    const p = document.createElement('div');
    box.appendChild(p);
    for (let i = 0; i <= line.length; i++) {
      p.textContent = line.slice(0, i);
      await sleep(26);
      if (!endTyping) return;
    }
    await sleep(520);
  }
  if (loreAll) {
    await sleep(700);
    const extra = document.createElement('div');
    extra.style.color = 'rgba(159,184,204,0.85)';
    extra.textContent = 'The memories you gathered stay with you. That is all it ever wanted.';
    box.appendChild(extra);
    await sleep(1400);
  }
  const fin = document.createElement('span');
  fin.className = 'final';
  fin.textContent = 'MERRY CHRISTMAS — DARK NIGHT';
  box.appendChild(fin);
  $('btn-again').classList.remove('hidden');
  endTyping = false;
}

export function cancelEnding() { endTyping = false; }

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }