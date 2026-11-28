// The prototype's screen: the app's own tracking page (as recreated from v7.1.5), with one new chip, 3D.
// The list is driven by the timetable replay; the 3D stage sits under the same header.
import { CONCEPT } from '../screens/phone-frame.js'
import { days, header, modes, toolbar } from '../screens/current/parts.js'
import { rakeSummary } from '../data/trains.js'
import { esc, fmtClock } from './format.js'

const halts = (train) => train.stops.filter((s) => s.halt)

export function renderShell(train, { replayDate, embedded = false }) {
  return `<div class="a-top">
    ${toolbar(train, { with3d: true, interactive: true, back: embedded ? 'span' : 'link' })}
    <p class="a-concept">${CONCEPT}</p>
    ${days(train.runsOn)}
    <div class="a-status" role="status"></div>
  </div>
  <div class="a-main">
    <section class="a-list" aria-label="Station list, replay of ${esc(replayDate)}">
      ${header()}
      <ol class="a-rows"></ol>
    </section>
    <div class="stage">
      <canvas role="img" aria-label="3D view of ${esc(train.no)} ${esc(train.name)} on its route (timetable replay)"></canvas>
      <p class="attr">© OpenStreetMap contributors · <button type="button" class="credits-btn">Data &amp; credits</button></p>
      <div class="cam"></div>
      <div class="card3d"></div>
    </div>
    <div class="snack" role="status" aria-live="polite" hidden></div>
  </div>
  <div class="a-foot">
    ${modes('Internet')}
    <div class="replaybar"></div>
  </div>
  <dialog class="credits" aria-label="Data and credits">
    <h2>Data &amp; credits</h2>
    <p>A replay of the timetable bundled in the app (${esc(replayDate)}, monsoon timetable), not live tracking. Speeds are simulated and labelled “Replay”.</p>
    <p>Train shapes follow the app's rake and coach list; liveries are illustrative. Where the app's list has no locomotive, one is drawn in front.</p>
    <div class="credits-data"><p>Map data © OpenStreetMap contributors (ODbL). Terrain: Terrain Tiles.</p></div>
    <p>Icons: Lucide (ISC). 3D: three.js (MIT).</p>
    <p>${CONCEPT}</p>
    <form method="dialog"><button type="submit">Close</button></form>
  </dialog>`
}

// The pack's own attribution lines, shown in the credits dialog once the 3D data has loaded.
export function renderCredits(attributions) {
  return attributions.map((a) => (a.includes('\n') ? `<p>Terrain Tiles:</p><pre>${esc(a)}</pre>` : `<p>${esc(a)}</p>`)).join('')
}

// Where the train is among its halts: the halt it last left (or is at) and the next one.
function around(train, pos) {
  const list = halts(train)
  let prev = 0
  for (let i = 0; i < list.length; i++) if (list[i].chainageM <= pos.chainageM + 1e-6) prev = i
  if (pos.state === 'before') prev = 0
  return { list, prev, next: Math.min(prev + 1, list.length - 1) }
}

export function renderRows(train, pos) {
  const { list, prev, next } = around(train, pos)
  const running = pos.state === 'running' && next > prev
  const span = list[next].chainageM - list[prev].chainageM
  const f = running && span > 0 ? Math.min(Math.max((pos.chainageM - list[prev].chainageM) / span, 0), 0.999) : 0
  return list
    .map((h, i) => {
      const passed = pos.state === 'arrived' ? i < list.length - 1 : running ? i <= prev : i < prev
      const train = i === prev ? `<b class="a-train" aria-hidden="true" style="--f:${f === 0 ? 0 : f.toFixed(3)}">🚆</b>` : ''
      const arr = i === 0 ? '' : fmtClock(h.arrMin)
      const dep = i === list.length - 1 ? '' : fmtClock(h.depMin)
      return `<li class="a-row${passed ? ' passed' : ''}">
        <span class="a-t">${arr}</span>
        <span class="a-track"><i></i>${train}</span>
        <span class="a-st"><strong>${esc(h.name)}</strong><small>${h.km === null ? '' : `${h.km} km`}</small></span>
        <span class="a-t a-dep">${dep}</span>
      </li>`
    })
    .join('')
}

export function statusLine(train, pos) {
  const { list, prev } = around(train, pos)
  const h = list[prev]
  if (pos.state === 'before') return `Replay · Starts at ${list[0].name} ${fmtClock(list[0].depMin)}`
  if (pos.state === 'arrived') return `Replay · Arrived at ${list.at(-1).name} ${fmtClock(list.at(-1).arrMin)}`
  if (pos.state === 'halt') return `Replay · At ${h.name}`
  return `Replay · Departed ${h.name} ${fmtClock(h.depMin)}`
}

// Keeps the train's row in view inside the scrolling list, clear of the sticky Arrival/Departure header.
// It moves the list only, never the page around it (the prototype is embedded in the case study).
export function keepRowInView(list, row, headerH = 0) {
  const top = row.offsetTop
  const bottom = top + row.offsetHeight
  if (top < list.scrollTop + headerH) list.scrollTop = Math.max(0, top - headerH)
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight
}

// The app's other controls (Today, Alarm, Coach, Share, Internet, Tower) stay as the app has them; in this
// concept they do nothing, and tapping one says so.
export const INERT_NOTE = 'Only 3D is new in this concept'
export function inertNote(el) {
  return el?.closest?.('.a-chips span.a-chip, .a-bottom span') ? INERT_NOTE : null
}

// The side panel on a computer: what to try, and which train to show.
export function renderAside(data, currentNo) {
  const trains = data.trains.map((t) => {
    return `<li><a href="/prototype?train=${esc(t.no)}"${t.no === currentNo ? ' aria-current="page"' : ''}>
      <strong>${esc(t.no)} ${esc(t.name)}</strong><span>${esc(rakeSummary(t))}</span></a></li>`
  }).join('')
  return `<aside class="proto-aside" aria-label="About this prototype">
  <p class="aside-concept">${CONCEPT}</p>
  <h1>The tracking screen, with one new option: 3D</h1>
  <h2>What to try</h2>
  <ol class="try">
    <li>Press <b>play</b> to run the timetable replay.</li>
    <li>Tap <b>3D</b> in the chips. The list bends into the route.</li>
    <li>Use the <b>camera</b> button to change the view.</li>
    <li>Tap <b>3D</b> again to go back to the list.</li>
  </ol>
  <h2>Pick a train</h2>
  <ul class="pick">${trains}</ul>
  <p class="aside-note">${INERT_NOTE}. The other buttons are the app's own and do nothing here. Each train is drawn
    from its rake and coach list in the app's data; liveries are illustrative.</p>
</aside>`
}
