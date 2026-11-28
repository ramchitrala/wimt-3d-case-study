// The map view: the train as a marker on a map, with its info window. Drawn schematically here.
import { phoneFrame } from '../phone-frame.js'
import { example, RECREATED } from './parts.js'

export function render() {
  const inner = `<div class="app a-map">
    <svg class="a-map-svg" viewBox="0 0 360 560" aria-hidden="true">
      <rect width="360" height="560" fill="#e8eee4"/>
      <path d="M-10 120 C 80 160, 60 240, 140 280 S 260 380, 380 430" stroke="#c9dcef" stroke-width="18" fill="none"/>
      <path d="M150 -10 C 170 90, 120 170, 190 260 S 210 420, 240 570" stroke="#1360a5" stroke-width="5" fill="none"/>
      <circle cx="189" cy="258" r="10" fill="#1360a5" stroke="#fff" stroke-width="3"/>
    </svg>
    <div class="a-go-back">✕ Go back</div>
    <div class="a-info"><strong>22229 - Madgaon Vande Bharat Express</strong><span>Departed Khed</span><span class="a-late">8 min late</span>
      <span class="a-link">View in Google Maps</span></div>
    ${example('Example status · schematic map')}</div>`
  return phoneFrame(inner, { label: `${RECREATED} · map view` })
}
