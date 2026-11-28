import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, extname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { afterEach, describe, expect, test } from 'vitest'
import { BUDGET, DENYLIST_FILE, checkPublish, exposedText, loadDenylist, namePatterns } from '../scripts/check-publish.mjs'

const LABEL = 'Concept · not affiliated with Google or Where is my Train'
// Made-up names for the tests; the real list lives only in the private copy (scripts/publish-denylist.json).
const NAMES = ['zorb', 'quixel', '.zz', 'blorpstem', 'WidgetBridge']
let dirs = []

function pack(header) {
  const json = Buffer.from(JSON.stringify(header))
  const len = Buffer.alloc(4)
  len.writeUInt32LE(json.length)
  return gzipSync(Buffer.concat([Buffer.from('WIMT'), len, json, Buffer.alloc(16)]))
}

// A small dist that passes every check; each test plants one problem in it.
function fixture(overrides = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'check-publish-'))
  dirs.push(dir)
  const files = {
    'index.html': `<!doctype html><title>Case study</title><p>${LABEL}</p><script type="module" src="/assets/index-a1.js"></script>`,
    'prototype.html': `<!doctype html><link rel="stylesheet" href="/assets/proto-b2.css"><p>${LABEL}</p><script type="module" src="/assets/proto-c3.js"></script><link rel="modulepreload" href="/assets/three-d4.js">`,
    'film.html': `<!doctype html><p class="concept">${LABEL}</p><script type="module" src="/assets/film-e5.js"></script>`,
    'assets/index-a1.js': 'console.log("page")',
    'assets/proto-c3.js': 'import "./three-d4.js";const P="/data/route.pack",T="/data/trains.json";fetch(P);fetch(T)',
    'assets/three-d4.js': 'export const three = 1',
    'assets/proto-b2.css': '@font-face{src:url(/assets/plex-latin-400.woff2) format("woff2"),url(/assets/plex-latin-400.woff) format("woff")}',
    'assets/plex-latin-400.woff2': Buffer.alloc(20_000),
    'assets/plex-latin-400.woff': Buffer.alloc(30_000),
    'assets/film-e5.js': 'console.log("film")',
    'data/route.pack': pack({ version: 1, rows: 3, stations: ['CSMT', 'Madgaon'] }),
    'data/trains.json': '[{"no":"22229"}]',
    ...overrides,
  }
  for (const [name, body] of Object.entries(files)) {
    if (body === null) continue
    mkdirSync(dirname(join(dir, name)), { recursive: true })
    writeFileSync(join(dir, name), body)
  }
  return dir
}

afterEach(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true })
  dirs = []
})

describe('checkPublish', () => {
  test('a clean build passes', () => {
    const r = checkPublish(fixture())
    expect(r.problems).toEqual([])
    expect(r.ok).toBe(true)
  })

  test('an internal name in a bundle fails the build', () => {
    const r = checkPublish(fixture({ 'assets/index-a1.js': 'const x="zorb";console.log(x)' }), { denylist: NAMES })
    expect(r.ok).toBe(false)
    expect(r.problems.join('\n')).toMatch(/zorb.*assets\/index-a1\.js/)
  })

  test('a CDN URL fails the build', () => {
    const r = checkPublish(fixture({ 'film.html': `<p class="concept">${LABEL}</p><script src="https://unpkg.com/react@18"></script>` }))
    expect(r.ok).toBe(false)
    expect(r.problems.join('\n')).toMatch(/unpkg\.com.*film\.html/)
  })

  test('internal names are caught in file names and inside the route pack header', () => {
    const r = checkPublish(fixture({
      'assets/quixel-f6.js': 'export {}',
      'data/route.pack': pack({ version: 1, source: 'zorb table' }),
    }), { denylist: NAMES })
    expect(r.ok).toBe(false)
    const all = r.problems.join('\n')
    expect(all).toMatch(/quixel.*assets\/quixel-f6\.js/)
    expect(all).toMatch(/zorb.*data\/route\.pack/)
  })

  test('short names match as whole words; stems and longer names match anywhere', () => {
    const clean = checkPublish(fixture({ 'assets/index-a1.js': 'el.zzapshot();const zorbitz=1;"Quixeland"' }), { denylist: NAMES })
    expect(clean.problems).toEqual([])
    const dirty = checkPublish(fixture({ 'assets/index-a1.js': '"timetable.zz";"was blorpstemmed";"WidgetBridgeFactory"' }), { denylist: NAMES })
    const all = dirty.problems.join('\n')
    expect(all).toMatch(/\.zz/)
    expect(all).toMatch(/blorpstem/)
    expect(all).toMatch(/WidgetBridge/)
  })

  test('without a denylist the name check says it found nothing to look for, and the other checks still run', () => {
    expect(loadDenylist(join(tmpdir(), 'no-such-denylist.json'))).toEqual([])
    const r = checkPublish(fixture({ 'film.html': `<p class="concept">${LABEL}</p><script src="https://unpkg.com/react@18"></script>` }), { denylist: [] })
    expect(r.namesChecked).toBe(0)
    expect(r.problems.join('\n')).toMatch(/unpkg\.com/)
  })

  test('every page must carry the concept label', () => {
    const r = checkPublish(fixture({ 'prototype.html': '<!doctype html><script type="module" src="/assets/proto-c3.js"></script>' }))
    expect(r.ok).toBe(false)
    expect(r.problems.join('\n')).toMatch(/concept label.*\/prototype/)
  })

  test('the prototype first load counts HTML, its chunks, woff2 fonts and the data it fetches', () => {
    const r = checkPublish(fixture())
    expect(r.prototypeBytes).toBeGreaterThan(20_000)
    expect(r.prototypeBytes).toBeLessThan(50_000) // the .woff fallback is never fetched
  })

  test('a prototype first load over 3 MB fails the build', () => {
    const r = checkPublish(fixture({ 'data/trains.json': `[${'0,'.repeat(BUDGET / 2)}0]` }))
    expect(BUDGET).toBe(3_145_728)
    expect(r.ok).toBe(false)
    expect(r.problems.join('\n')).toMatch(/budget/)
  })
})

// The guard that keeps the public copy safe: none of the private names may appear anywhere in the site's own
// files (code, tests, data, pages) except the denylist file itself. Skipped where there is no denylist.
describe('the site names none of the app internals', () => {
  const names = loadDenylist()
  const site = join(dirname(fileURLToPath(import.meta.url)), '..')
  const SKIP_DIRS = new Set(['node_modules', 'dist', '.vercel', 'coverage'])
  const TEXT = new Set(['.js', '.mjs', '.jsx', '.json', '.html', '.css', '.md', '.txt', '.svg'])
  const files = (dir, out = []) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) files(join(dir, e.name), out) } else out.push(relative(site, join(dir, e.name)).split(sep).join('/'))
    }
    return out
  }
  test.skipIf(names.length === 0)('no file outside the private denylist contains a listed name', () => {
    const own = relative(site, DENYLIST_FILE).split(sep).join('/')
    const found = []
    for (const name of files(site)) {
      if (name === own) continue
      const ext = extname(name).toLowerCase()
      const body = ext === '.pack' ? exposedText(site, name) : TEXT.has(ext) ? readFileSync(join(site, name), 'utf8') : null
      for (const { token, re } of namePatterns(names)) {
        if (re.test(name) || (body && re.test(body))) found.push(`${token} in ${name}`)
      }
    }
    expect(found).toEqual([])
    expect(existsSync(DENYLIST_FILE)).toBe(true)
  })
})
