// Checks the built site before it is published: no internal names, no CDN URLs, the concept label on
// every page, and the prototype's first load within budget. Run as `node scripts/check-publish.mjs dist`.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, join, posix, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

// The names that must never ship are not written here: they live in scripts/publish-denylist.json, which is
// kept only in the private copy of this project. Without that file there are no names to look for (the check
// says so), and every other check still runs.
export const DENYLIST_FILE = join(dirname(fileURLToPath(import.meta.url)), 'publish-denylist.json')
export function loadDenylist(file = DENYLIST_FILE) {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
}
export const CDNS = ['unpkg.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com']
export const CONCEPT = 'Concept · not affiliated with Google or Where is my Train'
export const PAGES = { '/': 'index.html', '/prototype': 'prototype.html', '/film': 'film.html' }
export const BUDGET = 3_145_728

const TEXT = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.txt', '.xml', '.map', '.md', '.webmanifest'])
const SKIPPED_FONTS = new Set(['.woff', '.ttf', '.otf', '.eot']) // browsers that read woff2 never fetch these

// Short names (under 7 characters) are matched as whole words, so ordinary words that merely contain them
// pass; longer names and stems are matched anywhere.
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
export function namePatterns(names) {
  return names.map((token) => {
    const whole = token.length < 7
    const left = whole && /^[a-z]/i.test(token) ? '(?<![a-z])' : ''
    const right = whole && /[a-z]$/i.test(token) ? '(?![a-z])' : ''
    return { token, re: new RegExp(left + escape(token) + right, 'i') }
  })
}

function walk(dir, root = dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full, root, out)
    else out.push(relative(root, full).split(sep).join('/'))
  }
  return out
}

// The text a published file exposes: whole text files, and the JSON header of a route pack.
export function exposedText(dist, name) {
  const ext = extname(name).toLowerCase()
  if (TEXT.has(ext)) return readFileSync(join(dist, name), 'utf8')
  if (ext === '.pack') {
    const raw = gunzipSync(readFileSync(join(dist, name)))
    if (raw.toString('latin1', 0, 4) !== 'WIMT') throw new Error('not a route pack')
    return raw.toString('utf8', 8, 8 + raw.readUInt32LE(4))
  }
  return null
}

// Resolves a reference found in `from` (a dist-relative path) to a dist-relative path, or null.
function resolveRef(dist, from, ref) {
  const clean = ref.trim().replace(/^['"]|['"]$/g, '').split(/[?#]/)[0]
  if (!clean || /^(?:[a-z]+:|\/\/)/i.test(clean)) return null
  const path = clean.startsWith('/') ? clean.slice(1)
    : clean.startsWith('assets/') ? clean
    : posix.normalize(posix.join(posix.dirname(from), clean))
  return existsSync(join(dist, path)) && statSync(join(dist, path)).isFile() ? path : null
}

// Bytes a visitor downloads on the first load of /prototype: the HTML, every script and stylesheet it
// pulls in (static and lazy chunks), the woff2 fonts and images those stylesheets name, and the data
// files the scripts fetch.
export function prototypeFirstLoad(dist) {
  const seen = new Set(['prototype.html'])
  const queue = ['prototype.html']
  const add = (from, ref) => {
    const path = resolveRef(dist, from, ref)
    if (!path || seen.has(path) || SKIPPED_FONTS.has(extname(path).toLowerCase())) return
    seen.add(path)
    queue.push(path)
  }
  while (queue.length) {
    const name = queue.shift()
    const ext = extname(name).toLowerCase()
    if (!['.html', '.js', '.mjs', '.css'].includes(ext)) continue
    const text = readFileSync(join(dist, name), 'utf8')
    if (ext === '.html') for (const m of text.matchAll(/(?:src|href)="([^"]+)"/g)) add(name, m[1])
    if (ext === '.css') for (const m of text.matchAll(/url\(([^)]+)\)/g)) add(name, m[1])
    if (ext === '.js' || ext === '.mjs') {
      for (const m of text.matchAll(/["'`]((?:\.{1,2}\/|\/)?[\w./-]+\.(?:js|mjs|css))["'`]/g)) add(name, m[1])
      for (const m of text.matchAll(/["'`](\/data\/[\w./-]+)["'`]/g)) add(name, m[1])
    }
  }
  let bytes = 0
  for (const path of seen) bytes += statSync(join(dist, path)).size
  return bytes
}

export function checkPublish(distDir, { denylist = loadDenylist() } = {}) {
  const dist = resolve(distDir)
  const problems = []
  const PATTERNS = namePatterns(denylist)
  for (const name of walk(dist)) {
    for (const { token, re } of PATTERNS) {
      if (re.test(name)) problems.push(`forbidden name "${token}" in file name ${name}`)
    }
    let text
    try {
      text = exposedText(dist, name)
    } catch (e) {
      problems.push(`cannot read ${name}: ${e.message}`)
      continue
    }
    if (text == null) continue
    const where = extname(name) === '.pack' ? `${name} (pack header)` : name
    for (const { token, re } of PATTERNS) if (re.test(text)) problems.push(`forbidden name "${token}" in ${where}`)
    const lower = text.toLowerCase()
    for (const cdn of CDNS) if (lower.includes(cdn)) problems.push(`CDN URL "${cdn}" in ${where}`)
  }
  for (const [route, file] of Object.entries(PAGES)) {
    const path = join(dist, file)
    if (!existsSync(path)) problems.push(`page ${route} (${file}) is missing`)
    else if (!readFileSync(path, 'utf8').includes(CONCEPT)) problems.push(`concept label missing on ${route} (${file})`)
  }
  const prototypeBytes = existsSync(join(dist, PAGES['/prototype'])) ? prototypeFirstLoad(dist) : 0
  if (prototypeBytes > BUDGET) {
    problems.push(`/prototype first load is ${prototypeBytes.toLocaleString('en-US')} bytes, over the ` +
      `${BUDGET.toLocaleString('en-US')}-byte budget`)
  }
  return { ok: problems.length === 0, problems, prototypeBytes, namesChecked: denylist.length }
}

const self = fileURLToPath(import.meta.url)
const invoked = process.argv[1] ? resolve(process.argv[1]) : ''
const isMain = process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked
if (isMain) {
  const result = checkPublish(process.argv[2] || 'dist')
  if (!result.namesChecked) console.warn('check-publish: no denylist file, so there were no internal names to look for')
  if (!result.ok) {
    for (const p of result.problems) console.error(`check-publish: ${p}`)
    process.exit(1)
  }
  console.log(`check-publish: ok (/prototype first load ${result.prototypeBytes.toLocaleString('en-US')} of ` +
    `${BUDGET.toLocaleString('en-US')} bytes)`)
}
