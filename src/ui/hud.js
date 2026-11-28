// The card over the 3D view, in the app's style: the next halt and its time, the distance to go and
// the speed. Everything here comes from the timetable replay, so it says "Replay".
import { esc, fmtClock } from './format.js'

const MAX_KMH = 160

export function renderCard(view) {
  const noteText = view.note ?? (view.illustrative ? 'Train shape illustrative' : null)
  const note = noteText ? `<p class="c-note">${esc(noteText)}</p>` : ''
  if (view.state === 'arrived') {
    return `<p class="c-main"><span>Arrived at ${esc(view.at.name)}</span><strong>${fmtClock(view.at.arrMin)}</strong></p>
      <p class="c-meta">Replay</p>${note}`
  }
  if (view.state === 'halt' || view.state === 'before') {
    const what = view.state === 'halt' ? `At ${esc(view.at.name)}` : `Waiting at ${esc(view.at.name)}`
    return `<p class="c-main"><span>${what}</span><strong>departs ${fmtClock(view.at.depMin)}</strong></p>
      <p class="c-meta">0 km/h · Replay</p>${note}`
  }
  const kmh = Math.round(Math.min(Math.max(view.speedKmh, 0), MAX_KMH))
  return `<p class="c-main"><span>Next: ${esc(view.next.name)}</span><strong>${fmtClock(view.next.arrMin)}</strong></p>
    <p class="c-meta">${view.kmToGo.toFixed(1)} km to go · ${kmh} km/h · Replay</p>${note}`
}
