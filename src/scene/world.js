// The 3D view: the terrain corridor, track, tunnel bores, bridges, station names and the train, drawn
// from the pack in the app's colours. Renders on demand; the caller asks needsFrame() whether another
// frame is wanted.
import * as THREE from './three.js'
import { makeProjector } from './frame.js'
import { APP, SCENE } from './palette.js'
import { TIERS, pixelRatio } from './quality.js'
import { buildStations, stationPins } from './stations.js'
import { buildStructures } from './structures.js'
import { buildTerrainChunk, buildWaterChunk } from './terrain.js'
import { buildTrackChunk, createSleepers } from './track.js'
import { createTrain } from './train.js'

export { makeProjector }

const CHUNK_ROWS = 40 // 2 km
const REBASE_M = 5000
const HAZE = new THREE.Color(SCENE.haze)
const TUNNEL_DARK = new THREE.Color('#0b0d10')
const SUN = new THREE.Vector3(0.718, 0.669, 0.192).normalize()
export const CAMERA_MODES = ['chase', 'cab', 'side', 'orbit']
const ORBIT_RATE = 0.00008 // radians per millisecond

// The orbit camera turns slowly around the train, unless the visitor asks for reduced motion.
export const orbitRate = (reducedMotion) => (reducedMotion ? 0 : ORBIT_RATE)

const _v = new THREE.Vector3()
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function skyMaterial(uniforms) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 uTop,uHor,uSun; uniform float uDark; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float h = clamp(d.y,0.,1.); vec3 c = mix(uHor, uTop, pow(h,.5));
        float sd = max(dot(d,uSun),0.); c += vec3(1.,.96,.9)*(pow(sd,18.)*.25 + pow(sd,3.)*.04);
        if (d.y < 0.) c = uHor; c = mix(c, c*vec3(.66,.69,.72), uDark); gl_FragColor = vec4(c,1.);
        #include <encodings_fragment>
      }`,
  })
}

export function createWorld(canvas, pack, { train: trainData = null, quality = 'medium', dpr = globalThis.devicePixelRatio || 1, reducedMotion = false } = {}) {
  const tier = TIERS[quality]
  const projector = makeProjector(pack)
  const step = projector.step
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier.antialias, logarithmicDepthBuffer: tier.logDepth, powerPreference: 'high-performance' })
  renderer.setPixelRatio(pixelRatio(quality, dpr))
  renderer.outputEncoding = THREE.sRGBEncoding

  const scene = new THREE.Scene()
  scene.background = HAZE.clone()
  scene.fog = new THREE.FogExp2(HAZE.clone(), tier.fog)
  const camera = new THREE.PerspectiveCamera(48, 1, 1, tier.far)
  const root = new THREE.Group()
  scene.add(root)
  const origin = { x: 0, z: 0 }

  const skyU = { uTop: { value: new THREE.Color(SCENE.sky) }, uHor: { value: new THREE.Color(SCENE.horizon) }, uSun: { value: SUN.clone() }, uDark: { value: 0 } }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), skyMaterial(skyU))
  sky.renderOrder = -10
  sky.frustumCulled = false
  scene.add(sky)
  scene.add(new THREE.HemisphereLight('#eef4fa', '#b9b39e', 0.5))
  const sun = new THREE.DirectionalLight('#fff6e8', 1.3)
  sun.position.copy(SUN)
  scene.add(sun)

  const shared = (geometry) => { geometry.userData.shared = true; return geometry }
  const pierGeometry = shared(new THREE.CylinderGeometry(0.72, 1.0, 1, 4, 1))
  pierGeometry.rotateY(Math.PI / 4)
  pierGeometry.translate(0, 0.5, 0)
  const two = THREE.DoubleSide
  const materials = {
    terrain: new THREE.MeshLambertMaterial({ vertexColors: true }),
    water: new THREE.MeshLambertMaterial({ color: SCENE.water }),
    ballast: new THREE.MeshLambertMaterial({ color: SCENE.ballast, side: two }),
    rail: new THREE.MeshStandardMaterial({ color: SCENE.rail, roughness: 0.35, metalness: 0.85, side: two }),
    sleeper: new THREE.MeshLambertMaterial({ color: SCENE.sleeper }),
    concrete: new THREE.MeshLambertMaterial({ color: SCENE.concrete, side: two }),
    bore: new THREE.MeshBasicMaterial({ color: APP.primary, transparent: true, opacity: 0.22, side: two, depthTest: false, depthWrite: false, fog: false }),
    pierGeometry,
  }
  const sharedMaterials = new Set(Object.values(materials))

  // The train to draw (from trains.json, else the pack's own hero train), and the station names: the
  // pack's stations plus the train's own stops, with the train's halts marked.
  const trainSpec = trainData ?? { ...pack.header.train, model: 'trainset', stops: pack.header.stations }
  const stations = new Map(pack.header.stations.map((s) => [s.code, s]))
  for (const s of trainSpec.stops ?? []) if (!stations.has(s.code)) stations.set(s.code, s)
  const allStations = [...stations.values()]
  const haltCodes = (trainSpec.stops ?? []).filter((s) => s.halt).map((s) => s.code)

  // ---- chunks around the camera target, built a few per frame, nearest first
  const chunks = new Map()
  const totalChunks = Math.ceil((projector.rows - 1) / CHUNK_ROWS)
  let wanted = []
  let xray = false
  function buildChunk(i) {
    const r0 = i * CHUNK_ROWS
    const r1 = Math.min(r0 + CHUNK_ROWS, projector.rows - 1)
    const tg = buildTerrainChunk(pack, r0, r1, { stride: tier.outerStride, projector })
    const o = tg.userData.origin
    const group = new THREE.Group()
    group.position.set(o.x, 0, o.z)
    group.add(new THREE.Mesh(tg, materials.terrain))
    const wg = buildWaterChunk(pack, r0, r1, { projector, origin: o })
    if (wg) group.add(new THREE.Mesh(wg, materials.water))
    group.add(buildTrackChunk(projector, r0 * step, r1 * step, o, materials))
    const { group: sg, bores } = buildStructures(projector, pack.header, r0 * step, r1 * step, o, materials)
    for (const b of bores) b.visible = xray
    group.add(sg, buildStations(projector, stationPins(allStations, haltCodes, r0 * step, r1 * step), o))
    root.add(group)
    return { group, bores }
  }
  function disposeChunk(chunk) {
    chunk.group.traverse((obj) => {
      if (obj.geometry && !obj.geometry.userData.shared) obj.geometry.dispose()
      if (obj.material && !sharedMaterials.has(obj.material)) {
        obj.material.map?.dispose()
        obj.material.dispose()
      }
    })
    root.remove(chunk.group)
  }
  function want(chainageM, reach = tier.drawM) {
    const span = CHUNK_ROWS * step
    const centre = Math.floor(chainageM / span)
    const lo = Math.max(0, Math.floor((chainageM - reach) / span))
    const hi = Math.min(totalChunks - 1, Math.floor((chainageM + reach) / span))
    for (const [i, chunk] of chunks) {
      if (i < lo - 1 || i > hi + 1) { disposeChunk(chunk); chunks.delete(i) }
    }
    wanted = []
    for (let i = lo; i <= hi; i++) if (!chunks.has(i)) wanted.push(i)
    wanted.sort((a, b) => Math.abs(a - centre) - Math.abs(b - centre))
  }
  function buildSome() {
    for (let k = 0; k < tier.builds && wanted.length; k++) {
      const i = wanted.shift()
      if (!chunks.has(i)) chunks.set(i, buildChunk(i))
    }
  }

  // ---- the train and the sleepers near it
  const train = createTrain(trainSpec)
  root.add(train.group)
  const sleepers = createSleepers(materials)
  const sleeperRoot = new THREE.Group()
  sleeperRoot.add(sleepers.mesh)
  root.add(sleeperRoot)

  // ---- cameras
  let state = { chainageM: 0, speedKmh: 0 }
  let mode = 'chase'
  let from = null
  let transitionStart = 0
  let transitionMs = 0
  const pose = { p: new THREE.Vector3(), t: new THREE.Vector3() }
  const lift = (p, up, side = 0) => new THREE.Vector3(p.x + -p.dirZ * side, p.y + up, p.z + p.dirX * side)
  // keep a camera at least `clear` metres above the ground under it (it follows the track, so after a
  // tunnel or in a cutting it would otherwise sit inside the hillside)
  const above = (v, chainageM, lateralM, clear = 12) => {
    v.y = Math.max(v.y, projector.groundAt(chainageM, lateralM) + clear)
    return v
  }
  const inTunnel = (chainageM) => pack.header.tunnels.some((t) => chainageM >= t.fromM && chainageM <= t.toM)
  function poseFor(m, now) {
    const c = state.chainageM
    const half = train.length / 2
    if (m === 'overhead') {
      // high above the train, where the list-to-3D bend starts its dive
      const mid = projector.at(c)
      return { p: new THREE.Vector3(mid.x - mid.dirX * 350, mid.y + 1500, mid.z - mid.dirZ * 350), t: lift(mid, 0), far: tier.far * 1.5 }
    }
    if (m === 'cab') {
      const front = projector.at(c + half - 1.5)
      return { p: lift(front, 3.4), t: lift(projector.at(c + half + 260), 1.5), far: tier.far }
    }
    if (m === 'side') {
      const mid = projector.at(c)
      return { p: above(lift(mid, 14, 78), c, 78), t: lift(mid, 3), far: tier.far }
    }
    if (m === 'orbit') {
      const mid = projector.at(c)
      const a = now * orbitRate(reducedMotion)
      const s = Math.sin(a) * 150
      const k = Math.cos(a) * 150
      // the orbit offset expressed along and across the track, to look up the ground beneath it
      const along = s * mid.dirX + k * mid.dirZ
      const across = s * -mid.dirZ + k * mid.dirX
      return { p: above(new THREE.Vector3(mid.x + s, mid.y + 58, mid.z + k), c + along, across, 25), t: lift(mid, 3), far: tier.far }
    }
    const backM = c - half - 70
    return { p: above(lift(projector.at(backM), 34, 10), backM, 10, 15), t: lift(projector.at(c + half * 0.15), 2), far: tier.far }
  }
  function setCamera(next, { durationMs = 900 } = {}) {
    from = { p: pose.p.clone(), t: pose.t.clone() }
    mode = next
    transitionStart = performance.now()
    transitionMs = reducedMotion ? 0 : durationMs
  }

  function setTrain(next) {
    state = next
    train.place(projector, next.chainageM)
    const mid = projector.at(next.chainageM)
    sleeperRoot.position.set(mid.x, 0, mid.z)
    sleepers.lay(projector, next.chainageM, { x: mid.x, z: mid.z })
    want(next.chainageM)
  }

  // X-ray: the train and the tunnel bore are drawn through the (opaque) hillside.
  function setXray(on) {
    xray = on
    train.setGhost(on)
    for (const c of chunks.values()) for (const b of c.bores) b.visible = on
  }

  function rebase(target) {
    if (Math.hypot(target.x - origin.x, target.z - origin.z) > REBASE_M) {
      origin.x = target.x
      origin.z = target.z
      root.position.set(-origin.x, 0, -origin.z)
    }
  }

  function render(now = performance.now()) {
    buildSome()
    const goal = poseFor(mode, now)
    const k = transitionMs > 0 ? Math.min((now - transitionStart) / transitionMs, 1) : 1
    if (from && k < 1) {
      const e = ease(k)
      pose.p.lerpVectors(from.p, goal.p, e)
      pose.t.lerpVectors(from.t, goal.t, e)
    } else {
      pose.p.copy(goal.p)
      pose.t.copy(goal.t)
      from = null
    }
    rebase(pose.t)
    camera.position.set(pose.p.x - origin.x, pose.p.y, pose.p.z - origin.z)
    camera.lookAt(pose.t.x - origin.x, pose.t.y, pose.t.z - origin.z)
    camera.far = Math.max(goal.far, tier.far)
    camera.near = 1
    camera.updateProjectionMatrix()
    frameTrain()
    const dark = mode === 'cab' && !from && inTunnel(state.chainageM + train.length / 2)
    scene.fog.color.copy(dark ? TUNNEL_DARK : HAZE)
    scene.background.copy(scene.fog.color)
    scene.fog.density = dark ? 0.012 : tier.fog
    sky.visible = !dark
    for (const c of chunks.values()) {
      c.group.traverse((obj) => {
        if (obj.userData.label) obj.visible = obj.getWorldPosition(_v).distanceTo(camera.position) < obj.userData.rangeM
      })
    }
    sky.position.copy(camera.position)
    sky.scale.setScalar(camera.far * 0.9)
    renderer.render(scene, camera)
  }

  const needsFrame = () => wanted.length > 0 || from !== null || (mode === 'orbit' && !reducedMotion)

  // Shift the picture so the camera's target sits dx px right of and dy px above the centre (to keep
  // the train clear of the cards over the view).
  const view = { w: 1, h: 1, dx: 0, dy: 0 }
  const BASE_FOV = camera.fov
  function applyView() {
    const { w, h, dx, dy } = view
    const fw = w + 2 * Math.abs(dx)
    const fh = h + 2 * Math.abs(dy)
    camera.aspect = fw / Math.max(fh, 1)
    // widen the full frame so the visible window keeps the base field of view: a pure shift, no zoom
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(BASE_FOV / 2)) * (fh / h)))
    if (dx || dy) camera.setViewOffset(fw, fh, Math.abs(dx) - dx, Math.abs(dy) + dy, w, h)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
  }
  function resize(w, h) {
    if (w === view.w && h === view.h) return
    renderer.setSize(w, h, false)
    view.w = w
    view.h = Math.max(h, 1)
    applyView()
  }
  function setViewShift(dx, dy) {
    view.dx = Math.round(dx)
    view.dy = Math.round(dy)
    applyView()
  }
  // The part of the screen not covered by the cards (px). Each frame the picture is shifted so the
  // train's front, middle and rear sit centred in it, whatever the camera.
  let free = null
  function setFreeArea(rect) {
    free = rect
  }
  function frameTrain() {
    if (!free) return
    const clampTo = (v, m) => Math.max(-m, Math.min(m, v))
    if (mode === 'cab' || mode === 'overhead') {
      // the camera's own target goes to the middle of the free area
      view.dx = Math.round(clampTo((free.left + free.right) / 2 - view.w / 2, view.w / 3))
      view.dy = Math.round(clampTo(view.h / 2 - (free.top + free.bottom) / 2, view.h / 3))
      return applyView()
    }
    camera.clearViewOffset()
    camera.fov = BASE_FOV
    camera.aspect = view.w / view.h
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    const half = train.length / 2
    for (const d of [-half, 0, half]) {
      const p = projector.at(state.chainageM + d)
      _v.set(p.x - origin.x, p.y + 2, p.z - origin.z)
      _v.applyMatrix4(camera.matrixWorldInverse)
      if (_v.z > -1) continue // behind the camera
      _v.applyMatrix4(camera.projectionMatrix)
      const sx = ((_v.x + 1) / 2) * view.w
      const sy = ((1 - _v.y) / 2) * view.h
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy)
    }
    if (x0 === Infinity) return applyView()
    view.dx = Math.round(clampTo((free.left + free.right) / 2 - (x0 + x1) / 2, view.w / 3))
    view.dy = Math.round(clampTo((y0 + y1) / 2 - (free.top + free.bottom) / 2, view.h / 3))
    applyView()
  }

  function toScreen(chainageM, upM = 0) {
    const p = projector.at(chainageM)
    const v = new THREE.Vector3(p.x - origin.x, p.y + upM, p.z - origin.z).project(camera)
    return { x: (v.x + 1) / 2, y: (1 - v.y) / 2, visible: v.z > -1 && v.z < 1 }
  }

  function dispose() {
    for (const c of chunks.values()) disposeChunk(c)
    chunks.clear()
    scene.traverse((obj) => { obj.geometry?.dispose(); obj.material?.map?.dispose(); obj.material?.dispose?.() })
    renderer.dispose()
  }

  want(0)
  return {
    setTrain, setCamera, setXray, setViewShift, setFreeArea, render, resize, dispose, needsFrame, toScreen,
    project: (chainageM) => projector.at(chainageM),
    get cameraMode() { return mode },
    get quality() { return quality },
    illustrative: train.illustrative,
    note: train.note,
    trainLength: train.length,
    renderer,
    scene,
  }
}
