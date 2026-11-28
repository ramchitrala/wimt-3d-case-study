// Captures a page of the running dev server as a PNG at an exact CSS size, with the Chrome already
// installed (headless, a throwaway profile). Used once for the link-preview card and the 3D still; not
// part of the build.
// usage: node scripts/capture.mjs <url> <width>x<height> <out.png> [--wait=6000] [--scale=1] [--profile=<dir>]
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9333
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const [url, size, out, ...rest] = process.argv.slice(2)
if (!url || !/^\d+x\d+$/.test(size ?? '') || !out) {
  console.error('usage: node scripts/capture.mjs <url> <width>x<height> <out.png> [--wait=ms] [--scale=n] [--profile=dir]')
  process.exit(2)
}
const opt = Object.fromEntries(rest.map((a) => a.replace(/^--/, '').split('=')))
const [width, height] = size.split('x').map(Number)
const profile = opt.profile ?? mkdtempSync(join(tmpdir(), 'capture-'))
const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--no-default-browser-check', '--disable-background-networking', '--disable-component-update', '--disable-sync',
  '--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank',
], { stdio: 'ignore' })

async function pageSocket() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      const page = list.find((t) => t.type === 'page')
      if (page) return page.webSocketDebuggerUrl
    } catch {
      // Chrome is still starting
    }
    await sleep(250)
  }
  throw new Error('Chrome did not start')
}

try {
  const ws = new WebSocket(await pageSocket())
  await new Promise((r) => ws.addEventListener('open', r, { once: true }))
  let id = 0
  const pending = new Map()
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data)
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m)
      pending.delete(m.id)
    }
  })
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const i = ++id
    pending.set(i, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)))
    ws.send(JSON.stringify({ id: i, method, params }))
  })
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: Number(opt.scale ?? 1), mobile: width < 600 })
  await send('Page.enable')
  await send('Page.navigate', { url })
  await sleep(Number(opt.wait ?? 6000))
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(out, Buffer.from(data, 'base64'))
  ws.close()
  console.log(`capture: ${out} (${width}x${height})`)
} finally {
  chrome.kill()
  if (!opt.profile) setTimeout(() => rmSync(profile, { recursive: true, force: true }), 800)
}
