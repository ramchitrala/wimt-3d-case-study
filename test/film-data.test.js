import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { filmAutoplay } from '../src/film/motion.js'
import real from '../src/film/real-data.js'
import { watchVisibility } from '../src/film/visibility.js'

describe('the film pauses while it is off-screen', () => {
  test('watchVisibility reports each change of visibility', () => {
    let fire
    class FakeIO {
      constructor(cb) { fire = cb }
      observe() {}
      disconnect() {}
    }
    const seen = []
    const stop = watchVisibility({}, (v) => seen.push(v), FakeIO)
    fire([{ isIntersecting: false }])
    fire([{ isIntersecting: true }])
    expect(seen).toEqual([false, true])
    expect(typeof stop).toBe('function')
  })
  test('without IntersectionObserver it does nothing', () => {
    const seen = []
    const stop = watchVisibility({}, (v) => seen.push(v), undefined)
    expect(seen).toEqual([])
    expect(() => stop()).not.toThrow()
  })
  test('the film page tells the stage, and the stage listens', () => {
    const src = (f) => readFileSync(new URL(`../src/film/${f}`, import.meta.url), 'utf8')
    expect(src('main.jsx')).toMatch(/import \{ watchVisibility \} from '\.\/visibility\.js'/)
    expect(src('main.jsx')).toContain("'film-visibility'")
    expect(src('animations-v3.jsx')).toContain("'film-visibility'")
  })
  test('no leftover invented number in the film', () => {
    expect(readFileSync(new URL('../src/film/konkan-piece.jsx', import.meta.url), 'utf8')).not.toMatch(/\b765\b/)
  })
})

describe('film motion', () => {
  const win = (reduce) => ({
    matchMedia: (q) => ({ matches: reduce && q === '(prefers-reduced-motion: reduce)' }),
  })
  test('autoplays unless the visitor asks for reduced motion', () => {
    expect(filmAutoplay(win(false))).toBe(true)
    expect(filmAutoplay(win(true))).toBe(false)
    expect(filmAutoplay({})).toBe(true)
  })
  test('the film page reads that choice instead of always autoplaying', () => {
    const globals = readFileSync(new URL('../src/film/globals.js', import.meta.url), 'utf8')
    const piece = readFileSync(new URL('../src/film/konkan-piece.jsx', import.meta.url), 'utf8')
    expect(globals).toMatch(/window\.FILM_AUTOPLAY\s*=\s*filmAutoplay\(window\)/)
    expect(piece).toMatch(/<CompositionStage[^>]*autoplay=\{window\.FILM_AUTOPLAY\}/)
  })
  test('the concept line sits in its own band under the top bar, clear of the play bar', () => {
    const html = readFileSync(new URL('../film.html', import.meta.url), 'utf8')
    expect(html).toMatch(/#film\s*\{[^}]*top:\s*calc\(var\(--site-bar-h, 0px\) \+ 22px\)/)
    expect(html).toMatch(/\.concept\s*\{[^}]*top:\s*var\(--site-bar-h, 0px\)/)
    expect(html).not.toMatch(/\.concept\s*\{[^}]*bottom:\s*0/)
  })
  test('inside the case study frame there is no bar, so the band starts at the top again', () => {
    const html = readFileSync(new URL('../film.html', import.meta.url), 'utf8')
    expect(html).toMatch(/html\.embedded\s*\{[^}]*--site-bar-h:\s*0px/)
  })
})

const ROWS = [
  ['CSMT', 0, null, '05:25'],
  ['Dadar', 9, '05:32', '05:34'],
  ['Thane', 33, '05:52', '05:54'],
  ['Panvel', 66, '06:25', '06:27'],
  ['Khed', 239, '08:44', '08:46'],
  ['Ratnagiri', 344, '10:40', '10:45'],
  ['Kankavali', 456, '12:50', '12:52'],
  ['Thivim', 534, '14:20', '14:22'],
  ['Madgaon', 580, '16:00', null],
]

describe('the film’s real data', () => {
  test('the nine halts as the app’s timetable gives them', () => {
    expect(real.rows.map((r) => [r.name, r.km, r.arr, r.dep])).toEqual(ROWS)
  })

  test('title, running days and coaches', () => {
    expect(real.title).toBe('22229 Madgaon Vande Bharat Express')
    expect(real.runsOn).toEqual(['Mon', 'Wed', 'Fri'])
    expect(real.coaches).toEqual(['C7', 'C6', 'E1', 'C5', 'C4', 'C3', 'C2', 'C1'])
    expect(real.coachesLabel).toBe('8 cars · 7 CC + 1 EC')
  })

  test('the tunnel and the viaduct are real, named places between Khed and Ratnagiri', () => {
    expect(real.tunnelName).toBe('Karbude Tunnel')
    expect(real.bridgeName).toBe('Mahalaxmi Viaduct')
  })

  test('the film places as many other trains as it counts at 10:40', () => {
    expect(real.others).toHaveLength(real.networkCount)
    expect(real.others.every((o) => o.arc >= 0 && o.arc <= 1 && (o.dir === 1 || o.dir === -1))).toBe(true)
  })
})

describe('the film’s source', () => {
  const dir = new URL('../src/film/', import.meta.url)
  // the film's own code; real-data.js is generated timetable data (10104 really is on the corridor at 10:40)
  const files = readdirSync(dir).filter((n) => /\.(jsx|js)$/.test(n) && n !== 'real-data.js')

  test('no invented values remain', () => {
    expect(files).toEqual(expect.arrayContaining(['konkan-piece.jsx', 'konkan-world.js', 'animations-v3.jsx', 'tweaks-panel.jsx']))
    for (const f of files) {
      const s = readFileSync(new URL(f, dir), 'utf8')
      if (f.endsWith('.jsx')) expect(s, f).not.toMatch(/\b120\b/) // the 120 km/h section limit
      expect(s, f).not.toContain('10104')
      expect(s, f).not.toContain('Mandovi')
      expect(s, f).not.toContain('+8 min')
      expect(s, f).not.toContain('Section limit')
    }
  })

  test('nothing is loaded from a CDN or compiled at runtime', () => {
    for (const f of files) {
      const s = readFileSync(new URL(f, dir), 'utf8')
      expect(s, f).not.toMatch(/unpkg\.com|jsdelivr|googleapis|@babel\/standalone/)
    }
  })
})
