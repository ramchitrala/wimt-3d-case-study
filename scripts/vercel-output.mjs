// Turns the built site into Vercel's prebuilt output, so a deploy uploads only built files:
// <out>/.vercel/output/static holds dist, and config.json serves /prototype and /film without .html.
// Usage: node scripts/vercel-output.mjs dist <out>, then `vercel deploy --prebuilt` from <out>.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const CONFIG = {
  version: 3,
  overrides: { 'prototype.html': { path: 'prototype' }, 'film.html': { path: 'film' } },
  routes: [
    // File names under /assets carry a content hash, so a cached copy never goes stale.
    { src: '/assets/(.*)', headers: { 'cache-control': 'public, max-age=31536000, immutable' }, continue: true },
    { handle: 'filesystem' },
  ],
}

function countFiles(dir) {
  let n = 0
  for (const e of readdirSync(dir, { withFileTypes: true })) n += e.isDirectory() ? countFiles(join(dir, e.name)) : 1
  return n
}

export function vercelOutput(distDir, outDir) {
  const dist = resolve(distDir)
  if (!existsSync(join(dist, 'index.html'))) throw new Error(`${dist} has no index.html; run the build first`)
  const output = join(resolve(outDir), '.vercel', 'output')
  rmSync(output, { recursive: true, force: true }) // only the output; a .vercel/project.json link stays
  mkdirSync(output, { recursive: true })
  cpSync(dist, join(output, 'static'), { recursive: true })
  writeFileSync(join(output, 'config.json'), JSON.stringify(CONFIG, null, 2) + '\n')
  return { output, files: countFiles(join(output, 'static')) }
}

const self = fileURLToPath(import.meta.url)
const invoked = process.argv[1] ? resolve(process.argv[1]) : ''
const isMain = process.platform === 'win32' ? self.toLowerCase() === invoked.toLowerCase() : self === invoked
if (isMain) {
  const [dist = 'dist', out] = process.argv.slice(2)
  if (!out) {
    console.error('usage: node scripts/vercel-output.mjs <dist> <out>')
    process.exit(2)
  }
  const r = vercelOutput(dist, out)
  console.log(`vercel-output: ${r.files} files in ${r.output}`)
}
