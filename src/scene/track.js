// Ballast and rails along the real centreline, and the sweep helper other builders share.
import * as THREE from './three.js'

export const SAMPLE_M = 10 // centreline sample spacing for swept geometry
const BALLAST = [[-3.0, -0.78], [-1.75, -0.2], [1.75, -0.2], [3.0, -0.78]]
const GAUGE_HALF = 0.838 // Indian broad gauge, 1676 mm
const RAIL = (o) => [[o - 0.04, -0.17], [o - 0.035, 0], [o + 0.035, 0], [o + 0.04, -0.17]]

// Sweep a cross-section [[lateral, height], …] (lateral positive to the right of travel, height above
// the track) along chainage fromM..toM. Positions are relative to `origin` ({x, z}).
export function sweep(projector, fromM, toM, profile, origin, { stepM = SAMPLE_M, baseY } = {}) {
  const n = Math.max(1, Math.ceil((toM - fromM) / stepM))
  const pos = []
  const idx = []
  const w = profile.length
  for (let s = 0; s <= n; s++) {
    const p = projector.at(fromM + ((toM - fromM) * s) / n)
    const rx = -p.dirZ
    const rz = p.dirX
    const y0 = baseY === undefined ? p.y : baseY(p)
    for (const [lat, h] of profile) pos.push(p.x + rx * lat - origin.x, y0 + h, p.z + rz * lat - origin.z)
  }
  for (let s = 0; s < n; s++) {
    for (let j = 0; j < w - 1; j++) {
      const a = s * w + j
      const b = a + 1
      const c = a + w
      const d = c + 1
      idx.push(a, b, c, b, d, c)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

export function buildTrackChunk(projector, fromM, toM, origin, materials) {
  const group = new THREE.Group()
  group.add(new THREE.Mesh(sweep(projector, fromM, toM, BALLAST, origin), materials.ballast))
  for (const o of [-GAUGE_HALF, GAUGE_HALF]) group.add(new THREE.Mesh(sweep(projector, fromM, toM, RAIL(o), origin), materials.rail))
  return group
}

// Sleepers for a short stretch around the train, re-laid as it moves (instanced).
export function createSleepers(materials, count = 520) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.75, 0.2, 0.26), materials.sleeper, count)
  mesh.frustumCulled = false
  const m = new THREE.Object3D()
  return {
    mesh,
    lay(projector, centreM, origin) {
      const start = Math.floor((centreM - (count * 0.65) / 2) / 0.65) * 0.65
      for (let i = 0; i < count; i++) {
        const p = projector.at(start + i * 0.65)
        m.position.set(p.x - origin.x, p.y - 0.27, p.z - origin.z)
        m.rotation.set(0, Math.atan2(p.dirX, p.dirZ), 0)
        m.updateMatrix()
        mesh.setMatrixAt(i, m.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
