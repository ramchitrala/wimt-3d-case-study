// Pieces of today's track page shared by the recreated screens (structure from the app's layouts,
// colours and copy from its resources; simplified, not pixel-exact).
import { esc } from '../../ui/format.js'
import { HALTS, RUNS_ON, TRAIN } from '../rows.js'

export const RECREATED = 'Recreated from the app, v7.1.5'

// The app bar and its chips. The concept adds one chip, 3D: a button in the prototype, a span on the
// still screens (pressed when the 3D view is showing).
export const toolbar = (train = TRAIN, { with3d = false, pressed3d = false, interactive = false, back = 'span' } = {}) => {
  const chip3d = !with3d ? ''
    : interactive ? `<button type="button" class="a-chip a-chip-3d" aria-pressed="${pressed3d}">3D</button>`
    : `<span class="a-chip a-chip-3d${pressed3d ? ' a-chip-on' : ''}">3D</span>`
  const arrow = back === 'link'
    ? '<a class="a-back" href="/" aria-label="Back to the case study">←</a>'
    : '<span class="a-back" aria-hidden="true">←</span>'
  return `<div class="a-toolbar">${arrow}
  <span class="a-head">${esc(train.no)} - ${esc(train.name)}</span></div>
  <div class="a-chips"><span class="a-chip a-chip-on">Today</span><span class="a-chip">Alarm</span><span class="a-chip">Coach</span><span class="a-chip">Share</span>${chip3d}</div>`
}

export const days = (runsOn = RUNS_ON) => {
  const all = [['S', 'Sun'], ['M', 'Mon'], ['T', 'Tue'], ['W', 'Wed'], ['T', 'Thu'], ['F', 'Fri'], ['S', 'Sat']]
  return `<div class="a-days">${all.map(([l, d]) => `<span class="${runsOn.includes(d) ? 'on' : ''}">${l}</span>`).join('')}</div>`
}

export const header = () => `<div class="a-header"><span>Arrival</span><span>Departure</span></div>`

// rows: [{ i (index into HALTS), late (example minutes or null), pf (example platform or null), passed, train }]
export function rows(list) {
  return `<ol class="a-rows">${list
    .map(({ i, late = null, pf = null, passed = false, train = false }) => {
      const h = HALTS[i]
      const shift = (t) => {
        if (!t || late === null) return ''
        const [hh, mm] = t.split(':').map(Number)
        const m = hh * 60 + mm + late
        return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
      }
      return `<li class="a-row${passed ? ' passed' : ''}">
        <span class="a-t">${h.arr ?? ''}<em>${shift(h.arr)}</em></span>
        <span class="a-track"><i></i>${train ? '<b class="a-train" aria-hidden="true">🚆</b>' : ''}</span>
        <span class="a-st"><strong>${esc(h.name)}</strong><small>${h.km} km${pf ? ` · Platform <span class="a-pf">${pf}</span>` : ''}</small></span>
        <span class="a-t a-dep">${h.dep ?? ''}<em>${shift(h.dep)}</em></span>
      </li>`
    })
    .join('')}</ol>`
}

export const modes = (active = 'Internet') =>
  `<div class="a-bottom">${['Internet', 'Tower'].map((m) => `<span class="${m === active ? 'on' : ''}">${m}</span>`).join('')}</div>`

export const example = (text = 'Example values') => `<span class="ph-example">${text}</span>`
