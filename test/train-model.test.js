import { describe, expect, test } from 'vitest'
import data from '../public/data/trains.json'
import { pickTrain } from '../src/data/trains.js'
import { carsFor } from '../src/scene/train.js'

const lengths = (r) => r.cars.map((c) => c.lengthM)
const codes = (r) => r.cars.map((c) => c.code)

describe('the train comes from its rake and coach list in the app data', () => {
  test('22229 is an 8-car trainset in the app order', () => {
    const r = carsFor(pickTrain(data, '22229'))
    expect(codes(r)).toEqual(['C7', 'C6', 'E1', 'C5', 'C4', 'C3', 'C2', 'C1'])
    expect(r.cars.every((c) => c.group === 'trainset')).toBe(true)
    expect(lengths(r)).toEqual([23, 22, 22, 22, 22, 22, 22, 23])
    expect(r.cars[0]).toMatchObject({ body: '#f4f4f1', band: '#1f4f9e', inferred: false })
    expect(r.illustrative).toBe(false)
  })

  test('10103 is an LHB rake; the app lists no locomotive, so one is drawn in front', () => {
    const r = carsFor(pickTrain(data, '10103'))
    expect(r.cars).toHaveLength(24)
    expect(r.cars[0]).toMatchObject({ code: 'L', group: 'loco', inferred: true, lengthM: 20, body: '#b3261e', band: '#f2e6c9' })
    expect(r.cars[1]).toMatchObject({ code: 'SLRDP', group: 'service', lengthM: 24, body: '#e7e6e2', band: '#5f6368' })
    expect(r.cars.slice(1).every((c) => c.lengthM === 24 && !c.inferred)).toBe(true)
    expect(codes(r).slice(1)).toEqual(pickTrain(data, '10103').coaches)
    expect(r.cars.find((c) => c.code === 'B1')).toMatchObject({ group: 'ac', band: '#b3261e' })
    expect(r.cars.find((c) => c.code === 'S1')).toMatchObject({ group: 'sleeper', band: '#1360a5' })
  })

  test('11003 is an ICF rake, drawn in the app order with its own locomotives', () => {
    const train = pickTrain(data, '11003')
    const r = carsFor(train)
    expect(r.cars).toHaveLength(21)
    expect(codes(r)).toEqual(train.coaches)
    expect(r.cars.filter((c) => c.group === 'loco').every((c) => c.lengthM === 20 && !c.inferred)).toBe(true)
    expect(r.cars.filter((c) => c.group !== 'loco').every((c) => c.lengthM === 22)).toBe(true)
    expect(r.cars.find((c) => c.group === 'sleeper')).toMatchObject({ body: '#1d4e89', band: '#e3d9c6' })
    expect(r.cars.find((c) => c.group === 'service')).toMatchObject({ body: '#5a3b2e', band: '#d9cbb3' })
  })

  test('an empty coach list still draws a sensible train, flagged illustrative', () => {
    const r = carsFor({ no: '00000', model: 'icf', modelInferred: true, coaches: [] })
    expect(r.illustrative).toBe(true)
    expect(r.cars.length).toBeGreaterThanOrEqual(6)
    expect(r.cars[0].group).toBe('loco')
    expect(carsFor({ no: '1', model: 'lhb', modelInferred: true, coaches: ['S1'] }).illustrative).toBe(true)
  })

  test('codes are grouped by their letters; unknown codes are general coaches', () => {
    expect(carsFor({ model: 'lhb', coaches: ['XYZ1'] }).cars[1].group).toBe('general')
    const g = (code) => carsFor({ model: 'icf', coaches: ['L', code] }).cars[1].group
    expect([g('HA1'), g('M2'), g('BE1'), g('S11'), g('D4'), g('DL1'), g('GS'), g('UR'), g('EOG'), g('LPR'), g('PC')])
      .toEqual(['ac', 'ac', 'ac', 'sleeper', 'seat', 'seat', 'general', 'general', 'service', 'service', 'service'])
  })
})

describe('anything the app data does not say is flagged', () => {
  test('10103: the app lists no locomotive, so the one drawn in front is called out', () => {
    const r = carsFor(pickTrain(data, '10103'))
    expect(r.illustrative).toBe(true)
    expect(r.note).toMatch(/Locomotive drawn in front: the app's list has none/)
  })
  test('trains drawn straight from the list carry no note', () => {
    for (const no of ['22229', '11003']) {
      const r = carsFor(pickTrain(data, no))
      expect(r.illustrative, no).toBe(false)
      expect(r.note, no).toBeNull()
    }
  })
  test('unknown codes, a guessed rake and an empty list each say so', () => {
    expect(carsFor({ model: 'icf', coaches: ['L', 'XYZ1'] })).toMatchObject({ illustrative: true, note: expect.stringMatching(/unknown/) })
    expect(carsFor({ model: 'icf', modelInferred: true, coaches: ['L', 'S1'] })).toMatchObject({ illustrative: true, note: expect.stringMatching(/rake type/) })
    expect(carsFor({ model: 'icf', coaches: [] })).toMatchObject({ illustrative: true, note: expect.stringMatching(/no coaches/) })
  })
})
