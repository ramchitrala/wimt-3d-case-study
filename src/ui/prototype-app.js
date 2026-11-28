// /prototype: the app's tracking screen for one of three trains (22229, 10103 or 11003), with one new
// chip, 3D. The list plays a replay of the train's timetable; 3D draws the same replay on the route.
// The screen renders from trains.json first and the route pack loads in the background, so the list
// works even where 3D cannot.
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '../styles/site.css'
import '../styles/screens.css'
import '../styles/prototype.css'
import { loadPack } from '../data/pack.js'
import { halts, loadTrains, pickTrain } from '../data/trains.js'
import { createTimeline } from '../replay/timeline.js'
import { pickQuality } from '../scene/quality.js'
import { mountSiteBar } from '../site/nav.js'
import { inertNote, keepRowInView, renderAside, renderCredits, renderRows, renderShell, statusLine } from './app-screen.js'
import { cameraLabel, nextCamera } from './cameras.js'
import { mount as mountControls } from './controls.js'
import { renderCard } from './hud.js'
import { readParams } from './params.js'
import { detectSupport, prefersReducedMotion, transformDuration } from './support.js'
import { start3d } from './view3d.js'

const PACK_URL = '/data/22229-csmt-mao.pack'
const TRAINS_URL = '/data/trains.json'
const CONCEPT = 'Concept · not affiliated with Google or Where is my Train'
const REASONS = {
  webgl: 'this browser has no WebGL',
  decompression: "this browser can't unpack the 3D data",
  'no-decompression': "this browser can't unpack the 3D data",
  http: "the 3D data didn't load",
  'bad-magic': "the 3D data didn't load",
  pack: "the 3D data didn't load",
}
const app = document.getElementById('app')

// The world debug view is a development aid; production builds leave it out.
if (import.meta.env.DEV && new URLSearchParams(location.search).get('debug') === 'world') import('../scene/debug.js')
else boot()

async function boot() {
  // Framed in the case study, the page is just the app screen; on its own it gets the site's top bar at once,
  // before the train data, so a slow or failed load still leaves the way back to the case study.
  const embedded = mountSiteBar('prototype')
  let data
  try {
    data = await loadTrains(TRAINS_URL)
  } catch {
    app.innerHTML = `<p class="loading">The timetable could not be loaded. Check the connection and reload.<br>${CONCEPT}</p>`
    return
  }
  start(data, embedded)
}

function start(data, embedded) {
  const params = readParams(location.search, data.trains.map((t) => t.no))
  const train = pickTrain(data, params.train)
  const stops = train.stops
  const haltList = halts(train)
  const timeline = createTimeline(stops)
  const reduced = params.reduceMotion || prefersReducedMotion()
  const bend = transformDuration(reduced)
  const abs = (s, key) => s.day * 1440 + s[key]
  const clampClock = (m) => Math.min(Math.max(m, timeline.start), timeline.end)
  // The replay opens where the 3D view shows most: leaving Khed for the tunnels before Ratnagiri, for a
  // train that stops at Khed; otherwise at its first departure.
  const khed = haltList.find((s) => s.code === 'KHED')
  const openAt = clampClock(params.t ?? (khed ? abs(khed, 'depMin') : timeline.start))

  // On its own, the page also gets the side panel next to the phone (shown on a computer).
  if (!embedded) document.querySelector('.proto-layout')?.insertAdjacentHTML('beforeend', renderAside(data, train.no))
  app.className = 'app proto'
  app.dataset.mode = '2d'
  app.innerHTML = renderShell(train, { replayDate: data.replayDate, embedded })
  const $ = (sel) => app.querySelector(sel)
  const chip3d = $('.a-chip-3d')
  const canvas = $('canvas')
  const state = { clockMin: openAt, playing: false, speed: 60, mode: '2d', camera: 'chase', tunnel: null }

  // ---------------------------------------------------------------- 3D: the pack loads in the background
  const support = detectSupport(window)
  let unavailable = support.ok ? null : support.reasons
  let pack = null
  const packReady = support.ok
    ? loadPack(PACK_URL)
      .then((p) => {
        pack = p
        $('.credits-data').innerHTML = renderCredits(p.header.attributions)
        return p
      })
      .catch((e) => {
        unavailable = [e.reason ?? 'http']
        return null
      })
    : Promise.resolve(null)
  let world = null
  let starting = false
  const reasonText = (reasons) => [...new Set(reasons.map((r) => REASONS[r] ?? r))].join(' and ')

  function qualityNow() {
    if (params.quality) return params.quality
    let maxTextureSize
    try {
      const gl = document.createElement('canvas').getContext('webgl')
      maxTextureSize = gl?.getParameter(gl.MAX_TEXTURE_SIZE)
      gl?.getExtension('WEBGL_lose_context')?.loseContext() // a probe only; give the context back
    } catch {
      maxTextureSize = undefined
    }
    return pickQuality({
      deviceMemory: navigator.deviceMemory,
      hardwareConcurrency: navigator.hardwareConcurrency,
      maxTextureSize,
      coarsePointer: matchMedia('(pointer: coarse)').matches,
    })
  }

  async function toggle3d() {
    if (state.mode === '3d') return setMode('2d')
    if (unavailable) return snack(`3D isn't available here: ${reasonText(unavailable)}`)
    if (!world) {
      if (starting) return
      starting = true
      if (!pack) {
        snack('Loading 3D…', 0)
        await packReady
      }
      if (!pack) {
        starting = false
        return snack(`3D isn't available here: ${reasonText(unavailable ?? ['pack'])}`)
      }
      const r = start3d({
        canvas, pack, train, quality: qualityNow(), reducedMotion: reduced,
        onRestore: () => { snack('3D is back'); schedule() },
      })
      starting = false
      if (!r.ok) {
        unavailable = [r.reason]
        return snack(`3D isn't available here: ${reasonText(unavailable)}`)
      }
      world = r.world
      canvas.addEventListener('webglcontextlost', () => snack('3D paused: the graphics context was lost', 0))
      world.setTrain(timeline.positionAt(state.clockMin))
      hideSnack()
    }
    setMode('3d')
  }

  // ---------------------------------------------------------------- controls
  const controls = mountControls(app, {
    start: timeline.start,
    end: timeline.end,
    on: {
      play: () => togglePlay(),
      speed: (s) => { state.speed = s; sync() },
      scrub: (m) => setClock(m),
      camera: (c) => setCamera(c),
    },
  })
  chip3d.addEventListener('click', () => toggle3d())
  app.addEventListener('click', (e) => {
    const note = inertNote(e.target)
    if (note) snack(note, 1800)
  })
  $('.credits-btn').addEventListener('click', () => $('dialog.credits').showModal())
  window.addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, button, dialog') || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'c' && state.mode === '3d' && world) setCamera(nextCamera(state.camera))
    if (e.key === ' ') { e.preventDefault(); togglePlay() }
  })

  function setClock(m) {
    state.clockMin = clampClock(m)
    sync()
  }
  function togglePlay() {
    if (!state.playing && state.clockMin >= timeline.end) state.clockMin = openAt
    state.playing = !state.playing
    sync()
  }
  function setCamera(c) {
    state.camera = c
    world?.setCamera(c)
    snack(cameraLabel(c), 1400)
    sync()
  }
  let bendUntil = 0
  function setMode(m) {
    if (m === state.mode) return
    state.mode = m
    app.dataset.mode = m
    chip3d.setAttribute('aria-pressed', String(m === '3d'))
    if (m === '3d') {
      layout()
      world.setCamera('overhead', { durationMs: 0 })
      world.render(performance.now())
      world.setCamera(state.camera, { durationMs: bend })
      bendUntil = performance.now() + bend
    } else {
      controls.closeMenu()
      showTrainRow()
    }
    sync()
  }
  function showTrainRow() {
    const row = $('.a-rows .a-train')?.closest('li')
    if (row && state.mode === '2d') keepRowInView($('.a-list'), row, $('.a-header').offsetHeight)
  }

  let snackTimer = 0
  function snack(text, ms = 2800) {
    const s = $('.snack')
    s.textContent = text
    s.hidden = false
    clearTimeout(snackTimer)
    if (ms) snackTimer = setTimeout(hideSnack, ms)
  }
  function hideSnack() {
    clearTimeout(snackTimer)
    $('.snack').hidden = true
  }
  const tunnelName = (t) => {
    const n = (t.name ?? '').replace(/^T\d+A? : /, '').trim()
    if (!n) return 'a tunnel'
    return /tunnel/i.test(n) ? n : `${n} tunnel`
  }

  // ---------------------------------------------------------------- per-frame update
  function cardView(pos) {
    const illustrative = world?.illustrative ?? false
    const note = world?.note ?? null
    if (pos.state === 'arrived') {
      const s = haltList.at(-1)
      return { state: 'arrived', at: { name: s.name, arrMin: abs(s, 'arrMin') }, illustrative, note }
    }
    if (pos.state === 'halt' || pos.state === 'before') {
      const s = stops[pos.prevIdx]
      return { state: pos.state, at: { name: s.name, depMin: abs(s, 'depMin') }, illustrative, note }
    }
    const s = stops[pos.nextIdx]
    return {
      state: 'running', next: { name: s.name, arrMin: abs(s, 'arrMin') },
      kmToGo: Math.max(0, (s.chainageM - pos.chainageM) / 1000), speedKmh: pos.speedKmh, illustrative, note,
    }
  }

  let lastRows = ''
  let lastRowsAt = -Infinity
  let lastPrev = -1
  let lastCard = ''
  let lastStatus = ''
  function update(now) {
    const pos = timeline.positionAt(state.clockMin)
    if (!state.playing || now - lastRowsAt > 250) {
      const html = renderRows(train, pos)
      if (html !== lastRows) {
        $('.a-rows').innerHTML = html
        lastRows = html
        if (pos.prevIdx !== lastPrev) {
          lastPrev = pos.prevIdx
          showTrainRow()
        }
      }
      lastRowsAt = now
    }
    const status = statusLine(train, pos)
    if (status !== lastStatus) {
      $('.a-status').textContent = status
      lastStatus = status
    }
    if (world) {
      const tunnel = pack.header.tunnels.find((t) => pos.chainageM >= t.fromM && pos.chainageM <= t.toM) ?? null
      if (tunnel !== state.tunnel) {
        state.tunnel = tunnel
        world.setXray(Boolean(tunnel))
        if (tunnel && state.mode === '3d') snack(`In ${tunnelName(tunnel)}`)
      }
      world.setTrain(pos)
      const card = renderCard(cardView(pos))
      if (card !== lastCard) {
        $('.card3d').innerHTML = card
        lastCard = card
      }
    }
    controls.update({ playing: state.playing, speed: state.speed, clockMin: state.clockMin, camera: state.camera })
  }

  // ---------------------------------------------------------------- layout: keep the train clear of the card
  function layout() {
    if (!world) return
    const stage = $('.stage')
    const w = stage.clientWidth
    const hgt = stage.clientHeight
    if (!w || !hgt) return
    world.resize(w, hgt)
    app.style.setProperty('--stage-h', `${hgt}px`)
    const s = stage.getBoundingClientRect()
    const card = $('.card3d').getBoundingClientRect()
    if (card.width && card.width < w * 0.6) world.setFreeArea({ left: card.right - s.left + 8, right: w - 60, top: 40, bottom: hgt - 8 })
    else world.setFreeArea({ left: 8, right: w - 60, top: 40, bottom: (card.height ? card.top - s.top : hgt) - 8 })
    schedule()
  }
  new ResizeObserver(layout).observe(app)

  // ---------------------------------------------------------------- render on demand
  let raf = 0
  let lastT = performance.now()
  let frames = 0
  let fpsT = performance.now()
  const fpsEl = new URLSearchParams(location.search).get('debug') === 'fps'
    ? document.body.appendChild(Object.assign(document.createElement('div'), { className: 'fps' }))
    : null
  if (fpsEl) fpsEl.style.cssText = 'position:fixed;left:8px;top:50%;z-index:9;font:600 12px Roboto,system-ui,sans-serif;color:#fff;background:#000a;padding:4px 8px;border-radius:8px'
  function frame(now) {
    raf = 0
    const dt = Math.min((now - lastT) / 1000, 0.25)
    lastT = now
    if (state.playing) {
      state.clockMin = Math.min(state.clockMin + (dt * state.speed) / 60, timeline.end)
      if (state.clockMin >= timeline.end) state.playing = false
    }
    update(now)
    const bending = now < bendUntil
    if (world && (state.mode === '3d' || bending)) world.render(now)
    if (fpsEl) {
      frames++
      if (now - fpsT > 1000) {
        fpsEl.textContent = `${world?.quality ?? '2d'} · ${Math.round((frames * 1000) / (now - fpsT))} fps`
        frames = 0
        fpsT = now
      }
    }
    if (state.playing || bending || (state.mode === '3d' && world?.needsFrame()) || fpsEl) schedule()
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(frame)
  }
  function sync() {
    schedule()
  }
  window.__proto = {
    state, timeline, train, layout, setMode, setClock, togglePlay, setCamera, toggle3d,
    render: (now = performance.now()) => frame(now),
    get world() { return world },
  }
  update(performance.now())
  sync()
  if (params.view === '3d') toggle3d()
}
