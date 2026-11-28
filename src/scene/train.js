// The train, built from the app's own data: the rake type picks the model family (a trainset, or a
// locomotive-hauled LHB or ICF rake), and the coach list gives one car per code, in the app's order
// from the front. Liveries are illustrative: the app's data does not carry them.
import { isLocomotive } from '../data/trains.js'
import * as THREE from './three.js'

const col = (h) => new THREE.Color(h)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)

// ---------------------------------------------------------------- cars from the coach list

const GROUPS = {
  L: 'loco',
  A: 'ac', B: 'ac', H: 'ac', HA: 'ac', M: 'ac', BE: 'ac', HCP: 'ac', C: 'ac', E: 'ac', EC: 'ac', CC: 'ac',
  S: 'sleeper',
  D: 'seat', DL: 'seat',
  GS: 'general', GEN: 'general', GN: 'general', UR: 'general',
  SLR: 'service', SLRD: 'service', SLRDP: 'service', EOG: 'service', LPR: 'service', PC: 'service',
}
const KINDS = {
  C: 'CHAIR CAR', CC: 'CHAIR CAR', E: 'EXECUTIVE CHAIR CAR', EC: 'EXECUTIVE CHAIR CAR',
  A: 'AC 2 TIER', B: 'AC 3 TIER', M: 'AC 3 ECONOMY', BE: 'AC 3 ECONOMY', H: 'FIRST AC', HCP: 'FIRST AC',
  HA: 'FIRST AC AND AC 2 TIER', S: 'SLEEPER', D: 'SECOND SITTING', DL: 'SECOND SITTING',
  GS: 'GENERAL', GEN: 'GENERAL', GN: 'GENERAL', UR: 'GENERAL',
  SLR: 'LUGGAGE AND BRAKE VAN', SLRD: 'LUGGAGE AND BRAKE VAN', SLRDP: 'LUGGAGE AND BRAKE VAN',
  EOG: 'POWER CAR', LPR: 'PARCEL VAN', PC: 'PANTRY CAR',
}
export const LENGTHS = { trainsetEnd: 23, trainsetMid: 22, lhb: 24, icf: 22, loco: 20 }
const TRAINSET = { body: '#f4f4f1', band: '#1f4f9e' }
const LOCO = { body: '#b3261e', band: '#f2e6c9' }
// Drawn when the app lists no coaches for a train: a plain ICF rake, flagged illustrative.
const FALLBACK = ['L', 'SLR', 'GS', 'GS', 'S1', 'S2', 'S3', 'S4', 'B1', 'B2', 'SLR']

const letters = (code) => (String(code).match(/^[A-Za-z]+/)?.[0] ?? '').toUpperCase()

function coachCar(code, model, inferred) {
  const group = GROUPS[letters(code)] ?? 'general'
  if (group === 'loco') return { code, group, lengthM: LENGTHS.loco, ...LOCO, inferred }
  const lengthM = LENGTHS[model]
  if (model === 'lhb') {
    const band = group === 'ac' ? '#b3261e' : group === 'service' ? '#5f6368' : '#1360a5'
    return { code, group, lengthM, body: '#e7e6e2', band, inferred }
  }
  if (group === 'service') return { code, group, lengthM, body: '#5a3b2e', band: '#d9cbb3', inferred }
  return { code, group, lengthM, body: '#1d4e89', band: '#e3d9c6', inferred }
}

// What the 3D train shows that the app's data does not say, in the words the card uses.
const NOTES = {
  empty: 'Train shape illustrative: the app lists no coaches for this train',
  rake: 'Train shape illustrative: the app gives no rake type',
  loco: "Locomotive drawn in front: the app's list has none",
  unknown: 'Some coaches drawn as general ones: their codes are unknown',
}

export function carsFor(train) {
  const model = train.model === 'trainset' || train.model === 'lhb' ? train.model : 'icf'
  const listed = train.coaches?.length ? [...train.coaches] : null
  const list = listed ?? [...FALLBACK]
  const flag = (note) => ({ illustrative: Boolean(note), note })
  if (model === 'trainset') {
    const n = list.length
    const cars = list.map((code, i) => ({
      code, group: 'trainset', lengthM: i === 0 || i === n - 1 ? LENGTHS.trainsetEnd : LENGTHS.trainsetMid, ...TRAINSET, inferred: false,
    }))
    return { cars, ...flag(!listed ? NOTES.empty : train.modelInferred ? NOTES.rake : null) }
  }
  const cars = list.map((code) => coachCar(code, model, false))
  const addLoco = !list.some(isLocomotive)
  if (addLoco) cars.unshift(coachCar('L', model, true)) // a hauled rake has an engine
  const unknown = list.some((c) => !GROUPS[letters(c)])
  const note = !listed ? NOTES.empty : train.modelInferred ? NOTES.rake : addLoco ? NOTES.loco : unknown ? NOTES.unknown : null
  return { cars, ...flag(note) }
}

// ---------------------------------------------------------------- meshes

// Half cross-section [x, y, part], mirrored to a full body profile. Parts: k skirt, b band, w body,
// g window glass.
const PROF = (() => {
  const H = [[0, 1.05, 'k'], [1.5, 1.05, 'k'], [1.6, 1.15, 'k'], [1.62, 1.28, 'k'], [1.62, 1.28, 'b'], [1.62, 1.62, 'b'],
    [1.62, 1.62, 'w'], [1.62, 2.12, 'w'], [1.62, 2.12, 'g'], [1.6, 2.95, 'g'], [1.6, 2.95, 'w'], [1.55, 3.3, 'w'],
    [1.42, 3.62, 'w'], [1.12, 3.86, 'w'], [0.6, 3.99, 'w'], [0, 4.03, 'w']]
  return H.concat(H.slice().reverse().map((p) => [-p[0], p[1], p[2]]))
})()
const SKIRT = col('#3a3d42')
const GLASS = col('#151c25')
const SCREEN = col('#0d1218')
const NOSE_LEN = 7.6
const noseF = (u) => ({ w: 0.42 + 0.58 * Math.sqrt(u), hf: 0.24 + 0.76 * (1 - (1 - u) * (1 - u)) })
export const GAP_M = 0.6
const FONT = 'Roboto, system-ui, sans-serif'

function carGeo(len, nose, body, band) {
  const part = { k: SKIRT, b: col(band), w: col(body), g: GLASS }
  const ds = nose ? [0, 0.12, 0.35, 0.7, 1.15, 1.7, 2.4, 3.2, 4.1, 5.1, 6.2, NOSE_LEN, len] : [0, len]
  const np = PROF.length
  const pos = []
  const cols = []
  const idx = []
  ds.forEach((d) => {
    const u = nose ? clamp(d / NOSE_LEN, 0, 1) : 1
    let { w, hf } = nose ? noseF(u) : { w: 1, hf: 1 }
    if (nose && d === 0) { w = 0.16; hf = 0.12 }
    PROF.forEach(([x, y, c]) => {
      const yy = 1.05 + (y - 1.05) * hf
      pos.push(x * w, yy, len / 2 - d)
      let cc = part[c]
      if (nose && u > 0.12 && u < 0.62 && y > 2.5 && Math.abs(x) < 1.45) cc = SCREEN
      if (nose && u <= 0.12 && c === 'w') cc = part.w
      cols.push(cc.r, cc.g, cc.b)
    })
  })
  for (let r = 0; r < ds.length - 1; r++) {
    for (let j = 0; j < np - 1; j++) {
      const a = r * np + j
      idx.push(a, a + np, a + 1, a + 1, a + np, a + np + 1)
    }
  }
  const cap = (r, z, flip) => {
    const ci = pos.length / 3
    pos.push(0, nose && r === 0 ? 1.2 : 2.5, z)
    cols.push(part.w.r, part.w.g, part.w.b)
    for (let j = 0; j < np - 1; j++) {
      const a = r * np + j
      if (flip) idx.push(ci, a + 1, a)
      else idx.push(ci, a, a + 1)
    }
  }
  cap(0, len / 2 + (nose ? 0.05 : 0), false)
  cap(ds.length - 1, -len / 2, true)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.encoding = THREE.sRGBEncoding
  t.anisotropy = 4
  return t
}

const isDark = (hex) => {
  const c = col(hex)
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b < 0.25
}

export function createTrain(train) {
  const { cars: specs, illustrative, note } = carsFor(train)
  const n = specs.length
  const trainset = specs[0]?.group === 'trainset'
  const offsets = []
  let run = 0
  specs.forEach((s) => { offsets.push(run + s.lengthM / 2); run += s.lengthM + GAP_M })
  const totalLength = run - GAP_M
  const stops = train.stops ?? []
  const lastHalt = stops.filter((s) => s.halt).at(-1) ?? stops.at(-1)
  const destination = `${train.no ?? ''}  ${(lastHalt?.name ?? '').split(' ')[0].toUpperCase()}`

  // non-metallic: with no environment map to reflect, metalness only darkens the body
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 })
  const winTex = canvasTexture(1024, 64, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 64)
    gr.addColorStop(0, '#5f7383'); gr.addColorStop(0.45, '#26323d'); gr.addColorStop(1, '#141b22')
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 64)
    for (let x = 30; x < 1000; x += 64) {
      g.fillStyle = 'rgba(255,214,160,.28)'; g.fillRect(x + 6, 12, 46, 40)
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x + 54, 0, 8, 64)
    }
  })
  const winMat = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.15, metalness: 0.2, emissive: col('#ffd59a'), emissiveIntensity: 0.06 })
  const destMat = new THREE.MeshBasicMaterial({
    map: canvasTexture(512, 64, (g) => {
      g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, 512, 64)
      g.fillStyle = '#ffb02e'; g.font = `700 40px ${FONT}`; g.textAlign = 'center'; g.fillText(destination, 256, 46)
    }),
  })
  const darkMat = new THREE.MeshLambertMaterial({ color: '#2a2c30' })
  const roofMat = new THREE.MeshLambertMaterial({ color: '#c9ccce' })
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#6a6d71', roughness: 0.35, metalness: 0.85 })
  const wheelG = new THREE.CylinderGeometry(0.46, 0.46, 0.14, 14)
  wheelG.rotateZ(Math.PI / 2)
  const lampGeo = new THREE.SphereGeometry(0.12, 10, 8)
  const headMat = new THREE.MeshBasicMaterial({ color: '#fffaf0' })
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ff2a1a' })

  // x-ray ghost: the body drawn through terrain, with edges in the app's blue
  const ghostMat = new THREE.MeshBasicMaterial({ color: '#f4f6f8', transparent: true, opacity: 0.5, depthTest: false, depthWrite: false, fog: false })
  const edgeMat = new THREE.LineBasicMaterial({ color: '#1360a5', transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, fog: false })
  const ghosts = []
  const geos = new Map()
  const geoFor = (len, nose, body, band) => {
    const key = `${len}|${nose}|${body}|${band}`
    if (!geos.has(key)) {
      const g = carGeo(len, nose, body, band)
      geos.set(key, { g, edges: new THREE.EdgesGeometry(g, 30) })
    }
    return geos.get(key)
  }

  const group = new THREE.Group()
  const cars = specs.map((spec, i) => {
    const len = spec.lengthM
    const loco = spec.group === 'loco'
    const nose = trainset && (i === 0 || i === n - 1)
    const { g: geo, edges: edgeGeo } = geoFor(len, nose, spec.body, spec.band)
    const car = new THREE.Group()
    const body = new THREE.Group()
    car.add(body)
    body.add(new THREE.Mesh(geo, bodyMat))
    const ghost = new THREE.Mesh(geo, ghostMat)
    const edges = new THREE.LineSegments(edgeGeo, edgeMat)
    for (const g of [ghost, edges]) { g.renderOrder = 20; g.visible = false; body.add(g); ghosts.push(g) }

    const wl = nose ? len - NOSE_LEN - 1.6 : len - 2.6
    const wz = nose ? -NOSE_LEN / 2 + 0.2 : 0
    const kind = KINDS[letters(spec.code)] ?? ''
    const ink = isDark(spec.body) ? '#f4f4f1' : spec.band
    const plate = canvasTexture(1024, 64, (g) => {
      g.fillStyle = ink; g.font = `700 44px ${FONT}`; g.textAlign = 'center'
      if (loco) {
        g.fillText(String(train.no ?? ''), 512, 46)
      } else {
        g.fillText(spec.code, 70, 46); g.fillText(spec.code, 954, 46)
        g.font = `600 26px ${FONT}`
        g.fillText(`${kind}  ·  ${train.no ?? ''}`, 512, 42)
      }
    })
    const plateMat = new THREE.MeshBasicMaterial({ map: plate, transparent: true, depthWrite: false })
    for (const sd of [1, -1]) {
      if (!loco) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(wl, 0.8), winMat)
        w.position.set(sd * 1.628, 2.535, wz)
        w.rotation.y = (sd * Math.PI) / 2
        body.add(w)
      }
      const p = new THREE.Mesh(new THREE.PlaneGeometry(wl, wl / 16), plateMat)
      p.position.set(sd * 1.63, 1.87, wz)
      p.rotation.y = (sd * Math.PI) / 2
      body.add(p)
    }
    if (nose) {
      const dm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.2), destMat)
      // sits on the nose slope 4.5 m back from the tip, as in the film
      const u = 4.5 / NOSE_LEN
      const slopeRate = (2.98 * 0.76 * 2 * (1 - u)) / NOSE_LEN
      dm.position.set(0, 1.05 + 2.98 * noseF(u).hf + 0.03, len / 2 - 4.5)
      dm.rotation.x = -Math.atan2(1, slopeRate)
      body.add(dm)
    }
    // head lamps on the leading face, tail lamps on the trailing face of the last car
    const lampAt = (z, mat) => {
      for (const x of [-0.55, 0.55]) {
        const lamp = new THREE.Mesh(lampGeo, mat)
        lamp.position.set(x, nose ? 1.55 : 3.4, z)
        body.add(lamp)
      }
    }
    // the rear car of a trainset, and a locomotive at the back of a hauled rake, face backwards
    const flip = i === n - 1 && n > 1 && (trainset || loco)
    const front = len / 2 + (nose ? -0.75 : 0.02) // the end a car faces, in its own frame
    if (i === 0) lampAt(front, headMat)
    if (i === n - 1) lampAt(flip ? front : -len / 2 - 0.02, tailMat)

    const under = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.55, len - 8.5), darkMat)
    under.position.set(0, 0.82, nose ? -1 : 0)
    car.add(under)
    if (i < n - 1) {
      const gw = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.9, 1.0), darkMat)
      gw.position.set(0, 2.55, -len / 2 - 0.3)
      body.add(gw)
    }
    const roofUnits = spec.group === 'trainset' || spec.group === 'ac' ? [-1, 1] : loco ? [0] : []
    for (const k of roofUnits) {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.34, loco ? 4 : 3.2), roofMat)
      ac.position.set(0, 4.08, k * (nose ? 3.5 : 5.5) - (nose ? 4 : 0))
      body.add(ac)
    }
    const bogies = nose ? [len / 2 - 4.8, -len / 2 + 3.6] : [len / 2 - 3.6, -len / 2 + 3.6]
    for (const bz of bogies) {
      const b = new THREE.Group()
      b.position.z = bz
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.4, 3.0), darkMat)
      frame.position.y = 0.72
      b.add(frame)
      for (const z of [-1.25, 1.25]) {
        for (const x of [-0.84, 0.84]) {
          const wheel = new THREE.Mesh(wheelG, wheelMat)
          wheel.position.set(x, 0.46, z)
          b.add(wheel)
        }
      }
      car.add(b)
    }
    group.add(car)
    return { car, len, offset: offsets[i], flip }
  })

  // centreM is the middle of the train, so a halted train stands centred at its station.
  function place(projector, centreM) {
    const front = centreM + totalLength / 2
    for (const c of cars) {
      const p = projector.at(front - c.offset)
      c.car.position.set(p.x, p.y, p.z)
      c.car.rotation.y = Math.atan2(p.dirX, p.dirZ) + (c.flip ? Math.PI : 0)
    }
  }

  const setGhost = (on) => { for (const g of ghosts) g.visible = on }

  return { group, place, setGhost, length: totalLength, cars: specs, illustrative, note }
}
