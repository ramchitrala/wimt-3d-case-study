// @vitest-environment happy-dom
// Each train's vehicles are stated once, the same way, on the prototype's side panel and on the case study.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { rakeSummary } from '../src/data/trains.js'
import * as viewer from '../src/page/viewer.js'
import { renderAside } from '../src/ui/app-screen.js'

const here = dirname(fileURLToPath(import.meta.url)) // happy-dom replaces URL, so read by path
const data = JSON.parse(readFileSync(join(here, '../public/data/trains.json'), 'utf8'))

describe('one wording for the vehicles of each train', () => {
  test('locomotives in the app list are counted apart from the coaches', () => {
    expect(Object.fromEntries(data.trains.map((t) => [t.no, rakeSummary(t)]))).toEqual({
      22229: 'TrainSet Rake · 8 coaches',
      10103: 'LHB Rake · 23 coaches',
      11003: 'ICF-CBC Rake · 19 coaches, 2 locomotives',
    })
  })
  test('a train with one locomotive, or with no rake given, still reads right', () => {
    expect(rakeSummary({ rake: 'ICF Rake', coaches: ['L1', 'GS', 'S1', 'LPR'] })).toBe('ICF Rake · 3 coaches, 1 locomotive')
    expect(rakeSummary({ coaches: [] })).toBe('Rake not listed · 0 coaches')
  })
  test('the prototype side panel and the case study say the same', () => {
    const aside = renderAside(data, '22229')
    const page = viewer.render()
    for (const t of data.trains) {
      expect(aside, t.no).toContain(rakeSummary(t))
      expect(page, t.no).toContain(rakeSummary(t))
    }
  })
})
