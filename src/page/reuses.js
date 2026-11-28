import meta from '../data/pack-meta.json'
import * as cellTower from '../screens/current/cell-tower.js'
import * as coachLayout from '../screens/current/coach-layout.js'
import * as insideTrain from '../screens/current/inside-train.js'
import { fmtSize } from '../ui/format.js'

const ROWS = [
  ['Timetable for every train', 'Where the train is, minute by minute'],
  ['Stations and their positions', 'The route and the station names'],
  ['Train type, rake and coach order', 'The 3D train, car by car'],
  ['Live status, GPS and cell-tower location', 'Where to put the train, also in tunnels'],
  ['Offline download', 'Carries the terrain strip too'],
  ['The tracking screen', 'The way in: one chip'],
]

export function render() {
  return `<section id="reuses" class="section">
  <h2>Built from what the app already has</h2>
  <p class="intro">Almost everything 3D needs is already on the phone, in the Android app (v7.1.5) and its data.</p>
  <table class="reuses-table">
    <thead><tr><th scope="col">The app already has</th><th scope="col">3D uses it for</th></tr></thead>
    <tbody>
      ${ROWS.map(([has, use]) => `<tr><th scope="row">${has}</th><td>${use}</td></tr>`).join('')}
      <tr class="new"><th scope="row">New: a terrain strip and a small renderer</th><td>${fmtSize(meta.bytes)} for this route, about 1.5 MB of renderer</td></tr>
    </tbody>
  </table>
  <div class="mini">
    <div>${coachLayout.render()}<p>Coach order</p></div>
    <div>${cellTower.render()}<p>Location from phone towers</p></div>
    <div>${insideTrain.render()}<p>GPS speed</p></div>
  </div>
</section>`
}
