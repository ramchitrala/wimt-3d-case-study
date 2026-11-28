// @vitest-environment happy-dom
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { loadDenylist, namePatterns } from '../scripts/check-publish.mjs'
import packMeta from '../src/data/pack-meta.json'
import { renderPage } from '../src/page/render.js'

const here = dirname(fileURLToPath(import.meta.url)) // happy-dom replaces URL, so read by path
const html = renderPage()
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const doc = document.createElement('div')
doc.innerHTML = html
const section = (id) => doc.querySelector(`section#${id}`)
const plain = (el) => el.textContent.replace(/\s+/g, ' ').trim()

// Prior art (design §10) and source-attribution links: the only external links the page may carry.
const ALLOWED = [
  'https://github.com/56steve/rail-view',
  'https://rail-view.vercel.app',
  'https://github.com/kishlaykumar94/3d-train-tracker',
  'https://3d-train-tracker.vercel.app',
  'https://github.com/Mohammed-Ashraf-Shaik/where_is_my_train',
  'https://dribbble.com/shots/23459504-IRCTC-Train-Running-Status-UI-Animation',
  'https://www.figma.com/community/file/1321838406175890863/train-finder-app-ui',
  'https://www.openstreetmap.org/copyright',
  'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
  'https://lucide.dev/license',
]

describe('the case study page, rebuilt around one new option', () => {
  test('has the seven sections, in order', () => {
    expect([...doc.querySelectorAll('main > section')].map((s) => s.id)).toEqual(['hero', 'one-option', 'reuses', 'viewer', 'ships-light', 'prior-art', 'credits'])
  })

  test('the hero frames it as a feature of the app as it is', () => {
    const hero = section('hero')
    expect(plain(hero.querySelector('.kicker'))).toBe('A feature concept for Where is my Train')
    expect(plain(hero.querySelector('h1'))).toBe('Your train. In 3D.')
    expect(plain(hero.querySelector('.lede'))).toContain('one new option on the tracking screen the app already has')
  })

  test('one new option: today, the same screen with the 3D chip, then the 3D view', () => {
    const s = section('one-option')
    expect([...s.querySelectorAll('.step h3')].map(plain)).toEqual(['Today', 'With one new option', 'Tap 3D'])
    expect(s.innerHTML).toContain('Recreated from the app, v7.1.5')
    expect(s.innerHTML).toContain('a-chip-3d')
    expect(plain(s)).toContain('Concept · the only new control')
    expect(s.querySelector('iframe').getAttribute('src')).toBe('/prototype?view=3d')
    expect(s.querySelector('img.still').getAttribute('src')).toBe('/shots/3d-view.png')
    expect(plain(s.querySelector('a[href="/prototype?view=3d"]'))).toBe('Open the 3D view')
  })

  test('built from what the app already has: the seven rows', () => {
    const rows = [...section('reuses').querySelectorAll('table th[scope="row"]')].map(plain)
    expect(rows).toEqual([
      'Timetable for every train',
      'Stations and their positions',
      'Train type, rake and coach order',
      'Live status, GPS and cell-tower location',
      'Offline download',
      'The tracking screen',
      'New: a terrain strip and a small renderer',
    ])
  })

  test('the reuses section shows the app’s own coach, cell-tower and inside-train screens', () => {
    const t = plain(section('reuses'))
    expect(t).toMatch(/C7.*C6.*E1.*C5.*C4.*C3.*C2.*C1/)
    expect(t).toContain('Cell Tower (Use Inside Train Only)')
    expect(t).toContain('kmph')
  })

  test('try it with three trains, each drawn from the app data', () => {
    const v = section('viewer')
    for (const no of ['22229', '10103', '11003']) expect(v.querySelector(`a[href="/prototype?train=${no}"]`), no).not.toBeNull()
    expect(plain(v)).toContain("Each train is drawn from its rake and coach list in the app's data. Liveries are illustrative.")
  })

  test('the pack rides with the app’s existing offline download', () => {
    const t = plain(section('ships-light'))
    expect(t).toContain("the app's existing offline download")
    expect(t).not.toContain('Ready for offline')
  })

  test('credits name the monsoon timetable', () => {
    expect(plain(section('credits'))).toContain('monsoon timetable')
  })

  test('the redesign is gone', () => {
    for (const h of ['What travellers run into', 'One page, four sources', 'What this could grow into', 'Six frustrations']) expect(text).not.toContain(h)
    expect(html).not.toContain('class="pair"')
  })

  test('credits OpenStreetMap and states the yardsticks and the measured pack size', () => {
    expect(text).toContain('© OpenStreetMap contributors')
    expect(text).toMatch(/28,874,201|about 29 MB/)
    expect(text).toMatch(/4,972,850|about 5 MB/)
    expect(text).toContain(packMeta.bytes.toLocaleString('en-US'))
  })

  test('every external link is prior art or a source attribution', () => {
    const hrefs = [...html.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1])
    expect(hrefs.length).toBeGreaterThan(5)
    for (const h of hrefs) expect(ALLOWED, h).toContain(h)
  })

  test('embeds the film with its caption and links the prototype', () => {
    expect(html).toContain('src="/film"')
    expect(text).toContain("Concept film · scenery stylized · numbers from the app's timetable (Sept 2026)")
    expect(html).toContain('href="/prototype"')
  })

  // the names come from the private denylist (scripts/publish-denylist.json); the public copy has none to check
  test.skipIf(loadDenylist().length === 0)('names no internals of the app', () => {
    for (const { token, re } of namePatterns(loadDenylist())) expect(re.test(html), token).toBe(false)
  })
})

describe('link previews and stills', () => {
  const index = readFileSync(join(here, '../index.html'), 'utf8')
  const meta = (attr, name) => index.match(new RegExp(`<meta ${attr}="${name}" content="([^"]+)"`))?.[1]
  const size = (file) => {
    const b = readFileSync(join(here, '../public', file))
    expect(b.subarray(1, 4).toString('latin1')).toBe('PNG')
    return [b.readUInt32BE(16), b.readUInt32BE(20)]
  }

  test('the page carries absolute link-preview tags for a large card', () => {
    expect(meta('property', 'og:url')).toBe('https://wimt-3d-case-study.vercel.app/')
    expect(meta('property', 'og:image')).toBe('https://wimt-3d-case-study.vercel.app/og-card.png')
    expect(meta('property', 'og:image:width')).toBe('1200')
    expect(meta('property', 'og:image:height')).toBe('630')
    expect(meta('name', 'twitter:card')).toBe('summary_large_image')
    expect(meta('name', 'description')).not.toMatch(/redesign|six fixes/i)
    expect(meta('property', 'og:description')).not.toMatch(/redesign|six fixes/i)
  })

  test('the preview card and the 3D still exist at their sizes', () => {
    expect(existsSync(join(here, '../public/og-card.png'))).toBe(true)
    expect(size('og-card.png')).toEqual([1200, 630])
    expect(size('shots/3d-view.png')).toEqual([360, 640])
  })
})

describe('review fixes on the page', () => {
  test('the 3D still describes what it shows', () => {
    const alt = doc.querySelector('#one-option img.still').getAttribute('alt')
    expect(alt).toContain('Karbude')
    expect(alt).not.toContain('near Khed')
  })
  test('every data file the site publishes is one the site loads', () => {
    const files = readdirSync(join(here, '../public/data'))
    const src = ['ui/prototype-app.js', 'scene/debug.js'].map((f) => readFileSync(join(here, '../src', f), 'utf8')).join('\n')
    for (const f of files) expect(src, f).toContain(`/data/${f}`)
  })
  test('the frame-rate claim says what it was measured on', () => {
    expect(text).toMatch(/30 fps or better on the low tier[^.]*8-car trainset[^.]*24-vehicle/)
  })
})

describe('navigation and theme on the case study', () => {
  test('the shared top bar comes first, marking the case study', () => {
    const top = doc.querySelector('header.site-bar')
    expect(top).not.toBeNull()
    expect(top.querySelector('a[aria-current="page"]').getAttribute('href')).toBe('/')
  })
  test('section links at the top lead to each part', () => {
    const links = [...doc.querySelectorAll('nav.section-links a')].map((a) => a.getAttribute('href'))
    expect(links).toEqual(['#one-option', '#reuses', '#viewer', '#ships-light', '#prior-art', '#credits'])
  })
  test('the page is shorter: under 700 words of prose besides the phone screens and the licence text', () => {
    const main = doc.querySelector('main.page').cloneNode(true)
    main.querySelectorAll('.ph, pre, iframe, figure.film').forEach((e) => e.remove())
    expect(main.textContent.trim().split(/\s+/).length).toBeLessThan(700)
  })
  test('the page loads the app theme and Roboto, not the old serif style', () => {
    const js = readFileSync(join(here, '../src/page/main.js'), 'utf8')
    expect(js).toContain("import '@fontsource/roboto/400.css'")
    expect(js).toContain("import '../styles/site.css'")
    expect(js).not.toMatch(/classical\.css|cormorant|lora|ibm-plex|tokens\.css/)
    const css = readFileSync(join(here, '../src/styles/page.css'), 'utf8')
    expect(css).toMatch(/var\(--app-primary\)/)
    expect(css).not.toMatch(/Cormorant|Lora|--color-accent|--font-heading/)
  })
  test('side by side, the three phones are laid out at the full 360 px and drawn smaller, so the chip row with 3D stays whole', () => {
    const css = readFileSync(join(here, '../src/styles/page.css'), 'utf8')
    const wide = css.slice(css.indexOf('@media (min-width: 1100px)'))
    expect(wide).toMatch(/\.step \.ph,\s*\.phone-live\s*\{[^}]*width:\s*360px[^}]*zoom:\s*0\.87/)
  })
  test('on a narrow phone the 3D chip on the still screens wraps to a new row instead of being cut off', () => {
    const css = readFileSync(join(here, '../src/styles/page.css'), 'utf8')
    expect(css).toMatch(/\.page \.ph \.a-chips\s*\{[^}]*flex-wrap:\s*wrap/)
  })
  test('the base link and text styles carry no class weight, so the hero buttons and the kicker keep their own look', () => {
    const css = readFileSync(join(here, '../src/styles/page.css'), 'utf8')
    expect(css).toMatch(/:where\(\.page\) a \{/)
    expect(css).not.toMatch(/^\.page (a|p|li|td|th|h[1-3])\b/m)
  })
})
