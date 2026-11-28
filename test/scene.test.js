import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, test } from 'vitest'
import { parsePack } from '../src/data/pack.js'
import { SCENE } from '../src/scene/palette.js'
import { pickQuality } from '../src/scene/quality.js'
import { stationPins } from '../src/scene/stations.js'
import * as THREE from '../src/scene/three.js'
import { buildTerrainChunk, terrainColour } from '../src/scene/terrain.js'
import { CAMERA_MODES, makeProjector, orbitRate } from '../src/scene/world.js'

function tinyPack() {
  const raw = new Uint8Array(gunzipSync(readFileSync(new URL('./fixtures/tiny.pack', import.meta.url))))
  return parsePack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
}

describe('pickQuality', () => {
  test.each([
    [{ deviceMemory: 4, hardwareConcurrency: 8, maxTextureSize: 16384 }, 'low'],
    [{ deviceMemory: 8, hardwareConcurrency: 4, maxTextureSize: 16384 }, 'low'],
    [{ deviceMemory: 8, hardwareConcurrency: 8, maxTextureSize: 4096 }, 'low'],
    [{ deviceMemory: 8, hardwareConcurrency: 8, maxTextureSize: 16384 }, 'high'],
    [{ deviceMemory: 8, hardwareConcurrency: 6, maxTextureSize: 16384 }, 'medium'],
    [{ hardwareConcurrency: 12, maxTextureSize: 16384 }, 'medium'], // Safari and Firefox report no deviceMemory
    [{}, 'medium'],
  ])('%o → %s', (caps, tier) => {
    expect(pickQuality(caps)).toBe(tier)
  })
})

describe('buildTerrainChunk', () => {
  const pack = tinyPack()

  test('a full-resolution chunk has one vertex per row and column', () => {
    expect(buildTerrainChunk(pack, 0, 40, { stride: 1 }).attributes.position.count).toBe(41 * 31)
  })

  test('stride 2 keeps every row near the track and halves rows only in the outer columns', () => {
    const fine = buildTerrainChunk(pack, 0, 40, { stride: 1 })
    const coarse = buildTerrainChunk(pack, 0, 40, { stride: 2 })
    // 17 columns within ±400 m keep 41 rows; 14 columns at ±600 m and beyond keep 21 rows
    expect(coarse.attributes.position.count).toBe(17 * 41 + 14 * 21)
    const key = (g, i) => [g.attributes.position.getX(i), g.attributes.position.getZ(i)].map((v) => v.toFixed(2)).join(',')
    const coarseKeys = new Set(Array.from({ length: coarse.attributes.position.count }, (_, i) => key(coarse, i)))
    for (let r = 0; r <= 40; r++) {
      for (let k = 7; k <= 23; k++) expect(coarseKeys.has(key(fine, r * 31 + k))).toBe(true)
    }
    expect(coarse.index.count).toBeLessThan(fine.index.count)
  })

  test('vertices sit where the pipeline sampled them: offsets go to the right of the direction of travel', () => {
    const g = buildTerrainChunk(pack, 0, 40, { stride: 1 })
    const o = g.userData.origin
    const world = (i) => [g.attributes.position.getX(i) + o.x, g.attributes.position.getY(i), g.attributes.position.getZ(i) + o.z]
    // tiny.pack runs north from (0, 0); column 0 is 3.3 km to the left, i.e. west; terrain is 10 + row % 5 + |col - 15|
    // heading is stored as radians x 10000, so 3.3 km out a vertex can sit ~1 cm off the exact spot
    const [x0, y0, z0] = world(0)
    expect(x0).toBeCloseTo(-3300, 1)
    expect(y0).toBe(25)
    expect(z0).toBeCloseTo(0, 1)
    const [x1, y1, z1] = world(3 * 31 + 30)
    expect(x1).toBeCloseTo(3300, 1)
    expect(y1).toBe(28)
    expect(z1).toBeCloseTo(-150, 1) // three.js -Z is north
  })
})

describe('overlapping corridors', () => {
  // Two stretches of the same line 1 km apart (a hairpin): rows 0-40 run north along x = 0,
  // rows 41-81 run south along x = 1000. Ground 50 m everywhere, track 40 m down a cutting.
  function hairpin() {
    const rows = 82
    const offsetsM = [-3300, -2600, -2000, -1500, -1100, -800, -600, -400, -300, -200, -150, -100, -75, -50, -25, 0,
      25, 50, 75, 100, 150, 200, 300, 400, 600, 800, 1100, 1500, 2000, 2600, 3300]
    const centre = new Float32Array(rows * 2)
    const heading = new Int16Array(rows)
    for (let r = 0; r < rows; r++) {
      const north = r <= 40
      centre[2 * r] = north ? 0 : 1000
      centre[2 * r + 1] = north ? 50 * r : 50 * (81 - r)
      heading[r] = Math.round((north ? Math.PI / 2 : -Math.PI / 2) * 10000)
    }
    return {
      header: { stepM: 50, rows, offsetsM, headingScale: 10000, lengthM: 4050, tunnels: [], bridges: [], stations: [] },
      centre, heading, trackElev: new Int16Array(rows).fill(400),
      terrain: new Int16Array(rows * 31).fill(50), water: new Uint8Array(rows * 31),
    }
  }

  test('each stretch leaves out ground that lies much nearer the other stretch, so it never covers that track', () => {
    const g = buildTerrainChunk(hairpin(), 0, 40, { stride: 1 })
    expect(g.attributes.position.count).toBe(41 * 31) // vertices stay; only triangles go
    const o = g.userData.origin
    const xs = Array.from(g.index.array, (i) => g.attributes.position.getX(i) + o.x)
    expect(Math.max(...xs)).toBeLessThan(700) // nothing from 800 m east onwards, where the other track runs at 1 km
    expect(Math.min(...xs)).toBeLessThan(-3000) // the west side has no other track and keeps its full width
  })
})

describe('formation under the track', () => {
  const pack = tinyPack()
  const g = buildTerrainChunk(pack, 0, 40, { stride: 1 })
  const y = (r, k) => g.attributes.position.getY(r * 31 + k)

  test('sits 1 m below rail level outside structures, so whole-metre terrain never covers the rails', () => {
    // row 0: ground 10 m, rails at 10.0 m -> 9 m; row 4: ground 14 m, rails at 10.4 m -> 9.4 m
    expect(y(0, 15)).toBeCloseTo(9, 5)
    expect(y(4, 15)).toBeCloseTo(9.4, 5)
    expect(y(4, 14)).toBeCloseTo(9.4, 5) // the -25 m column too
  })

  test('a tunnel mouth is carved down to 10 m above the rails so the portal shows', () => {
    const p = tinyPack()
    for (let r = 10; r <= 14; r++) p.terrain[r * 31 + 15] = 60 // a high hill over the tunnel (rows 10-14)
    const h = buildTerrainChunk(p, 0, 40, { stride: 1 })
    const at = (r) => h.attributes.position.getY(r * 31 + 15)
    expect(at(10)).toBeCloseTo(11.0 + 10, 5) // first row inside: rails at 11.0 m
    expect(at(14)).toBeCloseTo(11.4 + 10, 5) // last row inside
    expect(at(12)).toBe(60) // deeper inside, the hill stays
  })

  test('keeps the real ground inside tunnels and away from the line', () => {
    expect(y(12, 15)).toBe(12) // tiny.pack's tunnel spans 500-700 m (rows 10-14)
    expect(y(4, 13)).toBe(16) // the -50 m column keeps its ground: 10 + 4 + 2
  })
})

describe('makeProjector', () => {
  const projector = makeProjector(tinyPack())

  test('chainage 0 is the first centre point at the track elevation', () => {
    const p = projector.at(0)
    expect(p.x).toBeCloseTo(0, 6)
    expect(p.y).toBeCloseTo(10, 6) // trackElev[0] = 100 dm
    expect(p.z).toBeCloseTo(0, 6)
  })

  test('chainage runs along the track with -Z as north', () => {
    const p = projector.at(1000)
    expect(p.z).toBeCloseTo(-1000, 3)
    expect(p.y).toBeCloseTo(12, 6)
    expect(projector.at(2000).z).toBeCloseTo(-2000, 3)
  })

  test('groundAt interpolates the terrain between rows and columns', () => {
    // tiny.pack terrain = 10 + row % 5 + |col - 15|; columns 15 and 16 are 0 m and 25 m right
    expect(projector.groundAt(0, 0)).toBeCloseTo(10, 6)
    expect(projector.groundAt(25, 12.5)).toBeCloseTo((10 + 11 + 11 + 12) / 4, 6)
    expect(projector.groundAt(0, -3300)).toBeCloseTo(25, 6)
    expect(projector.groundAt(0, 9999)).toBeCloseTo(25, 6) // beyond the corridor: the edge column
  })

  test('chainage beyond either end clamps to the track', () => {
    expect(projector.at(-50).z).toBeCloseTo(0, 6)
    expect(projector.at(9999).z).toBeCloseTo(-2000, 3)
  })
})

describe('a plain scene in the app colours', () => {
  const near = (a, hex) => {
    const b = new THREE.Color(hex)
    return Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b)) <= 1 / 255
  }

  test('land colour follows height, then slope, with no noise', () => {
    expect(near(terrainColour(10, 0), SCENE.landLow)).toBe(true)
    expect(near(terrainColour(900, 0), SCENE.landHigh)).toBe(true)
    expect(near(terrainColour(100, 1), SCENE.landSteep)).toBe(true)
    expect(terrainColour(120, 0.1).getHex()).toBe(terrainColour(120, 0.1).getHex())
  })

  test('station pins: in range, in chainage order, halts marked from the train', () => {
    const stations = [
      { code: 'C', name: 'Charlie', chainageM: 2000 },
      { code: 'A', name: 'Alpha', chainageM: 0 },
      { code: 'B', name: 'Bravo', chainageM: 1000 },
      { code: 'D', name: 'Delta', chainageM: 3000 },
    ]
    expect(stationPins(stations, ['A', 'C'], 0, 3000)).toEqual([
      { code: 'A', name: 'Alpha', chainageM: 0, halt: true },
      { code: 'B', name: 'Bravo', chainageM: 1000, halt: false },
      { code: 'C', name: 'Charlie', chainageM: 2000, halt: true },
    ])
    expect(stationPins(stations, [], 1000, 2000).map((p) => p.code)).toEqual(['B'])
  })

  test('a touch phone never gets the high tier', () => {
    expect(pickQuality({ deviceMemory: 8, hardwareConcurrency: 8, maxTextureSize: 16384, coarsePointer: true })).toBe('medium')
    expect(pickQuality({ deviceMemory: 8, hardwareConcurrency: 8, maxTextureSize: 16384, coarsePointer: false })).toBe('high')
    expect(pickQuality({ deviceMemory: 2, hardwareConcurrency: 8, maxTextureSize: 16384, coarsePointer: true })).toBe('low')
  })

  test('four cameras; the orbit stands still with reduced motion', () => {
    expect(CAMERA_MODES).toEqual(['chase', 'cab', 'side', 'orbit'])
    expect(orbitRate(true)).toBe(0)
    expect(orbitRate(false)).toBeGreaterThan(0)
  })

  test('no scenery is left in the world: no rain, other trains, platforms or monsoon layer', () => {
    const src = readFileSync(new URL('../src/scene/world.js', import.meta.url), 'utf8')
    expect(src).not.toMatch(/\b(rain|network|platforms?|monsoon)\b/i)
    const stations = readFileSync(new URL('../src/scene/stations.js', import.meta.url), 'utf8')
    expect(stations).not.toMatch(/\bplatforms?\b|PLATFORM/i)
    const structures = readFileSync(new URL('../src/scene/structures.js', import.meta.url), 'utf8')
    expect(structures).not.toMatch(/headwall|portal|rock/i)
  })
})
