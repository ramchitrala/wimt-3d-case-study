// Small display helpers shared by the HUD, the list and the controls.

export function fmtClock(clockMin) {
  const m = ((Math.round(clockMin) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

export function fmtWindow({ earlyMin, lateMin }) {
  return earlyMin === lateMin ? fmtClock(earlyMin) : `${fmtClock(earlyMin)}–${fmtClock(lateMin)}`
}

export const fmtKm = (km) => `${km.toFixed(1)} km`

// Binary kilobytes, as the size budget is stated (1 MB = 1,048,576 bytes).
export const fmtSize = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(2)} MB` : `${Math.round(bytes / 1024)} KB`)

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

// "8 cars · 7 CC + 1 EC" from the coach codes (C = chair car, E = executive chair car).
export function carsLabel(coaches) {
  const cc = coaches.filter((c) => c.startsWith('C')).length
  const ec = coaches.filter((c) => c.startsWith('E')).length
  const parts = [cc && `${cc} CC`, ec && `${ec} EC`].filter(Boolean).join(' + ')
  return `${coaches.length} cars${parts ? ` · ${parts}` : ''}`
}
