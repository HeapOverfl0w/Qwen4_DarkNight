// ============ DARK NIGHT — procedural canvas textures ============
import * as THREE from 'three';

const cache = new Map();

function makeTex(key, w, h, draw, { repeat = [1, 1], srgb = true, aniso = 4 } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  cache.set(key, t);
  return t;
}

function noiseDots(ctx, w, h, n, alpha, color = '0,0,0') {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(${color},${Math.random() * alpha})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

function streaks(ctx, w, h, n, colors, y0 = 0, y1 = null) {
  for (let i = 0; i < n; i++) {
    const y = y0 + Math.random() * ((y1 ?? h) - y0);
    ctx.strokeStyle = colors[(Math.random() * colors.length) | 0];
    ctx.globalAlpha = 0.05 + Math.random() * 0.12;
    ctx.lineWidth = 0.5 + Math.random() * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    let x = 0, yy = y;
    while (x < w) {
      x += 20 + Math.random() * 50;
      yy = y + (Math.random() - 0.5) * 4;
      ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// ---------- wood planks (floor) ----------
export function plankTexture(base = '#6a5138', dark = '#4a3826', planks = 6) {
  return makeTex(`plank-${base}`, 512, 512, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      // per-plank tint
      ctx.fillStyle = `rgba(${Math.random() * 30 | 0},${Math.random() * 18 | 0},0,0.18)`;
      ctx.fillRect(0, y, w, ph);
      streaks(ctx, w, ph, 26, [dark, '#4a3826', '#1c130c'], y, y + ph);
      // plank seam
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, y + ph - 1.5, w, 1.5);
      // butt joints
      const joints = 1 + (Math.random() * 2 | 0);
      for (let j = 0; j < joints; j++) {
        const jx = Math.random() * w;
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(jx, y, 1.5, ph);
      }
      // occasional nail/knot
      if (Math.random() < 0.5) {
        const kx = Math.random() * w, ky = y + ph * (0.3 + Math.random() * 0.4);
        const g = ctx.createRadialGradient(kx, ky, 0, kx, ky, 6);
        g.addColorStop(0, 'rgba(10,6,3,0.8)'); g.addColorStop(1, 'rgba(10,6,3,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(kx, ky, 6, 0, 7); ctx.fill();
      }
    }
    noiseDots(ctx, w, h, 900, 0.10);
  }, { repeat: [5, 5] });
}

// ---------- generic dark wood (furniture) ----------
export function woodTexture(base = '#5a4632', streak = '#4a3826') {
  return makeTex(`wood-${base}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    streaks(ctx, w, h, 40, [streak, '#3d2c1e', '#120c07']);
    noiseDots(ctx, w, h, 350, 0.12);
  });
}

// ---------- wallpaper ----------
export function wallpaperTexture() {
  return makeTex('wallpaper', 256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#57505e'); g.addColorStop(1, '#4a4450');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // faint vertical stripes
    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = 'rgba(255,240,220,0.045)';
      ctx.fillRect(x, 0, 7, h);
    }
    // faded damask dots
    for (let y = 10; y < h; y += 26) {
      for (let x = 10 + (y % 52 ? 13 : 0); x < w; x += 26) {
        ctx.fillStyle = 'rgba(201,163,92,0.075)';
        ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill();
      }
    }
    // water stains
    for (let i = 0; i < 5; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 18 + Math.random() * 30;
      const s = ctx.createRadialGradient(x, y, r * 0.4, x, y, r);
      s.addColorStop(0, 'rgba(10,8,14,0)');
      s.addColorStop(0.8, 'rgba(10,8,14,0.16)');
      s.addColorStop(1, 'rgba(10,8,14,0)');
      ctx.fillStyle = s; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    noiseDots(ctx, w, h, 500, 0.07);
  }, { repeat: [3, 1.4] });
}

// ---------- brick ----------
export function brickTexture() {
  return makeTex('brick', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#3a2a22'; ctx.fillRect(0, 0, w, h);
    const bh = 24, bw = 56;
    for (let row = 0; row * bh < h; row++) {
      const off = (row % 2) * bw * 0.5;
      for (let col = -1; col * bw < w + bw; col++) {
        const x = col * bw + off, y = row * bh;
        const tone = 62 + Math.random() * 30 | 0;
        ctx.fillStyle = `rgb(${tone + 22},${tone * 0.55 | 0},${tone * 0.42 | 0})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      }
    }
    noiseDots(ctx, w, h, 1200, 0.14);
  }, { repeat: [2, 1] });
}

// ---------- rug ----------
export function rugTexture(base = '#3d1f24', trim = '#6b4a2f') {
  return makeTex(`rug-${base}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = trim; ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 3;
    ctx.strokeRect(28, 28, w - 56, h - 56);
    // center motif
    ctx.save(); ctx.translate(w / 2, h / 2);
    ctx.strokeStyle = trim; ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(0, 46); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, 7); ctx.stroke();
    ctx.restore();
    // wear
    noiseDots(ctx, w, h, 1500, 0.12);
    const g = ctx.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 150);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }, { repeat: [1, 1] });
}

// ---------- clock face ----------
export function clockFaceTexture() {
  return makeTex('clockface', 512, 512, (ctx, w, h) => {
    const cx = w / 2, cy = h / 2;
    const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, 250);
    g.addColorStop(0, '#e8dcc0'); g.addColorStop(0.85, '#d8c9a4'); g.addColorStop(1, '#b8a67e');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 250, 0, 7); ctx.fill();
    // aging
    noiseDots(ctx, w, h, 1600, 0.06, '60,40,10');
    ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, 236, 0, 7); ctx.stroke();
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 210, 0, 7); ctx.stroke();
    // roman numerals
    const numerals = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.fillStyle = '#3a2c1a';
    ctx.font = 'italic 34px Georgia';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(numerals[i], cx + Math.cos(a) * 180, cy + Math.sin(a) * 180);
    }
    // minute ticks
    ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const r0 = i % 5 === 0 ? 196 : 202;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * 208, cy + Math.sin(a) * 208);
      ctx.stroke();
    }
    // center
    ctx.fillStyle = '#3a2c1a';
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, 7); ctx.fill();
  }, { repeat: [1, 1], aniso: 8 });
}

// ---------- paper with text ----------
export function paperTexture(lines, opts = {}) {
  const { w = 512, h = 512, font = 'italic 30px Georgia', color = '#3a2f22', bg = '#d9cfb6' } = opts;
  return makeTex(`paper-${lines.join('|')}-${w}`, w, h, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, bg); g.addColorStop(0.5, '#e2d8c0'); g.addColorStop(1, '#cfc2a4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    noiseDots(ctx, w, h, 900, 0.05, '80,60,30');
    // tea/dark stains
    for (let i = 0; i < 3; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 40;
      const s = ctx.createRadialGradient(x, y, r * 0.5, x, y, r);
      s.addColorStop(0, 'rgba(90,60,20,0)'); s.addColorStop(1, 'rgba(90,60,20,0.10)');
      ctx.fillStyle = s; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    let y = h * 0.10;
    for (const line of lines) {
      ctx.fillText(line, w * 0.09, y);
      y += Math.max(34, h * 0.075);
    }
  }, { repeat: [1, 1], aniso: 8 });
}

// ---------- worn family portrait ----------
export function paintingTexture() {
  return makeTex('painting', 256, 320, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#39423c'); g.addColorStop(1, '#26221e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // dim figures — faces worn to nothing
    const figs = [[w * 0.5, h * 0.42, 46], [w * 0.28, h * 0.55, 34], [w * 0.72, h * 0.55, 34]];
    for (const [x, y, r] of figs) {
      const bg2 = ctx.createRadialGradient(x, y, 2, x, y, r * 2.2);
      bg2.addColorStop(0, 'rgba(120,100,80,0.30)');
      bg2.addColorStop(1, 'rgba(20,16,12,0)');
      ctx.fillStyle = bg2;
      ctx.beginPath(); ctx.ellipse(x, y + r, r * 1.4, r * 2.1, 0, 0, 7); ctx.fill();
      // head — smooth, featureless
      const hg = ctx.createRadialGradient(x, y, 1, x, y, r);
      hg.addColorStop(0, 'rgba(150,130,105,0.38)');
      hg.addColorStop(0.7, 'rgba(90,75,60,0.20)');
      hg.addColorStop(1, 'rgba(20,16,12,0)');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    // craquelure
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < 40; i++) {
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      let x = Math.random() * w, y = Math.random() * h;
      ctx.moveTo(x, y);
      for (let s = 0; s < 4; s++) { x += (Math.random() - 0.5) * 30; y += (Math.random() - 0.5) * 30; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    noiseDots(ctx, w, h, 500, 0.1);
  });
}

// ---------- book spine ----------
export function bookTexture(color = '#5a1f1f') {
  return makeTex(`book-${color}`, 64, 256, (ctx, w, h) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.5, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(201,163,92,0.75)';
    ctx.fillRect(0, h * 0.12, w, 5);
    ctx.fillRect(0, h * 0.86, w, 5);
    ctx.fillStyle = 'rgba(201,163,92,0.4)';
    ctx.fillRect(0, h * 0.2, w, 2);
    ctx.fillRect(0, h * 0.78, w, 2);
    noiseDots(ctx, w, h, 120, 0.15);
  });
}

// ---------- frost on glass ----------
export function frostTexture() {
  return makeTex('frost', 256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    // crystalline noise, denser toward edges
    for (let i = 0; i < 2600; i++) {
      const x = Math.random() * w, y = Math.random() * h;
      const dx = Math.abs(x / w - 0.5) * 2, dy = Math.abs(y / h - 0.5) * 2;
      const edge = Math.max(dx, dy);
      if (Math.random() < edge * edge * 1.4) {
        ctx.fillStyle = `rgba(220,235,245,${0.15 + Math.random() * 0.5})`;
        const s = 0.6 + Math.random() * 2.2;
        ctx.fillRect(x, y, s, s);
      }
    }
    // feathered ferns
    ctx.strokeStyle = 'rgba(210,230,240,0.16)';
    for (let i = 0; i < 26; i++) {
      ctx.lineWidth = 0.7;
      let x = Math.random() * w, y = Math.random() * h;
      ctx.beginPath(); ctx.moveTo(x, y);
      let a = Math.random() * 7;
      for (let s = 0; s < 8; s++) {
        a += (Math.random() - 0.5) * 1.4;
        x += Math.cos(a) * 7; y += Math.sin(a) * 7;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

// ---------- soft glow sprite ----------
export function glowTexture(color = '255,240,200') {
  return makeTex(`glow-${color}`, 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, `rgba(${color},0.9)`);
    g.addColorStop(0.35, `rgba(${color},0.28)`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

// ---------- plaque above the front door ----------
export function doorPlaqueTexture() {
  return makeTex('doorplaque', 512, 192, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#4a3a22'); g.addColorStop(1, '#2e2415');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(201,163,92,0.6)'; ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#c9a35c';
    ctx.font = '28px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('FOUR TOKENS OPEN THE WAY', w / 2, h * 0.32);
    ctx.font = '44px Georgia';
    ctx.fillText('✶   🔔   🎄   ❄', w / 2, h * 0.72);
    noiseDots(ctx, w, h, 300, 0.12);
  });
}