import { describe, expect, test } from 'vitest'
import { createTimeline, etaWindow, sourceAt } from '../src/replay/timeline.js'

// A departs 10:00; B arrives 10:30 and halts 2 min, 30 km on; C arrives 11:40, 20 km further.
const stations = [
  { code: 'A', chainageM: 0, halt: true, arrMin: 600, depMin: 600, day: 0 },
  { code: 'P', chainageM: 12000, halt: false, arrMin: 612, depMin: 612, day: 0 },
  { code: 'B', chainageM: 30000, halt: true, arrMin: 630, depMin: 632, day: 0 },
  { code: 'C', chainageM: 50000, halt: true, arrMin: 700, depMin: 700, day: 0 },
]
const timeline = createTimeline(stations)

describe('createTimeline', () => {
  test('before departure the train waits at the origin', () => {
    const s = timeline.positionAt(590)
    expect(s.state).toBe('before')
    expect(s.chainageM).toBe(0)
    expect(s.speedKmh).toBe(0)
  })

  test('during a halt the train stands at the station', () => {
    const s = timeline.positionAt(631)
    expect(s.state).toBe('halt')
    expect(s.chainageM).toBe(30000)
    expect([s.prevIdx, s.nextIdx]).toEqual([2, 2])
  })

  test('after the last arrival the train is at the destination', () => {
    const s = timeline.positionAt(800)
    expect(s.state).toBe('arrived')
    expect(s.chainageM).toBe(50000)
  })

  test('mid-leg the train runs at a plausible cruise speed and passes stations without stopping', () => {
    const s = timeline.positionAt(615)
    expect(s.state).toBe('running')
    expect(s.speedKmh).toBeGreaterThan(55)    // 30 km in 30 min with 0.5 m/s² ramps cruises at ~61 km/h
    expect(s.speedKmh).toBeLessThanOrEqual(160)
    expect([s.prevIdx, s.nextIdx]).toEqual([0, 2])
    expect(s.chainageM).toBeGreaterThan(12000) // past the pass-through station at 15 of 30 minutes
    expect(s.chainageM).toBeLessThan(18000)
  })

  test('position is continuous at the end of a leg', () => {
    expect(timeline.positionAt(629.999).chainageM).toBeCloseTo(30000, -1)
    expect(timeline.positionAt(632.001).chainageM).toBeCloseTo(30000, -1)
  })

  test('never produces NaN and never leaves the path', () => {
    for (let m = 0; m <= 3000; m += 0.25) {
      const s = timeline.positionAt(m)
      expect(Number.isFinite(s.chainageM)).toBe(true)
      expect(Number.isFinite(s.speedKmh)).toBe(true)
      expect(s.chainageM).toBeGreaterThanOrEqual(0)
      expect(s.chainageM).toBeLessThanOrEqual(50000)
    }
  })

  test('a leg too short in time for 0.5 m/s² ramps still arrives on time and within the speed cap', () => {
    const t = createTimeline([
      { code: 'A', chainageM: 0, halt: true, arrMin: 0, depMin: 0, day: 0 },
      { code: 'B', chainageM: 5000, halt: true, arrMin: 2, depMin: 2, day: 0 },
    ])
    expect(t.positionAt(1.999).chainageM).toBeCloseTo(5000, -1)
    expect(t.positionAt(1).speedKmh).toBeLessThanOrEqual(160)
  })

  test('stops on later days use absolute minutes', () => {
    const t = createTimeline([
      { code: 'A', chainageM: 0, halt: true, arrMin: 1430, depMin: 1430, day: 0 },
      { code: 'B', chainageM: 20000, halt: true, arrMin: 10, depMin: 10, day: 1 },
    ])
    expect(t.positionAt(1440 + 20).state).toBe('arrived')
    expect(t.positionAt(1440).state).toBe('running')
  })
})

describe('sourceAt', () => {
  const header = { tunnels: [{ name: 'T', fromM: 1000, toM: 2000, inferred: false }] }
  test('inside a tunnel the fix comes from cell towers', () => {
    expect(sourceAt(1000, header)).toEqual({ kind: 'cell', accuracyM: 2000 })
    expect(sourceAt(2000, header)).toEqual({ kind: 'cell', accuracyM: 2000 })
  })
  test('outside tunnels the fix is GPS', () => {
    expect(sourceAt(2001, header)).toEqual({ kind: 'gps', accuracyM: 15 })
    expect(sourceAt(999, header)).toEqual({ kind: 'gps', accuracyM: 15 })
  })
})

describe('etaWindow', () => {
  test('GPS gives a one-minute window', () => {
    expect(etaWindow({ etaMin: 640, kind: 'gps', accuracyM: 15, speedKmh: 60 })).toEqual({ earlyMin: 639, lateMin: 641 })
  })
  test('a cell-tower fix widens with the distance uncertainty at the current speed', () => {
    expect(etaWindow({ etaMin: 640, kind: 'cell', accuracyM: 2000, speedKmh: 60 })).toEqual({ earlyMin: 638, lateMin: 642 })
    // slow or stopped trains use 30 km/h so the window stays bounded
    expect(etaWindow({ etaMin: 640, kind: 'cell', accuracyM: 2000, speedKmh: 0 })).toEqual({ earlyMin: 636, lateMin: 644 })
  })
  test('a timetable-only estimate gives a ten-minute window', () => {
    expect(etaWindow({ etaMin: 640, kind: 'timetable', accuracyM: 0, speedKmh: 0 })).toEqual({ earlyMin: 630, lateMin: 650 })
  })
})
