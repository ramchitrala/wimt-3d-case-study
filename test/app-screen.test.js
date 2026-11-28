// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test, vi } from 'vitest'
import data from '../public/data/trains.json'
import { pickTrain } from '../src/data/trains.js'
import { createTimeline } from '../src/replay/timeline.js'
import { renderRows, renderShell, statusLine } from '../src/ui/app-screen.js'
import { readParams } from '../src/ui/params.js'
import { start3d } from '../src/ui/view3d.js'

const CONCEPT = 'Concept · not affiliated with Google or Where is my Train'
const NOS = ['22229', '10103', '11003']
const hero = pickTrain(data, '22229')
const tl = createTimeline(hero.stops)
const at = (clockMin) => tl.positionAt(clockMin)
const rows = (html) => {
  const ol = document.createElement('ol')
  ol.innerHTML = html
  return [...ol.querySelectorAll('li.a-row')]
}
const KHED_DEP = 8 * 60 + 46
const RN_ARR = 10 * 60 + 40

describe('readParams', () => {
  test('unknown values fall back to the defaults', () => {
    expect(readParams('?train=99999&view=3d&t=abc&quality=ultra&motion=reduce', NOS)).toEqual({ train: '22229', view: '3d', t: null, quality: null, reduceMotion: true })
  })
  test('known values are kept', () => {
    expect(readParams('?train=11003&view=2d&t=600&quality=low', NOS)).toEqual({ train: '11003', view: '2d', t: 600, quality: 'low', reduceMotion: false })
    expect(readParams('', NOS)).toEqual({ train: '22229', view: '2d', t: null, quality: null, reduceMotion: false })
  })
})

describe('renderShell: the app screen as it is, plus one 3D chip', () => {
  const html = renderShell(hero, { replayDate: data.replayDate })
  const root = document.createElement('div')
  root.innerHTML = html

  test('the app bar names the train as the app does', () => {
    expect(root.querySelector('.a-toolbar').textContent).toContain('22229 - Madgaon Vande Bharat Express')
  })
  test('the chips row has exactly one button, the 3D chip', () => {
    const chips = root.querySelector('.a-chips')
    expect(chips.innerHTML.match(/<button/g)).toHaveLength(1)
    const b = chips.querySelector('button.a-chip.a-chip-3d')
    expect(b.textContent).toBe('3D')
    expect(b.getAttribute('aria-pressed')).toBe('false')
    expect([...chips.querySelectorAll('span.a-chip')].map((s) => s.textContent)).toEqual(['Today', 'Alarm', 'Coach', 'Share'])
  })
  test('the concept label sits under the chips', () => {
    expect(root.querySelector('p.a-concept').textContent).toBe(CONCEPT)
  })
  test('the rest of the screen: days, status, header, rows, stage, Internet/Tower and the replay bar', () => {
    for (const sel of ['.a-days', '.a-status', '.a-header', 'ol.a-rows', '.stage canvas', '.a-bottom', '.replaybar', '.cam', '.card3d', '.attr', 'dialog.credits']) {
      expect(root.querySelector(sel), sel).not.toBeNull()
    }
    expect(root.querySelector('.attr').textContent).toContain('© OpenStreetMap contributors')
    expect(root.querySelector('.attr button').textContent).toBe('Data & credits')
    expect(root.querySelector('dialog.credits').textContent).toContain("Train shapes follow the app's rake and coach list; liveries are illustrative.")
  })
})

describe('renderRows: the live station list', () => {
  test('half an hour after Khed: Khed and earlier are passed, the train is in the Khed row on its way', () => {
    const list = rows(renderRows(hero, at(KHED_DEP + 30)))
    const names = list.map((li) => li.querySelector('.a-st strong').textContent)
    const khed = names.indexOf('Khed')
    expect(list.slice(0, khed + 1).every((li) => li.classList.contains('passed'))).toBe(true)
    expect(list.slice(khed + 1).some((li) => li.classList.contains('passed'))).toBe(false)
    const train = list[khed].querySelector('.a-train')
    const f = Number(train.getAttribute('style').match(/--f:\s*([\d.]+)/)[1])
    expect(f).toBeGreaterThan(0)
    expect(f).toBeLessThan(1)
    expect(list.filter((li) => li.querySelector('.a-train'))).toHaveLength(1)
    expect(list[khed].querySelector('.a-st small').textContent).toBe('239 km')
  })
  test('at a halt the train sits in that row, not yet passed', () => {
    const list = rows(renderRows(hero, at(RN_ARR + 2)))
    const rn = list.find((li) => li.querySelector('.a-st strong').textContent === 'Ratnagiri')
    expect(rn.classList.contains('passed')).toBe(false)
    expect(rn.querySelector('.a-train').getAttribute('style')).toMatch(/--f:\s*0(?![.\d])/)
  })
  test('times are the scheduled ones; the origin shows no arrival and the end no departure', () => {
    const list = rows(renderRows(hero, at(KHED_DEP)))
    expect(list[0].querySelector('.a-t').textContent.trim()).toBe('')
    expect(list[0].querySelector('.a-dep').textContent.trim()).toBe('05:25')
    expect(list.at(-1).querySelector('.a-t').textContent.trim()).toBe('16:00')
    expect(list.at(-1).querySelector('.a-dep').textContent.trim()).toBe('')
  })
})

describe('statusLine', () => {
  test('says where the replay is, as the app status line does', () => {
    expect(statusLine(hero, at(300))).toBe('Replay · Starts at CSMT 05:25')
    expect(statusLine(hero, at(KHED_DEP + 30))).toBe('Replay · Departed Khed 08:46')
    expect(statusLine(hero, at(RN_ARR + 2))).toBe('Replay · At Ratnagiri')
    expect(statusLine(hero, at(tl.end + 5))).toBe('Replay · Arrived at Madgaon Junction 16:00')
  })
})

describe('start3d', () => {
  const pack = { header: {} }
  test('a world that cannot be created gives reason webgl', () => {
    const r = start3d({ canvas: document.createElement('canvas'), pack, train: hero, createWorldImpl: () => { throw new Error('no context') } })
    expect(r).toMatchObject({ ok: false, reason: 'webgl' })
  })
  test('no pack gives reason pack', () => {
    expect(start3d({ canvas: document.createElement('canvas'), pack: null, train: hero, createWorldImpl: () => ({}) })).toMatchObject({ ok: false, reason: 'pack' })
  })
  test('a lost context is held for restoring, and a restored one asks for a redraw', () => {
    const canvas = document.createElement('canvas')
    const onRestore = vi.fn()
    const world = { render() {} }
    const r = start3d({ canvas, pack, train: hero, createWorldImpl: () => world, onRestore })
    expect(r).toEqual({ ok: true, world })
    const lost = new Event('webglcontextlost', { cancelable: true })
    canvas.dispatchEvent(lost)
    expect(lost.defaultPrevented).toBe(true)
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    expect(onRestore).toHaveBeenCalledTimes(1)
  })
})

describe('focus ring', () => {
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
  }
  const contrast = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
  }
  test('the prototype focus ring is the app blue, at least 3:1 on white and on the app background', () => {
    // happy-dom replaces URL, so read by path
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/styles/prototype.css'), 'utf8')
    const focus = css.match(/--focus:\s*(#[0-9a-f]{6})/i)[1].toLowerCase()
    expect(focus).toBe('#1360a5')
    expect(contrast(focus, '#ffffff')).toBeGreaterThanOrEqual(3)
    expect(contrast(focus, '#efefef')).toBeGreaterThanOrEqual(3)
  })
})

describe('the list keeps the train in view, inside the list only', async () => {
  const { keepRowInView } = await import('../src/ui/app-screen.js')
  const list = (scrollTop) => ({ scrollTop, clientHeight: 400 })
  const row = (offsetTop) => ({ offsetTop, offsetHeight: 78 })
  test('a row below the view scrolls up to the bottom edge', () => {
    const l = list(0)
    keepRowInView(l, row(500), 32)
    expect(l.scrollTop).toBe(500 + 78 - 400)
  })
  test('a row hidden under the sticky header scrolls down below it', () => {
    const l = list(300)
    keepRowInView(l, row(310), 32)
    expect(l.scrollTop).toBe(310 - 32)
  })
  test('a visible row leaves the scroll alone', () => {
    const l = list(100)
    keepRowInView(l, row(200), 32)
    expect(l.scrollTop).toBe(100)
  })
  test('the prototype never scrolls the page around it', () => {
    const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/ui/prototype-app.js'), 'utf8')
    expect(src).not.toMatch(/scrollIntoView/)
  })
})

describe('the prototype styles', () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/styles/prototype.css'), 'utf8')
  const escRe = (t) => t.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&')
  const rule = (sel) => css.match(new RegExp(escRe(sel) + '\\s*\\{([^}]*)\\}'))?.[1] ?? ''
  test('the 3D chip looks like its sibling chips: only button resets, no own size or weight', () => {
    const r = rule('.proto .a-chip-3d')
    expect(r).toMatch(/font:\s*inherit/)
    expect(r).toMatch(/background:\s*transparent/)
    expect(r).not.toMatch(/padding|border|font-weight|min-height/)
  })
  test('the credits dialog wraps the attribution text and is sized for a phone', () => {
    expect(rule('.proto dialog.credits pre')).toMatch(/white-space:\s*pre-wrap/)
    expect(rule('.proto dialog.credits pre')).toMatch(/overflow-wrap:\s*anywhere/)
    expect(rule('.proto dialog.credits')).toMatch(/max-width/)
  })
  test('the list is the offset parent for keepRowInView', () => {
    expect(rule('.proto .a-list')).toMatch(/position:\s*relative/)
  })
  test('the page stays inside the safe area (no viewport-fit=cover)', () => {
    const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../prototype.html'), 'utf8')
    expect(html).not.toMatch(/viewport-fit=cover/)
  })
})

describe('navigation in the prototype', async () => {
  const { inertNote, renderAside } = await import('../src/ui/app-screen.js')
  const shell = (embedded) => {
    const d = document.createElement('div')
    d.innerHTML = renderShell(hero, { replayDate: data.replayDate, embedded })
    return d
  }
  test('the app bar ← goes back to the case study', () => {
    const back = shell(false).querySelector('.a-toolbar a.a-back')
    expect(back.getAttribute('href')).toBe('/')
    expect(back.getAttribute('aria-label')).toBe('Back to the case study')
  })
  test('inside the case study frame the ← is not a link, so it cannot load the page inside the frame', () => {
    const d = shell(true)
    expect(d.querySelector('.a-toolbar a.a-back')).toBeNull()
    expect(d.querySelector('.a-toolbar span.a-back')).not.toBeNull()
  })
  test('the app’s other controls say that only 3D is new; 3D itself does not', () => {
    const d = shell(false)
    const chips = [...d.querySelectorAll('.a-chips span.a-chip')]
    expect(chips.map((c) => inertNote(c))).toEqual(Array(4).fill('Only 3D is new in this concept'))
    expect(inertNote(d.querySelector('.a-bottom span'))).toBe('Only 3D is new in this concept')
    expect(inertNote(d.querySelector('.a-chip-3d'))).toBeNull()
    expect(inertNote(d.querySelector('.a-rows'))).toBeNull()
  })
  test('the side panel says what to try and lets you pick a train', () => {
    const d = document.createElement('div')
    d.innerHTML = renderAside(data, '10103')
    const a = d.querySelector('aside.proto-aside')
    expect(a.querySelectorAll('ol.try li').length).toBeGreaterThanOrEqual(3)
    const links = [...a.querySelectorAll('.pick a')]
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/prototype?train=22229', '/prototype?train=10103', '/prototype?train=11003'])
    expect(links.filter((l) => l.getAttribute('aria-current') === 'page').map((l) => l.getAttribute('href'))).toEqual(['/prototype?train=10103'])
    expect(a.textContent).toContain('Only 3D is new in this concept')
    expect(a.textContent).toContain(CONCEPT)
  })
})
