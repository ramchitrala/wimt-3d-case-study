import meta from '../data/pack-meta.json'
import { fmtSize } from '../ui/format.js'

const n = (v) => v.toLocaleString('en-US')

export function render() {
  const km = (meta.lengthM / 1000).toFixed(1)
  return `<section id="ships-light" class="section">
  <h2>${fmtSize(meta.bytes)} for ${km} km of route</h2>
  <p class="intro">One route pack holds the track, terrain, water, tunnels and bridges. It comes with the tower data, in the
    app's existing offline download, so 3D works in tunnels and without internet.</p>
  <table class="sizes">
    <tbody>
      <tr><td>Route pack, Mumbai CSMT – Madgaon (measured)</td><td>${n(meta.bytes)} bytes</td></tr>
      <tr><td>The app download, for scale</td><td>28,874,201 bytes (about 29 MB)</td></tr>
      <tr><td>The timetable the app already bundles</td><td>4,972,850 bytes (about 5 MB)</td></tr>
      <tr><td>A small 3D renderer (estimate, from Filament 1.71.5)</td><td>about 1.5 MB per phone</td></tr>
    </tbody>
  </table>
  <details class="engineering"><summary>Engineering details</summary>
    <ul>
      <li>${n(meta.rows)} rows, one every 50 m, each with 31 terrain heights across 6.6 km, stored as differences and gzipped.</li>
      <li>Track height is the terrain smoothed to a 1% grade. Tunnels and bridges come from OpenStreetMap; a few short
        bridges are inferred from the terrain.</li>
      <li>In testing it kept 30 fps or better on the low tier with both the 8-car trainset and the 24-vehicle Mandovi Express
        (median frame 1.5 ms and 4 ms in a desktop browser; real phones still to test).</li>
    </ul></details>
</section>`
}
