'use strict';
// Glassfin: a calm goldfish aquarium. Original work, art direction matched to
// the RYUKIN App PV: pale periwinkle water, plump fancy goldfish with long
// sheer veil fins, drifting petals and bokeh sparkles, touch & tilt to wave.

const TAU = Math.PI * 2;
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const clockEl = document.getElementById('clock');
const captionEl = document.getElementById('caption');

let W = 390, H = 844, DPR = 1;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * DPR);
  canvas.height = Math.round(H * DPR);
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
function angTo(a, b, t) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return a + d * t;
}

const tilt = { x: 0, y: 0 };
window.addEventListener('deviceorientation', e => {
  if (e.gamma === null && e.beta === null) return;
  tilt.x = clamp((e.gamma || 0) / 40, -1, 1);
  tilt.y = clamp(((e.beta || 40) - 40) / 40, -1, 1);
});

const PALETTES = [
  { body: '#f6f3ec', belly: '#ffffff', fin: 'rgba(250,248,244,0.50)', finIn: 'rgba(255,255,255,0.80)', finRGB: '250,248,244', eye: '#22262f', patches: null },
  { body: '#f0cfab', belly: '#fbf4e6', fin: 'rgba(246,216,182,0.50)', finIn: 'rgba(252,236,212,0.80)', finRGB: '246,216,182', eye: '#2a2018', patches: null },
  { body: '#262a33', belly: '#3f4552', fin: 'rgba(150,160,185,0.35)', finIn: 'rgba(175,185,210,0.55)', finRGB: '150,160,185', eye: '#0c0e13', patches: null },
  { body: '#f6f2e7', belly: '#ffffff', fin: 'rgba(255,238,222,0.50)', finIn: 'rgba(255,248,238,0.80)', finRGB: '255,238,222', eye: '#22262f', patches: 'calico' },
  { body: '#f2d9b8', belly: '#fbf2e2', fin: 'rgba(244,216,190,0.50)', finIn: 'rgba(250,232,206,0.80)', finRGB: '244,216,190', eye: '#2a2018', patches: 'gold' }
];

function makePatches(kind) {
  const cols = kind === 'gold'
    ? ['#e8b45c', '#f0c87e', '#d99b45']
    : ['#e05426', '#f07f2e', '#2f2b30'];
  const n = 2 + Math.floor(Math.random() * 2);
  const list = [];
  for (let i = 0; i < n; i++) {
    list.push({
      x: rand(-0.7, 0.6), y: rand(-0.45, 0.4),
      rx: rand(0.18, 0.4), ry: rand(0.14, 0.3),
      col: cols[Math.floor(Math.random() * cols.length)]
    });
  }
  return list;
}

const FISH_SRC = ['fish_pearl.png', 'fish_cream.png', 'fish_black.png', 'fish_calico.png', 'fish_gold.png'];
const FISH_IMGS = FISH_SRC.map(src => { const i = new Image(); i.src = src; return i; });
const FISH_IMGS_FAR = FISH_SRC.map(src => { const im = new Image(); im.src = src.replace('.png', '_far.png'); return im; });
const FISH_FRAC = [0.42, 0.42, 0.52, 0.47, 0.42];
function traceBody(c, L) {
  c.beginPath();
  c.moveTo(0.97 * L, 0.00 * L);
  c.bezierCurveTo(0.97 * L, -0.36 * L, 0.66 * L, -0.72 * L, 0.30 * L, -0.98 * L);
  c.bezierCurveTo(0.02 * L, -1.06 * L, -0.30 * L, -0.88 * L, -0.52 * L, -0.50 * L);
  c.bezierCurveTo(-0.62 * L, -0.32 * L, -0.66 * L, -0.20 * L, -0.72 * L, -0.13 * L);
  c.bezierCurveTo(-0.80 * L, -0.02 * L, -0.80 * L, 0.04 * L, -0.72 * L, 0.13 * L);
  c.bezierCurveTo(-0.66 * L, 0.24 * L, -0.58 * L, 0.44 * L, -0.36 * L, 0.60 * L);
  c.bezierCurveTo(-0.10 * L, 0.78 * L, 0.30 * L, 0.76 * L, 0.60 * L, 0.56 * L);
  c.bezierCurveTo(0.82 * L, 0.42 * L, 0.97 * L, 0.22 * L, 0.97 * L, 0.00 * L);
  c.closePath();
}

function ribbon(c, bx, by, ang, len, wid, wave) {
  const tx = bx + Math.cos(ang) * len, ty = by + Math.sin(ang) * len;
  const mx = bx + Math.cos(ang) * len * 0.55, my = by + Math.sin(ang) * len * 0.55;
  const px = -Math.sin(ang), py = Math.cos(ang);
  c.beginPath();
  c.moveTo(bx, by);
  c.bezierCurveTo(
    mx + px * (wid + wave), my + py * (wid + wave),
    tx + px * wid * 0.5, ty + py * wid * 0.5,
    tx, ty
  );
  c.bezierCurveTo(
    tx - px * wid * 0.5, ty - py * wid * 0.5,
    mx - px * (wid - wave), my - py * (wid - wave),
    bx, by
  );
  c.closePath();
}

class Fish {
  constructor(z, palIdx) {
    this.z = z;
    this.pal = PALETTES[palIdx % PALETTES.length];
    this.palIdx = palIdx;
    this.patches = this.pal.patches ? makePatches(this.pal.patches) : null;
    this.size = lerp(15, 26, z) * rand(0.85, 1.2);
    this.x = rand(60, Math.max(80, W - 60));
    this.y = rand(140, Math.max(220, H - 140));
    this.a = rand(0, TAU);
    this.spd = rand(12, 26);
    this.n = rand(0, 100);
    this.wob = rand(0.35, 0.9);
    this.phase = rand(0, TAU);
    this.eat = 0;
  }

  update(dt, t, pellets, pointer) {
    let desired = this.a, turnRate = 1.6, want = this.spd;
    this.n += dt * this.wob;
    const wander = Math.sin(this.n * 0.9) * 0.7 + Math.sin(this.n * 0.31 + 2.0) * 0.5;
    desired = this.a + wander * dt * 2.2;

    // gentle separation so the school spreads across the tank
    let sx = 0, sy = 0, axn = 0, ayn = 0, nn = 0;
    for (const o of fish) {
      if (o === this) continue;
      const dx = this.x - o.x, dy = this.y - o.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 67600) { axn += Math.cos(o.a); ayn += Math.sin(o.a); nn++; }
      if (d2 < 16900 && d2 > 0.01) {
        const d = Math.sqrt(d2);
        sx += (dx / d) * (130 - d) / 130;
        sy += (dy / d) * (130 - d) / 130;
      }
    }
    if (sx || sy) desired = Math.atan2(Math.sin(desired) + sy * 0.8, Math.cos(desired) + sx * 0.8);
    else if (nn) desired = Math.atan2(Math.sin(desired) * 0.72 + (ayn / nn) * 0.28, Math.cos(desired) * 0.72 + (axn / nn) * 0.28);

    const m = 108;
    let wx = 0, wy = 0, wall = false;
    if (this.x < m) { wx = 1; wall = true; }
    if (this.x > W - m) { wx = -1; wall = true; }
    if (this.y < m + 40) { wy = 1; wall = true; }
    if (this.y > H - m) { wy = -1; wall = true; }
    if (wall) {
      desired = Math.atan2(wy, wx); turnRate = 2.2; want = this.spd * 1.1;
    }

    if (pointer.active) {
      const dx = pointer.x - this.x, dy = pointer.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d < 280) {
        desired = Math.atan2(dy, dx); turnRate = 3.0;
        want = d < 46 ? 18 : 62;
      }
    }

    let best = null, bd = 1e9;
    for (const p of pellets) {
      const d = Math.hypot(p.x - this.x, p.y - this.y);
      if (d < bd) { bd = d; best = p; }
    }
    if (best && bd < 340) {
      desired = Math.atan2(best.y - this.y, best.x - this.x);
      turnRate = 4.0; want = 70;
      if (bd < 12 + this.size * 0.25) {
        const i = pellets.indexOf(best);
        if (i >= 0) pellets.splice(i, 1);
        this.eat = 0.4;
        spawnCrumbs(best.x, best.y);
        bloop(260 + Math.random() * 120);
      }
    }

    this.a = angTo(this.a, desired, Math.min(1, turnRate * dt));
    this.spd = lerp(this.spd, want, Math.min(1, dt * 2.5));
    this.x += Math.cos(this.a) * this.spd * dt;
    this.y += Math.sin(this.a) * this.spd * dt;
    this.x = clamp(this.x, 24, W - 24);
    this.y = clamp(this.y, 70, H - 40);
    if (this.eat > 0) this.eat -= dt;
  }

  draw(c, t) {
    const i = this.palIdx % FISH_IMGS.length;
    const img = this.z < 0.42 ? FISH_IMGS_FAR[i] : FISH_IMGS[i];
    if (!(img.complete && img.naturalWidth > 0)) return;
    const L = this.size;
    const sc = 0.35 + 1.0 * this.z;
    const baseA = 0.66 + 0.34 * this.z;
    c.save();
    c.globalAlpha = baseA;
    c.translate(this.x + Math.sin(t * 1.7 + this.phase) * 2 - cam.x * (0.5 + this.z) * 34, this.y - cam.y * (0.5 + this.z) * 34);
    c.rotate(this.a + Math.sin(t * 2.6 + this.phase) * 0.05);
    if (Math.cos(this.a) < 0) c.scale(1, -1);
    const pulse = (1 + this.eat * 0.4) * (1 + Math.sin(t * 2.2 + this.phase) * 0.015);
    const face = Math.abs(Math.cos(this.a));
    c.scale(sc * pulse * (0.55 + 0.45 * face), sc * pulse);

    // soft body shadow so fish sit in the water, not on it
    const sg = c.createRadialGradient(0.15 * L, 0.5 * L, 0, 0.15 * L, 0.5 * L, L * 1.1);
    sg.addColorStop(0, 'rgba(30,40,80,0.15)');
    sg.addColorStop(1, 'rgba(30,40,80,0)');
    c.fillStyle = sg;
    c.beginPath();
    c.ellipse(0.15 * L, 0.5 * L, L * 0.95, L * 0.4, 0, 0, TAU);
    c.fill();
    c.globalAlpha = baseA;

    const f = FISH_FRAC[i];
    const w = 1.8 * L / f;
    const h = w * img.naturalHeight / img.naturalWidth;
    const x0 = -(1 - f / 2) * w;
    if (this.z < 0.5) c.filter = 'blur(' + ((0.5 - this.z) * 6).toFixed(1) + 'px)';
    const N = 10;
    const sw = img.naturalWidth / N;
    for (let k = 0; k < N; k++) {
      const u = k / N;
      const bend = Math.sin(t * 3.1 + this.phase + (1 - u) * 3.4) * h * 0.06 * (1 - u * 0.85);
      c.drawImage(img, k * sw, 0, sw, img.naturalHeight, x0 + u * w, -h * 0.5 + bend, w / N + 1, h);
    }
    c.filter = 'none';
    c.restore();
  }
}

// ---------- world state
const fish = [];
const zList = [0.12, 0.24, 0.38, 0.50, 0.62, 0.76, 0.87, 0.98];
const PAL_ORDER = [0, 3, 1, 4, 2, 0, 1, 3];
zList.forEach((z, i) => fish.push(new Fish(z, PAL_ORDER[i])));
const cam = { x: 0, y: 0 };

const pellets = [], crumbs = [], ripples = [], bubbles = [], dust = [];
const petals = [], sparkles = [];
for (let i = 0; i < 34; i++) {
  dust.push({ x: rand(0, W), y: rand(0, H), vy: rand(-3, 3), vx: rand(-2, 2), a: rand(0.04, 0.10), r: rand(0.5, 1.4) });
}
for (let i = 0; i < 9; i++) {
  petals.push({
    x: rand(0, W), y: rand(0, H), vy: rand(7, 16), vx: rand(-6, 6),
    rot: rand(0, TAU), vr: rand(-0.8, 0.8), s: rand(3, 9),
    a: rand(0.25, 0.75), sway: rand(0, TAU), front: Math.random() < 0.3
  });
}
for (let i = 0; i < 12; i++) {
  sparkles.push({ x: rand(0, W), y: rand(0, H * 0.7), r: rand(7, 18), a: rand(0.05, 0.14), ph: rand(0, TAU), dp: rand(0.3, 1) });
}
const motes = [];
for (let i = 0; i < 42; i++) {
  motes.push({ si: i % 3, dx: rand(-150, 50), y: rand(0, H * 0.75), v: rand(4, 10), r: rand(0.7, 1.8), ph: rand(0, TAU), dp: rand(0.5, 1) });
}
let bubbleTimer = rand(0.5, 2);

function spawnRipple(x, y) { ripples.push({ x, y, r: 6, a: 0.4 }); }
function spawnCrumbs(x, y) {
  for (let i = 0; i < 3; i++) {
    crumbs.push({ x, y, vx: rand(-14, 14), vy: rand(-10, 6), life: rand(0.5, 0.9) });
  }
}
function feed() {
  for (let i = 0; i < 5 && pellets.length < 30; i++) {
    pellets.push({ x: rand(W * 0.2, W * 0.8), y: rand(55, 105), vy: rand(22, 34), r: rand(2.2, 3.2), settle: 0 });
  }
  bloop(180);
}

// ---------- water + ambience
function drawWater(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ccd3f4');
  g.addColorStop(0.35, '#a9b2ea');
  g.addColorStop(0.75, '#8290dc');
  g.addColorStop(1, '#6b79cf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const dg = ctx.createLinearGradient(0, H * 0.7, 0, H);
  dg.addColorStop(0, 'rgba(28,34,78,0)');
  dg.addColorStop(1, 'rgba(28,34,78,0.26)');
  ctx.fillStyle = dg;
  ctx.fillRect(0, 0, W, H);

  const sg = ctx.createLinearGradient(0, 0, 0, 130);
  sg.addColorStop(0, 'rgba(255,255,255,0.38)');
  sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, 130);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const sway = Math.sin(t * 0.13 + i * 1.7) * 26;
    const rx = W * (0.25 + i * 0.28) + sway;
    const pulse = 0.75 + 0.25 * Math.sin(t * 0.4 + i * 2.2);
    const layers = [[150, 0.028], [96, 0.034], [52, 0.05], [24, 0.055]];
    for (const [wTop, aTop] of layers) {
      const rg = ctx.createLinearGradient(rx, 0, rx - wTop * 1.6, H * 0.72);
      rg.addColorStop(0, 'rgba(255,255,255,' + (aTop * pulse).toFixed(3) + ')');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx - wTop, 0);
      ctx.lineTo(rx + wTop, 0);
      ctx.lineTo(rx - wTop * 2.2, H * 0.72);
      ctx.lineTo(rx - wTop * 3.6, H * 0.72);
      ctx.closePath();
      ctx.fill();
    }
    const og = ctx.createRadialGradient(rx, 0, 0, rx, 0, W * 0.3);
    og.addColorStop(0, 'rgba(255,255,255,' + (0.10 * pulse).toFixed(3) + ')');
    og.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, W, H * 0.5);
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const m of motes) {
    const sway = Math.sin(t * 0.13 + m.si * 1.7) * 26;
    const sx0 = W * (0.25 + m.si * 0.28) + sway;
    const y = (m.y + t * m.v) % (H * 0.78);
    const x = sx0 + m.dx - y * 0.25 - cam.x * (0.5 + 0.6 * m.dp);
    const a = 0.16 + 0.14 * Math.sin(t * 1.3 + m.ph);
    if (a <= 0.03) continue;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y - cam.y * (0.5 + 0.6 * m.dp), m.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 2; i++) {
    const ph = t * 0.35 + i * 2.1;
    const cx = W * (0.3 + 0.25 * i) + Math.sin(ph) * W * 0.1;
    const cg = ctx.createRadialGradient(cx, H * 0.3, 0, cx, H * 0.3, W * 0.35);
    cg.addColorStop(0, 'rgba(255,255,255,0.06)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();

  // soft bokeh sparkles drifting with tilt
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of sparkles) {
    const a = s.a * (0.6 + 0.4 * Math.sin(t * 0.8 + s.ph));
    const ox = tilt.x * 14 * s.dp - cam.x * (0.5 + 0.6 * s.dp), oy = tilt.y * 14 * s.dp - cam.y * (0.5 + 0.6 * s.dp);
    const rg = ctx.createRadialGradient(s.x + ox, s.y + oy, 0, s.x + ox, s.y + oy, s.r);
    rg.addColorStop(0, 'rgba(255,255,255,' + a.toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(s.x + ox - s.r, s.y + oy - s.r, s.r * 2, s.r * 2);
  }
  ctx.restore();
}

function drawGlassFrame() {
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  const r = 26, inset = 9;
  ctx.beginPath();
  ctx.roundRect(inset, inset, W - inset * 2, H - inset * 2, r);
  ctx.stroke();
  const bg = ctx.createLinearGradient(0, H - 60, 0, H - 12);
  bg.addColorStop(0, 'rgba(255,255,255,0)');
  bg.addColorStop(1, 'rgba(255,255,255,0.22)');
  ctx.fillStyle = bg;
  ctx.fillRect(inset + 4, H - 60, W - inset * 2 - 8, 48);
}

function drawVignette() {
  const vg = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.28, W / 2, H * 0.5, H * 0.8);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(40,44,80,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

function drawPetal(c, p, t, ox, oy) {
  c.save();
  c.translate(p.x + Math.sin(t * 0.7 + p.sway) * 9 + ox, p.y + oy);
  c.rotate(p.rot + Math.sin(t * 0.5 + p.sway) * 0.4);
  c.globalAlpha = p.a;
  const s = p.s;
  c.fillStyle = '#f5c0d0';
  c.beginPath();
  c.moveTo(0, s);
  c.bezierCurveTo(-s * 0.85, s * 0.45, -s * 0.62, -s * 0.55, -s * 0.20, -s * 0.85);
  c.lineTo(0, -s * 0.55);
  c.lineTo(s * 0.20, -s * 0.85);
  c.bezierCurveTo(s * 0.62, -s * 0.55, s * 0.85, s * 0.45, 0, s);
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.45)';
  c.beginPath();
  c.ellipse(0, s * 0.15, s * 0.35, s * 0.45, 0, 0, TAU);
  c.fill();
  c.restore();
}

// ---------- audio (synth, no files)
let AC = null, master = null, muted = false;
function initAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return;
  AC = new Ctor();
  master = AC.createGain();
  master.gain.value = muted ? 0 : 1;
  master.connect(AC.destination);
  const len = AC.sampleRate * 2;
  const buf = AC.createBuffer(1, len, AC.sampleRate);
  const d = buf.getChannelData(0);
  let lastv = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    lastv = (lastv + 0.02 * w) / 1.02;
    d[i] = lastv * 3.2;
  }
  const src = AC.createBufferSource();
  src.buffer = buf; src.loop = true;
  const lp = AC.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 420;
  const g = AC.createGain(); g.gain.value = 0.05;
  src.connect(lp); lp.connect(g); g.connect(master); src.start();
}
function bloop(freq) {
  if (!AC || muted) return;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine';
  const t0 = AC.currentTime;
  o.frequency.setValueAtTime(freq, t0);
  o.frequency.exponentialRampToValueAtTime(freq * 1.9, t0 + 0.09);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + 0.3);
}
function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 1;
  const b = document.getElementById('btn-sound');
  if (b) b.textContent = muted ? 'muted' : 'sound';
}

// ---------- pointer + buttons
const pointer = { x: 0, y: 0, active: false, lastRipple: 0 };
function ptPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
canvas.addEventListener('pointerdown', e => {
  const p = ptPos(e);
  pointer.x = p.x; pointer.y = p.y; pointer.active = true;
  spawnRipple(p.x, p.y);
  initAudio();
});
canvas.addEventListener('pointermove', e => {
  if (!pointer.active) return;
  const p = ptPos(e);
  pointer.x = p.x; pointer.y = p.y;
  const now = performance.now();
  if (now - pointer.lastRipple > 160) { spawnRipple(p.x, p.y); pointer.lastRipple = now; }
});
window.addEventListener('pointerup', () => { pointer.active = false; });
window.addEventListener('pointercancel', () => { pointer.active = false; });

document.getElementById('btn-feed').addEventListener('pointerdown', e => {
  e.stopPropagation(); feed();
});
document.getElementById('btn-sound').addEventListener('pointerdown', e => {
  e.stopPropagation(); initAudio(); toggleMute();
});

const CAPTIONS = [
  'touch the water',
  "they'll follow your finger",
  'feed them',
  'too much poking and they scatter'
];
let capIdx = 0;
captionEl.textContent = CAPTIONS[0];
captionEl.classList.add('show');
setInterval(() => {
  captionEl.classList.remove('show');
  setTimeout(() => {
    capIdx = (capIdx + 1) % CAPTIONS.length;
    captionEl.textContent = CAPTIONS[capIdx];
    captionEl.classList.add('show');
  }, 700);
}, 5200);

setInterval(() => {
  const d = new Date();
  clockEl.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
}, 1000);

// ---------- main loop
function update(dt, t) {
  for (const f of fish) f.update(dt, t, pellets, pointer);
  const camTx = pointer.active ? (pointer.x - W / 2) * 0.07 : Math.sin(t * 0.11) * 15;
  const camTy = pointer.active ? (pointer.y - H / 2) * 0.07 : Math.cos(t * 0.08) * 11;
  cam.x += (camTx - cam.x) * Math.min(1, dt * 2.5);
  cam.y += (camTy - cam.y) * Math.min(1, dt * 2.5);

  for (let i = pellets.length - 1; i >= 0; i--) {
    const p = pellets[i];
    p.y += p.vy * dt;
    p.x += Math.sin(t * 2 + p.y * 0.05) * 3 * dt;
    if (p.y > H - 70) { p.settle += dt; }
    if (p.settle > 5) pellets.splice(i, 1);
  }
  for (let i = crumbs.length - 1; i >= 0; i--) {
    const cr = crumbs[i];
    cr.x += cr.vx * dt; cr.y += cr.vy * dt;
    cr.life -= dt;
    if (cr.life <= 0) crumbs.splice(i, 1);
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.r += 80 * dt; r.a -= 0.9 * dt;
    if (r.a <= 0) ripples.splice(i, 1);
  }
  bubbleTimer -= dt;
  if (bubbleTimer <= 0) {
    bubbles.push({ x: rand(30, W - 30), y: H - rand(0, 50), r: rand(1.2, 2.8), vy: rand(18, 34), wob: rand(0, TAU), z: rand(0.2, 1) });
    bubbleTimer = rand(1.0, 2.8);
  }
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.y -= b.vy * dt;
    b.x += Math.sin(t * 3 + b.wob) * 10 * dt;
    if (b.y < 90) bubbles.splice(i, 1);
  }
  for (const d of dust) {
    d.x += (d.vx - tilt.x * 6) * dt; d.y += d.vy * dt;
    if (d.x < 0) d.x += W; if (d.x > W) d.x -= W;
    if (d.y < 0) d.y += H; if (d.y > H) d.y -= H;
  }
  for (const p of petals) {
    p.y += p.vy * dt;
    p.x += (p.vx + Math.sin(t * 0.7 + p.sway) * 6 - tilt.x * 10) * dt;
    p.rot += p.vr * dt;
    if (p.y > H + 12) { p.y = -12; p.x = rand(0, W); }
    if (p.x < -14) p.x = W + 12;
    if (p.x > W + 14) p.x = -12;
  }
}

function render(t) {
  drawWater(t);

  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const d of dust) {
    ctx.globalAlpha = d.a;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#f6efe0';
  for (const p of pellets) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fill();
  }

  for (const p of petals) {
    if (!p.front) drawPetal(ctx, p, t, tilt.x * 8, tilt.y * 8);
  }

  const sorted = fish.slice().sort((a, b) => a.z - b.z);
  for (const f of sorted) f.draw(ctx, t);

  ctx.fillStyle = 'rgba(250,250,255,0.6)';
  for (const cr of crumbs) {
    ctx.globalAlpha = clamp(cr.life, 0, 1) * 0.7;
    ctx.beginPath();
    ctx.arc(cr.x, cr.y, 1.4, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  for (const b of bubbles) {
    ctx.globalAlpha = 0.3 * (0.4 + 0.6 * b.z);
    ctx.beginPath();
    ctx.arc(b.x - cam.x * (0.5 + b.z) * 30, b.y - cam.y * (0.5 + b.z) * 30, b.r * (0.6 + 0.6 * b.z), 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  for (const r of ripples) {
    ctx.strokeStyle = 'rgba(255,255,255,' + r.a.toFixed(3) + ')';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.45, 0, 0, TAU);
    ctx.stroke();
  }

  for (const p of petals) {
    if (p.front) drawPetal(ctx, p, t, tilt.x * 16 - cam.x * 1.7, tilt.y * 16 - cam.y * 1.7);
    else drawPetal(ctx, p, t, tilt.x * 8 - cam.x * 0.7, tilt.y * 8 - cam.y * 0.7);
  }

  drawVignette();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  update(dt, t);
  render(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
