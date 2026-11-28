// Terrain and water for one chunk of pack rows, positioned relative to the chunk's centre (userData.origin).
import * as THREE from './three.js'
import { makeProjector } from './frame.js'
import { SCENE } from './palette.js'

const COARSE_FROM_M = 600 // columns this far from the track may use every second row
const WATER_LIFT_M = 0.4
const FORMATION_HALF_M = 25
const FORMATION_DROP_M = 1.0
const PORTAL_CROWN_M = 10

const LAND = {
  low: new THREE.Color(SCENE.landLow),
  mid: new THREE.Color(SCENE.landMid),
  high: new THREE.Color(SCENE.landHigh),
  steep: new THREE.Color(SCENE.landSteep),
}
const FORMATION = new THREE.Color(SCENE.ballast)
const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

// Plain, map-like land: a height ramp (low below 50 m, mid at 300 m, high from 700 m) blended towards
// the steep colour as the slope (1 − normal.y) goes from 0.25 to 0.6. No noise, no scenery.
export function terrainColour(heightM, slope, out = new THREE.Color()) {
  out.copy(LAND.low).lerp(LAND.mid, smooth(50, 300, heightM)).lerp(LAND.high, smooth(300, 700, heightM))
  return out.lerp(LAND.steep, smooth(0.25, 0.6, slope))
}

// Where the line curves back on itself, corridors overlap and one stretch's natural ground would cover
// another stretch's cutting. Each patch of ground is drawn only by the stretch nearest to it: a vertex
// is left out when some other part of the centreline is closer than its own offset by a margin that
// keeps neighbouring corridors overlapping (no holes).
const OWN_CELL_M = 500
const OWN_EVERY_ROWS = 4
const ownIndexes = new WeakMap()
function centreIndex(pack) {
  let index = ownIndexes.get(pack)
  if (index) return index
  index = new Map()
  const { centre, header } = pack
  const add = (r) => {
    const x = centre[2 * r]
    const z = -centre[2 * r + 1]
    const key = (Math.floor(x / OWN_CELL_M) + 4096) * 8192 + (Math.floor(z / OWN_CELL_M) + 4096)
    if (!index.has(key)) index.set(key, [])
    index.get(key).push(x, z)
  }
  for (let r = 0; r < header.rows; r += OWN_EVERY_ROWS) add(r)
  if ((header.rows - 1) % OWN_EVERY_ROWS) add(header.rows - 1)
  ownIndexes.set(pack, index)
  return index
}
export function isForeign(pack, x, z, offsetM) {
  const reach = Math.abs(offsetM) - Math.max(60, 0.35 * Math.abs(offsetM))
  if (reach <= 0) return false
  const index = centreIndex(pack)
  const cx = Math.floor(x / OWN_CELL_M)
  const cz = Math.floor(z / OWN_CELL_M)
  const n = Math.ceil(reach / OWN_CELL_M)
  const limit = reach * reach
  for (let i = cx - n; i <= cx + n; i++) {
    for (let j = cz - n; j <= cz + n; j++) {
      const pts = index.get((i + 4096) * 8192 + (j + 4096))
      if (!pts) continue
      for (let p = 0; p < pts.length; p += 2) {
        const dx = pts[p] - x
        const dz = pts[p + 1] - z
        if (dx * dx + dz * dz < limit) return true
      }
    }
  }
  return false
}

export function structureRows(header, rowStart, rowEnd) {
  const step = header.stepM
  const inside = new Set()
  for (const f of [...header.tunnels, ...header.bridges]) {
    const a = Math.max(rowStart, Math.ceil(f.fromM / step))
    const b = Math.min(rowEnd, Math.floor(f.toM / step))
    for (let r = a; r <= b; r++) inside.add(r)
  }
  return inside
}

function rowsOf(offset, rowStart, rowEnd, stride) {
  const out = []
  if (stride === 1 || Math.abs(offset) < COARSE_FROM_M) {
    for (let r = rowStart; r <= rowEnd; r++) out.push(r)
    return out
  }
  for (let r = rowStart; r < rowEnd; r += stride) out.push(r)
  out.push(rowEnd)
  return out
}

export function buildTerrainChunk(pack, rowStart, rowEnd, { stride = 1, projector = makeProjector(pack) } = {}) {
  const { offsets, cols } = projector
  const mid = Math.round((rowStart + rowEnd) / 2)
  const origin = projector.vertex(mid, offsets.indexOf(0))
  const rowLists = offsets.map((o) => rowsOf(o, rowStart, rowEnd, stride))
  const inside = structureRows(pack.header, rowStart, rowEnd)
  // Under the line (|offset| <= 25 m, outside tunnels and bridges) the ground is the formation the
  // ballast sits on: 1 m below rail level, so whole-metre terrain never covers the track.
  // Tunnel mouths are carved down so the portal face shows instead of being buried in the slope.
  const mouths = new Set()
  for (const t of pack.header.tunnels) {
    for (const r of [Math.ceil(t.fromM / projector.step), Math.floor(t.toM / projector.step)]) {
      if (r >= rowStart && r <= rowEnd) mouths.add(r)
    }
  }
  const height = (r, k) => {
    const g = projector.ground(r, k)
    if (Math.abs(offsets[k]) > FORMATION_HALF_M) return g
    if (mouths.has(r)) return Math.min(g, pack.trackElev[r] / 10 + PORTAL_CROWN_M)
    if (inside.has(r)) return g
    return Math.min(g, pack.trackElev[r] / 10 - FORMATION_DROP_M)
  }
  const index = offsets.map(() => new Map())
  const pos = []
  const meta = [] // per vertex: [row, col]
  const foreign = []
  for (let r = rowStart; r <= rowEnd; r++) {
    for (let k = 0; k < cols; k++) {
      if (rowLists[k].includes(r)) {
        const v = projector.vertex(r, k)
        index[k].set(r, pos.length / 3)
        pos.push(v.x - origin.x, height(r, k), v.z - origin.z)
        meta.push(r, k)
        foreign.push(isForeign(pack, v.x, v.z, offsets[k]))
      }
    }
  }
  const tris = []
  const tri = (a, b, c) => {
    if (foreign[a] || foreign[b] || foreign[c]) return
    // keep every face pointing up: (b - a) x (c - a) must have positive y
    const ax = pos[a * 3], az = pos[a * 3 + 2]
    const cross = (pos[c * 3] - ax) * (pos[b * 3 + 2] - az) - (pos[b * 3] - ax) * (pos[c * 3 + 2] - az)
    if (cross >= 0) tris.push(a, b, c)
    else tris.push(a, c, b)
  }
  for (let k = 0; k < cols - 1; k++) {
    const A = rowLists[k]
    const B = rowLists[k + 1]
    let i = 0
    let j = 0
    while (i < A.length - 1 || j < B.length - 1) {
      const a = index[k].get(A[i])
      const b = index[k + 1].get(B[j])
      if (j === B.length - 1 || (i < A.length - 1 && A[i + 1] <= B[j + 1])) {
        tri(a, index[k].get(A[i + 1]), b)
        i++
      } else {
        tri(a, b, index[k + 1].get(B[j + 1]))
        j++
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(tris)
  g.computeVertexNormals()

  const normals = g.attributes.normal.array
  const colors = new Float32Array(pos.length)
  const c = new THREE.Color()
  for (let v = 0; v < pos.length / 3; v++) {
    const r = meta[v * 2]
    const k = meta[v * 2 + 1]
    const h = pos[v * 3 + 1]
    const offset = Math.abs(offsets[k])
    terrainColour(h, 1 - normals[v * 3 + 1], c)
    if (!inside.has(r) && offset <= FORMATION_HALF_M) c.lerp(FORMATION, 0.5) // the track bed
    colors.set([c.r, c.g, c.b], v * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  g.userData.origin = origin
  return g
}

// Flat water over cells whose four corners are water, at the water surface (sea level for the sea).
export function buildWaterChunk(pack, rowStart, rowEnd, { projector = makeProjector(pack), origin } = {}) {
  const { cols } = projector
  const water = pack.water
  const pos = []
  const corner = (r, k) => {
    const v = projector.vertex(r, k)
    return [v.x - origin.x, Math.max(0, projector.ground(r, k)) + WATER_LIFT_M, v.z - origin.z]
  }
  for (let r = rowStart; r < rowEnd; r++) {
    for (let k = 0; k < cols - 1; k++) {
      const wet = water[r * cols + k] && water[r * cols + k + 1] && water[(r + 1) * cols + k] && water[(r + 1) * cols + k + 1]
      if (!wet) continue
      const owned = [[r, k], [r, k + 1], [r + 1, k], [r + 1, k + 1]].every(([rr, kk]) => {
        const v = projector.vertex(rr, kk)
        return !isForeign(pack, v.x, v.z, projector.offsets[kk])
      })
      if (!owned) continue
      const a = corner(r, k)
      const b = corner(r, k + 1)
      const c = corner(r + 1, k)
      const d = corner(r + 1, k + 1)
      for (const [p, q, s] of [[a, b, c], [b, d, c]]) {
        const cross = (s[0] - p[0]) * (q[2] - p[2]) - (q[0] - p[0]) * (s[2] - p[2])
        pos.push(...p, ...(cross >= 0 ? q : s), ...(cross >= 0 ? s : q))
      }
    }
  }
  if (!pos.length) return null
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}
