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
scene.add(new THREE.HemisphereLight(0xf4f6ff, 0x5a63a8, 1.1));
const sunL = new THREE.DirectionalLight(0xfff1dc, 0.9);
sunL.position.set(2.5, 9, 5);
scene.add(sunL);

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
  gr.addColorStop(0.72, 'rgba(255,255,255,0.34)');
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

// ---------- fish: procedural spine + skin, no pngs
const PALETTES = [
  { base: ['#fdf6ea', '#f0e4d2', '#d3c5b0'], fin: 0xf2d9be, spots: [], cap: null },
  { base: ['#faf4e9', '#f2e8d6', '#dcd2c0'], fin: 0xf0c093, spots: [[0.3, 0.42, '#d4693b'], [0.62, 0.6, '#3a3540'], [0.82, 0.34, '#e08a4a'], [0.45, 0.7, '#d4693b']], cap: null },
  { base: ['#fbf3e6', '#f4e9d6', '#e2d4be'], fin: 0xf0a468, spots: [], cap: ['#e07038', 0.85] },
  { base: ['#f8dcae', '#eec88c', '#d5a45e'], fin: 0xe8b060, spots: [], cap: ['#d99a52', 0.5] },
  { base: ['#3c3840', '#2c2930', '#1d1b22'], fin: 0x6e563c, spots: [], cap: null }
];

function fanGeo(R, n, spread) {
  const verts = [0, 0, 0], uvs = [0, 0.5];
  for (let i = 0; i <= n; i++) {
    const th = -spread + (2 * spread * i) / n;
    verts.push(Math.cos(th) * R, Math.sin(th) * R, 0);
    uvs.push(1, i / n);
  }
  const idx = [];
  for (let i = 0; i < n; i++) idx.push(0, i + 1, i + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

function fanScallop(R, n, spread) {
  const verts = [0, 0, 0], uvs = [0, 0.5];
  for (let i = 0; i <= n; i++) {
    const th = -spread + (2 * spread * i) / n;
    const rr = R * (1 + 0.2 * Math.sin(3 * th + 0.6));
    verts.push(Math.cos(th) * rr, Math.sin(th) * rr, 0);
    uvs.push(1, i / n);
  }
  const idx = [];
  for (let i = 0; i < n; i++) idx.push(0, i + 1, i + 2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

function ribbonTex(P) {
  const hex = '#' + P.fin.toString(16).padStart(6, '0');
  const r = parseInt(hex.slice(1, 3), 16), g2 = parseInt(hex.slice(3, 5), 16), b2 = parseInt(hex.slice(5, 7), 16);
  const c = (a) => 'rgba(' + r + ',' + g2 + ',' + b2 + ',' + a + ')';
  return makeTex(64, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, c(0.4)); gr.addColorStop(0.35, c(0.72)); gr.addColorStop(1, c(0.95));
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.lineWidth = 2.4;
    for (let ri = 0; ri < 7; ri++) {
      const tR = (ri + 0.5) / 7;
      g.strokeStyle = 'rgba(' + Math.round(r * 0.58) + ',' + Math.round(g2 * 0.58) + ',' + Math.round(b2 * 0.58) + ',' + (0.16 + 0.2 * Math.sin(tR * Math.PI)).toFixed(3) + ')';
      g.beginPath();
      g.moveTo(tR * w, 0);
      g.lineTo(tR * w, h);
      g.stroke();
    }
  });
}

function fishSkinTex(P) {
  return makeTex(128, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, P.base[0]);
    gr.addColorStop(0.55, P.base[1]);
    gr.addColorStop(1, P.base[2]);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    if (P.cap) {
      const rg = g.createRadialGradient(w * 0.42, h * 0.1, 2, w * 0.42, h * 0.1, w * 0.42);
      rg.addColorStop(0, P.cap[0]);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = P.cap[1];
      g.fillStyle = rg;
      g.fillRect(0, 0, w, h * 0.55);
      g.globalAlpha = 1;
    }
    for (const spt of P.spots) {
      g.globalAlpha = 0.85;
      g.fillStyle = spt[2];
      g.beginPath();
      g.ellipse(spt[0] * w, spt[1] * h, 16 + Math.random() * 10, 11 + Math.random() * 8, Math.random() * 3, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    const shd = g.createLinearGradient(0, 0, 0, h);
    shd.addColorStop(0, 'rgba(255,255,255,0.40)');
    shd.addColorStop(0.34, 'rgba(255,255,255,0.16)');
    shd.addColorStop(0.56, 'rgba(0,0,0,0.22)');
    shd.addColorStop(0.82, 'rgba(0,0,0,0.55)');
    shd.addColorStop(1, 'rgba(0,0,0,0.62)');
    g.fillStyle = shd;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.09;
    g.fillStyle = '#000';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(Math.random() * w, h * (0.35 + Math.random() * 0.45), 18, 7, 0, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(120,80,50,0.12)';
    g.lineWidth = 1;
    for (let ry = 0; ry < 6; ry++) {
      const yy = h * (0.16 + 0.13 * ry);
      for (let cxi = 0; cxi < 9; cxi++) {
        g.beginPath();
        g.arc(w * (0.05 + cxi * 0.115) + (ry % 2) * w * 0.05, yy, h * 0.075, Math.PI * 1.2, Math.PI * 1.8);
        g.stroke();
      }
    }
    g.strokeStyle = 'rgba(140,85,45,0.25)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.ellipse(w * 0.15, h * 0.5, h * 0.15, h * 0.3, 0, Math.PI * 0.55, Math.PI * 1.45);
    g.stroke();
    g.globalAlpha = 1;
  });
}

function finTex(P, alongY) {
  const hex = '#' + P.fin.toString(16).padStart(6, '0');
  const r = parseInt(hex.slice(1, 3), 16), g2 = parseInt(hex.slice(3, 5), 16), b2 = parseInt(hex.slice(5, 7), 16);
  const c = (a) => 'rgba(' + r + ',' + g2 + ',' + b2 + ',' + a + ')';
  return makeTex(64, 64, (g, w, h) => {
    const gr = alongY ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, w, 0);
    if (alongY) { gr.addColorStop(0, c(0.05)); gr.addColorStop(0.4, c(0.8)); gr.addColorStop(1, c(0.95)); }
    else { gr.addColorStop(0, c(0.95)); gr.addColorStop(0.55, c(0.8)); gr.addColorStop(1, c(0.25)); }
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.lineWidth = 2.2;
    for (let ri = 1; ri < 10; ri++) {
      const tR = ri / 10;
      const aR = 0.14 + 0.2 * Math.sin(tR * Math.PI);
      g.strokeStyle = 'rgba(' + Math.round(r * 0.62) + ',' + Math.round(g2 * 0.62) + ',' + Math.round(b2 * 0.62) + ',' + aR.toFixed(3) + ')';
      g.beginPath();
      if (alongY) { g.moveTo(tR * w, 0); g.lineTo(tR * w, h); } else { g.moveTo(0, tR * h); g.lineTo(w, tR * h); }
      g.stroke();
    }
  });
}

// spine profile: rings run head (z +1.8) to tail base (z -1.6); widths/heights are per-fish
const NSP = 16, RSEG = 16, NDOR = 6;
const RN = 9, RC = 3, RLEN = 2.5;
const SZZ = [], DORSI = [], DORSH = [];
for (let i = 0; i < NSP; i++) {
  SZZ.push(1.8 - (i / (NSP - 1)) * 3.4);
}
for (let k = 0; k < NDOR; k++) {
  const sF = 0.26 + k * 0.072;
  DORSI.push(Math.round(sF * (NSP - 1)));
  DORSH.push(0.14 + Math.sin(((k + 0.5) / NDOR) * Math.PI) * 0.26);
}

function makeSpineFish(pal) {
  const P = PALETTES[pal];
  const grp = new THREE.Group();
  const NV = NSP * (RSEG + 1);
  const pos = new Float32Array(NV * 3);
  const uvA = new Float32Array(NV * 2);
  const idx = [];
  for (let i = 0; i < NSP; i++) {
    for (let j = 0; j <= RSEG; j++) {
      const k = i * (RSEG + 1) + j;
      const th = (j / RSEG) * TAU;
      uvA[k * 2] = i / (NSP - 1);
      uvA[k * 2 + 1] = (Math.sin(th) + 1) / 2;
    }
  }
  for (let i = 0; i < NSP - 1; i++) {
    for (let j = 0; j < RSEG; j++) {
      const a = i * (RSEG + 1) + j, b = a + 1, c = a + RSEG + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvA, 2));
  geo.setIndex(idx);
  const body = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ map: fishSkinTex(P), shininess: 4, specular: 0x0c1016, side: THREE.DoubleSide }));
  body.frustumCulled = false;
  grp.add(body);
  const eyeGeo = new THREE.SphereGeometry(0.065, 8, 6);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x241a12 });
  const glGeo = new THREE.SphereGeometry(0.018, 6, 5);
  const glMat = new THREE.MeshBasicMaterial({ color: 0xeef2ff });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(eyeGeo, eyeMat);
    e.position.set(sx * 0.26, 0.18, 1.24);
    grp.add(e);
    const gl = new THREE.Mesh(glGeo, glMat);
    gl.position.set(sx * 0.31, 0.22, 1.28);
    grp.add(gl);
  }
  const tail = new THREE.Group();
  const stem = new THREE.Mesh(fanGeo(0.42, 1, 0.22), new THREE.MeshBasicMaterial({ map: finTex(P, false), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  stem.rotation.y = -Math.PI / 2;
  tail.add(stem);
  const ribs = [];
  for (const side of [-1, 1]) {
    const nv = (RN + 1) * (RC + 1);
    const rpos = new Float32Array(nv * 3);
    const ruv = new Float32Array(nv * 2);
    const base = new Float32Array(nv * 3);
    for (let r = 0; r <= RN; r++) {
      const sF = r / RN;
      const wid = 0.36 * (1 - 0.35 * sF);
      for (let c = 0; c <= RC; c++) {
        const k = r * (RC + 1) + c;
        const fx = (c / RC - 0.5) * wid + side * 0.12 * Math.pow(sF, 1.3);
        const fy = -0.26 * Math.pow(sF, 1.5) + 0.05 * Math.sin(sF * Math.PI);
        base[k * 3] = fx; base[k * 3 + 1] = fy; base[k * 3 + 2] = -RLEN * sF;
        rpos[k * 3] = fx; rpos[k * 3 + 1] = fy; rpos[k * 3 + 2] = -RLEN * sF;
        ruv[k * 2] = c / RC; ruv[k * 2 + 1] = sF;
      }
    }
    const ridx = [];
    for (let r = 0; r < RN; r++) {
      for (let c = 0; c < RC; c++) {
        const a = r * (RC + 1) + c, b = a + 1, c2 = a + RC + 1, d = c2 + 1;
        ridx.push(a, c2, b, b, c2, d);
      }
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(rpos, 3).setUsage(THREE.DynamicDrawUsage));
    rg.setAttribute('uv', new THREE.BufferAttribute(ruv, 2));
    rg.setIndex(ridx);
    const rm = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: ribbonTex(P), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    rm.frustumCulled = false;
    rm.userData.side = side;
    tail.add(rm);
    ribs.push({ geo: rg, pos: rpos, base: base, side: side });
  }
  grp.add(tail);
  const dpos = new Float32Array(NDOR * 2 * 3);
  const didx = [];
  for (let k = 0; k < NDOR - 1; k++) {
    const a = k * 2, b = a + 1, c = a + 2, d = a + 3;
    didx.push(a, c, b, b, c, d);
  }
  const dorsGeo = new THREE.BufferGeometry();
  dorsGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3).setUsage(THREE.DynamicDrawUsage));
  const duv = new Float32Array(NDOR * 2 * 2);
  for (let k = 0; k < NDOR; k++) {
    duv[(k * 2) * 2] = k / (NDOR - 1); duv[(k * 2) * 2 + 1] = 0;
    duv[(k * 2 + 1) * 2] = k / (NDOR - 1); duv[(k * 2 + 1) * 2 + 1] = 1;
  }
  dorsGeo.setAttribute('uv', new THREE.BufferAttribute(duv, 2));
  dorsGeo.setIndex(didx);
  const dors = new THREE.Mesh(dorsGeo, new THREE.MeshBasicMaterial({ map: finTex(P, true), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  dors.frustumCulled = false;
  grp.add(dors);
  const pects = [], pectBase = [];
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(fanGeo(0.46, 5, 0.7), new THREE.MeshBasicMaterial({ map: finTex(P, false), transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    p.position.set(sx * 0.32, -0.12, 0.9);
    if (sx < 0) p.scale.x = -1;
    p.rotation.y = sx * 0.85;
    p.rotation.z = -0.5;
    pectBase.push(-0.5);
    grp.add(p);
    pects.push(p);
  }
  const prof = { szw: [], ht: [], hb: [], hu: [] };
  for (let i = 0; i < NSP; i++) {
    const sF = i / (NSP - 1);
    let env = Math.sin(Math.pow(sF, 0.75) * Math.PI) * 0.86 + 0.1;
    if (sF < 0.22) env = 0.62 * (1 - Math.pow((0.22 - sF) / 0.22, 1.7)) + env * 0.38;
    if (sF > 0.7) env *= 1 - (sF - 0.7) * 0.45;
    prof.szw.push((0.34 * env + 0.03) * (0.85 + Math.random() * 0.33));
    const hump = Math.exp(-Math.pow((sF - 0.34) / 0.24, 2)) * (0.25 + Math.random() * 0.3);
    prof.ht.push((0.46 * env + 0.05) * (1 + hump) * (0.85 + Math.random() * 0.3));
    prof.hb.push((0.46 * env + 0.05) * 0.9 * (0.85 + Math.random() * 0.3));
    prof.hu.push(0.05 + hump * 0.08);
  }
  grp.userData = { tail, pects, pectBase, geo, dorsGeo, prof, ribs };
  return grp;
}

const _dummy = new THREE.Object3D();
const _tmp = new THREE.Vector3();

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
  const grp = makeSpineFish(FPAL[i]);
  grp.scale.setScalar(rand(1.0, 2.2) * 0.48);
  scene.add(grp);
  const ud0 = grp.userData;
  fish.push({ sp: grp, prof: ud0.prof, geo: ud0.geo, geoPos: ud0.geo.attributes.position.array, dorsGeo: ud0.dorsGeo, dorsPos: ud0.dorsGeo.attributes.position.array, pal: FPAL[i], zBase: FDEPTH[i], z: FDEPTH[i], zT: clamp(FDEPTH[i] + rand(-4, 4), -16.5, -3.5), zNext: rand(2, 7), x: rand(-4, 4), y: rand(-3.5, 4), a: rand(0, TAU), spd: rand(0.4, 1.0), size: rand(1.0, 2.2), phase: rand(0, TAU), n: rand(0, 10), eat: 0, scare: 0, state: 'glide', sTimer: rand(2, 5), cur: 0.5, turnS: 0, tapSeq: 0, tapDelay: 0, tapHold: 0, tapX: 0, tapY: 0 });
}

let tapSeq = 0;
function tapPond(tx, ty) {
  tapSeq++;
  for (const f of fish) {
    const d = Math.hypot(f.x - tx, f.y - ty);
    if (f.size < 1.35) {
      f.scare = 1.3;
    } else {
      f.tapX = tx; f.tapY = ty;
      f.tapDelay = d * 0.12 + rand(0, 0.25);
      f.tapSeq = tapSeq;
    }
  }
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
for (let i = 0; i < 5; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 16), new THREE.MeshBasicMaterial({ map: shaftTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.28 }));
  m.position.set(-6.2 + i * 3.1, 6.5, -9 - (i % 3) * 2.5);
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

const gravelTex = makeTex(512, 128, (g, w, h) => {
  const gr3 = g.createLinearGradient(0, 0, 0, h);
  gr3.addColorStop(0, 'rgba(58,74,96,0)');
  gr3.addColorStop(0.75, 'rgba(58,74,96,0.85)');
  gr3.addColorStop(1, 'rgba(34,44,58,1)');
  g.fillStyle = gr3;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 340; i++) {
    const x = Math.random() * w, y = h * (1 - Math.pow(Math.random(), 1.7) * 0.62);
    const rr = 1.5 + Math.random() * 9;
    const hue = ['#6b6257', '#7a6a55', '#5d5d66', '#8a7a63', '#4e5a5c'][Math.floor(Math.random() * 5)];
    g.globalAlpha = 0.35 + Math.random() * 0.6;
    g.fillStyle = hue;
    g.beginPath();
    g.ellipse(x, y, rr, rr * (0.6 + Math.random() * 0.3), Math.random() * 3, 0, TAU);
    g.fill();
  }
  g.globalCompositeOperation = 'destination-out';
  for (let ex = 0; ex < w; ex += 6) {
    const fade = h * (0.44 + Math.random() * 0.2);
    const eg = g.createLinearGradient(0, fade - 24, 0, fade + 6);
    eg.addColorStop(0, 'rgba(0,0,0,1)');
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = eg;
    g.fillRect(ex, 0, 6, fade + 6);
  }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(13, 6), new THREE.MeshBasicMaterial({ map: gravelTex, transparent: true, depthWrite: false }));
floor.position.set(0, -8.2, -13);
scene.add(floor);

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
const CAPS = ['touch the water', 'they will follow your finger', 'feed them', 'too much poking and they scatter', 'stir the water anywhere'];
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
  pointer.lwx = pointer.wx; pointer.lsy = pointer.sy; pointer.stirAcc = 0;
  pointer.dragDist = 0;
});
canvas.addEventListener('pointermove', (e) => {
  const n = ndc(e);
  const was = pointer.active;
  pointer.active = true;
  const p = worldAt(n.x, n.y, -8);
  pointer.wx = p.x; pointer.sy = -p.y;
  if (!was) { pointer.lwx = p.x; pointer.lsy = -p.y; pointer.stirAcc = 0; pointer.dragDist = 0; }
});
window.addEventListener('pointerup', () => {
  if (pointer.active && (pointer.dragDist || 0) < 0.35) {
    const g = new THREE.RingGeometry(0.85, 1, 40);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.position.set(pointer.wx, -pointer.sy, -8);
    scene.add(m);
    ripples.push({ m, r: 0.5, o: 0.55 });
    bloop(320);
    tapPond(pointer.wx, pointer.sy);
    flPoke(pointer.wx, pointer.sy);
  }
  pointer.active = false;
});
window.addEventListener('pointercancel', () => { pointer.active = false; });

// ---------- touch fluid: stir anywhere, everything rides the current
const FLN = 24, FL_SPAN = 19, FL_X0 = -9.5, FL_Y0 = -9.5, FL_D = FL_SPAN / (FLN - 1);
const flVx = new Float32Array(FLN * FLN), flVy = new Float32Array(FLN * FLN);
const flTX = new Float32Array(FLN * FLN), flTY = new Float32Array(FLN * FLN);
pointer.lwx = 0; pointer.lsy = 0; pointer.stirAcc = 0;
function flSample(x, y) {
  let gx = (x - FL_X0) / FL_D, gy = (y - FL_Y0) / FL_D;
  gx = Math.max(0, Math.min(FLN - 1.001, gx)); gy = Math.max(0, Math.min(FLN - 1.001, gy));
  const ix = gx | 0, iy = gy | 0, fxg = gx - ix, fyg = gy - iy, i = iy * FLN + ix;
  return {
    x: flVx[i] * (1 - fxg) * (1 - fyg) + flVx[i + 1] * fxg * (1 - fyg) + flVx[i + FLN] * (1 - fxg) * fyg + flVx[i + FLN + 1] * fxg * fyg,
    y: flVy[i] * (1 - fxg) * (1 - fyg) + flVy[i + 1] * fxg * (1 - fyg) + flVy[i + FLN] * (1 - fxg) * fyg + flVy[i + FLN + 1] * fxg * fyg
  };
}
function flCells(cx, cy, rad) {
  return [Math.max(0, Math.floor((cx - rad - FL_X0) / FL_D)), Math.min(FLN - 1, Math.ceil((cx + rad - FL_X0) / FL_D)),
    Math.max(0, Math.floor((cy - rad - FL_Y0) / FL_D)), Math.min(FLN - 1, Math.ceil((cy + rad - FL_Y0) / FL_D))];
}
function flInject(cx, cy, vx, vy, rad, str) {
  const c = flCells(cx, cy, rad);
  for (let iy = c[2]; iy <= c[3]; iy++) for (let ix = c[0]; ix <= c[1]; ix++) {
    const wx = FL_X0 + ix * FL_D, wy = FL_Y0 + iy * FL_D;
    const d2 = (wx - cx) * (wx - cx) + (wy - cy) * (wy - cy);
    if (d2 > rad * rad) continue;
    const g = Math.exp(-d2 / (rad * rad * 0.45)), i = iy * FLN + ix;
    flVx[i] += vx * g * str; flVy[i] += vy * g * str;
  }
}
function flPoke(cx, cy) {
  const rad = 2.6, c = flCells(cx, cy, rad);
  for (let iy = c[2]; iy <= c[3]; iy++) for (let ix = c[0]; ix <= c[1]; ix++) {
    const wx = FL_X0 + ix * FL_D, wy = FL_Y0 + iy * FL_D;
    const dx = wx - cx, dy = wy - cy, d = Math.hypot(dx, dy);
    if (d > rad || d < 1e-4) continue;
    const g = 1 - d / rad, i = iy * FLN + ix;
    flVx[i] += (dx / d) * g * 3.2; flVy[i] += (dy / d) * g * 3.2;
  }
}
function updFluid(dt) {
  if (pointer.active) {
    const dx = pointer.wx - pointer.lwx, dy = pointer.sy - pointer.lsy, dd = Math.hypot(dx, dy);
    if (dd > 0.02) {
      const k = Math.min(dd / Math.max(dt, 1e-3), 9) / dd;
      flInject(pointer.wx, pointer.sy, dx * k, dy * k, 2.4, 0.85);
      pointer.stirAcc += dd;
      pointer.dragDist += dd;
      if (pointer.stirAcc > 0.5) {
        pointer.stirAcc = 0;
        const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.58, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false, fog: false, side: THREE.DoubleSide }));
        m.position.set(pointer.wx, -pointer.sy, -8);
        scene.add(m);
        ripples.push({ m, r: 0.35, o: 0.3, fast: 1 });
      }
    }
    pointer.lwx = pointer.wx; pointer.lsy = pointer.sy;
  }
  const dec = Math.exp(-dt * 1.15), mix = Math.min(0.5, dt * 6) * 0.3;
  flTX.set(flVx); flTY.set(flVy);
  for (let iy = 0; iy < FLN; iy++) for (let ix = 0; ix < FLN; ix++) {
    const i = iy * FLN + ix;
    const lf = ix > 0 ? i - 1 : i, rt = ix < FLN - 1 ? i + 1 : i, up = iy > 0 ? i - FLN : i, dn = iy < FLN - 1 ? i + FLN : i;
    flVx[i] = (flTX[i] + (flTX[lf] + flTX[rt] + flTX[up] + flTX[dn] - 4 * flTX[i]) * mix) * dec;
    flVy[i] = (flTY[i] + (flTY[lf] + flTY[rt] + flTY[up] + flTY[dn] - 4 * flTY[i]) * mix) * dec;
  }
}

// ---------- updates
function updFish(f, dt, t) {
  f.n += dt;
  if (f.tapSeq && f.tapDelay > 0) {
    f.tapDelay -= dt;
    if (f.tapDelay <= 0) { f.state = 'burst'; f.sTimer = 0.8; f.tapHold = 5.5; f.tapSeq = 0; }
  }
  f.sTimer -= dt;
  if (f.sTimer <= 0) {
    if (f.state === 'glide') {
      const r = Math.random();
      if (r < 0.3) { f.state = 'coast'; f.sTimer = rand(1, 2.6); }
      else if (r < 0.4) { f.state = 'hover'; f.sTimer = rand(0.7, 1.5); }
      else { f.state = 'glide'; f.sTimer = rand(2, 5); }
    } else if (f.state === 'burst') {
      f.state = Math.random() < 0.5 ? 'glide' : 'coast';
      f.sTimer = rand(1.5, 4);
    } else {
      f.state = 'glide';
      f.sTimer = rand(2, 6);
    }
  }
  const WANT = { glide: f.spd, coast: f.spd * 0.32, hover: 0.05, burst: 2.3, pivot: f.spd * 0.5 };
  let want = WANT[f.state] || f.spd;
  let fx = Math.cos(f.a) + Math.sin(f.n * 0.57 + f.phase) * 0.5;
  let fy = Math.sin(f.a) + Math.cos(f.n * 0.41 + f.phase * 1.7) * 0.5;
  let sx2 = 0, sy2 = 0, ax2 = 0, ay2 = 0, cx2 = 0, cy2 = 0, nb = 0;
  for (const o of fish) {
    if (o === f) continue;
    const dx = f.x - o.x, dy = f.y - o.y, d2 = dx * dx + dy * dy;
    if (d2 < 6.5 && d2 > 1e-6) {
      const d = Math.sqrt(d2);
      sx2 += (dx / d) * (2.0 / (d + 0.25));
      sy2 += (dy / d) * (2.0 / (d + 0.25));
    }
    if (d2 < 30) { ax2 += Math.cos(o.a); ay2 += Math.sin(o.a); cx2 += o.x - f.x; cy2 += o.y - f.y; nb++; }
  }
  fx += sx2; fy += sy2;
  if (nb > 0) {
    fx += (ax2 / nb - Math.cos(f.a)) * 0.75 + (cx2 / nb) * 0.14;
    fy += (ay2 / nb - Math.sin(f.a)) * 0.75 + (cy2 / nb) * 0.14;
  }
  const fr = frustumAt(f.z);
  const mg = 1.5;
  if (f.x < -fr.halfW + mg) fx += 2.2 * (1 - (f.x + fr.halfW) / mg);
  if (f.x > fr.halfW - mg) fx -= 2.2 * (1 - (fr.halfW - f.x) / mg);
  if (f.y < -fr.halfH + mg) fy += 2.2 * (1 - (f.y + fr.halfH) / mg);
  if (f.y > fr.halfH - mg) fy -= 2.2 * (1 - (fr.halfH - f.y) / mg);
  if (f.scare > 0) {
    f.scare = Math.max(0, f.scare - dt);
    const dx = f.x - pointer.wx, dy = f.y - pointer.sy, d = Math.hypot(dx, dy) + 1e-4;
    if (d < 4) { fx += (dx / d) * 3 * (1 - d / 4); fy += (dy / d) * 3 * (1 - d / 4); }
  }
  if (f.tapHold > 0) {
    f.tapHold -= dt;
    const dx = f.tapX - f.x, dy = f.tapY - f.y, d = Math.hypot(dx, dy) + 1e-4;
    if (d > 1.1) { fx += (dx / d) * 2.4; fy += (dy / d) * 2.4; }
    else { fx += (-dy / d) * 1.4; fy += (dx / d) * 1.4; }
  }
  let best = null, bd = 1e9;
  for (const p of pellets) {
    if (p.dead) continue;
    const d = Math.hypot(p.x - f.x, p.y - f.y) + Math.abs(p.z - f.z) * 0.4;
    if (d < bd) { bd = d; best = p; }
  }
  if (best && bd < 6) {
    fx += ((best.x - f.x) / bd) * 2.4; fy += ((best.y - f.y) / bd) * 2.4;
    want = Math.max(want, 1.2);
    if (bd < 0.7) {
      best.dead = true;
      best.sp.material.opacity = 0;
      f.eat = 1;
      bloop(240 + rand(-40, 40));
      for (let k = 0; k < 3; k++) mkCrumb(f.x, f.y, f.z);
    }
  }
  if (f.eat > 0) f.eat = Math.max(0, f.eat - dt * 1.6);
  const flv = flSample(f.x, f.y);
  fx += flv.x * 2.2; fy += flv.y * 2.2;
  f.x += flv.x * dt * 0.4; f.y += flv.y * dt * 0.4;
  const des = Math.atan2(fy, fx);
  let da = des - f.a;
  while (da > Math.PI) da -= TAU;
  while (da < -Math.PI) da += TAU;
  if (Math.abs(da) > 1.1 && f.state !== 'burst' && f.state !== 'hover') { f.state = 'pivot'; f.sTimer = Math.max(f.sTimer, 0.5); }
  const rate = f.state === 'burst' || f.state === 'pivot' ? 3.0 : 1.6;
  const dStep = clamp(da, -rate * dt, rate * dt);
  f.a += dStep;
  f.turnS = lerp(f.turnS, dStep / Math.max(dt, 1e-4), Math.min(1, dt * 6));
  f.cur = lerp(f.cur, want * (f.eat > 0 ? 0.7 : 1), Math.min(1, dt * 2.6));
  f.x += Math.cos(f.a) * f.cur * dt;
  f.y += Math.sin(f.a) * f.cur * dt;
  f.zNext -= dt;
  if (f.zNext <= 0) {
    f.zT = clamp(f.zBase + rand(-4, 4), -16.5, -3.5);
    f.zNext = rand(3, 7);
  }
  f.z += clamp(f.zT - f.z, -0.6 * dt, 0.6 * dt);
  const effort = f.state === 'burst' ? 1.5 : (f.state === 'coast' || f.state === 'hover') ? 0.5 : 1;
  const amp = (0.14 + Math.min(f.cur, 2.4) * 0.18) * effort;
  const tf = 3.1 + Math.min(f.cur, 2.4) * 1.9 * effort;
  const pos = f.geoPos;
  const bend = [];
  for (let i = 0; i < NSP; i++) {
    const sF = i / (NSP - 1);
    bend.push(Math.sin(t * tf + f.phase - sF * 3.1) * amp * (0.15 + sF * sF) + clamp(f.turnS, -3, 3) * sF * sF * 0.42);
  }
  let vi3 = 0;
  for (let i = 0; i < NSP; i++) {
    const cxL = bend[i] * 0.55;
    const yw = Math.sin(t * tf + f.phase - (i / (NSP - 1)) * 3.1 + 1.25) * amp * 0.22 * Math.pow(i / (NSP - 1), 2);
    for (let j = 0; j <= RSEG; j++) {
      const th = (j / RSEG) * TAU;
      const sn = Math.sin(th);
      pos[vi3++] = cxL + f.prof.szw[i] * Math.cos(th);
      pos[vi3++] = f.prof.hu[i] + (sn >= 0 ? f.prof.ht[i] : f.prof.hb[i]) * sn + yw;
      pos[vi3++] = SZZ[i];
    }
  }
  f.geo.attributes.position.needsUpdate = true;
  f.geo.computeVertexNormals();
  const dp = f.dorsPos;
  let di = 0;
  for (let k = 0; k < NDOR; k++) {
    const i0 = DORSI[k];
    const yBase = f.prof.hu[i0] + f.prof.ht[i0] - 0.08;
    dp[di++] = bend[i0] * 0.55; dp[di++] = yBase; dp[di++] = SZZ[i0];
    dp[di++] = bend[i0] * 0.55; dp[di++] = yBase + DORSH[k]; dp[di++] = SZZ[i0] - 0.18;
  }
  f.dorsGeo.attributes.position.needsUpdate = true;
  const ud = f.sp.userData;
  const ti = NSP - 1, tdx = bend[ti] - bend[ti - 1];
  ud.tail.position.set(bend[ti] * 0.55, 0, SZZ[ti]);
  ud.tail.rotation.y = Math.atan2(-tdx * 0.55, 3.4 / (NSP - 1)) + Math.sin(t * tf + f.phase) * 0.18;
  for (const rib of ud.ribs) {
    const rp = rib.pos, rb = rib.base, side = rib.side;
    let ri3 = 0;
    for (let r = 0; r <= RN; r++) {
      const sF = r / RN;
      const sway = Math.sin(t * tf + f.phase - (3.1 + sF * 2.4) + side * 0.25) * amp * (0.85 + sF * 1.05);
      const flut = Math.sin(t * tf * 0.85 + f.phase - sF * 2.0 + (side > 0 ? 0.9 : 0)) * amp * 0.3 * sF;
      for (let c = 0; c <= RC; c++) {
        rp[ri3] = rb[ri3] + sway; ri3++;
        rp[ri3] = rb[ri3] + flut; ri3++;
        rp[ri3] = rb[ri3] - Math.abs(sway) * 0.12 * sF; ri3++;
      }
    }
    rib.geo.attributes.position.needsUpdate = true;
  }
  for (let pi = 0; pi < ud.pects.length; pi++) ud.pects[pi].rotation.z = ud.pectBase[pi] + Math.sin(t * 2.8 + f.phase + pi * 1.5) * 0.35;
  if (f.cur > 0.02 || Math.abs(f.turnS) > 0.05) {
    _dummy.position.set(f.x, -f.y, f.z);
    _tmp.set(f.x + Math.cos(f.a), -f.y - Math.sin(f.a), f.z + clamp(f.zT - f.z, -0.6, 0.6) * 1.4);
    _dummy.lookAt(_tmp);
    f.sp.quaternion.slerp(_dummy.quaternion, Math.min(1, dt * 3.0));
  }
  f.sp.position.set(f.x, -f.y, f.z);
}

function update(dt, t) {
  const tx = (pointer.active ? pointer.wx * 0.22 : 0) + gyro.gx * 0.9 + Math.sin(t * 0.11) * 0.8;
  const ty = (pointer.active ? -pointer.sy * 0.16 : 0) + gyro.gy * 0.55 + Math.cos(t * 0.08) * 0.5;
  camera.position.x = lerp(camera.position.x, tx, Math.min(1, dt * 2));
  camera.position.y = lerp(camera.position.y, ty, Math.min(1, dt * 2));
  camera.lookAt(0, 0, -6);

  updFluid(dt);
  for (const f of fish) updFish(f, dt, t);

  for (let i = pellets.length - 1; i >= 0; i--) {
    const p = pellets[i];
    if (p.dead) { scene.remove(p.sp); pellets.splice(i, 1); continue; }
    const fr = frustumAt(p.z);
    if (p.y < fr.halfH - 0.4) p.y += p.vy * dt; else p.settle += dt;
    const pf = flSample(p.x, p.y);
    p.x += pf.x * dt * 0.9; p.y += pf.y * dt * 0.55;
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
    const fR = r.fast ? 1.6 : 1, rMx = r.fast ? 1.6 : 2.4;
    r.r += dt * 2.2 * fR;
    r.m.scale.set(r.r * 1.4, r.r * 0.6, 1);
    r.m.material.opacity = Math.max(0, (r.o || 0.55) * (1 - r.r / rMx));
    if (r.r > rMx) { scene.remove(r.m); ripples.splice(i, 1); }
  }

  bubbleTimer -= dt;
  if (bubbleTimer <= 0) {
    const z = rand(-4, -14);
    const n = 1 + (Math.random() < 0.4 ? 1 : 0) + (Math.random() < 0.2 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const s = mkSprite(bubbleTex, rand(0.09, 0.42) * (CAMZ - z) / 14, rand(0.4, 0.75), false);
      s.position.set(rand(-4, 4), -8, z + rand(-0.8, 0.8));
      bubbles.push({ s, y: -8, vy: rand(0.2, 0.55), wob: rand(0, TAU), z: s.position.z });
    }
    bubbleTimer = rand(0.6, 2.4);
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
    sh.m.material.opacity = 0.26 + 0.08 * Math.sin(t * 0.4 + sh.ph * 2);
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
