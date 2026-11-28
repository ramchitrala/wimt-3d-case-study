// Konkan 3D world — procedural Three.js scene for the "Where is my Train" 3D concept.
// Pure function of authored time: update(T) sets every transform, draw() renders.
(function () {
'use strict';
const SW = 792, SH = 1748;
const LIST = { lineX: 196, row0: 435, rowH: 150, trainFrac: 0.8 };
const PAPER = '#f6f5f3';
window.KONKAN = { SW, SH, LIST, PAPER };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = t => { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeOut = t => { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
const easeBack = t => { t = clamp(t, 0, 1); const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const seg = (T, a, b) => clamp((T - a) / (b - a), 0, 1);
const loglerp = (a, b, t) => Math.exp(lerp(Math.log(a), Math.log(b), t));
function keyInterp(k, x) { if (x <= k[0][0]) return k[0][1]; for (let i = 0; i < k.length - 1; i++) { const a = k[i], b = k[i + 1]; if (x <= b[0]) { const t = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * (t * t * (3 - 2 * t)); } } return k[k.length - 1][1]; }
function hash2(ix, iy, s) { let h = Math.imul(ix | 0, 374761393) ^ Math.imul(iy | 0, 668265263) ^ Math.imul((s | 0) + 1, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, s) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy; const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s); return (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * 2 - 1; }
function fbm(x, y, o, s) { let r = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { r += a * vnoise(x * f, y * f, s + i * 17); f *= 2.03; a *= .5; } return r; }
function ridged(x, y, o, s) { let r = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(vnoise(x * f, y * f, s + i * 31)); r += a * n * n; f *= 2.1; a *= .5; } return r; }
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const STATIONS = [
  { code: 'CSMT', name: 'Mumbai CSMT', lat: 18.940, lon: 72.835 },
  { code: 'DR', name: 'Dadar', lat: 19.018, lon: 72.843 },
  { code: 'TNA', name: 'Thane', lat: 19.186, lon: 72.975 },
  { code: 'PNVL', name: 'Panvel', lat: 18.990, lon: 73.121 },
  { code: 'KHED', name: 'Khed', lat: 17.720, lon: 73.395 },
  { code: 'RN', name: 'Ratnagiri', lat: 16.990, lon: 73.336 },
  { code: 'KKW', name: 'Kankavali', lat: 16.270, lon: 73.710 },
  { code: 'THVM', name: 'Thivim', lat: 15.620, lon: 73.870 },
  { code: 'MAO', name: 'Madgaon', lat: 15.270, lon: 73.970 },
];
const ROUTE_LL = [[18.940, 72.835, 0], [19.018, 72.843, 1], [19.065, 72.879], [19.186, 72.975, 2], [19.188, 73.043], [19.06, 73.085], [18.990, 73.121, 3], [18.737, 73.096], [18.440, 73.118], [18.232, 73.282], [18.12, 73.38], [17.720, 73.395, 4], [17.530, 73.515], [17.33, 73.56], [17.19, 73.53], [16.990, 73.336, 5], [16.80, 73.45], [16.66, 73.52], [16.49, 73.70], [16.270, 73.710, 6], [16.01, 73.69], [15.90, 73.80], [15.72, 73.80], [15.620, 73.870, 7], [15.49, 73.92], [15.270, 73.970, 8]];
const COAST_LL = [[19.6, 72.78], [19.1, 72.80], [18.90, 72.80], [18.80, 72.88], [18.62, 72.87], [18.30, 72.94], [18.0, 73.02], [17.8, 73.08], [17.5, 73.17], [17.2, 73.23], [17.0, 73.27], [16.75, 73.31], [16.5, 73.36], [16.25, 73.42], [16.0, 73.48], [15.85, 73.62], [15.6, 73.73], [15.45, 73.80], [15.3, 73.90], [15.0, 74.0], [14.6, 74.15]];
const CREST_LL = [[19.6, 73.62], [18.9, 73.45], [18.5, 73.55], [18.0, 73.65], [17.5, 73.75], [17.0, 73.85], [16.5, 73.95], [16.0, 74.05], [15.5, 74.2], [14.6, 74.35]];
const RIVERS_LL = [
  [[18.1, 73.6], [18.08, 73.4], [18.0, 73.2], [17.98, 73.04]],
  [[17.55, 73.72], [17.53, 73.5], [17.56, 73.3], [17.58, 73.16]],
  [[17.22, 73.75], [17.19, 73.55], [17.25, 73.35], [17.29, 73.22]],
  [[16.98, 73.82], [17.0, 73.5], [16.99, 73.36], [17.0, 73.27]],
  [[16.55, 73.9], [16.55, 73.6], [16.56, 73.35]],
  [[16.05, 73.95], [16.02, 73.7], [16.0, 73.49]],
  [[15.75, 74.0], [15.72, 73.8], [15.72, 73.68]],
  [[15.55, 74.15], [15.5, 73.95], [15.5, 73.82]],
  [[15.35, 74.15], [15.4, 73.95], [15.42, 73.84]],
];
const llx = (la, lo) => [(lo - 73.3) * 106, (17.1 - la) * 111];
// Other trains on the corridor at 10:40 on 14 Sep 2026, placed by their own timetables (pipeline export).
const OTHERS = ((window.FILM_DATA && window.FILM_DATA.others) || []).map(o => ({ num: o.num, dir: o.dir, arc: o.arc }));
const RN_KM = window.FILM_DATA ? window.FILM_DATA.rows[5].km : 344;

function create(C) {
  const THREE = window.THREE;
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const col = h => new THREE.Color(h);
  const Tr = C.Transform;

  // ───────── renderer ─────────
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;display:block';
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
  R.setPixelRatio(1); R.setSize(SW, SH, false);
  R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.NoToneMapping;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const rtOpts = { samples: 4, type: THREE.HalfFloatType };
  const rtA = new THREE.WebGLRenderTarget(SW, SH, rtOpts), rtB = new THREE.WebGLRenderTarget(SW, SH, rtOpts);
  const comp = new THREE.ShaderMaterial({
    uniforms: { tA: { value: rtA.texture }, tB: { value: rtB.texture }, uMix: { value: 0 }, uC: { value: new THREE.Vector2(.5, .5) }, uBlur: { value: 0 }, uAsp: { value: SW / SH }, uVig: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tA, tB; uniform float uMix, uBlur, uAsp, uVig; uniform vec2 uC; varying vec2 vUv;
      void main(){ vec3 a = texture2D(tA, vUv).rgb; vec3 b = texture2D(tB, vUv).rgb;
        if (uBlur > 0.0001) { vec2 d = vUv - uC; float m = smoothstep(0.1, 0.55, length(d*vec2(uAsp,1.0))); vec3 acc = vec3(0.); for (int i = 0; i < 9; i++){ float k = float(i)/8.0; acc += texture2D(tB, vUv - d*k*uBlur*m).rgb; } b = acc/9.0; }
        vec3 c = mix(a, b, uMix); float v = length((vUv-.5)*vec2(uAsp*1.4,1.0)); c *= 1.0 - uVig*smoothstep(.35,.95,v);
        gl_FragColor = vec4(c, 1.0);
        #include <encodings_fragment>
      }`, depthTest: false, depthWrite: false,
  });
  const quadScene = new THREE.Scene(); const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), comp));

  // ───────── textures ─────────
  function ctex(w, h, draw, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.userData.redraw = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; }; return t; }
  const glowTex = ctex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  const cloudTex = ctex(128, 128, (g) => { const r = rng(7); for (let i = 0; i < 26; i++) { const x = 30 + r() * 68, y = 44 + r() * 40, rr = 14 + r() * 26; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); } });
  const noiseTex = (base, spread, n, seed) => ctex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); const r = rng(seed); for (let i = 0; i < n; i++) { const v = (r() - .5) * spread; g.fillStyle = `rgba(${v > 0 ? 255 : 0},${v > 0 ? 250 : 0},${v > 0 ? 240 : 0},${Math.abs(v)})`; const s = 1 + r() * 3; g.fillRect(r() * 256, r() * 256, s, s); } }, true);
  const ballastTex = noiseTex('#857d71', .55, 9000, 3); ballastTex.repeat.set(1, 60);
  const concreteTex = noiseTex('#b9b5ad', .12, 3000, 5);
  const pfTex = noiseTex('#a8a196', .18, 4000, 9);

  // ───────── LOCAL TRACK ─────────
  const CTRL = [[-70, -900], [-45, -600], [-15, -300], [0, 0], [25, 150], [80, 300], [105, 430], [92, 560], [55, 700], [25, 850], [10, 1000], [12, 1150], [16, 1350], [20, 1600]];
  const curve = new THREE.CatmullRomCurve3(CTRL.map(p => V3(p[0], 0, p[1])), false, 'centripetal');
  const TL = curve.getLength(), TN = 5000, TP = curve.getSpacedPoints(TN);
  const TTx = new Float32Array(TN + 1), TTz = new Float32Array(TN + 1);
  for (let i = 0; i <= TN; i++) { const a = TP[Math.max(0, i - 3)], b = TP[Math.min(TN, i + 3)]; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; TTx[i] = dx / l; TTz[i] = dz / l; }
  let s0i = 0, bd = 1e18; for (let i = 0; i <= TN; i++) { const p = TP[i], d = p.x * p.x + p.z * p.z; if (d < bd) { bd = d; s0i = i; } }
  const S0 = s0i / TN * TL, SMIN = -S0 + 2, SMAX = TL - S0 - 2;
  function txz(s, o) { o = o || {}; const a = clamp((s + S0) / TL * TN, 0, TN - 1e-4), i = a | 0, f = a - i, p = TP[i], q = TP[i + 1]; o.x = p.x + (q.x - p.x) * f; o.z = p.z + (q.z - p.z) * f; const tx = TTx[i] + (TTx[i + 1] - TTx[i]) * f, tz = TTz[i] + (TTz[i + 1] - TTz[i]) * f, l = Math.hypot(tx, tz) || 1; o.tx = tx / l; o.tz = tz / l; return o; }
  const YK = [[-1000, 52], [-300, 49], [0, 47.5], [120, 46.5], [330, 46], [480, 46.5], [640, 44], [860, 38.5], [960, 36], [1700, 36]];
  const yTrack = s => keyInterp(YK, s);
  const _o = {};
  function tp(s, lat, h, out) { const o = txz(s, _o); out = out || V3(); return out.set(o.x + o.tz * (lat || 0), yTrack(s) + (h || 0), o.z - o.tx * (lat || 0)); }
  function kappaLeft(s) { const a = txz(s - 6, {}), b = txz(s + 6, {}), m = txz(s, {}); return ((b.tx - a.tx) * m.tz + (b.tz - a.tz) * -m.tx) / 12; }

  // ───────── motion: s(T) ─────────
  const KW = 1.7, DEC = 5.5;
  const kk = [[0, 116], [C.Viaduct + 1.3, 116], [C.Viaduct + 2.4, 100], [C.Tunnel + 0.6, 100], [C.Tunnel + 1.6, 117], [C.Arrival, 117]];
  const kmh = T => T >= C.Arrival ? 117 * Math.pow(1 - clamp((T - C.Arrival) / DEC, 0, 1), 1.6) : keyInterp(kk, T);
  const DT = 1 / 200, NT = Math.ceil(46 / DT), ST = new Float64Array(NT + 1);
  for (let i = 1; i <= NT; i++) ST[i] = ST[i - 1] + kmh((i - .5) * DT) / 3.6 * KW * DT;
  const sRaw = T => { const a = clamp(T / DT, 0, NT - 1e-6), i = a | 0, f = a - i; return ST[i] + (ST[i + 1] - ST[i]) * f; };
  const SOFF = sRaw(C.Viaduct); const sAt = T => sRaw(T) - SOFF;
  function tAt(s) { let lo = 0, hi = 46; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (sAt(m) < s) lo = m; else hi = m; } return (lo + hi) / 2; }

  const CAR_L = [23, 22, 22, 22, 22, 22, 22, 23], GAP = 0.6, CAR_OFF = []; { let a = 0; CAR_L.forEach((L, i) => { CAR_OFF.push(a + L / 2); a += L + GAP; }); }
  const TRAIN_LEN = CAR_OFF[7] + 11.5;
  const NUMS = (window.FILM_DATA && window.FILM_DATA.coaches) || ['C7', 'C6', 'E1', 'C5', 'C4', 'C3', 'C2', 'C1']; // the app's coach order

  const F = {};
  F.vA = sAt(C.Viaduct + 1.7); F.vB = F.vA + 225;
  F.tA = F.vB + 28; F.tB = Math.max(F.tA + 90, sAt(C.Tunnel + 3.9));
  F.lc = sAt(C.Cab + 1.5);
  F.lA = sAt(C.Cab + 2.3); F.lB = F.lA + 280;
  F.br = sAt(C.Orbit + 2.2);
  F.stop = sAt(C.Arrival + DEC + 0.3);
  F.pA = F.stop - 192; F.pB = F.stop + 42; F.board = F.stop + 16;
  F.paddyA = F.lc - 70; F.paddyB = F.pA - 40;
  F.vm = (F.vA + F.vB) / 2; F.tm = (F.tA + F.tB) / 2;
  const RV = txz(F.vm, {}), TH = txz(F.tm, {}), SB = txz(F.br, {});
  F.streamY = yTrack(F.br) - 6.5;
  const loopOff = s => 5.3 * sstep(F.lA, F.lA + 55, s) * (1 - sstep(F.lB - 55, F.lB, s));
  const COASTX = -3100;
  const riverZ = x => RV.z + 70 * Math.sin((x - RV.x) / 310) + 22 * Math.sin((x - RV.x) / 97);
  const streamZ = x => SB.z + 16 * Math.sin((x - SB.x) / 70);
  const LC = txz(F.lc, {});

  // nearest-track lookup (z-bucketed samples)
  const NS = Math.floor((SMAX - SMIN) / 2), sx = new Float32Array(NS), sz = new Float32Array(NS), ss = new Float32Array(NS), stx = new Float32Array(NS), stz = new Float32Array(NS);
  const BK = 30, bucket = new Map();
  for (let i = 0; i < NS; i++) { const s = SMIN + i * 2, o = txz(s, {}); sx[i] = o.x; sz[i] = o.z; ss[i] = s; stx[i] = o.tx; stz[i] = o.tz; const b = Math.floor(o.z / BK); if (!bucket.has(b)) bucket.set(b, []); bucket.get(b).push(i); }
  const NTR = { s: 0, d: 1e9, lat: 0 };
  function nearest(x, z) { const b = Math.floor(z / BK); let bi = -1, bd = 1e18; for (let k = b - 3; k <= b + 3; k++) { const L = bucket.get(k); if (!L) continue; for (let j = 0; j < L.length; j++) { const i = L[j], dx = x - sx[i], dz = z - sz[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } } if (bi < 0) { NTR.d = 1e9; NTR.s = 0; NTR.lat = 0; return NTR; } const dx = x - sx[bi], dz = z - sz[bi]; const along = dx * stx[bi] + dz * stz[bi]; NTR.s = ss[bi] + along; NTR.lat = dx * stz[bi] - dz * stx[bi]; NTR.d = Math.abs(NTR.lat); return NTR; }

  // ───────── terrain height ─────────
  const INFO = { cut: 0, d: 1e9, s: 0, lat: 0, dr: 1e9, pm: 0, tm: 0, ds: 1e9, raw: 0 };
  function Hf(x, z, info) {
    let h = 50 + fbm(x / 620, z / 620, 5, 1) * 36 + fbm(x / 160, z / 160, 3, 7) * 6;
    h += sstep(250, 2600, x) * 120;
    if (x > 1500) h += sstep(1500, 7000, x) * 470 * (0.75 + 0.5 * fbm(x / 1800, z / 1800, 3, 11)) + (x > 3000 ? sstep(3000, 8000, x) * ridged(x / 900, z / 900, 4, 3) * 260 : 0);
    const cx = COASTX + 260 * Math.sin(z / 1400) + 110 * Math.sin(z / 450);
    h = lerp(-10, h, sstep(cx - 60, cx + 1500, x));
    const dxh = x - TH.x, dzh = z - TH.z; h += 34 * Math.exp(-(dxh * dxh + dzh * dzh) / (200 * 200));
    const dr = Math.abs(z - riverZ(x)), rm = 1 - sstep(55, 175, dr);
    if (rm > 0) h = lerp(h, Math.min(h, 0.6 + Math.max(0, dr - 48) * 0.22), rm);
    let cut = 0, pm = 0, tm = 0, ds = 1e9;
    const nt = nearest(x, z);
    if (nt.d < 420) {
      const s = nt.s, d = nt.d, lat = nt.lat, yT = yTrack(s), bed = yT - 1.15;
      pm = sstep(F.paddyA - 40, F.paddyA + 30, s) * (1 - sstep(F.paddyB - 30, F.paddyB + 20, s)) * (1 - sstep(170, 260, d));
      if (pm > 0) h = lerp(h, yT - 1.5 + d * 0.006, pm);
      tm = sstep(F.pA - 70, F.pA - 10, s) * (1 - sstep(F.pB + 120, F.pB + 220, s)) * (1 - sstep(120, 210, d));
      if (tm > 0) h = lerp(h, yT - 0.35 + Math.max(0, d - 45) * 0.025, tm);
      ds = Math.abs(z - streamZ(x)); const sm = (1 - sstep(5, 26, ds)) * (1 - sstep(260, 380, d));
      if (sm > 0) h = lerp(h, Math.min(h, F.streamY + ds * 0.14), sm);
      const inTun = sstep(F.tA - 3, F.tA + 5, s) * (1 - sstep(F.tB - 5, F.tB + 3, s));
      const inVia = sstep(F.vA - 6, F.vA + 3, s) * (1 - sstep(F.vB - 3, F.vB + 6, s));
      const inBr = 1 - sstep(8, 12, Math.abs(s - F.br));
      const inPf = sstep(F.pA - 8, F.pA, s) * (1 - sstep(F.pB, F.pB + 8, s));
      const fwW = 4.6 + 9 * (loopOff(s) / 5.3) + 9 * inPf;
      const e = Math.max(0, d - (lat < 0 ? fwW : 4.6 + 2 * inPf));
      const h0 = h;
      let hc = Math.min(h, bed + e * 1.45);
      hc = lerp(Math.max(hc, bed - e * 0.62), hc, Math.max(inVia, inBr));
      if (inVia > 0) hc = lerp(hc, Math.min(hc, bed - 5 + Math.max(0, d - 8) * 1.45), inVia);
      if (inBr > 0) hc = lerp(hc, Math.min(hc, bed - 3 + Math.max(0, d - 6) * 1.2), inBr * (1 - sstep(5, 26, ds)));
      if (inTun > 0) hc = lerp(hc, Math.max(h, yT + 15 + e * 0.25), inTun);
      cut = Math.max(0, h0 - hc) * (1 - inTun); h = hc;
      if (info) { info.d = d; info.s = s; info.lat = lat; }
    } else if (info) { info.d = 1e9; info.s = 0; info.lat = 0; }
    if (info) { info.cut = cut; info.dr = dr; info.pm = pm; info.tm = tm; info.ds = ds; }
    return h;
  }
  const Hgt = (x, z) => Hf(x, z, null);

  // ───────── scenes ─────────
  const L = new THREE.Scene();
  const HAZE = col('#cdd8dc');
  L.fog = new THREE.FogExp2(HAZE.clone(), 0.00021);
  const camL = new THREE.PerspectiveCamera(42, SW / SH, 0.4, 16000);
  const skyU = { uTop: { value: col('#6c98c2') }, uHor: { value: col('#d6dfe2') }, uSun: { value: V3() }, uMix: { value: 1 }, uPaper: { value: col(PAPER) }, uDark: { value: 0 } };
  const skyMat = () => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 uTop,uHor,uPaper,uSun; uniform float uMix,uDark; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float h = clamp(d.y,0.,1.); vec3 c = mix(uHor, uTop, pow(h,.5)); float sd = max(dot(d,uSun),0.); c += vec3(1.,.92,.78)*(pow(sd,18.)*.45 + pow(sd,3.)*.08); if (d.y < 0.) c = uHor; c = mix(c, c*vec3(.66,.69,.72), uDark); gl_FragColor = vec4(mix(uPaper,c,uMix),1.);
      #include <encodings_fragment>
      }`,
  });
  const skyL = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), skyMat()); skyL.renderOrder = -10; skyL.frustumCulled = false; L.add(skyL);
  const SUN = V3(0.718, 0.669, 0.192).normalize(); skyU.uSun.value.copy(SUN);
  const hemi = new THREE.HemisphereLight(col('#cfe0ee'), col('#5d6b3e'), 0.75); L.add(hemi);
  const sun = new THREE.DirectionalLight(col('#fff0d8'), 2.1); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 170, bottom: -170, near: 1, far: 1800 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
  L.add(sun); L.add(sun.target);
  const pmrem = new THREE.PMREMGenerator(R); { const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), skyMat())); L.environment = pmrem.fromScene(es, 0.02).texture; }

  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: col(c) }, o || {}));
  const std = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({ color: col(c), roughness: r, metalness: m }, o || {}));

  // terrain grid
  function buildTerrain(x0, x1, z0, z1, step, lowerInside) {
    const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1, n = nx * nz;
    const pos = new Float32Array(n * 3), colA = new Float32Array(n * 3), meta = new Float32Array(n * 6);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = x0 + i * step, z = z0 + j * step; let h = Hf(x, z, INFO);
      if (lowerInside) { const ix = Math.min(x - (-1400), 1400 - x), iz = Math.min(z - (-1000), 2100 - z); const inside = Math.min(ix, iz); if (inside > -40) h -= 4 * sstep(-40, 20, inside) + 300 * sstep(150, 300, inside); }
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      meta[k * 6] = INFO.cut; meta[k * 6 + 1] = INFO.d; meta[k * 6 + 2] = INFO.dr; meta[k * 6 + 3] = INFO.pm; meta[k * 6 + 4] = INFO.tm; meta[k * 6 + 5] = INFO.ds;
    }
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let q = 0;
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    const nrm = g.attributes.normal.array;
    const C1 = col('#4c7a2a'), C2 = col('#679539'), CF = col('#36602a'), CL = col('#a3502a'), CLD = col('#8a5233'), CM = col('#7b6a48'), CB = col('#756d5f'), CT = col('#9a9070'), CP = col('#7aa83c'), CS = col('#c9b585'), CDRY = col('#8c7a45'), tmp = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const x = pos[k * 3], h = pos[k * 3 + 1], z = pos[k * 3 + 2], ny = nrm[k * 3 + 1];
      const cut = meta[k * 6], d = meta[k * 6 + 1], dr = meta[k * 6 + 2], pm = meta[k * 6 + 3], tm = meta[k * 6 + 4], ds = meta[k * 6 + 5];
      const n1 = fbm(x / 90, z / 90, 3, 21) * .5 + .5, n2 = fbm(x / 340, z / 340, 2, 23) * .5 + .5;
      tmp.copy(C1).lerp(C2, n1);
      tmp.lerp(CF, sstep(70, 130, h) * .7 * n2);
      tmp.lerp(CDRY, sstep(.55, .8, fbm(x / 260, z / 260, 3, 41) * .5 + .5) * sstep(0.95, 0.99, ny) * .55);
      tmp.lerp(CLD, sstep(0.78, 0.6, ny) * .8);
      tmp.lerp(CL, sstep(0.6, 3, cut) * .92);
      tmp.lerp(CM, (1 - sstep(48, 75, dr)) * .9);
      tmp.lerp(CM, (1 - sstep(4, 9, ds)) * .8);
      tmp.lerp(CP, pm * .9);
      tmp.lerp(CT, tm * .55 * n1);
      tmp.lerp(CB, 1 - sstep(4, 7.5, d));
      if (h < 2.5) tmp.lerp(CS, sstep(2.5, 0.5, h));
      colA[k * 3] = tmp.r; colA[k * 3 + 1] = tmp.g; colA[k * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colA, 3));
    return g;
  }
  const terrMat = lam('#ffffff', { vertexColors: true, transparent: false, opacity: 1 });
  const terrain = new THREE.Mesh(buildTerrain(-1400, 1400, -1000, 2100, 10, false), terrMat); terrain.receiveShadow = true; terrain.castShadow = true; terrain.renderOrder = 5; L.add(terrain);
  const farT = new THREE.Mesh(buildTerrain(-9000, 9000, -7600, 10600, 150, true), lam('#ffffff', { vertexColors: true })); farT.receiveShadow = false; L.add(farT);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), std('#2f6676', 0.22, 0.0, { envMapIntensity: 0.9 })); sea.rotation.x = -Math.PI / 2; sea.position.y = 0.0; L.add(sea);

  // sweep helper: profile [[lat,h],...] along s range (track frame)
  function sweep(s0, s1, step, prof, latFn, opts) {
    opts = opts || {}; const ns = Math.max(2, Math.ceil((s1 - s0) / step) + 1), np = prof.length;
    const pos = new Float32Array(ns * np * 3), uv = new Float32Array(ns * np * 2); const p = V3();
    let acc = 0, last = null;
    for (let i = 0; i < ns; i++) { const s = s0 + (s1 - s0) * i / (ns - 1), lo = latFn ? latFn(s) : 0; tp(s, 0, 0, p); if (last) acc += p.distanceTo(last); last = p.clone();
      for (let j = 0; j < np; j++) { tp(s, prof[j][0] + lo, prof[j][1], p); const k = i * np + j; pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z; uv[k * 2] = j / (np - 1); uv[k * 2 + 1] = acc / (opts.uvLen || 10); } }
    const idx = []; for (let i = 0; i < ns - 1; i++) for (let j = 0; j < np - 1; j++) { const a = i * np + j, b = a + 1, c = a + np, d = c + 1; if (opts.flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const trackGroup = new THREE.Group(); L.add(trackGroup);
  const ballastMat = lam('#ffffff', { map: ballastTex });
  const railMat = std('#8a8f94', 0.35, 0.85);
  const sleeperMat = lam('#a9a49b');
  const BALLAST = [[-3.0, -0.78], [-1.75, -0.2], [1.75, -0.2], [3.0, -0.78]];
  const RAILP = (o) => [[o - 0.04, -0.17], [o - 0.035, 0], [o + 0.035, 0], [o + 0.04, -0.17]];
  function addTrack(s0, s1, latFn) {
    const b = new THREE.Mesh(sweep(s0, s1, 3, BALLAST, latFn, { uvLen: 8 }), ballastMat); b.receiveShadow = true; trackGroup.add(b);
    [-0.838, 0.838].forEach(o => { const r = new THREE.Mesh(sweep(s0, s1, 3, RAILP(o), latFn), railMat); trackGroup.add(r); });
    const n = Math.floor((s1 - s0) / 0.65), sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.75, 0.2, 0.26), sleeperMat, n); const m = new THREE.Object3D(), p = V3();
    for (let i = 0; i < n; i++) { const s = s0 + i * 0.65, o = txz(s, {}); tp(s, latFn ? latFn(s) : 0, -0.27, p); m.position.copy(p); m.rotation.set(0, Math.atan2(o.tx, o.tz), 0); m.updateMatrix(); sl.setMatrixAt(i, m.matrix); }
    sl.receiveShadow = true; trackGroup.add(sl);
  }
  addTrack(SMIN + 5, SMAX - 5, null);
  addTrack(F.lA + 2, F.lB - 2, s => -loopOff(s));
  const trackMats = [ballastMat, railMat, sleeperMat];

  // gold route ribbon (thin line before the track extrudes)
  const lineMat = new THREE.MeshBasicMaterial({ color: col('#e1ad66'), transparent: true, opacity: 0, depthWrite: false, fog: false });
  const lineMesh = new THREE.Mesh(sweep(SMIN + 5, SMAX - 5, 4, [[-1.6, 0.25], [1.6, 0.25]], null), lineMat); lineMesh.renderOrder = 6; L.add(lineMesh);

  // viaduct
  const conc = lam('#ffffff', { map: concreteTex });
  { const deck = new THREE.Mesh(sweep(F.vA - 4, F.vB + 4, 3, [[-2.6, -4.3], [-4.1, -1.0], [-4.1, -0.25], [-3.85, -0.25], [-3.85, 0.6], [-3.55, 0.6], [-3.55, -0.85], [3.55, -0.85], [3.55, 0.6], [3.85, 0.6], [3.85, -0.25], [4.1, -0.25], [4.1, -1.0], [2.6, -4.3], [-2.6, -4.3]], null), conc); deck.castShadow = true; deck.receiveShadow = true; L.add(deck);
    const pg = new THREE.CylinderGeometry(0.72, 1.0, 1, 4, 1); pg.rotateY(Math.PI / 4); pg.translate(0, 0.5, 0);
    for (let s = F.vA + 32; s < F.vB - 18; s += 42) { const top = tp(s, 0, -4.3), o = txz(s, {}), gh = Hgt(top.x, top.z) - 2, hgt = top.y - gh; const pm = new THREE.Mesh(pg, conc); pm.position.set(top.x, gh, top.z); pm.scale.set(4.4, hgt, 2.4); pm.rotation.y = Math.atan2(o.tx, o.tz) + Math.PI / 2; pm.castShadow = true; pm.receiveShadow = true; L.add(pm);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(7, 1.2, 3.2), conc); cap.position.set(top.x, top.y - 0.6, top.z); cap.rotation.y = Math.atan2(o.tx, o.tz); L.add(cap); }
  }
  // tunnel
  const tunnelMat = std('#3b3833', 0.9, 0, { side: THREE.BackSide, transparent: false, opacity: 1 });
  const ARCH = []; ARCH.push([-3.7, -0.9]); for (let i = 0; i <= 12; i++) { const a = Math.PI - i / 12 * Math.PI; ARCH.push([Math.cos(a) * 3.7, 4.8 + Math.sin(a) * 3.7]); } ARCH.push([3.7, -0.9]);
  const tube = new THREE.Mesh(sweep(F.tA - 1, F.tB + 1, 3, ARCH, null), tunnelMat); L.add(tube);
  const tubeGhost = new THREE.Mesh(tube.geometry, new THREE.MeshBasicMaterial({ color: col('#0f1317'), transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })); tubeGhost.renderOrder = 15; L.add(tubeGhost);
  const XRAY_TINT = col('#7f8a93');
  const xrayLineMat = new THREE.LineBasicMaterial({ color: col('#e1ad66'), transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false });
  { const pts = []; const p = V3();
    for (let s = F.tA; s <= F.tB; s += 10) { for (let j = 0; j < ARCH.length - 1; j++) { pts.push(tp(s, ARCH[j][0], ARCH[j][1]), tp(s, ARCH[j + 1][0], ARCH[j + 1][1])); } }
    [0, 6, 12].forEach(j => { for (let s = F.tA; s < F.tB; s += 5) pts.push(tp(s, ARCH[j + 1][0], ARCH[j + 1][1]), tp(s + 5, ARCH[j + 1][0], ARCH[j + 1][1])); });
    const ls = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), xrayLineMat); ls.renderOrder = 11; L.add(ls); }
  const dashMat = new THREE.LineDashedMaterial({ color: col('#ffe2b0'), dashSize: 3, gapSize: 2.5, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false });
  const dashPts = []; for (let s = F.tA - 30; s <= F.tB + 30; s += 2) dashPts.push(tp(s, 0, 0.4));
  const dashLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(dashPts), dashMat); dashLine.computeLineDistances(); dashLine.renderOrder = 12; L.add(dashLine);
  const dashBase = Float32Array.from(dashLine.geometry.attributes.lineDistance.array);
  const portalMat = lam('#8f7d68', { map: concreteTex });
  [[F.tA, 1], [F.tB, -1]].forEach(([s, dir]) => { const sh = new THREE.Shape(); sh.moveTo(-9, -1.2); sh.lineTo(9, -1.2); sh.lineTo(9, 12.5); sh.lineTo(-9, 12.5); sh.lineTo(-9, -1.2); const hole = new THREE.Path(); hole.moveTo(-3.7, -1.2); hole.lineTo(3.7, -1.2); hole.lineTo(3.7, 4.8); hole.absarc(0, 4.8, 3.7, 0, Math.PI, false); hole.lineTo(-3.7, -1.2); sh.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false }); const m = new THREE.Mesh(g, portalMat); const o = txz(s, {}); const p = tp(s, 0, 0); m.position.copy(p); m.rotation.y = Math.atan2(o.tx, o.tz) + (dir > 0 ? Math.PI : 0); m.translateZ(-0.9); m.castShadow = true; m.receiveShadow = true; L.add(m); });

  // OHE
  const steel = lam('#8d9296'), wireMat = new THREE.LineBasicMaterial({ color: col('#2b2b2b'), transparent: true, opacity: 0 });
  const masts = []; { for (let s = SMIN + 20; s < SMAX - 20; s += 45) { if (s > F.tA - 4 && s < F.tB + 4) continue; masts.push({ s, lat: 3.3, reach: 3.3 }); }
    for (let s = F.lA + 40; s < F.lB - 40; s += 45) masts.push({ s, lat: -loopOff(s) - 3.0, reach: -3.0 }); }
  const mastG = new THREE.BoxGeometry(0.34, 1, 0.34); mastG.translate(0, 0.5, 0);
  const armG = new THREE.BoxGeometry(1, 0.12, 0.12); armG.translate(-0.5, 0, 0);
  const mastI = new THREE.InstancedMesh(mastG, steel, masts.length), armI = new THREE.InstancedMesh(armG, steel, masts.length * 2);
  mastI.castShadow = true; L.add(mastI); L.add(armI);
  const _m = new THREE.Object3D();
  masts.forEach(m => { const o = txz(m.s, {}); m.yaw = Math.atan2(o.tx, o.tz); m.base = tp(m.s, m.lat, -0.9); m.top = tp(m.s, m.lat, 0); });
  function setMasts(build) {
    masts.forEach((m, i) => { const b = build(m.s); const ry = m.yaw + (m.reach > 0 ? 0 : Math.PI);
      _m.position.copy(m.base); _m.rotation.set(0, m.yaw, 0); _m.scale.set(1, Math.max(0.001, 8.6 * b), 1); _m.updateMatrix(); mastI.setMatrixAt(i, _m.matrix);
      _m.position.set(m.top.x, m.top.y + 7.0 * b, m.top.z); _m.rotation.set(0, ry, 0); _m.scale.set(Math.abs(m.reach) * b + 0.001, 1, 1); _m.updateMatrix(); armI.setMatrixAt(i * 2, _m.matrix);
      _m.position.set(m.top.x, m.top.y + 5.75 * b, m.top.z); _m.scale.set(Math.abs(m.reach) * b + 0.001, 0.7, 0.7); _m.updateMatrix(); armI.setMatrixAt(i * 2 + 1, _m.matrix); });
    mastI.instanceMatrix.needsUpdate = true; armI.instanceMatrix.needsUpdate = true;
  }
  setMasts(() => 1);
  { const pts = [], drop = []; const add = (latFn, s0, s1) => { let prev = null, prevM = null; for (let s = s0; s <= s1; s += 3) { const span = ((s - SMIN) % 45) / 45, zig = (Math.floor((s - SMIN) / 45) % 2 ? 1 : -1) * (0.2 - 0.4 * span); const lo = latFn ? latFn(s) : 0; const c = tp(s, lo + zig, 5.6), m = tp(s, lo, 6.95 - 0.5 * Math.sin(Math.PI * span)); if (prev) { pts.push(prev, c, prevM, m); } if (Math.round(s) % 9 === 0) drop.push(c, m); prev = c; prevM = m; } };
    add(null, SMIN + 10, SMAX - 10); add(s => -loopOff(s), F.lA + 30, F.lB - 30);
    L.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts.concat(drop)), wireMat)); }

  // signals (4-aspect colour-light: Y, G, Y, R top→bottom)
  const SIG_S = [sAt(C.Viaduct + 0.55), F.lA - 25, F.lB + 14, F.tB + 70];
  const lampCols = ['#ffc23a', '#41e37a', '#ffc23a', '#ff3b2e'];
  const signals = SIG_S.map(s => { const g = new THREE.Group(); const o = txz(s, {}); g.position.copy(tp(s, 3.0, -0.9)); g.rotation.y = Math.atan2(o.tx, o.tz) + Math.PI; L.add(g);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 6.2, 8), lam('#d8d4cc')); post.position.y = 3.1; g.add(post);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.1, 0.4), lam('#1a1a1a')); head.position.set(0, 6.0, 0); g.add(head);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.4, 0.05), lam('#111111')); back.position.set(0, 6.0, -0.22); g.add(back);
    const lamps = lampCols.map((c, i) => { const m = new THREE.MeshBasicMaterial({ color: col(c) }); const l = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 8), m); l.position.set(0, 6.75 - i * 0.5, 0.22); g.add(l);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); gl.position.copy(l.position).add(V3(0, 0, 0.1)); gl.scale.set(2.4, 2.4, 1); g.add(gl); return { m, gl, c: col(c) }; });
    return { s, lamps }; });
  const OFFC = col('#1c1c1c');
  function setSignal(sig, T) { const th = tAt(sig.s), tt = tAt(sig.s + TRAIN_LEN); let on;
    if (T < th) on = [0, 1, 0, 0]; else if (T < tt + 1.2) on = [0, 0, 0, 1]; else if (T < tt + 2.6) on = [0, 0, 1, 0]; else if (T < tt + 4.0) on = [1, 0, 1, 0]; else on = [0, 1, 0, 0];
    sig.lamps.forEach((l, i) => { l.m.color.copy(on[i] ? l.c : OFFC); l.gl.visible = !!on[i]; }); return on; }

  // km posts
  function textTex(w, h, fn) { return ctex(w, h, fn); }
  [[sAt(C.Viaduct + 0.25), '341'], [F.lc + 70, '342'], [F.pA - 28, '343']].forEach(([s, t]) => { const tex = textTex(128, 160, (g) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 128, 160); g.fillStyle = '#111'; g.font = '700 64px "IBM Plex Sans", sans-serif'; g.textAlign = 'center'; g.fillText(t, 64, 100); g.fillStyle = '#c33'; g.fillRect(0, 0, 128, 14); });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.1, 0.2), [lam('#e8e4da'), lam('#e8e4da'), lam('#e8e4da'), lam('#e8e4da'), lam('#ffffff', { map: tex }), lam('#ffffff', { map: tex })]);
    const o = txz(s, {}); m.position.copy(tp(s, -3.4, -0.4)); m.rotation.y = Math.atan2(o.tx, o.tz); m.castShadow = true; L.add(m); });

  // water
  const waterMat = std('#4a6b66', 0.12, 0.0, { envMapIntensity: 1.0 });
  { const pts = []; for (let x = -3400; x <= 2600; x += 20) pts.push([x, riverZ(x)]); const pos = [], idx = []; pts.forEach((p, i) => { const w = 56 + 20 * Math.sin(i * 0.05) + (p[0] < -1500 ? (-1500 - p[0]) * 0.05 : 0); pos.push(p[0], 2.3, p[1] - w, p[0], 2.3, p[1] + w); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, waterMat); m.receiveShadow = true; L.add(m);
    const sp = [], si = []; let c = 0; for (let x = SB.x - 380; x <= SB.x + 380; x += 6) { const zc = streamZ(x), y = F.streamY + 0.9 + Math.max(0, Hgt(x, zc) - F.streamY - 0.9) * 0; sp.push(x, Math.max(y, Hgt(x, zc) + 0.25), zc - 3.2, x, Math.max(y, Hgt(x, zc) + 0.25), zc + 3.2); if (c) { const a = (c - 1) * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } c++; }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g2.setIndex(si); g2.computeVertexNormals(); L.add(new THREE.Mesh(g2, waterMat)); }
  // stream bridge girders
  { const g = new THREE.Mesh(sweep(F.br - 9, F.br + 9, 2, [[-2.2, -2.6], [-2.2, -0.8], [2.2, -0.8], [2.2, -2.6], [-2.2, -2.6]], null), lam('#3d4246')); g.castShadow = true; L.add(g);
    [-9.5, 9.5].forEach(d => { const a = new THREE.Mesh(new THREE.BoxGeometry(6, 7, 2), conc); const o = txz(F.br + d, {}); a.position.copy(tp(F.br + d, 0, -4.3)); a.rotation.y = Math.atan2(o.tx, o.tz); L.add(a); }); }

  // level crossing: road + booms + traffic
  const roadMat = lam('#4a4844', { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  { const pos = [], idx = []; let c = 0; for (let u = -170; u <= 170; u += 4) { const lx = LC.x + LC.tz * u, lz = LC.z - LC.tx * u; for (const v of [-3.2, 3.2]) { const x = lx + LC.tx * v, z = lz + LC.tz * v; const nearT = 1 - sstep(4, 8, Math.abs(u)); pos.push(x, lerp(Hgt(x, z) + 0.12, yTrack(F.lc) + 0.02, nearT), z); } if (c) { const a = (c - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } c++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, roadMat); m.receiveShadow = true; L.add(m); }
  const lcPt = (u, v, h) => { const x = LC.x + LC.tz * u + LC.tx * v, z = LC.z - LC.tx * u + LC.tz * v; return V3(x, (Math.abs(u) < 8 ? yTrack(F.lc) : Hgt(x, z) + 0.12) + (h || 0), z); };
  const lcYaw = Math.atan2(LC.tx, LC.tz);
  const stripeTex = ctex(256, 16, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#d42a20'; g.fillRect(i * 32, 0, 32, 16); } });
  [[-6.8, 1], [6.8, -1]].forEach(([u, sd]) => { const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.3, 0.4), lam('#e9e5db')); post.position.copy(lcPt(u, 3.8 * sd, 0.65)); L.add(post);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 7.4), lam('#ffffff', { map: stripeTex })); boom.position.copy(lcPt(u, 0.2 * sd, 1.05)); boom.rotation.y = lcYaw; L.add(boom); });
  const traffic = [];
  function vehicle(kind, u, v, yawFlip) { const g = new THREE.Group(); const bx = (w, h, d, c, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c)); m.position.set(0, y, z || 0); m.castShadow = true; g.add(m); return m; };
    if (kind === 'auto') { bx(1.4, 1.0, 2.6, '#1f1f1f', 0.75); bx(1.45, 0.75, 2.2, '#f2c12e', 1.6, -0.1); }
    else if (kind === 'car') { bx(1.75, 0.7, 4.2, '#e9e9e6', 0.6); bx(1.6, 0.6, 2.3, '#e9e9e6', 1.25, -0.2); bx(1.62, 0.45, 2.1, '#2a3540', 1.27, -0.2); }
    else if (kind === 'bus') { bx(2.5, 2.6, 10.5, '#c2382e', 1.7); bx(2.52, 0.8, 9.6, '#2b3138', 2.3, -0.2); bx(2.52, 0.5, 10.4, '#e8dcc0', 0.75); }
    else if (kind === 'truck') { bx(2.3, 2.2, 2.0, '#2f6fb3', 1.5, 2.6); bx(2.4, 2.4, 5.0, '#e07b28', 1.7, -1.1); }
    else if (kind === 'scooter') { bx(0.5, 0.7, 1.7, '#3a5bbf', 0.6); bx(0.45, 0.9, 0.35, '#d9b48a', 1.4, -0.2); }
    g.position.copy(lcPt(u, v, 0)); g.rotation.y = lcYaw + Math.PI / 2 + (yawFlip ? Math.PI : 0); L.add(g); traffic.push(g); }
  vehicle('auto', -10.5, -1.6, false); vehicle('car', -16.5, -1.6, false); vehicle('truck', -24.5, -1.6, false); vehicle('scooter', -9.2, -0.4, false);
  vehicle('bus', 13.5, 1.6, true); vehicle('car', 22, 1.6, true); vehicle('scooter', 9.5, 0.6, true);

  // stations: platforms, canopy, buildings, board
  const tileMat = lam('#985638'), lateriteMat = lam('#9d5638'), whiteWall = lam('#efe9dc');
  const pfMat = lam('#ffffff', { map: pfTex });
  const PF = (l0, l1, h) => [[l0, -0.9], [l0, h], [l0 - 0.3, h], [l1, h], [l1, -0.9]];
  const pfR = new THREE.Mesh(sweep(F.pA, F.pB, 3, [[-11.5, -1.5], [-11.5, 0.84], [-1.72, 0.84], [-1.72, -0.6]], null), pfMat); pfR.receiveShadow = true; L.add(pfR);
  const edge = new THREE.Mesh(sweep(F.pA, F.pB, 4, [[-2.2, 0.845], [-1.75, 0.845]], null), lam('#f0c531', { polygonOffset: true, polygonOffsetFactor: -1 })); L.add(edge);
  const pfB = new THREE.Mesh(sweep(F.lA + 70, F.lA + 200, 3, [[-12.5, -1.5], [-12.5, 0.76], [-7.0, 0.76], [-7.0, -0.6]], null), pfMat); pfB.receiveShadow = true; L.add(pfB);
  function roofAlong(s0, s1, lat, w, h0, rise, mat) { const g = new THREE.Mesh(sweep(s0, s1, 3, [[lat + w / 2 + 0.6, h0 - 0.1], [lat, h0 + rise], [lat - w / 2 - 0.6, h0 - 0.1]], null), mat); g.material.side = THREE.DoubleSide; g.castShadow = true; g.receiveShadow = true; L.add(g); return g; }
  roofAlong(F.stop - 160, F.stop - 18, -6.8, 8.2, 5.1, 0.9, tileMat);
  for (let s = F.stop - 156; s <= F.stop - 22; s += 12) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 4.3, 8), lam('#4a5a52')); c.position.copy(tp(s, -6.6, 0.84 + 2.15)); c.castShadow = true; L.add(c); }
  function block(s0, s1, lat0, lat1, h, wallMat, roofMat) { const w = new THREE.Mesh(sweep(s0, s1, 4, [[lat1, -1], [lat1, h], [lat0, h], [lat0, -1], [lat1, -1]], null), wallMat); w.castShadow = true; w.receiveShadow = true; L.add(w); const cap = new THREE.Mesh(sweep(s0 - 1.2, s1 + 1.2, 4, [[lat0 + 1.2, h - 0.2], [(lat0 + lat1) / 2, h + 2.6], [lat1 - 1.2, h - 0.2]], null), roofMat); cap.material.side = THREE.DoubleSide; cap.castShadow = true; L.add(cap); }
  block(F.stop - 140, F.stop - 62, -15, -27, 6.4, lateriteMat, tileMat);
  block(F.lA + 110, F.lA + 140, -14, -21, 4.6, whiteWall, tileMat);
  const boardTex = ctex(1024, 512, (g, w, h) => { g.fillStyle = '#f3c614'; g.fillRect(0, 0, w, h); g.strokeStyle = '#111'; g.lineWidth = 16; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#111'; g.textAlign = 'center';
    g.font = '700 118px "Noto Sans Devanagari", sans-serif'; g.fillText('रत्नागिरी', w / 2, 150); g.font = '700 92px "Noto Sans Devanagari", sans-serif'; g.fillText('रत्नागिरी', w / 2, 272);
    g.font = '700 108px "IBM Plex Sans", sans-serif'; g.fillText('RATNAGIRI', w / 2, 395); g.font = '600 34px "IBM Plex Sans", sans-serif'; g.fillText('HEIGHT ABOVE MSL  29.20 M', w / 2, 466); });
  { const g = new THREE.Group(); const o = txz(F.board, {}); g.position.copy(tp(F.board, -6.2, 0.84)); g.rotation.y = Math.atan2(o.tx, o.tz); L.add(g);
    const face = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.4, 0.12), [lam('#222'), lam('#222'), lam('#222'), lam('#222'), lam('#ffffff', { map: boardTex }), lam('#ffffff', { map: boardTex })]); face.position.y = 3.0; face.castShadow = true; g.add(face);
    [-2.1, 2.1].forEach(x => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.0, 0.14), lam('#222')); p.position.set(x, 1.5, -0.1); g.add(p); }); }
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('700 80px "Noto Sans Devanagari"', 'रत्नागिरी'), document.fonts.load('700 80px "IBM Plex Sans"', 'RATNAGIRI')]).then(() => { boardTex.userData.redraw(); }).catch(() => {});

  // people (instanced)
  const people = [], r0 = rng(11);
  for (let i = 0; i < 46; i++) { const s = lerp(F.pA + 20, F.stop + 30, r0()), lat = -lerp(3.4, 10.5, r0()), walk = r0() < 0.2 ? (r0() < .5 ? 1 : -1) * (0.9 + r0() * 0.5) : 0; people.push({ s, lat, h: 1.5 + r0() * 0.3, base: 0.84, walk, ph: r0() * 6 }); }
  for (let i = 0; i < 9; i++) people.push({ s: lerp(F.lA + 80, F.lA + 190, r0()), lat: -lerp(8, 12, r0()), h: 1.5 + r0() * .3, base: 0.76, walk: 0, ph: 0 });
  const bodyI = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.22, 0.9, 3, 8), lam('#ffffff'), people.length), headI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), lam('#ffffff'), people.length);
  const cloth = ['#c23a4a', '#2f5fa8', '#e2a72e', '#f1ede4', '#3f8a5c', '#7a3f8f', '#d9643a', '#222a33', '#e8d6b0', '#1f7a8a'], skin = ['#8a5a3c', '#a06c48', '#6e452c', '#b57d55'];
  people.forEach((p, i) => { bodyI.setColorAt(i, col(cloth[i % cloth.length])); headI.setColorAt(i, col(skin[i % skin.length])); }); bodyI.castShadow = true; L.add(bodyI); L.add(headI);
  function setPeople(T) { people.forEach((p, i) => { const s = p.walk ? clamp(p.s + p.walk * (T - 31), F.pA + 12, F.stop + 30) : p.s; const q = tp(s, p.lat, p.base); _m.position.set(q.x, q.y + 0.67 * p.h / 1.6, q.z); _m.rotation.set(0, 0, 0); _m.scale.set(1, p.h / 1.6, 1); _m.updateMatrix(); bodyI.setMatrixAt(i, _m.matrix); _m.position.y = q.y + p.h - 0.08; _m.scale.set(1, 1, 1); _m.updateMatrix(); headI.setMatrixAt(i, _m.matrix); }); bodyI.instanceMatrix.needsUpdate = true; headI.instanceMatrix.needsUpdate = true; }
  setPeople(30);

  // vegetation + villages
  const rv = rng(42);
  const okSpot = (x, z, minD) => { const nt = nearest(x, z); if (nt.d < (minD || 12)) return null; const s = nt.s, lat = nt.lat, dd = nt.d;
    if (s > F.pA - 30 && s < F.pB + 20 && lat < 0 && lat > -32) return null; if (s > F.lA + 60 && s < F.lA + 210 && lat < 0 && lat > -24) return null;
    if (Math.abs(z - riverZ(x)) < 62) return null; if (Math.abs(z - streamZ(x)) < 7) return null;
    const rd = Math.abs((x - LC.x) * LC.tx + (z - LC.z) * LC.tz); if (rd < 8 && Math.abs((x - LC.x) * LC.tz - (z - LC.z) * LC.tx) < 175) return null;
    const h = Hgt(x, z); if (h < 2.6) return null; const sl = Math.abs(Hgt(x + 3, z) - Hgt(x - 3, z)) + Math.abs(Hgt(x, z + 3) - Hgt(x, z - 3)); if (sl > 5) return null; return { h, s, lat, d: dd }; };
  const villages = [[F.lc + 25, 70, 45], [F.lc - 40, -95, 40], [F.lA + 150, 110, 45], [F.pA + 60, 75, 60], [F.pA + 110, -70, 50], [F.vA - 140, 150, 40], [F.tB + 90, -150, 45], [F.paddyB - 60, -150, 35]];
  const houses = [];
  villages.forEach(([s, lat, r]) => { const c = tp(s, lat, 0); for (let i = 0; i < 18; i++) { const x = c.x + (rv() - .5) * r * 2, z = c.z + (rv() - .5) * r * 2; const ok = okSpot(x, z, 14); if (!ok) continue; houses.push({ x, z, h: ok.h, w: 6 + rv() * 4, d: 5 + rv() * 3, ht: 3 + rv() * 0.7, yaw: Math.atan2(txz(ok.s).tx, txz(ok.s).tz) + (rv() < .5 ? 0 : Math.PI / 2) + (rv() - .5) * 0.3 }); } });
  const wallG = new THREE.BoxGeometry(1, 1, 1); wallG.translate(0, 0.5, 0);
  const roofG = (() => { const g = new THREE.BufferGeometry(); const v = [-.5, 0, -.5, .5, 0, -.5, 0, 1, -.5, -.5, 0, .5, .5, 0, .5, 0, 1, .5]; const id = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); return g.toNonIndexed(); })(); roofG.computeVertexNormals();
  const wallI = new THREE.InstancedMesh(wallG, lam('#ffffff'), houses.length), roofI = new THREE.InstancedMesh(roofG, lam('#ffffff', { side: THREE.DoubleSide }), houses.length);
  const wallC = ['#efe8d8', '#e7d3a6', '#c9dfe0', '#f0d7cf', '#e2e6d0', '#f5f1e6'], roofC = ['#a54d2b', '#b45a33', '#94432a', '#8a4b33'];
  houses.forEach((p, i) => { _m.position.set(p.x, p.h - 0.4, p.z); _m.rotation.set(0, p.yaw, 0); _m.scale.set(p.w, p.ht + 0.4, p.d); _m.updateMatrix(); wallI.setMatrixAt(i, _m.matrix); _m.position.y = p.h + p.ht; _m.scale.set(p.w * 1.18, 1.9, p.d * 1.18); _m.updateMatrix(); roofI.setMatrixAt(i, _m.matrix); wallI.setColorAt(i, col(wallC[i % wallC.length])); roofI.setColorAt(i, col(roofC[i % roofC.length])); });
  wallI.castShadow = roofI.castShadow = true; wallI.receiveShadow = true; L.add(wallI); L.add(roofI);
  // palms
  const crownG = (() => { const pos = [], cols = []; const cA = col('#3d6f22'), cB = col('#7da23a'); for (let k = 0; k < 11; k++) { const a = k / 11 * Math.PI * 2 + (k % 2) * 0.2, ca = Math.cos(a), sa = Math.sin(a); const seg = 6, len = 4.4; let prev = null; for (let i = 0; i <= seg; i++) { const u = i / seg, r = u * len, y = 0.9 * u - 2.6 * u * u, w = 0.62 * Math.sin(Math.PI * Math.min(1, u * 1.1)) + 0.05; const cx = ca * r, cz = sa * r; const L1 = [cx - sa * w, y, cz + ca * w], R1 = [cx + sa * w, y - 0.12, cz - ca * w], cc = cA.clone().lerp(cB, u); if (prev) { const [pl, pr, pc] = prev; pos.push(...pl, ...L1, ...pr, ...pr, ...L1, ...R1); for (let q = 0; q < 6; q++) cols.push(q === 1 || q === 4 || q === 5 ? cc.r : pc.r, q === 1 || q === 4 || q === 5 ? cc.g : pc.g, q === 1 || q === 4 || q === 5 ? cc.b : pc.b); } prev = [L1, R1, cc]; } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g; })();
  const trunkG = new THREE.CylinderGeometry(0.14, 0.24, 1, 5, 1); trunkG.translate(0, 0.5, 0);
  const palms = [], mangos = [], bushes = [];
  const place = (n, list, fn) => { let tries = 0; while (list.length < n && tries < n * 14) { tries++; const r = fn(); if (r) list.push(r); } };
  place(760, palms, () => { const pick = rv(); let x, z;
    if (pick < 0.45) { const v = villages[(rv() * villages.length) | 0], c = tp(v[0], v[1], 0); x = c.x + (rv() - .5) * v[2] * 3; z = c.z + (rv() - .5) * v[2] * 3; }
    else if (pick < 0.75) { const s = lerp(F.paddyA, F.pB + 200, rv()), lat = (rv() < .5 ? -1 : 1) * lerp(14, 260, rv()); const c = tp(s, lat, 0); x = c.x; z = c.z; }
    else if (pick < 0.88) { x = lerp(-1300, 900, rv()); z = riverZ(x) + (rv() < .5 ? -1 : 1) * lerp(64, 140, rv()); }
    else { const s = lerp(SMIN + 50, SMAX - 50, rv()), c = tp(s, (rv() - .5) * 1200, 0); x = c.x; z = c.z; }
    if (Math.abs(x) > 1380 || z < -990 || z > 2090) return null; const ok = okSpot(x, z, 9); if (!ok) return null; return { x, z, h: ok.h, ht: 8 + rv() * 7, lean: (rv() - .5) * 0.25, yaw: rv() * 6.28 }; });
  place(520, mangos, () => { const orch = [[F.vA - 60, 130], [F.vA + 260, -170], [F.tB + 40, 140], [F.lA + 60, -170], [F.pB + 120, 170], [-200, -120], [-150, 160]][(rv() * 7) | 0]; const s = orch[0] + (rv() - .5) * 160, lat = orch[1] + (rv() - .5) * 120; const c = tp(s, lat, 0); const ok = okSpot(c.x, c.z, 16); if (!ok) return null; return { x: c.x, z: c.z, h: ok.h, r: 2.8 + rv() * 1.6 }; });
  place(2200, bushes, () => { const s = lerp(SMIN + 100, SMAX, rv()), lat = (rv() < .5 ? -1 : 1) * lerp(16, 900, Math.pow(rv(), 1.3)); const c = tp(s, lat, 0); if (Math.abs(c.x) > 1380 || c.z < -990 || c.z > 2090) return null; const ok = okSpot(c.x, c.z, 14); if (!ok) return null; if (ok.h < 40 && rv() < 0.6) return null; return { x: c.x, z: c.z, h: ok.h, r: 2.2 + rv() * 3.2 }; });
  const trunkI = new THREE.InstancedMesh(trunkG, lam('#8a7458'), palms.length), crownI = new THREE.InstancedMesh(crownG, lam('#ffffff', { vertexColors: true, side: THREE.DoubleSide }), palms.length);
  palms.forEach((p, i) => { _m.position.set(p.x, p.h - 0.3, p.z); _m.rotation.set(p.lean, p.yaw, 0); _m.scale.set(1, p.ht, 1); _m.updateMatrix(); trunkI.setMatrixAt(i, _m.matrix); const top = V3(0, p.ht, 0).applyEuler(new THREE.Euler(p.lean, p.yaw, 0)); _m.position.set(p.x + top.x, p.h - 0.3 + top.y, p.z + top.z); _m.rotation.set(0, p.yaw * 3, 0); const sc = 0.85 + (i % 5) * 0.08; _m.scale.set(sc, sc, sc); _m.updateMatrix(); crownI.setMatrixAt(i, _m.matrix); });
  trunkI.castShadow = crownI.castShadow = true; L.add(trunkI); L.add(crownI);
  const blobG = (() => { const g = new THREE.IcosahedronGeometry(1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.18 * vnoise(x * 2.3 + 5, z * 2.3 + y * 1.7, 3); p.setXYZ(i, x * k, y * k * 0.8, z * k); } g.computeVertexNormals(); return g; })();
  const mangoI = new THREE.InstancedMesh(blobG, lam('#ffffff'), mangos.length), bushI = new THREE.InstancedMesh(blobG, lam('#ffffff'), bushes.length), mtI = new THREE.InstancedMesh(trunkG, lam('#5e4a36'), mangos.length);
  const greens = ['#2f5a22', '#38682a', '#2b4f1f', '#426f2c', '#335f26'];
  mangos.forEach((p, i) => { _m.position.set(p.x, p.h + p.r * 0.95, p.z); _m.rotation.set(0, i, 0); _m.scale.set(p.r, p.r, p.r); _m.updateMatrix(); mangoI.setMatrixAt(i, _m.matrix); mangoI.setColorAt(i, col(greens[i % 5])); _m.position.set(p.x, p.h - 0.2, p.z); _m.scale.set(1.3, p.r * 0.6, 1.3); _m.updateMatrix(); mtI.setMatrixAt(i, _m.matrix); });
  bushes.forEach((p, i) => { _m.position.set(p.x, p.h + p.r * 0.55, p.z); _m.rotation.set(0, i * 1.3, 0); _m.scale.set(p.r, p.r * 1.1, p.r); _m.updateMatrix(); bushI.setMatrixAt(i, _m.matrix); bushI.setColorAt(i, col(greens[(i * 7) % 5])); });
  mangoI.castShadow = bushI.castShadow = true; L.add(mangoI); L.add(bushI); L.add(mtI);
  // paddy textures
  const paddyTex = ctex(512, 512, (g) => { g.fillStyle = '#c9c08c'; g.fillRect(0, 0, 512, 512); const r = rng(5); const gs = ['#7fae3e', '#8dbb48', '#6f9f36', '#9cc458', '#86b244', '#a8c968']; for (let y = 0; y < 512; y += 40 + ((r() * 30) | 0)) { const hh = 36 + r() * 28; for (let x = 0; x < 512;) { const w = 50 + r() * 90; g.fillStyle = gs[(r() * gs.length) | 0]; g.fillRect(x + 2, y + 2, w - 4, hh - 4); x += w; } } }, true);
  paddyTex.repeat.set(2, 2);
  const paddyMat = lam('#ffffff', { map: paddyTex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  for (let s = F.paddyA + 40; s < F.paddyB - 30; s += 110) [-1, 1].forEach(sd => { const lat = sd * 95, c = tp(s, lat, 0); const ok = Hgt(c.x, c.z); const m = new THREE.Mesh(new THREE.PlaneGeometry(130, 110), paddyMat); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(txz(s).tx, txz(s).tz); m.position.set(c.x, ok + 0.25, c.z); m.receiveShadow = true; L.add(m); });


  // ───────── our Vande Bharat ─────────
  const PROF = (() => { const H = [[0, 1.05, 'k'], [1.5, 1.05, 'k'], [1.6, 1.15, 'k'], [1.62, 1.28, 'k'], [1.62, 1.28, 'b'], [1.62, 1.62, 'b'], [1.62, 1.62, 'w'], [1.62, 2.12, 'w'], [1.62, 2.12, 'g'], [1.6, 2.95, 'g'], [1.6, 2.95, 'w'], [1.55, 3.3, 'w'], [1.42, 3.62, 'w'], [1.12, 3.86, 'w'], [0.6, 3.99, 'w'], [0, 4.03, 'w']]; const L2 = H.slice().reverse().map(p => [-p[0], p[1], p[2]]); return H.concat(L2); })();
  const PCOL = { k: col('#3a3d42'), b: col('#1f4f9e'), w: col('#f4f4f1'), g: col('#151c25'), s: col('#0d1218') };
  const NL = 7.6;
  const noseF = u => ({ w: 0.42 + 0.58 * Math.sqrt(u), hf: 0.24 + 0.76 * (1 - (1 - u) * (1 - u)) });
  function carGeo(len, nose) {
    const ds = nose ? [0, 0.12, 0.35, 0.7, 1.15, 1.7, 2.4, 3.2, 4.1, 5.1, 6.2, NL, len] : [0, len];
    const np = PROF.length, pos = [], cols = [], idx = [];
    ds.forEach((d, r) => { const u = nose ? clamp(d / NL, 0, 1) : 1; let { w, hf } = nose ? noseF(u) : { w: 1, hf: 1 }; if (nose && d === 0) { w = 0.16; hf = 0.12; }
      PROF.forEach(([x, y, c]) => { const yy = 1.05 + (y - 1.05) * hf; pos.push(x * w, yy, len / 2 - d); let cc = PCOL[c]; if (nose && u > 0.12 && u < 0.62 && y > 2.5 && Math.abs(x) < 1.45) cc = PCOL.s; if (nose && u <= 0.12 && c === 'w') cc = PCOL.w; cols.push(cc.r, cc.g, cc.b); }); });
    for (let r = 0; r < ds.length - 1; r++) for (let j = 0; j < np - 1; j++) { const a = r * np + j, b = a + 1, c = a + np, d = c + 1; idx.push(a, c, b, b, c, d); }
    const cap = (r, z, flip) => { const ci = pos.length / 3; pos.push(0, nose && r === 0 ? 1.2 : 2.5, z); const cc = PCOL.w; cols.push(cc.r, cc.g, cc.b); for (let j = 0; j < np - 1; j++) { const a = r * np + j; if (flip) idx.push(ci, a + 1, a); else idx.push(ci, a, a + 1); } };
    cap(0, len / 2 + (nose ? 0.05 : 0), false); cap(ds.length - 1, -len / 2, true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const bodyMat = std('#ffffff', 0.32, 0.12, { vertexColors: true, envMapIntensity: 0.9 });
  const winTexE = ctex(1024, 64, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 64); for (let x = 30; x < 1000; x += 64) { g.fillStyle = '#ffd59a'; g.fillRect(x + 6, 10, 46, 42); } });
  const winTex = ctex(1024, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#5f7383'); gr.addColorStop(.45, '#26323d'); gr.addColorStop(1, '#141b22'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 64); for (let x = 30; x < 1000; x += 64) { g.fillStyle = 'rgba(255,214,160,.28)'; g.fillRect(x + 6, 12, 46, 40); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x + 54, 0, 8, 64); } });
  const winMat = new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: winTexE, emissive: col('#ffffff'), emissiveIntensity: 0.25, roughness: 0.15, metalness: 0.2, envMapIntensity: 1.2 });
  const destTex = ctex(512, 64, (g) => { g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#ffb02e'; g.font = '700 40px "IBM Plex Sans", monospace'; g.textAlign = 'center'; g.fillText('22229  MADGAON', 256, 46); });
  const destMat = new THREE.MeshBasicMaterial({ map: destTex });
  const darkMat = lam('#2a2c30'), wheelMat = std('#55585c', 0.4, 0.8), roofEq = lam('#c9ccce'), panMat = lam('#3a3a3a');
  const accent = col('#e1ad66');
  const glowMat = new THREE.MeshBasicMaterial({ color: col('#f3efe6'), transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false });
  const edgeMat = new THREE.LineBasicMaterial({ color: accent.clone(), transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false });
  const cars = [];
  const geoMid = carGeo(22, false), geoNose = carGeo(23, true);
  const edgesMid = new THREE.EdgesGeometry(geoMid, 30), edgesNose = new THREE.EdgesGeometry(geoNose, 30);
  const wheelG = new THREE.CylinderGeometry(0.46, 0.46, 0.14, 14); wheelG.rotateZ(Math.PI / 2);
  const spokeTex = ctex(64, 64, (g) => { g.fillStyle = '#5a5d61'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#2c2e31'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 32); g.lineTo(64, 32); g.moveTo(32, 0); g.lineTo(32, 64); g.stroke(); });
  const wheelM = [std('#6a6d71', 0.35, 0.85), std('#ffffff', 0.5, 0.6, { map: spokeTex }), std('#ffffff', 0.5, 0.6, { map: spokeTex })];
  const trainRoot = new THREE.Group(); L.add(trainRoot);
  const headSpot = new THREE.SpotLight(col('#fff4dc'), 0, 260, 0.32, 0.6, 1.2); trainRoot.add(headSpot); trainRoot.add(headSpot.target);
  CAR_L.forEach((len, i) => {
    const nose = i === 0 || i === 7; const car = new THREE.Group(); const body = new THREE.Group(); car.add(body); trainRoot.add(car);
    const geo = nose ? geoNose : geoMid; const bm = new THREE.Mesh(geo, bodyMat); bm.castShadow = true; bm.receiveShadow = true; body.add(bm);
    const gm = new THREE.Mesh(geo, glowMat); gm.renderOrder = 20; gm.visible = false; body.add(gm); const em = new THREE.LineSegments(nose ? edgesNose : edgesMid, edgeMat); em.renderOrder = 21; body.add(em);
    const wl = nose ? len - NL - 1.6 : len - 2.6, wz = nose ? -NL / 2 + 0.2 : 0;
    const numTex = ctex(1024, 64, (g) => { g.fillStyle = '#1f4f9e'; g.font = '700 44px "IBM Plex Sans", sans-serif'; g.textAlign = 'center'; g.fillText(NUMS[i], 70, 46); g.fillText(NUMS[i], 954, 46); g.font = '600 26px "IBM Plex Sans", sans-serif'; g.fillStyle = '#3a4250'; g.fillText(NUMS[i].startsWith('E') ? 'EXECUTIVE CHAIR CAR  ·  22229' : 'CHAIR CAR  ·  22229', 512, 42); });
    const numMat = new THREE.MeshBasicMaterial({ map: numTex, transparent: true, depthWrite: false });
    [1, -1].forEach(sd => { const w = new THREE.Mesh(new THREE.PlaneGeometry(wl, 0.8), winMat); w.position.set(sd * 1.628, 2.535, wz); w.rotation.y = sd * Math.PI / 2; body.add(w); const nm = new THREE.Mesh(new THREE.PlaneGeometry(wl, wl / 16), numMat); nm.position.set(sd * 1.63, 1.87, wz); nm.rotation.y = sd * Math.PI / 2; body.add(nm); });
    if (nose) { const u = 4.5 / NL, f = noseF(u), yt = 1.05 + 2.98 * f.hf, sl = 2.98 * 0.76 * 2 * (1 - u) / NL; const dm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.2), destMat); dm.position.set(0, yt + 0.03, len / 2 - 4.5); dm.rotation.x = -Math.atan2(1, sl); body.add(dm);
      [-0.55, 0.55].forEach(x => { const lm = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: col(i === 0 ? '#fffaf0' : '#ff2a1a') })); lm.position.set(x, 1.55, len / 2 - 0.75); body.add(lm); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col(i === 0 ? '#fff1d0' : '#ff3a22'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: i === 0 ? 1 : .8 })); gl.position.set(x, 1.55, len / 2 - 0.4); gl.scale.set(i === 0 ? 2.6 : 1.4, i === 0 ? 2.6 : 1.4, 1); body.add(gl); }); }
    const und = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.55, len - 8.5), darkMat); und.position.set(0, 0.82, nose ? -1 : 0); car.add(und);
    if (i < 7) { const gw = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.9, 1.0), darkMat); gw.position.set(0, 2.55, -len / 2 - 0.3); body.add(gw); }
    [-1, 1].forEach(k => { const ac = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, 3.2), roofEq); ac.position.set(0, 4.08, k * (nose ? 3.5 : 5.5) - (nose ? 4 : 0)); ac.castShadow = true; body.add(ac); });
    if (i === 1 || i === 6) { const pan = new THREE.Group(); pan.position.set(0, 4.05, -2); body.add(pan); const bx = (w, h, d, x, y, z, rx) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), panMat); m.position.set(x, y, z); if (rx) m.rotation.x = rx; pan.add(m); return m; };
      bx(1.2, 0.12, 1.6, 0, 0.1, 0); const a1 = Math.atan2(0.85, 1.7); bx(0.07, 0.07, 1.9, 0, 0.55, 0.85, -a1); const a2 = Math.atan2(0.75, 1.5); bx(0.06, 0.06, 1.7, 0, 1.3, 0.95, a2); bx(1.7, 0.08, 0.28, 0, 1.55 - 0.04, 0.2); }
    const bogies = []; const bpos = nose ? [len / 2 - 4.8, -len / 2 + 3.6] : [len / 2 - 3.6, -len / 2 + 3.6];
    bpos.forEach(bz => { const b = new THREE.Group(); b.position.z = bz; car.add(b); const fr = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.4, 3.0), darkMat); fr.position.y = 0.72; fr.castShadow = true; b.add(fr); const ws = []; [-1.25, 1.25].forEach(z => [-0.84, 0.84].forEach(x => { const wg = new THREE.Group(); wg.position.set(x, 0.46, z); b.add(wg); wg.add(new THREE.Mesh(wheelG, wheelM)); ws.push(wg); })); bogies.push({ b, ws }); });
    if (i === 7) car.userData.flip = true;
    cars.push({ car, body, len, nose, bogies, off: CAR_OFF[i], i, ghost: gm });
  });
  const headGlowSprites = [];
  // dust
  const DUSTN = 72; const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(DUSTN * 3), 3)); dustGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(DUSTN * 4), 4));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 5, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true })); dust.frustumCulled = false; L.add(dust);
  // clouds
  const clouds = []; { const r = rng(77); for (let i = 0; i < 28; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0.8, fog: false })); const sc = 380 + r() * 520; sp.scale.set(sc, sc * 0.5, 1); sp.userData = { x: (r() - .5) * 4200, y: 360 + r() * 300, z: -1200 + r() * 4200 }; L.add(sp); clouds.push(sp); } }
  // rain
  const RAINN = 1600; const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAINN * 6), 3)); const rainSeed = []; { const r = rng(9); for (let i = 0; i < RAINN; i++) rainSeed.push([r(), r(), r(), r()]); }
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: col('#dfe7ee'), transparent: true, opacity: 0, depthWrite: false, fog: false })); rain.frustumCulled = false; L.add(rain);

  // ───────── MACRO SCENE (km) ─────────
  const M = new THREE.Scene(); M.fog = new THREE.FogExp2(HAZE.clone(), 0);
  const camM = new THREE.PerspectiveCamera(30, SW / SH, 0.02, 9000);
  const skyM = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), skyMat()); skyM.renderOrder = -10; skyM.frustumCulled = false; M.add(skyM);
  M.add(new THREE.HemisphereLight(col('#d6e4f0'), col('#5d6b3e'), 0.8)); const sunM = new THREE.DirectionalLight(col('#fff0d8'), 1.7); sunM.position.copy(SUN).multiplyScalar(1000); M.add(sunM);
  const PU = { uMix: { value: 0 }, uPaper: { value: col(PAPER) }, uRise: { value: 0 } };
  const paperify = (mat, rise) => { mat.onBeforeCompile = (sh) => { sh.uniforms.uMix = PU.uMix; sh.uniforms.uPaper = PU.uPaper; if (rise) { sh.uniforms.uRise = PU.uRise; sh.vertexShader = 'uniform float uRise;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y = transformed.y*uRise + 0.03*(1.0-uRise);'); } sh.fragmentShader = 'uniform float uMix; uniform vec3 uPaper;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = mix(uPaper, gl_FragColor.rgb, uMix);\n#include <tonemapping_fragment>'); }; return mat; };
  const toXZ = a => a.map(p => llx(p[0], p[1]));
  const COAST = toXZ(COAST_LL), CREST = toXZ(CREST_LL), RIVERS = RIVERS_LL.map(toXZ);
  const byZ = (pts, z) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (z <= b[1] || i === pts.length - 2) { const t = clamp((z - a[1]) / (b[1] - a[1]), 0, 1); return a[0] + (b[0] - a[0]) * t; } } return pts[0][0]; };
  const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
  const E = 10;
  function macroH(x, z, out) {
    const cx = byZ(COAST, z) + 2.5 * fbm(x / 9, z / 9, 2, 61), gx = byZ(CREST, z) + 6 * fbm(z / 40, 1, 2, 62), d = x - cx;
    if (d < 0) { if (out) out.v = -1; return -0.04 + d * 0.003; }
    let h = 0.03 + 0.08 * sstep(0, 18, d) + 0.11 * (fbm(x / 13, z / 13, 4, 5) * .5 + .5) * sstep(0, 12, d);
    const e = sstep(gx - 38, gx + 2, x); h += e * e * 0.85;
    h += 0.42 * ridged(x / 8, z / 8, 4, 9) * sstep(gx - 45, gx - 5, x) * (1 - sstep(gx + 8, gx + 40, x));
    if (x > gx) h = Math.max(h, 0.6 + 0.16 * fbm(x / 35, z / 35, 3, 9));
    let rm = 0; if (x < gx + 5) for (const R of RIVERS) for (let i = 0; i < R.length - 1; i++) { const dd = segD(x, z, R[i], R[i + 1]); rm = Math.max(rm, 1 - sstep(0.4, 3.2, dd)); }
    h = lerp(h, 0.01 + d * 0.0012, rm * 0.85);
    if (out) { out.v = d; out.rm = rm; out.gx = gx; }
    return Math.max(h, 0.004);
  }
  const MO = {};
  { const x0 = -240, x1 = 330, z0 = -420, z1 = 470, st = 2.5, nx = Math.round((x1 - x0) / st) + 1, nz = Math.round((z1 - z0) / st) + 1;
    const pos = new Float32Array(nx * nz * 3), cl = new Float32Array(nx * nz * 3), tmp = new THREE.Color();
    const cSea = col('#2c5f70'), cSand = col('#cbb98d'), cLow = col('#5f8d3a'), cLow2 = col('#4c7b30'), cHill = col('#3a6a2c'), cEsc = col('#4f6538'), cPl = col('#7d8a4a'), cLat = col('#9a5a35'), cRiv = col('#47707c');
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, x = x0 + i * st, z = z0 + j * st, h = macroH(x, z, MO); pos[k * 3] = x; pos[k * 3 + 1] = h * E; pos[k * 3 + 2] = z;
      if (MO.v < 0) tmp.copy(cSea); else { const n1 = fbm(x / 6, z / 6, 3, 71) * .5 + .5; tmp.copy(cLow).lerp(cLow2, n1); tmp.lerp(cHill, sstep(0.15, 0.4, h)); tmp.lerp(cEsc, sstep(0.45, 0.8, h) * .7); if (x > MO.gx) tmp.lerp(cPl, sstep(MO.gx, MO.gx + 25, x)); tmp.lerp(cLat, sstep(.25, .55, fbm(x / 18, z / 18, 3, 81)) * (1 - sstep(10, 35, MO.v)) * .55); tmp.lerp(cSand, 1 - sstep(0.4, 2.2, MO.v)); tmp.lerp(cRiv, sstep(0.55, 0.9, MO.rm)); }
      cl[k * 3] = tmp.r; cl[k * 3 + 1] = tmp.g; cl[k * 3 + 2] = tmp.b; }
    const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let q = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
    M.add(new THREE.Mesh(g, paperify(new THREE.MeshLambertMaterial({ vertexColors: true }), true)));
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), paperify(new THREE.MeshLambertMaterial({ color: col('#2f6676') }), false)); sm.rotation.x = -Math.PI / 2; sm.position.y = 0; M.add(sm); }
  // macro route
  const RW = ROUTE_LL.map(p => { const [x, z] = llx(p[0], p[1]); return V3(x, 0, z); });
  const rCurve = new THREE.CatmullRomCurve3(RW, false, 'centripetal', 0.5); const RN = 900, RP = rCurve.getSpacedPoints(RN), RLEN = rCurve.getLength();
  const stArc = STATIONS.map(st => { const [x, z] = llx(st.lat, st.lon); let bi = 0, b = 1e9; RP.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; bi = i; } }); return bi; });
  const rH = RP.map(p => macroH(p.x, p.z));
  const trainIdx = stArc[4] + LIST.trainFrac * (stArc[5] - stArc[4]);
  // straight layout: top-down camera framing
  const D0 = 0.4264 * SH / (2 * Math.tan(15 * Math.PI / 180)), CX0 = 11, CZ0 = 42.6, WPP0 = 0.4264;
  const straight = STATIONS.map((st, i) => [CX0 + (LIST.lineX - SW / 2) * WPP0, CZ0 + (LIST.row0 + i * LIST.rowH - SH / 2) * WPP0]);
  const RS = RP.map((p, k) => { let i = 0; while (i < 7 && k > stArc[i + 1]) i++; const f = clamp((k - stArc[i]) / (stArc[i + 1] - stArc[i]), 0, 1); return [lerp(straight[i][0], straight[i + 1][0], f), lerp(straight[i][1], straight[i + 1][1], f)]; });
  const ribPos = new Float32Array((RN + 1) * 2 * 3), ribCol = new Float32Array((RN + 1) * 2 * 3), ribIdx = [];
  for (let k = 0; k < RN; k++) { const a = k * 2; ribIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const ribGeo = new THREE.BufferGeometry(); ribGeo.setAttribute('position', new THREE.BufferAttribute(ribPos, 3)); ribGeo.setAttribute('color', new THREE.BufferAttribute(ribCol, 3)); ribGeo.setIndex(ribIdx);
  const rib = new THREE.Mesh(ribGeo, new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })); rib.renderOrder = 10; rib.frustumCulled = false; M.add(rib);
  const cGold = col('#b68235'), cGold2 = col('#e8b46a'), cGrey = col('#d7d3d3'), cWhite = col('#f4f2ee'), tC = new THREE.Color();
  const routePt = (k, m, out) => { const i = clamp(Math.floor(k), 0, RN - 1), f = clamp(k - i, 0, 1); const gx = lerp(RP[i].x, RP[i + 1].x, f), gz = lerp(RP[i].z, RP[i + 1].z, f), sx2 = lerp(RS[i][0], RS[i + 1][0], f), sz2 = lerp(RS[i][1], RS[i + 1][1], f); const h = lerp(rH[i], rH[i + 1], f); out = out || V3(); return out.set(lerp(sx2, gx, m), h * E * PU.uRise.value + 0.03, lerp(sz2, gz, m)); };

  // ───────── projection helper ─────────
  const _pv = V3();
  function proj(cam, v) { _pv.copy(v).applyMatrix4(cam.matrixWorldInverse); const behind = _pv.z > 0; _pv.applyMatrix4(cam.projectionMatrix); const x = (_pv.x * .5 + .5) * SW, y = (-_pv.y * .5 + .5) * SH; return { x, y, vis: !behind && x > -80 && x < SW + 80 && y > -80 && y < SH + 80, dist: v.distanceTo(cam.position) }; }

  // ───────── per-frame ─────────
  const P = V3(), Q = V3(), U = V3(), tmpV = V3();
  let lastMix = 0, lastBlur = 0, blurC = new THREE.Vector2(.5, .5), vig = 0;
  const pose = () => ({ p: V3(), t: V3(), fov: 42 });
  const PA = pose(), PB = pose();
  function blendPose(a, b, w) { a.p.lerp(b.p, w); a.t.lerp(b.t, w); a.fov = lerp(a.fov, b.fov, w); }

  function macroD(T) { return T < C.Network ? loglerp(D0, 3.0, ease(seg(T, Tr + 1.4, Tr + 4.85))) : loglerp(2.6, 1480, ease(seg(T, C.Network + 0.7, C.Network + 3.7))); }
  function macroCamera(T, out, tIdx) {
    let tgt = V3(), D = macroD(T), phi, psi;
    if (T < C.Network) {
      phi = 58 * easeOut(seg(T, Tr + 1.4, Tr + 3.3));
      psi = 180 * ease(seg(T, Tr + 2.5, Tr + 4.85));
      const tt = routePt(tIdx, 1, V3());
      tgt.set(lerp(CX0, tt.x, ease(seg(T, Tr + 1.4, Tr + 4.1))), 0, lerp(CZ0, tt.z, ease(seg(T, Tr + 1.4, Tr + 4.1))));
      tgt.y = tt.y * ease(seg(T, Tr + 2, Tr + 4));
    } else {
      const u = seg(T, C.Network + 0.7, C.Network + 3.7);
      phi = lerp(44, 27, ease(u)); psi = 0;
      const rr = routePt(stArc[5], 1, V3()); const w = ease(seg(T, C.Network + 1.2, C.Network + 3.7));
      tgt.set(lerp(rr.x, 12, w), rr.y * (1 - w), lerp(rr.z, 8, w));
    }
    const ps = psi * Math.PI / 180, ph = phi * Math.PI / 180;
    const lh = V3(Math.sin(ps), 0, -Math.cos(ps));
    camM.position.copy(tgt).addScaledVector(lh, -D * Math.sin(ph)); camM.position.y += D * Math.cos(ph);
    camM.up.copy(lh); camM.lookAt(tgt); camM.near = Math.max(0.01, D * 0.004); camM.far = D * 6 + 3000; camM.updateProjectionMatrix(); camM.updateMatrixWorld();
    skyM.position.copy(camM.position);
    out.macroD = D; return D;
  }

  function update(T, opt) {
    opt = opt || {}; const out = { T };
    const mixIn = ease(seg(T, Tr + 4.25, Tr + 4.8)), mixOut = ease(seg(T, C.Network + 1.0, C.Network + 1.6));
    const mix = T < Tr - 0.2 ? 0 : mixIn * (1 - mixOut); out.mix = mix; lastMix = mix;
    // ── macro
    const morph = ease(seg(T, Tr + 0.4, Tr + 2.4));
    const rise = T >= C.Network ? 1 : ease(seg(T, Tr + 1.2, Tr + 3.2));
    const D = macroD(T);
    const exag = clamp((D - 1.5) / 55, 0.12, 1);
    PU.uRise.value = Math.max(0.0001, rise * exag); PU.uMix.value = rise; skyU.uMix.value = 1;
    const passK = T >= C.Network ? stArc[5] : trainIdx;
    macroCamera(T, out, passK);
    M.fog.density = rise * 0.55 / (D + 160);
    const wpp = 2 * D * Math.tan(15 * Math.PI / 180) / SH, halfW = 3.2 * wpp;
    for (let k = 0; k <= RN; k++) { routePt(k, morph, P); const k0 = Math.max(0, k - 1), k1 = Math.min(RN, k + 1); routePt(k1, morph, Q); routePt(k0, morph, U); let dx = Q.x - U.x, dz = Q.z - U.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      ribPos.set([P.x - dz * halfW, P.y, P.z + dx * halfW, P.x + dz * halfW, P.y, P.z - dx * halfW], k * 6);
      if (k <= passK) tC.copy(cGold).lerp(cGold2, rise); else tC.copy(cGrey).lerp(cWhite, rise); ribCol.set([tC.r, tC.g, tC.b, tC.r, tC.g, tC.b], k * 6); }
    ribGeo.attributes.position.needsUpdate = true; ribGeo.attributes.color.needsUpdate = true;
    out.pins = stArc.map(k => proj(camM, routePt(k, morph, P)));
    out.trainMacro = proj(camM, routePt(passK, morph, P));
    out.others = OTHERS.map((o, i) => { const k = (o.arc * RN + o.dir * (T - C.Network) * 9 + RN) % RN; const pp = proj(camM, routePt(k, 1, P)); pp.num = o.num; return pp; });
    out.wpp = wpp; out.macroRise = rise;

    // ── local
    const sh = sAt(T); out.s = sh;
    // train
    const v = kmh(T) / 3.6 * KW;
    cars.forEach((c) => { const sc = sh - c.off, bb = c.len / 2 - 3.6; tp(sc + bb, 0, 0, P); tp(sc - bb, 0, 0, Q); c.car.position.copy(P).add(Q).multiplyScalar(0.5); const dx = P.x - Q.x, dy = P.y - Q.y, dz = P.z - Q.z; c.car.rotation.order = 'YXZ'; c.car.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz) + (c.i === 7 ? Math.PI : 0), 0); if (c.i === 7) c.car.rotation.x *= -1;
      const kap = kappaLeft(sc); const lean = clamp(-kap * v * v * 0.012, -0.055, 0.055) + Math.sin(T * 1.7 + c.i * 0.9) * 0.004 * (v > 1 ? 1 : 0);
      c.body.rotation.z = c.i === 7 ? -lean : lean; c.body.position.x = Math.sin(T * 2.3 + c.i * 1.4) * 0.025 * (v > 1 ? 1 : 0);
      const spin = sc / 0.46 * (c.i === 7 ? -1 : 1); c.bogies.forEach(b => b.ws.forEach(w => { w.rotation.x = spin; }));
      const u = seg(T, Tr + 4.75 + c.i * 0.1, Tr + 5.2 + c.i * 0.1), un = T >= C.Viaduct ? 1 : easeBack(u); c.car.scale.set(Math.max(0.02, un), Math.max(0.02, un), Math.max(0.05, lerp(0.25, 1, ease(u)))); c.car.visible = u > 0 || T >= C.Viaduct; });
    // headlight spot
    { const f = tp(sh + 1, 0, 1.6, P), t2 = tp(sh + 60, 0, 0, Q); headSpot.position.copy(f); headSpot.target.position.copy(t2); }
    // xray
    const tIn = tAt(F.tA), tOut = tAt(F.tB);
    const xr = ease(seg(T, tIn - 0.7, tIn - 0.1)) * (1 - ease(seg(T, C.Cab - 0.6, C.Cab - 0.1)));
    terrMat.color.setRGB(1, 1, 1).lerp(XRAY_TINT, xr); farT.material.color.setRGB(1, 1, 1).lerp(XRAY_TINT, xr); tubeGhost.material.opacity = 0.5 * xr;
    cars.forEach(c => { const sc = sh - c.off; c.ghost.visible = xr > 0.01 && sc + c.len / 2 > F.tA - 2 && sc - c.len / 2 < F.tB + 2; });
    glowMat.opacity = 0.7 * xr; edgeMat.opacity = 0.95 * xr; xrayLineMat.opacity = 0.45 * xr; dashMat.opacity = 0.9 * xr;
    { const a = dashLine.geometry.attributes.lineDistance; for (let i = 0; i < a.count; i++) a.array[i] = dashBase[i] - T * 14; a.needsUpdate = true; }
    const inTunnel = sh > F.tA && sh < F.tB + 15;
    winMat.emissiveIntensity = 0.25 + 1.1 * xr + (sh - TRAIN_LEN < F.tB && sh > F.tA ? 0.5 : 0);
    // build (track extrude, masts rise)
    const lineA = ease(seg(T, Tr + 4.15, Tr + 4.5)) * (1 - ease(seg(T, Tr + 5.0, Tr + 5.5)));
    lineMat.opacity = lineA; const tb = T >= C.Viaduct ? 1 : ease(seg(T, Tr + 4.5, Tr + 5.3));
    trackMats.forEach(m => { m.opacity = tb; const w = tb < 0.999; if (m.transparent !== w) { m.transparent = w; m.needsUpdate = true; } });
    trackGroup.visible = tb > 0.01; wireMat.opacity = T >= C.Viaduct ? 1 : ease(seg(T, Tr + 5.1, Tr + 5.6));
    if (T < C.Viaduct + 0.1) setMasts(s => { const dl = Math.min(0.45, Math.abs(s - sh + 90) / 1500); return ease(seg(T, Tr + 4.6 + dl, Tr + 5.1 + dl)); }); else if (!update._mastsFull) { setMasts(() => 1); }
    update._mastsFull = T >= C.Viaduct + 0.1;
    // signals
    out.sig = signals.map(sg => setSignal(sg, T));
    // people
    setPeople(T);
    // camera
    const tc = txz(sh - 91, {}); const center = tp(sh - 91, 0, 2, V3());
    const lhL = V3(tc.tx, 0, tc.tz);
    // intro
    { const Dd = loglerp(1500, 150, ease(seg(T, Tr + 4.2, C.Viaduct + 0.2))), ph = (60 + 2 * seg(T, Tr + 4.2, C.Viaduct)) * Math.PI / 180; PA.p.copy(center).addScaledVector(lhL, -Dd * Math.sin(ph)); PA.p.y += Dd * Math.cos(ph); PA.t.copy(center); PA.fov = 42; }
    // chase
    { const sw = ease(seg(T, C.Viaduct + 2.0, C.Viaduct + 4.2)) * (1 - ease(seg(T, C.Tunnel + 0.1, C.Tunnel + 1.7))), upT = ease(seg(T, C.Tunnel + 0.1, C.Tunnel + 1.7));
      const back = lerp(lerp(62, 26, sw), 18, upT); const sc = sh - TRAIN_LEN - back; tp(sc, 58 * sw, lerp(34, 16, sw) + 52 * upT, PB.p); tp(sh - TRAIN_LEN * 0.5 + 25 * sw + 30 * upT, 0, 1 - 7 * sw, PB.t); PB.fov = 42;
      blendPose(PA, PB, ease(seg(T, C.Viaduct - 0.9, C.Viaduct + 0.3))); }
    const PC = pose(); tp(sh - 1.2, 0, 3.9 + Math.sin(T * 9) * 0.015, PC.p); tp(sh + 110, 0, 1.8, PC.t); PC.fov = 62; blendPose(PA, PC, ease(seg(T, C.Cab - 0.35, C.Cab + 0.45)));
    const PD = pose(); tp(sh - 22, lerp(56, 50, seg(T, C.Side, C.Orbit)), 27, PD.p); tp(sh - 22, -9, 0, PD.t); PD.fov = 50; blendPose(PA, PD, ease(seg(T, C.Side - 0.3, C.Side + 0.5)));
    const PE = pose(); { const u = ease(seg(T, C.Orbit - 0.1, C.Orbit + 4.0)); const cs = sh - 22 - 40 * u; const oc = txz(cs, {}); tp(cs, -9 * (1 - u), 2.5 * u, PE.t); const a0 = Math.atan2(oc.tz, -oc.tx), a = a0 - 2.55 * u; const Rr = lerp(65, 150, u); PE.p.set(PE.t.x + Math.sin(a) * Rr, PE.t.y + lerp(27, 85, u), PE.t.z + Math.cos(a) * Rr); PE.fov = lerp(50, 42, u); }
    blendPose(PA, PE, ease(seg(T, C.Orbit - 0.25, C.Orbit + 0.45)));
    const PF2 = pose(); { const u = ease(seg(T, C.Arrival - 0.8, C.Arrival + 3.4)); tp(F.stop + 120, -10, 32, P); tp(F.stop + 59, -3.2, 7.2, Q); PF2.p.copy(P).lerp(Q, u); tp(sh - 40, 0, 2, P); tp(F.stop - 70, 0, 1.4, Q); PF2.t.copy(P).lerp(Q, ease(seg(T, C.Arrival, C.Arrival + 4.6))); PF2.fov = 38; }
    blendPose(PA, PF2, ease(seg(T, C.Arrival - 0.9, C.Arrival + 1.1)));
    const PG = pose(); { const u = seg(T, C.Network - 0.1, C.Network + 1.7); tp(F.stop + 59, -3.2, 7.2, P); tp(F.stop + 420, 0, 0, Q); PG.p.copy(P).lerp(Q, ease(u)); PG.p.y = loglerp(P.y, 1500, ease(u)); tp(F.stop - 70, 0, 1.4, P); tp(F.stop - 120, 0, 0, Q); PG.t.copy(P).lerp(Q, ease(u)); PG.fov = 38; }
    blendPose(PA, PG, ease(seg(T, C.Network - 0.1, C.Network + 0.5)));
    camL.position.copy(PA.p); camL.up.set(0, 1, 0); camL.lookAt(PA.t); camL.fov = PA.fov; camL.updateProjectionMatrix(); camL.updateMatrixWorld();
    skyL.position.copy(camL.position);
    const modeW = { chase: 1 - seg(T, C.Cab - 0.35, C.Cab + 0.45), cab: seg(T, C.Cab - 0.35, C.Cab + 0.45) * (1 - seg(T, C.Side - 0.3, C.Side + 0.5)) };
    out.mode = T < C.Cab - 0.35 ? 'chase' : T < C.Side - 0.3 ? 'cab' : T < C.Orbit - 0.25 ? 'side' : 'orbit';
    out.cabW = T >= C.Viaduct ? modeW.cab : 0;
    // sun, shadow, weather
    const rr = opt.rain === false ? 0 : ease(seg(T, C.Orbit + 0.3, C.Orbit + 0.9)) * (1 - ease(seg(T, C.Orbit + 2.7, C.Orbit + 3.5)));
    const focus = center.clone(); if (T > C.Arrival - 1) focus.lerp(tp(F.stop - 30, 0, 0), ease(seg(T, C.Arrival - 1, C.Arrival + 1)));
    sun.position.copy(focus).addScaledVector(SUN, 700); sun.target.position.copy(focus); sun.target.updateMatrixWorld();
    sun.intensity = 2.1 * (1 - 0.6 * rr); hemi.intensity = 0.75 * (1 - 0.25 * rr);
    skyU.uDark.value = rr; L.fog.color.copy(HAZE).lerp(col('#9aa4aa'), rr); L.fog.density = 0.00021 + 0.0009 * rr;
    bodyMat.roughness = lerp(0.32, 0.08, rr); bodyMat.envMapIntensity = 0.9 + 0.8 * rr;
    rain.material.opacity = 0.42 * rr; rain.visible = rr > 0.01;
    if (rain.visible) { const a = rainGeo.attributes.position.array, cp = camL.position; for (let i = 0; i < RAINN; i++) { const r = rainSeed[i]; const x = cp.x + (r[0] - .5) * 160, z = cp.z + (r[1] - .5) * 160, y = cp.y + 60 - ((r[2] * 120 + T * 38) % 120); a.set([x, y, z, x + 0.35, y - 2.2, z + 0.2], i * 6); } rainGeo.attributes.position.needsUpdate = true; }
    headSpot.intensity = 2.5 + 5 * xr;
    clouds.forEach(c => { const d = c.userData; c.position.set(d.x + T * 7, d.y, d.z); });
    // dust trail on curves
    { const pa = dustGeo.attributes.position.array, ca = dustGeo.attributes.color.array; for (let k = 0; k < DUSTN; k++) { const ci = k % 8, te = T - (Math.floor(k / 8) + (k % 8) / 8) * 0.24, age = T - te; const se = sAt(te) - CAR_OFF[ci] - 8; const kap = kappaLeft(se); const side = kap > 0 ? -1 : 1; tp(se, side * (1.6 + age * 2.2), 0.3 + age * 1.1, P); pa.set([P.x, P.y, P.z], k * 3); const a = (1 - age / 2.2) * clamp(Math.abs(kap) * 700, 0, 1) * clamp(kmh(te) / 80, 0, 1) * 0.32 * (T > C.Viaduct - 0.5 ? 1 : 0) * (1 - xr); ca.set([0.78, 0.66, 0.52, Math.max(0, a)], k * 4); } dustGeo.attributes.position.needsUpdate = true; dustGeo.attributes.color.needsUpdate = true; }
    // blur
    const spd = clamp(v / 50, 0, 1); const chaseW = (T >= C.Viaduct ? 1 : 0) * (1 - seg(T, C.Side - 0.4, C.Side - 0.1)) * (1 - xr);
    lastBlur = opt.blur === false ? 0 : 0.045 * spd * chaseW;
    const fp = proj(camL, modeW.cab > 0.5 ? tp(sh + 200, 0, 2, P) : tp(sh - 60, 0, 2, P)); blurC.set(fp.x / SW, 1 - fp.y / SH);
    vig = 0.25 + 0.25 * out.cabW;
    // overlays
    out.trainLocal = proj(camL, center);
    out.labels = [
      { id: 'bhoke', ...proj(camL, tp((F.lA + F.lB) / 2, -10, 20)) },
      { id: 'ratna', ...proj(camL, tp(F.stop - 90, -6, 24)) },
      { id: 'viaduct', ...proj(camL, tp((F.vA + F.vB) / 2, 0, 16)) },
    ];
    out.tunnelOn = xr;
    out.inTunnel = inTunnel;
    out.hud = { kmh: kmh(T), elev: yTrack(sh) - 6.8, src: inTunnel ? 'Cell tower' : 'GPS', covered: RN_KM - 4.6 * clamp((F.stop - sh) / (F.stop - sAt(9)), 0, 1.2), stopT: tAt(F.stop - 0.05) };
    out.hud.next = Math.max(0, RN_KM - out.hud.covered);
    return out;
  }

  function draw() {
    const mix = lastMix;
    if (mix < 0.999) { R.setRenderTarget(rtA); R.render(M, camM); }
    if (mix > 0.001) { R.setRenderTarget(rtB); R.render(L, camL); }
    R.setRenderTarget(null);
    comp.uniforms.uMix.value = mix; comp.uniforms.uBlur.value = mix > 0.5 ? lastBlur : 0; comp.uniforms.uC.value.copy(blurC); comp.uniforms.uVig.value = vig * mix;
    R.render(quadScene, quadCam);
  }
  window.__konkan = { L, M, terrain, farT, sea, terrMat, Hgt, F };
  return { canvas, update, draw, F, info: { TRAIN_LEN } };
}
window.KonkanWorld = { create, SW, SH, LIST, STATIONS };
})();
