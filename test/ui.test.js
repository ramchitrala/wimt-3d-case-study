// @vitest-environment happy-dom
import { describe, expect, test } from 'vitest'
import { nextCamera } from '../src/ui/cameras.js'
import { mount as mountControls } from '../src/ui/controls.js'
import { renderCard } from '../src/ui/hud.js'
import { detectSupport, transformDuration } from '../src/ui/support.js'

const fakeWindow = ({ webgl = true, decompression = true } = {}) => ({
  document: { createElement: () => ({ getContext: () => (webgl ? {} : null) }) },
  DecompressionStream: decompression ? class {} : undefined,
  fetch: () => {},
})

describe('transformDuration', () => {
  test('reduced motion skips the list-to-3D bend', () => {
    expect(transformDuration(true)).toBe(0)
    expect(transformDuration(false)).toBe(2200)
  })
})

describe('nextCamera', () => {
  test('cycles chase → cab → side → orbit → chase', () => {
    expect(nextCamera('chase')).toBe('cab')
    expect(nextCamera('cab')).toBe('side')
    expect(nextCamera('side')).toBe('orbit')
    expect(nextCamera('orbit')).toBe('chase')
  })
})

describe('detectSupport', () => {
  test('a browser without WebGL gets the fallback', () => {
    expect(detectSupport(fakeWindow({ webgl: false }))).toEqual({ ok: false, reasons: ['webgl'] })
  })
  test('a browser without DecompressionStream gets the fallback', () => {
    expect(detectSupport(fakeWindow({ decompression: false }))).toEqual({ ok: false, reasons: ['decompression'] })
  })
  test('a capable browser passes', () => {
    expect(detectSupport(fakeWindow())).toEqual({ ok: true, reasons: [] })
  })
})

const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

describe('hud.renderCard: the 3D card in the app style', () => {
  test('running: the next halt, its time, the distance to go and the speed, labelled Replay', () => {
    const t = text(renderCard({ state: 'running', next: { name: 'Ratnagiri', arrMin: 640 }, kmToGo: 101.53, speedKmh: 56.4 }))
    expect(t).toContain('Next: Ratnagiri')
    expect(t).toContain('10:40')
    expect(t).toContain('101.5 km to go')
    expect(t).toContain('56 km/h · Replay')
  })
  test('never shows more than 160 km/h', () => {
    expect(text(renderCard({ state: 'running', next: { name: 'X', arrMin: 600 }, kmToGo: 1, speedKmh: 300 }))).toContain('160 km/h')
  })
  test('at a halt, and after arrival', () => {
    expect(text(renderCard({ state: 'halt', at: { name: 'Ratnagiri', depMin: 645 } }))).toContain('At Ratnagiri')
    expect(text(renderCard({ state: 'arrived', at: { name: 'Madgaon Junction', arrMin: 960 } }))).toContain('Arrived')
  })
  test('says so when the train shape had to be guessed', () => {
    expect(text(renderCard({ state: 'halt', at: { name: 'A', depMin: 1 }, illustrative: true }))).toContain('Train shape illustrative')
    expect(text(renderCard({ state: 'halt', at: { name: 'A', depMin: 1 } }))).not.toContain('illustrative')
  })
  test('escapes names', () => {
    expect(renderCard({ state: 'halt', at: { name: '<b>x</b>', depMin: 1 } })).not.toContain('<b>x</b>')
  })
})

function accessibleName(el) {
  const label = el.getAttribute('aria-label')
  if (label) return label.trim()
  const by = el.getAttribute('aria-labelledby')
  if (by) return by.split(' ').map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim()
  if (el.tagName === 'INPUT') {
    const wrap = el.closest('label')
    if (wrap) return wrap.textContent.trim()
    if (el.id) return (document.querySelector(`label[for="${el.id}"]`)?.textContent ?? '').trim()
    return ''
  }
  return el.textContent.trim()
}

function mounted(on = {}) {
  const root = document.createElement('div')
  document.body.replaceChildren(root)
  const c = mountControls(root, { start: 325, end: 960, on })
  return { root, c }
}

describe('controls.mount: the replay bar and the camera button', () => {
  test('every control is a button or input with an accessible name', () => {
    const { root } = mounted()
    const interactive = root.querySelectorAll('button, input, select, textarea, a[href], [role="button"], [tabindex]')
    expect(interactive.length).toBe(10) // play, 3 speeds, scrubber, camera, 4 cameras
    for (const el of interactive) {
      expect(['BUTTON', 'INPUT']).toContain(el.tagName)
      expect(accessibleName(el), el.outerHTML).not.toBe('')
    }
    expect(root.querySelector('.replaybar').textContent).toContain('Replay · by timetable')
  })

  test('the scrubber follows the clock even while it has focus', () => {
    const { root, c } = mounted()
    const scrub = root.querySelector('.rb-scrub')
    scrub.focus()
    c.update({ playing: true, speed: 60, clockMin: 600, camera: 'chase' })
    expect(scrub.value).toBe('600')
  })

  test('but not while it is being dragged', () => {
    const { root, c } = mounted()
    const scrub = root.querySelector('.rb-scrub')
    scrub.value = '500'
    scrub.dispatchEvent(new Event('pointerdown'))
    c.update({ playing: true, speed: 60, clockMin: 600, camera: 'chase' })
    expect(scrub.value).toBe('500')
    window.dispatchEvent(new Event('pointerup'))
    c.update({ playing: true, speed: 60, clockMin: 610, camera: 'chase' })
    expect(scrub.value).toBe('610')
  })

  test('the camera menu has four cameras; Escape closes it and returns focus to the camera button', () => {
    const picked = []
    const { root } = mounted({ camera: (id) => picked.push(id) })
    const btn = root.querySelector('.cam-btn')
    btn.click()
    const menu = root.querySelector('.cam-menu')
    expect(menu.hidden).toBe(false)
    expect(btn.getAttribute('aria-expanded')).toBe('true')
    expect([...menu.querySelectorAll('.cam-item')].map((b) => b.textContent.trim())).toEqual(['Chase', "Driver's cab", 'Side', 'Orbit'])
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(menu.hidden).toBe(true)
    expect(document.activeElement).toBe(btn)
    btn.click()
    menu.querySelector('[data-camera="orbit"]').click()
    expect(picked).toEqual(['orbit'])
    expect(menu.hidden).toBe(true)
  })

  test('play, speed and scrub reach their handlers', () => {
    const got = []
    const { root } = mounted({ play: () => got.push('play'), speed: (s) => got.push(`speed ${s}`), scrub: (m) => got.push(`scrub ${m}`) })
    root.querySelector('.rb-play').click()
    root.querySelector('[data-speed="10"]').click()
    const scrub = root.querySelector('.rb-scrub')
    scrub.value = '700'
    scrub.dispatchEvent(new Event('input'))
    expect(got).toEqual(['play', 'speed 10', 'scrub 700'])
  })
})

describe('hud.renderCard notes', () => {
  test('a specific note replaces the general one', () => {
    const t = text(renderCard({ state: 'halt', at: { name: 'A', depMin: 1 }, illustrative: true, note: "Locomotive drawn in front: the app's list has none" }))
    expect(t).toContain('Locomotive drawn in front')
    expect(t).not.toContain('Train shape illustrative')
  })
})
