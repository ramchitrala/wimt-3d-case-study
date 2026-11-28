// Composition + HUD for the "Where is my Train" 3D concept. One tree, keyed to T and CUES.
(function () {
const { Easing, clamp, useComposition, CompositionStage } = window;
const K = window.KONKAN;
const FD = window.FILM_DATA; // real values from the app's bundled timetable and OpenStreetMap
const { SW, SH, LIST, PAPER } = K;
const lerp = (a, b, t) => a + (b - a) * t;
const sg = (T, a, b) => clamp((T - a) / (b - a), 0, 1);
const MOTION = {
  enter: (T, a, b) => Easing.easeOutCubic(sg(T, a, b)),
  draw: (T, a, b) => Easing.easeInOutCubic(sg(T, a, b)),
  pop: (T, a, b) => Easing.easeOutBack(sg(T, a, b)),
};
const win = (T, a, b, c, d) => MOTION.draw(T, a, b) * (1 - MOTION.draw(T, c, d));
const SANS = '"IBM Plex Sans", system-ui, sans-serif';
const TNUM = { fontVariantNumeric: 'tabular-nums' };
const LC = { bg: PAPER, ink: '#201f1d', mute: '#7d7979', faint: '#a29d9d', rule: 'rgba(32,31,29,0.12)', gold: '#b68235', red: '#bf4537', green: '#2d8253', grey: '#d7d3d3' };
const DK = { glass: 'rgba(15,17,21,0.80)', line: 'rgba(255,255,255,0.11)', ink: '#f4f2ee', mute: 'rgba(244,242,238,0.64)', red: '#ff7d6e', green: '#66d698', amber: '#f2b65e' };

// The nine halts from the app's bundled timetable (Sept 2026); the replay is on time by construction.
const ROWS = FD.rows.map((r, i) => ({ name: r.name === 'CSMT' ? 'Mumbai CSMT' : r.name, km: r.km, arr: r.arr, dep: r.dep, passed: i <= 4, next: i === 5 }));
const TOTAL_KM = FD.rows[FD.rows.length - 1].km;
const RN = FD.rows[5];
const toMin = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const RN_HALT = toMin(RN.dep) - toMin(RN.arr);
const rowY = i => LIST.row0 + i * LIST.rowH;
const TRAIN_Y = rowY(4) + LIST.trainFrac * LIST.rowH;

// Lucide icon paths
const IC = {
  chevron: ['m15 18-6-6 6-6'],
  refresh: ['M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8', 'M21 3v5h-5', 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16', 'M8 16H3v5'],
  camera: ['M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z', 'M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  layers: ['m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z', 'm22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65', 'm22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65'],
  train: ['M8 3.1V7a4 4 0 0 0 8 0V3.1', 'm9 15-1-1', 'm15 15 1-1', 'M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z', 'm8 19-2 3', 'm16 19 2 3'],
  wifi: ['M12 20h.01', 'M2 8.82a15 15 0 0 1 20 0', 'M5 12.86a10 10 0 0 1 14 0', 'M8.5 16.43a5 5 0 0 1 7 0'],
  satellite: ['M4.9 19.1C1 15.2 1 8.8 4.9 4.9', 'M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5', 'M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5', 'M19.1 4.9C23 8.8 23 15.1 19.1 19', 'M12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'],
};
function Icon({ n, size = 24, color = 'currentColor', w = 2 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block', flexShrink: 0 }}>{IC[n].map((d, i) => <path key={i} d={d} />)}</svg>;
}

let WORLD = null;
function useWorld(cues) {
  const [w, setW] = React.useState(WORLD);
  React.useEffect(() => {
    if (WORLD) { setW(WORLD); return; }
    let n = 0, dead = false;
    const tick = () => { if (dead) return; if (window.THREE && window.KonkanWorld) { try { WORLD = window.KonkanWorld.create(cues); setW(WORLD); } catch (e) { console.error('[konkan] world init failed', e); } } else if (n++ < 400) setTimeout(tick, 50); };
    setTimeout(tick, 60);
    return () => { dead = true; };
  }, []);
  return w;
}

function ThreeLayer({ world, active, capture }) {
  const host = React.useRef(null), img = React.useRef(null);
  React.useEffect(() => { if (world && host.current && world.canvas.parentNode !== host.current) host.current.insertBefore(world.canvas, host.current.firstChild); }, [world]);
  React.useLayoutEffect(() => {
    if (!world || !active) return;
    world.draw();
    const im = img.current; if (!im) return;
    if (capture) { im.src = world.canvas.toDataURL('image/jpeg', 0.9); im.style.display = 'block'; } else im.style.display = 'none';
  });
  return <div ref={host} style={{ position: 'absolute', inset: 0, zIndex: 0, opacity: active ? 1 : 0, background: PAPER }}>
    <img ref={img} alt="" style={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', display: 'none', zIndex: 1 }} />
  </div>;
}

function Ripple({ T, at, x, y, dark }) {
  const p = sg(T, at, at + 0.6); if (p <= 0 || p >= 1) return null;
  const s = MOTION.enter(T, at, at + 0.6);
  return <div style={{ position: 'absolute', left: x - 44, top: y - 44, width: 88, height: 88, borderRadius: 44, pointerEvents: 'none', transform: `scale(${0.3 + 0.9 * s})`, opacity: 0.9 * (1 - p), background: dark ? 'rgba(255,255,255,0.28)' : 'rgba(32,31,29,0.16)', border: `2px solid ${dark ? 'rgba(255,255,255,0.7)' : 'rgba(32,31,29,0.35)'}` }} />;
}

function StatusBar({ T, dk, clock }) {
  const c = dk > 0.5 ? DK.ink : LC.ink;
  return <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 62, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 44px 0', fontFamily: SANS, fontSize: 24, fontWeight: 600, color: c, ...TNUM, zIndex: 40 }}>
    <span>{clock}</span>
    <div style={{ position: 'absolute', left: '50%', top: 20, width: 28, height: 28, marginLeft: -14, borderRadius: 14, background: '#0b0b0c' }} />
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 18 }}>{[7, 10, 14, 18].map((h, i) => <div key={i} style={{ width: 5, height: h, borderRadius: 1, background: c }} />)}</div>
      <Icon n="wifi" size={24} color={c} w={2.4} />
      <div style={{ width: 36, height: 18, borderRadius: 4, border: `2px solid ${c}`, padding: 2, boxSizing: 'border-box' }}><div style={{ width: '78%', height: '100%', borderRadius: 1, background: c }} /></div>
    </div>
  </div>;
}

// ── Scene 1: the familiar linear list ──
function ListView({ T, C, O }) {
  const Tr = C.Transform;
  const bgA = 1 - MOTION.draw(T, Tr, Tr + 0.3);
  const head = 1 - MOTION.draw(T, Tr + 0.8, Tr + 1.5);
  const lineOn = T < Tr + 0.32;
  const tap = C.Transform - 0.85;
  const seg3d = MOTION.draw(T, tap + 0.12, tap + 0.35);
  return <div style={{ position: 'absolute', inset: 0, fontFamily: SANS, color: LC.ink }}>
    <div style={{ position: 'absolute', inset: 0, background: LC.bg, opacity: bgA }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 350, background: '#fbfaf8', borderBottom: `1px solid ${LC.rule}`, opacity: head }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 62, padding: '0 26px', opacity: head, transform: `translateY(${-20 * (1 - head)}px)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, height: 52 }}>
        <Icon n="chevron" size={30} color={LC.ink} />
        <span style={{ fontSize: 22, color: LC.mute, fontWeight: 500 }}>Where is my Train</span>
        <span style={{ fontSize: 13, letterSpacing: '0.14em', fontWeight: 600, color: '#7d5411', border: `1px solid ${LC.gold}`, borderRadius: 4, padding: '3px 8px' }}>CONCEPT</span>
        <div style={{ marginLeft: 'auto', position: 'relative', display: 'flex', border: `1px solid ${LC.rule}`, borderRadius: 22, padding: 4, background: '#f1efec' }}>
          <div style={{ position: 'absolute', top: 4, left: 4 + 62 * seg3d, width: 62, height: 38, borderRadius: 19, background: '#ffffff', border: `1px solid ${seg3d > 0.5 ? LC.gold : LC.rule}` }} />
          {['2D', '3D'].map((t, i) => <div key={t} style={{ position: 'relative', width: 62, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 600, color: (i === 1) === (seg3d > 0.5) ? LC.ink : LC.mute }}>{t}</div>)}
        </div>
      </div>
      <div style={{ fontSize: 34, fontWeight: 600, marginTop: 14, letterSpacing: '-0.01em' }}>{FD.title}</div>
      <div style={{ fontSize: 23, color: LC.mute, marginTop: 4 }}>Mumbai CSMT → Madgaon</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 18 }}>
        <span style={{ fontSize: 19, fontWeight: 600, color: LC.gold, border: `1px solid ${LC.gold}`, borderRadius: 16, padding: '4px 12px' }}>Replay · by timetable</span>
        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, fontSize: 19, color: LC.mute }}>Runs {FD.runsOn.join(' · ')}</span>
      </div>
    </div>
    <div style={{ position: 'absolute', left: 26, right: 26, top: 318, display: 'flex', fontSize: 15, letterSpacing: '0.12em', color: LC.mute, fontWeight: 600, opacity: 1 - MOTION.draw(T, Tr + 0.1, Tr + 0.5) }}>
      <span style={{ width: 124, textAlign: 'right' }}>ARR</span><span style={{ marginLeft: 82 }}>STATION</span><span style={{ marginLeft: 'auto' }}>DEP</span>
    </div>
    {lineOn && <React.Fragment>
      <div style={{ position: 'absolute', left: LIST.lineX - 3, top: rowY(0), width: 6, height: TRAIN_Y - rowY(0), background: LC.gold }} />
      <div style={{ position: 'absolute', left: LIST.lineX - 3, top: TRAIN_Y, width: 6, height: rowY(8) - TRAIN_Y, background: LC.grey }} />
    </React.Fragment>}
    {ROWS.map((r, i) => {
      const p = MOTION.draw(T, Tr + 0.12 + i * 0.05, Tr + 0.8 + i * 0.05);
      const inA = MOTION.enter(T, 0.1 + i * 0.06, 0.6 + i * 0.06);
      const y = rowY(i), tc = r.passed ? LC.faint : LC.ink;
      const st = { position: 'absolute', top: y - 36, opacity: (1 - p) * inA, transform: `translateY(${(1300 - y) * 0.22 * p + 14 * (1 - inA)}px) scale(${1 - 0.15 * p})` };
      return <React.Fragment key={i}>
        {i > 0 && <div style={{ position: 'absolute', left: 232, right: 26, top: y - LIST.rowH / 2, height: 1, background: LC.rule, opacity: (1 - p) * inA }} />}
        <div style={{ ...st, left: 26, width: 124, textAlign: 'right', ...TNUM }}>
          <div style={{ fontSize: 25, fontWeight: 600, color: tc }}>{r.arr || '—'}</div>
        </div>
        <div style={{ ...st, top: y + 10, left: 232, fontSize: 18, color: LC.mute, ...TNUM }}>km {r.km}{r.next ? ` · Halt ${RN_HALT} min` : ''}</div>
        <div style={{ ...st, right: 26, width: 140, textAlign: 'right', ...TNUM }}>
          <div style={{ fontSize: 25, fontWeight: 600, color: tc }}>{r.dep || '—'}</div>
        </div>
      </React.Fragment>;
    })}
    <Ripple T={T} at={tap} x={SW - 26 - 31 - 4} y={62 + 26} />
  </div>;
}

// station dots + names → floating pins (macro map)
function Pins({ T, C, O }) {
  const Tr = C.Transform;
  const outA = 1 - MOTION.draw(T, Tr + 3.1, Tr + 3.7);
  const netA = MOTION.draw(T, C.Network + 1.9, C.Network + 2.6);
  const inNet = T >= C.Network;
  const a = inNet ? netA : outA;
  if (a <= 0.001) return null;
  const stemU = inNet ? 1 : MOTION.enter(T, Tr + 1.0, Tr + 2.1);
  return <div style={{ position: 'absolute', inset: 0, fontFamily: SANS, opacity: a, pointerEvents: 'none' }}>
    {ROWS.map((r, i) => {
      const u = inNet ? 1 : MOTION.draw(T, Tr + 0.3 + i * 0.04, Tr + 1.9 + i * 0.04);
      const pin = O && T >= Tr ? O.pins[i] : null;
      const gx = pin ? pin.x : LIST.lineX, gy = pin ? pin.y : rowY(i);
      if (pin && !pin.vis) return null;
      if (inNet) return <React.Fragment key={i}>
        <div style={{ position: 'absolute', left: gx - 5, top: gy - 5, width: 10, height: 10, borderRadius: 5, background: i <= 5 ? LC.gold : '#ffffff', boxShadow: '0 0 0 2px rgba(15,17,21,0.6)' }} />
        {(i === 0 || i >= 4) && <div style={{ position: 'absolute', left: gx + 12, top: gy - 13, fontSize: 16, fontWeight: 600, color: DK.ink, textShadow: '0 1px 4px rgba(0,0,0,0.7)', whiteSpace: 'nowrap' }}>{r.name}</div>}
      </React.Fragment>;
      const stem = (inNet ? 26 : 46) * stemU, fs = lerp(28, inNet ? 16 : 19, u), chipH = lerp(34, inNet ? 30 : 36, u);
      const left = lerp(232, gx, u), top = lerp(rowY(i) - 33, gy - stem - chipH, u);
      const passed = r.passed || (inNet && i <= 5);
      const nameC = u < 0.5 ? (r.passed ? LC.faint : LC.ink) : DK.ink;
      const dot = lerp(18, 12, u);
      return <React.Fragment key={i}>
        <div style={{ position: 'absolute', left: gx - 1, top: gy - stem, width: 2, height: stem, background: 'rgba(255,255,255,0.85)', opacity: u }} />
        <div style={{ position: 'absolute', left: gx - dot / 2, top: gy - dot / 2, width: dot, height: dot, borderRadius: dot, boxSizing: 'border-box', background: passed ? LC.gold : '#ffffff', border: passed ? 'none' : `3px solid ${r.next ? LC.gold : '#b9b4b4'}` }} />
        <div style={{ position: 'absolute', left, top, height: chipH, transform: `translateX(${-50 * u}%)`, display: 'flex', alignItems: 'center', padding: `0 ${12 * u}px`, borderRadius: 10, whiteSpace: 'nowrap', background: `rgba(15,17,21,${0.82 * u})`, border: `1px solid rgba(255,255,255,${0.12 * u})`, fontSize: fs, fontWeight: 600, color: nameC }}>{r.name}</div>
      </React.Fragment>;
    })}
  </div>;
}

function TrainIcon({ T, C, O, accent }) {
  const Tr = C.Transform;
  let x = LIST.lineX, y = TRAIN_Y, a = MOTION.enter(T, 0.5, 1.0), sc = 1;
  if (O && T >= Tr) {
    const m = O.trainMacro, l = O.trainLocal, mx = O.mix;
    if (T < C.Network) { x = lerp(m.x, l.x, mx); y = lerp(m.y, l.y, mx); a *= 1 - MOTION.draw(T, Tr + 4.85, Tr + 5.2); sc = 1 - 0.5 * MOTION.draw(T, Tr + 4.8, Tr + 5.2); }
    else { x = m.x; y = m.y; a = MOTION.draw(T, C.Network + 1.5, C.Network + 2.1); sc = 0.9; }
  }
  if (a <= 0.001) return null;
  const ph = (T * 1.1) % 1;
  return <div style={{ position: 'absolute', left: x - 24, top: y - 24, width: 48, height: 48, opacity: a, transform: `scale(${sc})`, pointerEvents: 'none' }}>
    <div style={{ position: 'absolute', inset: 0, borderRadius: 24, border: `3px solid ${accent}`, transform: `scale(${1 + ph * 1.2})`, opacity: 0.7 * (1 - ph) }} />
    <div style={{ position: 'absolute', inset: 0, borderRadius: 24, background: LC.gold, border: '3px solid #ffffff', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(45,43,43,0.3)' }}><Icon n="train" size={24} color="#ffffff" w={2.2} /></div>
    {T >= C.Network && <div style={{ position: 'absolute', right: 56, top: 6, fontFamily: SANS, fontSize: 18, fontWeight: 600, color: DK.ink, background: DK.glass, border: `1px solid ${accent}`, borderRadius: 8, padding: '4px 10px', whiteSpace: 'nowrap', ...TNUM }}>22229 · Arrived</div>}
  </div>;
}

function OtherTrains({ T, C, O, accent }) {
  if (!O || T < C.Network + 1.2) return null;
  const a = MOTION.draw(T, C.Network + 1.6, C.Network + 2.4);
  return <div style={{ position: 'absolute', inset: 0, fontFamily: SANS, opacity: a, pointerEvents: 'none' }}>
    {O.others.map((o, i) => o.vis && <div key={i} style={{ position: 'absolute', left: o.x, top: o.y }}>
      <div style={{ position: 'absolute', left: -14, top: -14, width: 28, height: 28, borderRadius: 14, background: 'rgba(255,255,255,0.22)' }} />
      <div style={{ position: 'absolute', left: -7, top: -7, width: 14, height: 14, borderRadius: 7, background: '#ffffff', boxShadow: '0 0 12px 4px rgba(255,255,255,0.55)' }} />
      <div style={{ position: 'absolute', right: 14, top: -15, fontSize: 15, fontWeight: 600, color: DK.ink, background: 'rgba(15,17,21,0.72)', borderRadius: 6, padding: '3px 8px', ...TNUM }}>{o.num}</div>
    </div>)}
  </div>;
}

function Label3D({ p, a, title, sub, accent }) {
  if (!p || !p.vis || a <= 0.01) return null;
  return <div style={{ position: 'absolute', left: p.x, top: p.y, opacity: a, pointerEvents: 'none', fontFamily: SANS }}>
    <div style={{ position: 'absolute', left: -1, top: -34, width: 2, height: 34, background: 'rgba(255,255,255,0.8)' }} />
    <div style={{ position: 'absolute', left: -5, top: -5, width: 10, height: 10, borderRadius: 5, background: accent }} />
    <div style={{ position: 'absolute', bottom: 34, left: 0, transform: 'translateX(-50%)', whiteSpace: 'nowrap', background: DK.glass, border: `1px solid ${DK.line}`, borderRadius: 12, padding: '8px 14px', color: DK.ink }}>
      <div style={{ fontSize: 21, fontWeight: 600 }}>{title}</div>
      <div style={{ fontSize: 16, color: DK.mute, marginTop: 2, ...TNUM }}>{sub}</div>
    </div>
  </div>;
}

function LocalLabels({ T, C, O, accent }) {
  if (!O || O.mix < 0.5) return null;
  const L = {}; O.labels.forEach(l => { L[l.id] = l; });
  const dA = (p, near, far) => p ? clamp((far - p.dist) / (far - near), 0, 1) : 0;
  return <React.Fragment>
    <Label3D p={L.bhoke} a={win(T, C.Tunnel + 2.6, C.Tunnel + 3.2, C.Side + 1.6, C.Side + 2.2) * dA(L.bhoke, 400, 1500)} title="Bhoke · no halt" sub="22229 runs through" accent={accent} />
    <Label3D p={L.viaduct} a={win(T, C.Viaduct + 0.3, C.Viaduct + 0.8, C.Viaduct + 2.4, C.Viaduct + 3.0)} title={FD.bridgeName} sub="bridge · OpenStreetMap" accent={accent} />
    <Label3D p={L.ratna} a={win(T, C.Orbit + 0.8, C.Orbit + 1.4, C.Arrival + 0.6, C.Arrival + 1.2) * dA(L.ratna, 200, 1800)} title="Ratnagiri" sub={`Sch ${RN.arr} · Halt ${RN_HALT} min`} accent={accent} />
  </React.Fragment>;
}

// ── HUD ──
const glass = { background: DK.glass, border: `1px solid ${DK.line}`, color: DK.ink, fontFamily: SANS };
function TopBar({ T, C, a }) {
  return <div style={{ position: 'absolute', left: 18, right: 112, top: 76, height: 96, borderRadius: 26, ...glass, display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px', opacity: a, transform: `translateY(${-16 * (1 - a)}px)` }}>
    <Icon n="chevron" size={30} color={DK.ink} />
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 25, fontWeight: 600, whiteSpace: 'nowrap' }}>{FD.title.replace(/ Express$/, '')}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 17, color: DK.mute, marginTop: 3, whiteSpace: 'nowrap' }}>Where is my Train <span style={{ fontSize: 12, letterSpacing: '0.14em', fontWeight: 600, color: DK.amber, border: `1px solid ${DK.amber}`, borderRadius: 4, padding: '1px 6px' }}>CONCEPT</span></div>
    </div>
  </div>;
}
const MODES = ['Chase', "Driver's cab", 'Side', 'Orbit'];
const MODE_KEY = { chase: 0, cab: 1, side: 2, orbit: 3 };
function Controls({ T, C, O, a, accent }) {
  const mode = O ? MODE_KEY[O.mode] : 0;
  const sw = [C.Cab, C.Side, C.Orbit];
  let menuA = 0, active = mode, rip = null;
  sw.forEach((cue, k) => { const w = win(T, cue - 1.15, cue - 0.95, cue + 0.45, cue + 0.7); if (w > menuA) menuA = w; if (T > cue - 1.15 && T < cue + 0.7) { active = T < cue - 0.38 ? k : k + 1; rip = cue - 0.5; } });
  const layA = win(T, C.Side + 0.75, C.Side + 0.95, C.Side + 1.75, C.Side + 1.95);
  const btn = { width: 76, height: 76, borderRadius: 22, ...glass, display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: a }}>
    <div style={{ position: 'absolute', right: 18, top: 76, width: 76, display: 'flex', flexDirection: 'column', gap: 12, transform: `translateX(${30 * (1 - a)}px)` }}>
      <div style={{ ...btn, height: 136, flexDirection: 'column', gap: 4, padding: 6 }}>
        <div style={{ width: 62, height: 58, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 600, color: DK.mute }}>2D</div>
        <div style={{ width: 62, height: 58, borderRadius: 16, border: `1.5px solid ${accent}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 600, color: accent }}>3D</div>
      </div>
      <div style={{ ...btn, borderColor: menuA > 0.2 ? accent : DK.line }}><Icon n="camera" size={30} color={DK.ink} /></div>
      <div style={{ ...btn, borderColor: layA > 0.2 ? accent : DK.line }}><Icon n="layers" size={30} color={DK.ink} /></div>
    </div>
    {menuA > 0.01 && <div style={{ position: 'absolute', right: 108, top: 216, width: 250, borderRadius: 22, ...glass, padding: 8, opacity: menuA, transform: `translateX(${16 * (1 - menuA)}px)` }}>
      <div style={{ fontSize: 14, letterSpacing: '0.12em', color: DK.mute, fontWeight: 600, padding: '8px 12px 6px' }}>CAMERA</div>
      {MODES.map((m, k) => <div key={m} style={{ height: 54, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 14, fontSize: 21, fontWeight: 600, color: k === active ? accent : DK.ink, border: `1.5px solid ${k === active ? accent : 'transparent'}` }}>{m}</div>)}
    </div>}
    {rip !== null && <Ripple T={T} at={rip} x={SW - 108 - 125} y={216 + 8 + 30 + (Math.min(3, active)) * 54 + 27} dark />}
    {layA > 0.01 && <div style={{ position: 'absolute', right: 108, top: 312, width: 230, borderRadius: 22, ...glass, padding: 8, opacity: layA, transform: `translateX(${16 * (1 - layA)}px)` }}>
      <div style={{ fontSize: 14, letterSpacing: '0.12em', color: DK.mute, fontWeight: 600, padding: '8px 12px 6px' }}>MAP LAYER</div>
      {['Satellite', 'Terrain', 'Dark'].map((m, k) => <div key={m} style={{ height: 52, display: 'flex', alignItems: 'center', padding: '0 14px', borderRadius: 14, fontSize: 21, fontWeight: 600, color: k === 1 ? accent : DK.ink, border: `1.5px solid ${k === 1 ? accent : 'transparent'}` }}>{m}</div>)}
    </div>}
  </div>;
}
function Toasts({ T, C, O, accent }) {
  const items = [[C.Viaduct - 0.3, 'Chase view'], [C.Cab - 0.2, "Driver's cab"], [C.Side - 0.2, 'Side tracking'], [C.Orbit - 0.15, 'Free orbit']];
  let cur = null; items.forEach(([at, t]) => { const a = win(T, at, at + 0.25, at + 1.3, at + 1.6); if (a > 0.01) cur = { a, t }; });
  const xr = O ? O.tunnelOn : 0;
  return <React.Fragment>
    {cur && <div style={{ position: 'absolute', left: 0, right: 0, top: 196, display: 'flex', justifyContent: 'center', opacity: cur.a, transform: `translateY(${-10 * (1 - cur.a)}px)` }}>
      <div style={{ ...glass, borderRadius: 30, padding: '12px 24px', fontSize: 22, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap' }}><Icon n="camera" size={22} color={accent} />{cur.t}</div></div>}
    {xr > 0.01 && <div style={{ position: 'absolute', left: 0, right: 0, top: 196, display: 'flex', justifyContent: 'center', opacity: xr }}>
      <div style={{ ...glass, borderRadius: 30, padding: '12px 24px', fontSize: 21, fontWeight: 600, whiteSpace: 'nowrap', border: `1.5px solid ${accent}`, ...TNUM }}>{FD.tunnelName} · GPS → cell tower</div></div>}
  </React.Fragment>;
}

function fmtClock(sec) { const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
function BottomCard({ T, C, O, a, out, accent }) {
  const hud = O ? O.hud : { kmh: 116, src: 'GPS', covered: RN.km - 4.6, next: 4.6, stopT: 35.8 };
  const kmh = Math.max(0, Math.round(hud.kmh + (hud.kmh > 5 ? Math.sin(T * 1.7) * 0.6 : 0)));
  const arrived = T >= hud.stopT;
  const arrP = MOTION.pop(T, hud.stopT, hud.stopT + 0.45);
  const prog = clamp(hud.covered / TOTAL_KM, 0, 1);
  const eta = RN.arr; // the replay keeps to the timetable
  const upd = O && O.inTunnel ? Math.floor(T - C.Tunnel - 1.5) + 4 : Math.floor(T * 0.9) % 5;
  const stat = (l, v, extra) => <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 14, letterSpacing: '0.12em', color: DK.mute, fontWeight: 600 }}>{l}</div><div style={{ fontSize: 24, fontWeight: 600, marginTop: 6, display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap', ...TNUM }}>{extra}{v}</div></div>;
  const ticks = FD.rows.map(r => r.km);
  return <div style={{ position: 'absolute', left: 16, right: 16, bottom: 30, height: 440, borderRadius: 34, ...glass, padding: '26px 28px', boxSizing: 'border-box', opacity: a * (1 - out), transform: `translateY(${(1 - a) * 300 + out * 480}px) scaleY(${0.6 + 0.4 * a})`, transformOrigin: '50% 100%' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <span style={{ fontSize: 20, fontWeight: 600, color: accent, border: `1.5px solid ${accent}`, borderRadius: 8, padding: '4px 10px', ...TNUM }}>22229</span>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 25, fontWeight: 600, whiteSpace: 'nowrap' }}>{FD.title.replace(/^\d+ /, '')}</div>
        <div style={{ fontSize: 17, color: DK.mute, marginTop: 2 }}>Mumbai CSMT → Madgaon</div>
      </div>
      <div style={{ marginLeft: 'auto', position: 'relative', height: 40, minWidth: 170 }}>
        <span style={{ position: 'absolute', right: 0, top: 0, fontSize: 19, fontWeight: 600, color: accent, border: `1.5px solid ${accent}`, borderRadius: 20, padding: '6px 14px', whiteSpace: 'nowrap', opacity: 1 - clamp(arrP, 0, 1) }}>Replay · by timetable</span>
        <span style={{ position: 'absolute', right: 0, top: 0, fontSize: 19, fontWeight: 600, color: DK.green, border: `1.5px solid ${DK.green}`, borderRadius: 20, padding: '6px 14px', whiteSpace: 'nowrap', opacity: clamp(arrP, 0, 1), transform: `scale(${0.8 + 0.2 * arrP})` }}>Arrived · Ratnagiri</span>
      </div>
    </div>
    <div style={{ marginTop: 26, display: 'flex', alignItems: 'center', gap: 14, fontSize: 16, color: DK.mute, fontWeight: 600 }}>
      <span>CSMT</span>
      <div style={{ flex: 1, position: 'relative', height: 26 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 11, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.16)' }} />
        <div style={{ position: 'absolute', left: 0, width: `${prog * 100}%`, top: 11, height: 4, borderRadius: 2, background: accent }} />
        {ticks.map((k, i) => <div key={i} style={{ position: 'absolute', left: `${k / TOTAL_KM * 100}%`, top: 8, width: 2, height: 10, marginLeft: -1, background: k / TOTAL_KM <= prog ? accent : 'rgba(255,255,255,0.35)' }} />)}
        <div style={{ position: 'absolute', left: `${prog * 100}%`, top: 1, width: 24, height: 24, marginLeft: -12, borderRadius: 12, background: '#ffffff', border: `4px solid ${accent}`, boxSizing: 'border-box' }} />
      </div>
      <span>MAO</span>
    </div>
    <div style={{ marginTop: 22, display: 'flex', alignItems: 'flex-end' }}>
      <div style={{ width: 300 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}><span style={{ fontSize: 86, fontWeight: 500, lineHeight: 1, letterSpacing: '-0.02em', ...TNUM }}>{kmh}</span><span style={{ fontSize: 22, color: DK.mute, fontWeight: 600 }}>km/h</span></div>
        <div style={{ marginTop: 10, display: 'inline-flex', fontSize: 16, fontWeight: 600, color: DK.mute, border: `1px solid ${DK.line}`, borderRadius: 14, padding: '4px 10px' }}>Replay</div>
      </div>
      <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
        <div style={{ fontSize: 14, letterSpacing: '0.12em', color: DK.mute, fontWeight: 600 }}>{arrived ? 'AT STATION' : 'NEXT STATION'}</div>
        <div style={{ fontSize: 31, fontWeight: 600, marginTop: 4 }}>Ratnagiri</div>
        <div style={{ fontSize: 19, color: DK.ink, marginTop: 4, ...TNUM }}>{arrived ? `Arr ${RN.arr}` : `${hud.next.toFixed(1)} km · ETA ${eta}`}</div>
      </div>
    </div>
    <div style={{ height: 1, background: DK.line, margin: '24px 0 18px' }} />
    <div style={{ display: 'flex', gap: 14 }}>
      {stat('COVERED', `${hud.covered.toFixed(1)} km`)}
      {stat('REMAINING', `${(TOTAL_KM - hud.covered).toFixed(1)} km`)}
      {stat('RUNS', FD.runsOn.join(' · '))}
      {stat('SOURCE', hud.src === 'GPS' ? 'GPS' : 'Cell', <span style={{ width: 10, height: 10, borderRadius: 5, background: hud.src === 'GPS' ? DK.green : DK.amber, display: 'inline-block' }} />)}
    </div>
    <div style={{ marginTop: 16, display: 'flex', fontSize: 16, color: DK.mute, ...TNUM }}>
      <span>Updated {Math.max(0, upd)} s ago</span><span style={{ marginLeft: 'auto' }}>{FD.coachesLabel}</span>
    </div>
  </div>;
}

function Piece({ tw }) {
  const { T, CUES, playing } = useComposition();
  const C = React.useMemo(() => ({ List: CUES.List, Transform: CUES.Transform, Viaduct: CUES.Viaduct, Tunnel: CUES.Tunnel, Cab: CUES.Cab, Side: CUES.Side, Orbit: CUES.Orbit, Arrival: CUES.Arrival, Network: CUES.Network }), [CUES]);
  const world = useWorld(C);
  const Tr = C.Transform;
  const active = T >= Tr - 0.3;
  let O = null;
  if (world) { try { O = world.update(T, { rain: tw.rain, blur: tw.motionBlur }); } catch (e) { console.error(e); } }
  const accent = tw.hudAccent || '#e1ad66';
  const dk = MOTION.draw(T, Tr + 1.0, Tr + 1.8);
  const hudA = MOTION.enter(T, Tr + 1.1, Tr + 2.1);
  const ctlA = MOTION.enter(T, Tr + 1.6, Tr + 2.5);
  const cardA = MOTION.enter(T, Tr + 1.2, Tr + 2.4);
  const cardOut = MOTION.draw(T, C.Network + 0.8, C.Network + 1.6);
  const legendA = MOTION.enter(T, C.Network + 1.6, C.Network + 2.3);
  const endS = MOTION.draw(T, C.Network + 1.9, C.Network + 2.7);
  const tagA = MOTION.enter(T, C.Network + 2.4, C.Network + 3.1);
  const phoneIn = MOTION.enter(T, 0, 0.6);
  const clockSec = toMin(RN.arr) * 60 - (O ? O.hud.stopT : 35.8) + T; // arrival at Ratnagiri reads 10:40
  const cabW = O ? O.cabW : 0;
  return <div data-screen-label={`t=${Math.floor(T)}s`} style={{ position: 'absolute', inset: 0, background: 'var(--color-bg, #f3f2f2)', overflow: 'hidden' }}>
    <div style={{ position: 'absolute', left: 130, top: 72, width: 820, height: 1776, borderRadius: 82, background: '#141518', boxShadow: '0 12px 32px rgba(45,43,43,0.22), inset 0 0 0 2px #2e2f33', transformOrigin: '50% 0', transform: `translateY(${(1 - phoneIn) * 40 - 30 * endS}px) scale(${1 - 0.19 * endS})`, opacity: phoneIn }}>
      <div style={{ position: 'absolute', right: -6, top: 330, width: 6, height: 122, borderRadius: 3, background: '#1e1f22' }} />
      <div style={{ position: 'absolute', right: -6, top: 500, width: 6, height: 200, borderRadius: 3, background: '#1e1f22' }} />
      <div style={{ position: 'absolute', left: 14, top: 14, width: SW, height: SH, borderRadius: 68, overflow: 'hidden', background: PAPER }}>
        <ThreeLayer world={world} active={active} capture={!playing} />
        {T < Tr + 2.2 && <ListView T={T} C={C} O={O} />}
        <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 360, background: 'linear-gradient(rgba(10,12,15,0.55), rgba(10,12,15,0))', opacity: dk, pointerEvents: 'none' }} />
        {cabW > 0.01 && <div style={{ position: 'absolute', inset: 0, opacity: cabW, pointerEvents: 'none' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 300, background: 'linear-gradient(#0b0c0e 0%, rgba(11,12,14,0.85) 40%, rgba(11,12,14,0))' }} />
          <div style={{ position: 'absolute', inset: 0, borderRadius: 68, boxShadow: 'inset 0 0 0 22px rgba(11,12,14,0.92), inset 0 0 140px 40px rgba(0,0,0,0.55)' }} />
        </div>}
        <Pins T={T} C={C} O={O} />
        <LocalLabels T={T} C={C} O={O} accent={accent} />
        <OtherTrains T={T} C={C} O={O} accent={accent} />
        <TrainIcon T={T} C={C} O={O} accent={accent} />
        {hudA > 0.001 && <TopBar T={T} C={C} a={hudA} />}
        {ctlA > 0.001 && <Controls T={T} C={C} O={O} a={ctlA} accent={accent} />}
        <Toasts T={T} C={C} O={O} accent={accent} />
        {cardA > 0.001 && cardOut < 1 && <BottomCard T={T} C={C} O={O} a={cardA} out={cardOut} accent={accent} />}
        {legendA > 0.001 && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 56, display: 'flex', justifyContent: 'center', opacity: legendA, transform: `translateY(${20 * (1 - legendA)}px)` }}>
          <div style={{ ...glass, borderRadius: 30, padding: '14px 26px', fontSize: 21, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 12, whiteSpace: 'nowrap' }}><span style={{ width: 12, height: 12, borderRadius: 6, background: DK.green }} />Konkan corridor · {FD.networkCount} trains by timetable</div></div>}
        <StatusBar T={T} dk={dk} clock={fmtClock(clockSec).replace(/^0/, '')} />
        <div style={{ position: 'absolute', left: '50%', bottom: 12, width: 220, height: 6, marginLeft: -110, borderRadius: 3, background: dk > 0.5 ? 'rgba(255,255,255,0.7)' : 'rgba(32,31,29,0.45)' }} />
      </div>
    </div>
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1492, textAlign: 'center', opacity: tagA, transform: `translateY(${24 * (1 - tagA)}px)` }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18, fontFamily: 'var(--font-body, "Lora", serif)', fontSize: 25, color: 'var(--color-neutral-700, #605d5d)', fontStyle: 'italic' }}>
        <span style={{ width: 60, height: 1, background: 'var(--color-accent, #b68235)' }} />Where is my Train · a 3D tracking concept<span style={{ width: 60, height: 1, background: 'var(--color-accent, #b68235)' }} />
      </div>
      <div style={{ fontFamily: 'var(--font-heading, "Cormorant Garamond", serif)', fontWeight: 400, fontSize: 132, lineHeight: 1.05, color: 'var(--color-text, #201f1d)', marginTop: 22, letterSpacing: '-0.01em' }}>Your train. <span style={{ fontStyle: 'italic', color: 'var(--color-accent-700, #7d5411)' }}>In 3D.</span></div>
    </div>
  </div>;
}

function KonkanApp() {
  const [t, setTweak] = window.useTweaks(window.TWEAK_DEFAULTS || { motionEditor: true, rain: true, motionBlur: true, hudAccent: '#e1ad66' });
  const { TweaksPanel, TweakSection, TweakToggle, TweakColor } = window;
  return <React.Fragment>
    <CompositionStage width={1080} height={1920} scenes={window.OM_SCENES} playback={window.OM_PLAYBACK} autoplay={window.FILM_AUTOPLAY} bg="#f3f2f2">
      <Piece tw={t} />
    </CompositionStage>
    <TweaksPanel>
      <TweakSection label="Playback" />
      <TweakToggle label="Motion editor" value={t.motionEditor} onChange={v => setTweak('motionEditor', v)} />
      <TweakSection label="Scene" />
      <TweakToggle label="Monsoon rain pass" value={t.rain} onChange={v => setTweak('rain', v)} />
      <TweakToggle label="Ground motion blur" value={t.motionBlur} onChange={v => setTweak('motionBlur', v)} />
      <TweakColor label="HUD accent" value={t.hudAccent} options={['#e1ad66', '#7cc7d9', '#f4f2ee']} onChange={v => setTweak('hudAccent', v)} />
    </TweaksPanel>
  </React.Fragment>;
}
window.KonkanApp = KonkanApp;
})();
