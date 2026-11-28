// Tunnel bores (shown only in the x-ray view) and bridge decks and piers, for the part of each
// structure inside a chunk. Tunnels have no built ends: the track simply runs into the hillside.
import * as THREE from './three.js'
import { sweep } from './track.js'

const DECK = [[-2.6, -4.3], [-4.1, -1.0], [-4.1, -0.25], [-3.85, -0.25], [-3.85, 0.6], [-3.55, 0.6], [-3.55, -0.85],
  [3.55, -0.85], [3.55, 0.6], [3.85, 0.6], [3.85, -0.25], [4.1, -0.25], [4.1, -1.0], [2.6, -4.3], [-2.6, -4.3]]
const BORE = Array.from({ length: 13 }, (_, i) => {
  const a = Math.PI * (i / 12)
  return [-Math.cos(a) * 4.2, Math.sin(a) * 6.2 - 0.8]
})
const PIER_EVERY_M = 50

function place(obj, p, origin, y) {
  obj.position.set(p.x - origin.x, y, p.z - origin.z)
  obj.rotation.y = Math.atan2(p.dirX, p.dirZ)
  return obj
}

export function buildStructures(projector, header, fromM, toM, origin, materials) {
  const group = new THREE.Group()
  const bores = []
  for (const t of header.tunnels) {
    if (t.toM < fromM || t.fromM >= toM) continue
    const a = Math.max(t.fromM, fromM)
    const b = Math.min(t.toM, toM)
    if (b - a > 1) {
      const bore = new THREE.Mesh(sweep(projector, a, b, BORE, origin), materials.bore)
      bore.visible = false // shown only in x-ray view
      bores.push(bore)
      group.add(bore)
    }
  }
  for (const br of header.bridges) {
    if (br.toM < fromM || br.fromM >= toM) continue
    const a = Math.max(br.fromM, fromM)
    const b = Math.min(br.toM, toM)
    if (b - a < 1) continue
    group.add(new THREE.Mesh(sweep(projector, a, b, DECK, origin), materials.concrete))
    for (let s = Math.ceil(a / PIER_EVERY_M) * PIER_EVERY_M; s < b; s += PIER_EVERY_M) {
      if (s - br.fromM < 15 || br.toM - s < 15) continue
      const p = projector.at(s)
      const row = Math.min(Math.round(s / projector.step), projector.rows - 1)
      const ground = projector.ground(row, projector.offsets.indexOf(0))
      const top = p.y - 4.3
      if (top - ground < 2) continue
      const pier = new THREE.Mesh(materials.pierGeometry, materials.concrete)
      place(pier, p, origin, ground - 1)
      pier.scale.set(4.4, top - ground + 1, 2.4)
      group.add(pier)
    }
  }
  return { group, bores }
}
