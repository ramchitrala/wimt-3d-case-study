// Station names as small pins beside the track, in the app's colours: the train's halts carry the app's
// blue, stations it runs through are grey. No buildings: the names are what the app already has.
import * as THREE from './three.js'
import { textSprite } from './labels.js'
import { SCENE } from './palette.js'

// The stations in [fromM, toM), in chainage order, each marked as a halt when the train stops there.
export function stationPins(stations, haltCodes, fromM, toM) {
  const halts = new Set(haltCodes)
  return stations
    .filter((s) => s.chainageM >= fromM && s.chainageM < toM)
    .sort((a, b) => a.chainageM - b.chainageM)
    .map((s) => ({ code: s.code, name: s.name, chainageM: s.chainageM, halt: halts.has(s.code) }))
}

export function buildStations(projector, pins, origin) {
  const group = new THREE.Group()
  for (const pin of pins) {
    const label = textSprite(pin.name, {
      accent: pin.halt ? SCENE.pinHalt : SCENE.pinPass,
      screen: pin.halt ? 0.04 : 0.03,
      rangeM: pin.halt ? 9000 : 3000,
    })
    const p = projector.at(pin.chainageM)
    label.position.set(p.x - origin.x + (-p.dirZ) * 7, p.y + 10, p.z - origin.z + p.dirX * 7)
    group.add(label)
  }
  return group
}
