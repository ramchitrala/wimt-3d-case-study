import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, test } from 'vitest'
import { vercelOutput } from '../scripts/vercel-output.mjs'

let dirs = []
function tempDir() {
  const d = mkdtempSync(join(tmpdir(), 'vercel-output-'))
  dirs.push(d)
  return d
}
function write(root, files) {
  for (const [name, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), body)
  }
}
afterEach(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true })
  dirs = []
})

const DIST = {
  'index.html': '<p>page</p>',
  'prototype.html': '<p>prototype</p>',
  'film.html': '<p>film</p>',
  'assets/app-1a2b.js': 'console.log(1)',
  'data/route.pack': Buffer.from([1, 2, 3]),
}

describe('vercelOutput', () => {
  test('copies the built site, and only it, into the prebuilt static folder', () => {
    const dist = tempDir()
    const out = tempDir()
    write(dist, DIST)
    const r = vercelOutput(dist, out)
    const staticDir = join(out, '.vercel/output/static')
    for (const name of Object.keys(DIST)) expect(existsSync(join(staticDir, name))).toBe(true)
    expect(readFileSync(join(staticDir, 'data/route.pack'))).toEqual(Buffer.from([1, 2, 3]))
    expect(r.files).toBe(5)
  })

  test('serves /prototype and /film without .html, and caches hashed assets for a year', () => {
    const dist = tempDir()
    const out = tempDir()
    write(dist, DIST)
    vercelOutput(dist, out)
    const config = JSON.parse(readFileSync(join(out, '.vercel/output/config.json'), 'utf8'))
    expect(config.version).toBe(3)
    expect(config.overrides).toEqual({ 'prototype.html': { path: 'prototype' }, 'film.html': { path: 'film' } })
    const assets = config.routes.find((r) => r.src === '/assets/(.*)')
    expect(assets.headers['cache-control']).toBe('public, max-age=31536000, immutable')
    expect(assets.continue).toBe(true)
    expect(config.routes.at(-1)).toEqual({ handle: 'filesystem' })
  })

  test('a rerun leaves no stale files from an earlier build', () => {
    const dist = tempDir()
    const out = tempDir()
    write(dist, DIST)
    write(out, { '.vercel/output/static/assets/old-9z.js': 'stale', '.vercel/project.json': '{"projectId":"p"}' })
    vercelOutput(dist, out)
    expect(existsSync(join(out, '.vercel/output/static/assets/old-9z.js'))).toBe(false)
    expect(existsSync(join(out, '.vercel/project.json'))).toBe(true) // the project link survives
  })

  test('refuses a folder that is not a built site', () => {
    const dist = tempDir()
    write(dist, { 'README.md': '# not a build' })
    expect(() => vercelOutput(dist, tempDir())).toThrow(/index\.html/)
  })
})
