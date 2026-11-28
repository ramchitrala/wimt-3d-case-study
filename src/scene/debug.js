// /prototype?debug=world — the bare 3D world for visual checks.
//   &km=345        place the train at a chainage in km
//   &near=karbude  place it just before a named tunnel or bridge
//   &cam=side      chase | cab | side | orbit | network
//   &xray=1 &quality=low|medium|high
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/600.css'
import { loadPack } from '../data/pack.js'
import { pickQuality } from './quality.js'
import { createWorld } from './world.js'

const q = new URLSearchParams(location.search)
const pack = await loadPack('/data/22229-csmt-mao.pack')
await document.fonts?.ready
const canvas = document.createElement('canvas')
canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;display:block'
document.body.style.margin = '0'
document.body.replaceChildren(canvas)

const gl = document.createElement('canvas').getContext('webgl')
const quality = q.get('quality') ?? pickQuality({
  deviceMemory: navigator.deviceMemory,
  hardwareConcurrency: navigator.hardwareConcurrency,
  maxTextureSize: gl?.getParameter(gl.MAX_TEXTURE_SIZE),
})
const world = createWorld(canvas, pack, { quality })
const features = [...pack.header.tunnels, ...pack.header.bridges]
function chainageFor() {
  if (q.has('km')) return Number(q.get('km')) * 1000
  if (q.has('near')) {
    const f = features.find((x) => x.name && x.name.toLowerCase().includes(q.get('near').toLowerCase()))
    if (f) return Math.max(0, f.fromM - 160)
  }
  return pack.header.stations.find((s) => s.code === 'KHED').chainageM
}
world.setTrain({ chainageM: chainageFor(), speedKmh: 0 })
world.setCamera(q.get('cam') ?? 'chase', { durationMs: 0 })
if (q.get('xray') === '1') world.setXray(true)

let frames = 0
let last = performance.now()
function frame(now) {
  world.resize(innerWidth, innerHeight)
  world.render(now)
  frames++
  if (now - last > 1000) { window.__fps = (frames * 1000) / (now - last); frames = 0; last = now }
  if (world.needsFrame() || q.get('loop') === '1') requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
window.__world = {
  world, pack, quality,
  goKm(km) { world.setTrain({ chainageM: km * 1000, speedKmh: 0 }); requestAnimationFrame(frame) },
  cam(m) { world.setCamera(m, { durationMs: 0 }); requestAnimationFrame(frame) },
}
