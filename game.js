'use strict';
// Glassfin: a calm goldfish aquarium. Original work, inspired by relaxing goldfish sims.

const TAU = Math.PI * 2;
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const clockEl = document.getElementById('clock');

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

const PALETTES = [
  { body: '#f7f3ea', belly: '#ffffff', fin: 'rgba(250,248,240,0.55)', eye: '#22262f', patches: null },
  { body: '#e0521d', belly: '#f19a55', fin: 'rgba(240,150,95,0.55)', eye: '#241a10', patches: null },
  { body: '#262a33', belly: '#3f4552', fin: 'rgba(125,135,155,0.50)', eye: '#0c0e13', patches: null },
  { body: '#f6f2e7', belly: '#ffffff', fin: 'rgba(255,225,195,0.55)', eye: '#22262f', patches: 'calico' }
];

function makePatches() {
  const cols = ['#e05426', '#f07f2e', '#2f2b30'];
  const n = 2 + Math.floor(Math.random() * 2);
  const list = [];
  for (let i = 0; i < n; i++) {
    list.push({
      x: rand(-0.7, 0.7), y: rand(-0.45, 0.4),
      rx: rand(0.18, 0.4), ry: rand(0.14, 0.3),
      col: cols[Math.floor(Math.random() * cols.length)]
    });
  }
  return list;
}

function traceBody(c, L) {
  c.beginPath();
  c.moveTo(L, 0);
  c.bezierCurveTo(L * 0.82, -0.72 * L, L * 0.42, -0.95 * L, 0.02 * L, -0.80 * L);
  c.bezierCurveTo(-0.40 * L, -0.62 * L, -0.95 * L, -0.34 * L, -L, 0);
  c.bezierCurveTo(-0.95 * L, 0.34 * L, -0.40 * L, 0.60 * L, 0.02 * L, 0.72 * L);
  c.bezierCurveTo(0.42 * L, 0.84 * L, 0.82 * L, 0.52 * L, L, 0);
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
  constructor(z) {
    this.z = z;
    this.pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    this.patches = this.pal.patches === 'calico' ? makePatches() : null;
    this.size = lerp(17, 30, z) * rand(0.85, 1.2);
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

    const m = 80;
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
    const L = this.size;
    const sc = 0.55 + 0.75 * this.z;
    c.save();
    c.globalAlpha = 0.62 + 0.38 * this.z;
    c.translate(this.x + Math.sin(t * 1.7 + this.phase) * 2, this.y);
    c.rotate(this.a);
    const pulse = 1 + this.eat * 0.5;
    c.scale(sc * pulse, sc * pulse);

    const fin = this.pal.fin;
    const wave = Math.sin(t * 3.1 + this.phase);

    c.fillStyle = fin;
    for (let i = 0; i < 3; i++) {
      const fan = (i - 1) * 0.45;
      const ang = Math.PI + fan * 0.55 + wave * 0.16 * (1 - Math.abs(i - 1) * 0.4);
      const len = L * (1.5 + 0.28 * i);
      const wid = L * (0.20 - 0.03 * i);
      const wv = Math.sin(t * 3.4 + this.phase + i * 1.9) * len * 0.16;
      ribbon(c, -L * 0.92, 0, ang, len, wid, wv);
      c.fill();
    }

    {
      const ang = -Math.PI / 2 + wave * 0.10;
      const wv = wave * L * 0.06;
      ribbon(c, -0.05 * L, -0.72 * L, ang, L * 0.65, L * 0.13, wv);
      c.fill();
    }

    const g = c.createLinearGradient(0, -L * 0.9, 0, L * 0.9);
    g.addColorStop(0, this.pal.body);
    g.addColorStop(1, this.pal.belly);
    traceBody(c, L);
    c.fillStyle = g;
    c.fill();

    if (this.patches) {
      c.save();
      traceBody(c, L);
      c.clip();
      for (const p of this.patches) {
        c.globalAlpha = 0.85;
        c.fillStyle = p.col;
        c.beginPath();
        c.ellipse(p.x * L, p.y * L, p.rx * L, p.ry * L, p.x, 0, TAU);
        c.fill();
      }
      c.restore();
    }

    c.fillStyle = fin;
    {
      const ang = Math.PI * 0.78 + Math.sin(t * 4.6 + this.phase) * 0.28;
      ribbon(c, 0.34 * L, 0.38 * L, ang, L * 0.52, L * 0.09, 0);
      c.fill();
    }

    c.fillStyle = this.pal.eye;
    c.beginPath();
    c.arc(0.58 * L, -0.16 * L, L * 0.085, 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.beginPath();
    c.arc(0.60 * L, -0.19 * L, L * 0.028, 0, TAU);
    c.fill();

    c.strokeStyle = 'rgba(0,0,0,0.25)';
    c.lineWidth = L * 0.03;
    c.beginPath();
    c.arc(0.93 * L, 0.02 * L, L * 0.10, -0.5, 0.9);
    c.stroke();

    c.restore();
  }
}

// ---------- world state
const fish = [];
const zList = [0.18, 0.32, 0.46, 0.60, 0.76, 0.95];
for (const z of zList) fish.push(new Fish(z));

const pellets = [], crumbs = [], ripples = [], bubbles = [], dust = [];
for (let i = 0; i < 42; i++) {
  dust.push({ x: rand(0, W), y: rand(0, H), vy: rand(-3, 3), vx: rand(-2, 2), a: rand(0.05, 0.13), r: rand(0.6, 1.6) });
}
let bubbleTimer = rand(0.5, 2);

function spawnRipple(x, y) { ripples.push({ x, y, r: 6, a: 0.5 }); }
function spawnCrumbs(x, y) {
  for (let i = 0; i < 3; i++) {
    crumbs.push({ x, y, vx: rand(-14, 14), vy: rand(-10, 6), life: rand(0.5, 0.9) });
  }
}
function feed() {
  for (let i = 0; i < 5 && pellets.length < 30; i++) {
    pellets.push({ x: rand(W * 0.2, W * 0.8), y: rand(55, 105), vy: rand(22, 34), r: rand(2.2, 3.4), settle: 0 });
  }
  bloop(180);
}

// ---------- water + ambience
function drawWater(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#8fd2de');
  g.addColorStop(0.35, '#3f9db4');
  g.addColorStop(0.75, '#23708c');
  g.addColorStop(1, '#1b5670');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const sg = ctx.createLinearGradient(0, 0, 0, 120);
  sg.addColorStop(0, 'rgba(255,255,255,0.30)');
  sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, 120);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const drift = (t * (8 + i * 3) + i * 97) % (W + 320) - 160;
    const yBase = 90 + i * (H / 7);
    const wBand = 60 + (i % 3) * 40;
    const a = 0.045 + 0.02 * Math.sin(t * 0.7 + i);
    const cg = ctx.createLinearGradient(-wBand, 0, wBand, 0);
    cg.addColorStop(0, 'rgba(255,255,255,0)');
    cg.addColorStop(0.5, 'rgba(230,255,255,' + a.toFixed(3) + ')');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg;
    ctx.save();
    ctx.translate(drift + wBand, yBase);
    ctx.rotate(-0.32);
    ctx.fillRect(-wBand * 2, -H * 0.55, wBand * 4, H);
    ctx.restore();
  }
  ctx.restore();
}

function drawVignette() {
  const vg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.5, H * 0.78);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(8,30,44,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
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

setInterval(() => {
  const d = new Date();
  clockEl.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
}, 1000);

// ---------- main loop
function update(dt, t) {
  for (const f of fish) f.update(dt, t, pellets, pointer);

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
    r.r += 90 * dt; r.a -= 1.1 * dt;
    if (r.a <= 0) ripples.splice(i, 1);
  }
  bubbleTimer -= dt;
  if (bubbleTimer <= 0) {
    bubbles.push({ x: rand(30, W - 30), y: H - rand(0, 50), r: rand(1.4, 3.4), vy: rand(20, 40), wob: rand(0, TAU) });
    bubbleTimer = rand(0.7, 2.2);
  }
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.y -= b.vy * dt;
    b.x += Math.sin(t * 3 + b.wob) * 12 * dt;
    if (b.y < 80) bubbles.splice(i, 1);
  }
  for (const d of dust) {
    d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.x < 0) d.x += W; if (d.x > W) d.x -= W;
    if (d.y < 0) d.y += H; if (d.y > H) d.y -= H;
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

  ctx.fillStyle = '#8a5a33';
  for (const p of pellets) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fill();
  }

  const sorted = fish.slice().sort((a, b) => a.z - b.z);
  for (const f of sorted) f.draw(ctx, t);

  ctx.fillStyle = 'rgba(220,240,235,0.6)';
  for (const cr of crumbs) {
    ctx.globalAlpha = clamp(cr.life, 0, 1) * 0.7;
    ctx.beginPath();
    ctx.arc(cr.x, cr.y, 1.4, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  for (const b of bubbles) {
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, TAU);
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
