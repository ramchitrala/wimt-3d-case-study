import { describe, expect, test } from 'vitest'
import data from '../public/data/trains.json'
import { DEFAULT_TRAIN, halts, loadTrains, pickTrain } from '../src/data/trains.js'
import { createTimeline } from '../src/replay/timeline.js'

describe('the three trains replay on the route', () => {
  for (const train of data.trains) {
    test(`${train.no} ${train.name} stays on its stretch of the route`, () => {
      const tl = createTimeline(train.stops)
      const h = halts(train)
      const lo = h[0].chainageM
      const hi = h[h.length - 1].chainageM
      let last = -Infinity
      for (let m = tl.start - 60; m <= tl.end + 60; m += 0.5) {
        const p = tl.positionAt(m)
        expect(Number.isFinite(p.chainageM)).toBe(true)
        expect(p.chainageM).toBeGreaterThanOrEqual(last - 1e-6)
        expect(p.chainageM).toBeGreaterThanOrEqual(lo - 1e-6)
        expect(p.chainageM).toBeLessThanOrEqual(hi + 1e-6)
        last = p.chainageM
      }
      expect(tl.positionAt(tl.end + 1).state).toBe('arrived')
    })
  }
})

describe('picking a train', () => {
  test('a known number gives that train, anything else the default', () => {
    expect(DEFAULT_TRAIN).toBe('22229')
    expect(pickTrain(data, '10103').no).toBe('10103')
    expect(pickTrain(data, '11003').no).toBe('11003')
    expect(pickTrain(data, '99999').no).toBe('22229')
    expect(pickTrain(data, null).no).toBe('22229')
    expect(pickTrain({ trains: [data.trains[2]] }, '99999').no).toBe(data.trains[2].no)
  })

  test('halts are the stops the train stops at, in order', () => {
    const tutari = pickTrain(data, '11003')
    expect(halts(tutari).every((s) => s.halt)).toBe(true)
    expect(halts(tutari)[0].name).toBe('Dadar Central')
  })
})

describe('loading', () => {
  test('a failed fetch rejects with reason http', async () => {
    await expect(loadTrains('/x.json', { fetchImpl: async () => ({ ok: false, status: 404 }) })).rejects.toMatchObject({ reason: 'http' })
    await expect(loadTrains('/x.json', { fetchImpl: async () => { throw new TypeError('offline') } })).rejects.toMatchObject({ reason: 'http' })
  })

  test('a good fetch gives the replay date and the trains', async () => {
    const got = await loadTrains('/x.json', { fetchImpl: async () => ({ ok: true, json: async () => data }) })
    expect(got.replayDate).toBe('2026-09-14')
    expect(got.trains.map((t) => t.no)).toEqual(['22229', '10103', '11003'])
  })
})
