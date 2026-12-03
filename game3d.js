// Glassfin 3D - real perspective aquarium (WebGL). Touch the water, feed the ryukin.
const TAU = Math.PI * 2;
function rand(a, b) { return a + Math.random() * (b - a); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

const canvas = document.getElementById('c');
let W = window.innerWidth, H = window.innerHeight;

const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(W, H);

const scene = new THREE.Scene();
const FOGC = new THREE.Color(0x8a93d0);
scene.fog = new THREE.Fog(0x8a93d0, 14, 34);

const CAMZ = 8;
const camera = new THREE.PerspectiveCamera(68, W / H, 0.1, 100);
camera.position.set(0, 0, CAMZ);
camera.lookAt(0, 0, -6);

function makeTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return new THREE.CanvasTexture(c);
}

const backdropTex = makeTex(128, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#ccd3f4');
  gr.addColorStop(0.35, '#a9b2ea');
  gr.addColorStop(0.75, '#8290dc');
  gr.addColorStop(1, '#5f6cc9');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  const sg = g.createLinearGradient(0, 0, 0, h * 0.2);
  sg.addColorStop(0, 'rgba(255,255,255,0.42)');
  sg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = sg;
  g.fillRect(0, 0, w, h * 0.2);
});
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(34, 60), new THREE.MeshBasicMaterial({ map: backdropTex, fog: false }));
backdrop.position.set(0, 0, -30);
scene.add(backdrop);

const midTex = makeTex(256, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#b3bcee');
  gr.addColorStop(1, '#7d8ada');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 8 + Math.random() * 26;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(255,255,255,0.10)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
});
const midwall = new THREE.Mesh(new THREE.PlaneGeometry(24, 46), new THREE.MeshBasicMaterial({ map: midTex, transparent: true, opacity: 0.5, fog: false, depthWrite: false }));
midwall.position.set(0, 0, -18);
scene.add(midwall);

const shaftTex = makeTex(128, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, 'rgba(255,255,255,0.9)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.28)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-in';
  const eg = g.createLinearGradient(0, 0, w, 0);
  eg.addColorStop(0, 'rgba(0,0,0,0)');
  eg.addColorStop(0.3, 'rgba(0,0,0,1)');
  eg.addColorStop(0.7, 'rgba(0,0,0,1)');
  eg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = eg;
  g.fillRect(0, 0, w, h);
});

const glowTex = makeTex(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
});

const bubbleTex = makeTex(64, 64, (g) => {
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(32, 32, 22, 0, TAU);
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath();
  g.arc(24, 24, 6, 0, TAU);
  g.fill();
});

const petalTex = makeTex(64, 64, (g) => {
  const s = 20;
  g.translate(32, 32);
  g.fillStyle = '#f5c0d0';
  g.beginPath();
  g.moveTo(0, s);
  g.bezierCurveTo(-s * 0.85, s * 0.45, -s * 0.62, -s * 0.55, -s * 0.2, -s * 0.85);
  g.lineTo(0, -s * 0.55);
  g.lineTo(s * 0.2, -s * 0.85);
  g.bezierCurveTo(s * 0.62, -s * 0.55, s * 0.85, s * 0.45, 0, s);
  g.closePath();
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.45)';
  g.beginPath();
  g.ellipse(0, s * 0.15, s * 0.35, s * 0.45, 0, 0, TAU);
  g.fill();
});

const pelletTex = makeTex(32, 32, (g) => {
  g.fillStyle = '#c98a4b';
  g.beginPath();
  g.arc(16, 16, 9, 0, TAU);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.beginPath();
  g.arc(13, 13, 3, 0, TAU);
  g.fill();
});

const loader = new THREE.TextureLoader();
const FISH_SRC = ['fish_pearl.png', 'fish_cream.png', 'fish_black.png', 'fish_calico.png', 'fish_gold.png'];
const FISH_FRAC = [0.42, 0.42, 0.52, 0.47, 0.42];
const FISH_TEX = [], FISH_FLIP = [];
FISH_SRC.forEach((src, i) => {
  FISH_TEX.push(null); FISH_FLIP.push(null);
  loader.load(src, (t) => {
    FISH_TEX[i] = t;
    const f = t.clone();
    f.wrapS = f.wrapT = THREE.RepeatWrapping;
    f.repeat.y = -1; f.offset.y = 1; f.needsUpdate = true;
    FISH_FLIP[i] = f;
  });
});

function mkSprite(tex, scale, opacity, additive) {
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: opacity, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
  const s = new THREE.Sprite(mat);
  s.scale.set(scale, scale, 1);
  scene.add(s);
  return s;
}

// ---------- fish
const fish = [];
const FDEPTH = [-4.5, -6.5, -8.5, -10, -12, -13.5, -15, -16.5];
const FPAL = [0, 3, 1, 4, 2, 0, 1, 3];
for (let i = 0; i < 8; i++) {
  const mat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false });
  const sp = new THREE.Sprite(mat);
  sp.center.set(1 - FISH_FRAC[FPAL[i]] / 2, 0.5);
  scene.add(sp);
  fish.push({ sp, mat, pal: FPAL[i], zBase: FDEPTH[i], z: FDEPTH[i], zT: clamp(FDEPTH[i] + rand(-4, 4), -16.5, -3.5), zNext: rand(2, 7), x: rand(-4, 4), y: rand(-3.5, 4), a: rand(0, TAU), spd: rand(0.4, 1.0), size: rand(1.0, 2.2), phase: rand(0, TAU), n: rand(0, 10), eat: 0, scare: 0, sized: false });
}

function frustumAt(z) {
  const dist = CAMZ - z;
  const halfH = Math.tan(camera.fov * 0.5 * Math.PI / 180) * dist;
  return { halfW: halfH * camera.aspect, halfH: halfH, dist: dist };
}

function worldAt(nx, ny, planeZ) {
  camera.updateMatrixWorld();
  const v = new THREE.Vector3(nx, ny, 0.5).unproject(camera);
  const dir = v.sub(camera.position).normalize();
  const tt = (planeZ - camera.position.z) / dir.z;
  return camera.position.clone().add(dir.multiplyScalar(tt));
}

// ---------- ambient layers
const shafts = [];
for (let i = 0; i < 3; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 16), new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.14 }));
  m.position.set(-4.5 + i * 4.5, 6.5, -9 - i * 2.5);
  m.rotation.z = -0.42;
  scene.add(m);
  const gl = mkSprite(glowTex, 7, 0.2, true);
  gl.position.set(m.position.x, 12, m.position.z);
  shafts.push({ m, gl, x0: m.position.x, ph: i * 1.7 });
}

const MOTES = 160;
const mseed = [];
for (let i = 0; i < MOTES; i++) {
  mseed.push({ si: i % 3, dx: rand(-1.2, 0.6), y0: rand(0, 19), v: rand(0.15, 0.4), ph: rand(0, TAU) });
}
const mpos = new Float32Array(MOTES * 3);
const mgeo = new THREE.BufferGeometry();
mgeo.setAttribute('position', new THREE.BufferAttribute(mpos, 3));
const motes = new THREE.Points(mgeo, new THREE.PointsMaterial({ size: 0.22, sizeAttenuation: true, map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff, opacity: 0.75, fog: false }));
scene.add(motes);

const sparkA = [];
for (let i = 0; i < 10; i++) {
  const s = mkSprite(glowTex, rand(0.5, 1.6), rand(0.05, 0.12), true);
  s.position.set(rand(-5, 5), rand(-4, 5), rand(-8, -16));
  sparkA.push({ s, ph: rand(0, TAU), vx: rand(-0.08, 0.08), vy: rand(-0.05, 0.05) });
}

const petalsA = [];
for (let i = 0; i < 9; i++) {
  const z = rand(-3.5, -14);
  const sc = z > -5 ? rand(0.5, 0.9) : rand(0.22, 0.5);
  const s = mkSprite(petalTex, sc, z > -5 ? 0.75 : 0.5, false);
  s.position.set(rand(-5, 5), rand(-6, 8), z);
  petalsA.push({ s, vy: rand(0.3, 0.7), rot: rand(0, TAU), vr: rand(-0.6, 0.6), sway: rand(0, TAU) });
}

const bubbles = [];
let bubbleTimer = rand(0.5, 2);

const pellets = [], crumbs = [], ripples = [];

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

// ---------- captions + clock + buttons
const capEl = document.getElementById('caption');
const CAPS = ['touch the water', 'they will follow your finger', 'feed them', 'too much poking and they scatter'];
let capI = 0;
function showCap(txt) {
  if (!capEl) return;
  capEl.textContent = txt;
  capEl.classList.add('show');
  setTimeout(() => capEl.classList.remove('show'), 2600);
}
setInterval(() => { capI = (capI + 1) % CAPS.length; showCap(CAPS[capI]); }, 5600);
setTimeout(() => showCap(CAPS[0]), 1800);

const clockEl = document.getElementById('clock');
function tickClock() {
  if (!clockEl) return;
  const d = new Date();
  clockEl.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}
tickClock();
setInterval(tickClock, 20000);

const bf = document.getElementById('btn-feed');
if (bf) bf.addEventListener('click', () => { initAudio(); feed(); });
const bs = document.getElementById('btn-sound');
if (bs) bs.addEventListener('click', toggleMute);

// ---------- interactions
function feed() {
  const fr = frustumAt(-6);
  for (let i = 0; i < 5 && pellets.length < 24; i++) {
    const z = rand(-5, -9);
    const px = rand(-fr.halfW * 0.6, fr.halfW * 0.6);
    const s = mkSprite(pelletTex, 0.22, 1, false);
    s.position.set(px, 7.5, z);
    pellets.push({ x: px, y: -7.5, z: z, vy: rand(0.5, 0.8), sp: s, dead: false, settle: 0 });
  }
  bloop(180);
  showCap('feed them');
}

function mkCrumb(x, y, z) {
  const s = mkSprite(glowTex, 0.1, 0.7, true);
  s.position.set(x + rand(-0.3, 0.3), -y + rand(-0.2, 0.2), z);
  crumbs.push({ s, life: 0.6 });
}

const pointer = { active: false, wx: 0, sy: 0 };
const gyro = { gx: 0, gy: 0 };
window.addEventListener('deviceorientation', (e) => {
  if (e.gamma === null && e.beta === null) return;
  gyro.gx = clamp((e.gamma || 0) / 40, -1, 1);
  gyro.gy = clamp(((e.beta || 0) - 45) / 40, -1, 1);
});
function ndc(e) { return { x: (e.clientX / W) * 2 - 1, y: -(e.clientY / H) * 2 + 1 }; }
canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  const n = ndc(e);
  pointer.active = true;
  const p = worldAt(n.x, n.y, -8);
  pointer.wx = p.x; pointer.sy = -p.y;
  const g = new THREE.RingGeometry(0.85, 1, 40);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  m.position.set(p.x, p.y, -8);
  scene.add(m);
  ripples.push({ m, r: 0.5 });
  bloop(320);
  for (const f of fish) {
    const d = Math.hypot(f.x - pointer.wx, f.y - pointer.sy);
    if (d < 2.6) { f.scare = 1.4; }
  }
});
canvas.addEventListener('pointermove', (e) => {
  const n = ndc(e);
  pointer.active = true;
  const p = worldAt(n.x, n.y, -8);
  pointer.wx = p.x; pointer.sy = -p.y;
});
window.addEventListener('pointerup', () => { pointer.active = false; });
window.addEventListener('pointercancel', () => { pointer.active = false; });

// ---------- updates
function updFish(f, dt, t) {
  f.n += dt;
  const wander = Math.sin(f.n * 0.9) * 0.7 + Math.sin(f.n * 0.31 + 2.0) * 0.5;
  let desired = f.a + wander * dt * 2.2;
  let want = f.spd;
  const fr = frustumAt(f.z);
  const m = 1.2;
  let wx = 0, wy = 0, wall = false;
  if (f.x < -fr.halfW + m) { wx = 1; wall = true; }
  if (f.x > fr.halfW - m) { wx = -1; wall = true; }
  if (f.y < -fr.halfH + m) { wy = 1; wall = true; }
  if (f.y > fr.halfH - m) { wy = -1; wall = true; }
  if (wall) { desired = Math.atan2(wy, wx); want = f.spd * 1.2; }
  if (f.scare > 0) {
    f.scare = Math.max(0, f.scare - dt);
    const dx = f.x - pointer.wx, dy = f.y - pointer.sy;
    if (Math.hypot(dx, dy) < 3.5) { desired = Math.atan2(dy, dx); want = 2.0; }
  }
  let best = null, bd = 1e9;
  for (const p of pellets) {
    if (p.dead) continue;
    const d = Math.hypot(p.x - f.x, p.y - f.y) + Math.abs(p.z - f.z) * 0.4;
    if (d < bd) { bd = d; best = p; }
  }
  if (best && bd < 6) {
    desired = Math.atan2(best.y - f.y, best.x - f.x);
    want = 1.1 + bd * 0.08;
    if (bd < 0.7) {
      best.dead = true;
      best.sp.material.opacity = 0;
      f.eat = 1;
      bloop(240 + rand(-40, 40));
      for (let k = 0; k < 3; k++) mkCrumb(f.x, f.y, f.z);
    }
  }
  if (f.eat > 0) f.eat = Math.max(0, f.eat - dt * 1.6);
  let da = desired - f.a;
  while (da > Math.PI) da -= TAU;
  while (da < -Math.PI) da += TAU;
  f.a += clamp(da, -2.2 * dt, 2.2 * dt);
  const sp = want * (f.eat > 0 ? 0.7 : 1);
  f.x += Math.cos(f.a) * sp * dt;
  f.y += Math.sin(f.a) * sp * dt;
  f.zNext -= dt;
  if (f.zNext <= 0) {
    f.zT = clamp(f.zBase + rand(-4, 4), -16.5, -3.5);
    f.zNext = rand(3, 7);
  }
  f.z += clamp(f.zT - f.z, -0.6 * dt, 0.6 * dt);
  const dist = CAMZ - f.z;
  const haze = clamp((dist - 13) / 16, 0, 0.8);
  f.mat.color.setRGB(lerp(1, FOGC.r, haze), lerp(1, FOGC.g, haze), lerp(1, FOGC.b, haze));
  f.mat.opacity = 1 - haze * 0.3;
  const tex = FISH_TEX[f.pal];
  if (tex) {
    const nm = Math.cos(f.a) < 0 ? FISH_FLIP[f.pal] : tex;
    if (f.mat.map !== nm) { f.mat.map = nm; f.mat.needsUpdate = true; }
    f.mat.rotation = -f.a;
    if (!f.sized) {
      f.ar = tex.image.width / tex.image.height;
      f.sized = true;
    }
    const face = Math.abs(Math.cos(f.a));
    f.sp.scale.set(f.size * f.ar * (0.55 + 0.45 * face), f.size * (0.8 + 0.2 * face), 1);
  }
  f.sp.position.set(f.x, -f.y, f.z);
}

function update(dt, t) {
  const tx = (pointer.active ? pointer.wx * 0.22 : 0) + gyro.gx * 0.9 + Math.sin(t * 0.11) * 0.8;
  const ty = (pointer.active ? -pointer.sy * 0.16 : 0) + gyro.gy * 0.55 + Math.cos(t * 0.08) * 0.5;
  camera.position.x = lerp(camera.position.x, tx, Math.min(1, dt * 2));
  camera.position.y = lerp(camera.position.y, ty, Math.min(1, dt * 2));
  camera.lookAt(0, 0, -6);

  for (const f of fish) updFish(f, dt, t);

  for (let i = pellets.length - 1; i >= 0; i--) {
    const p = pellets[i];
    if (p.dead) { scene.remove(p.sp); pellets.splice(i, 1); continue; }
    const fr = frustumAt(p.z);
    if (p.y < fr.halfH - 0.4) p.y += p.vy * dt; else p.settle += dt;
    p.sp.position.set(p.x, -p.y, p.z);
    if (p.settle > 7) { p.dead = true; }
  }
  for (let i = crumbs.length - 1; i >= 0; i--) {
    const cr = crumbs[i];
    cr.life -= dt;
    cr.s.material.opacity = Math.max(0, cr.life) * 1.1;
    if (cr.life <= 0) { scene.remove(cr.s); crumbs.splice(i, 1); }
  }
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    r.r += dt * 2.2;
    r.m.scale.set(r.r * 1.4, r.r * 0.6, 1);
    r.m.material.opacity = Math.max(0, 0.55 * (1 - r.r / 2.4));
    if (r.r > 2.4) { scene.remove(r.m); ripples.splice(i, 1); }
  }

  bubbleTimer -= dt;
  if (bubbleTimer <= 0) {
    const z = rand(-4, -14);
    const s = mkSprite(bubbleTex, rand(0.08, 0.2) * (CAMZ - z) / 14, 0.5, false);
    s.position.set(rand(-4, 4), -8, z);
    bubbles.push({ s, y: -8, vy: rand(0.25, 0.5), wob: rand(0, TAU), z: z });
    bubbleTimer = rand(0.8, 2.2);
  }
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.y -= b.vy * dt;
    b.s.position.set(b.s.position.x + Math.sin(t * 2 + b.wob) * 0.15 * dt, -b.y, b.z);
    if (-b.y < -7.5) { scene.remove(b.s); bubbles.splice(i, 1); }
  }

  for (const sh of shafts) {
    const sway = Math.sin(t * 0.13 + sh.ph) * 0.7;
    sh.m.position.x = sh.x0 + sway;
    sh.m.material.opacity = 0.11 + 0.05 * Math.sin(t * 0.4 + sh.ph * 2);
    sh.gl.position.x = sh.x0 + sway;
  }
  const pa = mgeo.attributes.position;
  for (let i = 0; i < MOTES; i++) {
    const ms = mseed[i];
    const sway = Math.sin(t * 0.13 + ms.si * 1.7) * 0.7;
    const y3 = 13 - ((ms.y0 + t * ms.v) % 19);
    const x3 = -4.5 + ms.si * 4.5 + sway + ms.dx - (13 - y3) * 0.45;
    pa.array[i * 3] = x3;
    pa.array[i * 3 + 1] = y3;
    pa.array[i * 3 + 2] = -9 - ms.si * 2.5;
  }
  pa.needsUpdate = true;

  for (const sp of sparkA) {
    sp.s.position.x += sp.vx * dt;
    sp.s.position.y += sp.vy * dt;
    sp.s.material.opacity = 0.06 + 0.06 * Math.sin(t * 0.8 + sp.ph);
  }
  for (const p of petalsA) {
    p.s.position.y -= p.vy * dt;
    p.s.position.x += Math.sin(t * 0.7 + p.sway) * 0.3 * dt;
    p.rot += p.vr * dt;
    p.s.material.rotation = p.rot;
    if (p.s.position.y < -9) { p.s.position.y = 9; p.s.position.x = rand(-5, 5); }
  }
}

function onResize() {
  W = window.innerWidth; H = window.innerHeight;
  renderer.setSize(W, H);
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  update(dt, t);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
