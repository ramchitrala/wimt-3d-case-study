// Timetable replay: where the train is at a given minute, which sensor would see it, and how wide
// an ETA window that sensor justifies. clockMin counts minutes from 00:00 on the replay date.

const ACCEL = 0.5 // m/s², the ramp at both ends of every leg between halts
const MAX_SPEED = 160 / 3.6 // m/s
const absolute = (s, key) => s.day * 1440 + s[key]

// Distance covered after t seconds of a symmetric trapezoid with cruise speed v and ramp acceleration a.
function trapezoid(t, T, v, a) {
  const ramp = v / a
  if (t <= ramp) return 0.5 * a * t * t
  if (t >= T - ramp) {
    const r = T - t
    return v * (T - ramp) - 0.5 * a * r * r
  }
  return 0.5 * a * ramp * ramp + v * (t - ramp)
}

function legProfile(distanceM, seconds) {
  const T = Math.max(seconds, 1)
  const disc = ACCEL * ACCEL * T * T - 4 * ACCEL * distanceM
  let v = disc < 0 ? (ACCEL * T) / 2 : (ACCEL * T - Math.sqrt(disc)) / 2
  v = Math.min(v, MAX_SPEED)
  const covered = trapezoid(T, T, v, ACCEL)
  // Scale so the train always reaches the next halt exactly on time.
  const scale = covered > 0 ? distanceM / covered : 0
  return { T, v, scale }
}

export function createTimeline(stations) {
  const halts = stations.map((s, i) => ({ ...s, idx: i })).filter((s) => s.halt)
  const legs = halts.slice(0, -1).map((a, k) => {
    const b = halts[k + 1]
    const dep = absolute(a, 'depMin')
    const arr = absolute(b, 'arrMin')
    return { a, b, dep, arr, ...legProfile(b.chainageM - a.chainageM, (arr - dep) * 60) }
  })
  const first = halts[0]
  const last = halts[halts.length - 1]

  function positionAt(clockMin) {
    const base = { clockMin, speedKmh: 0 }
    if (clockMin < absolute(first, 'depMin')) {
      return { ...base, chainageM: first.chainageM, prevIdx: first.idx, nextIdx: first.idx, state: 'before' }
    }
    if (clockMin >= absolute(last, 'arrMin')) {
      return { ...base, chainageM: last.chainageM, prevIdx: last.idx, nextIdx: last.idx, state: 'arrived' }
    }
    for (const h of halts) {
      if (clockMin >= absolute(h, 'arrMin') && clockMin < absolute(h, 'depMin')) {
        return { ...base, chainageM: h.chainageM, prevIdx: h.idx, nextIdx: h.idx, state: 'halt' }
      }
    }
    const leg = legs.find((l) => clockMin >= l.dep && clockMin < l.arr) ?? legs[legs.length - 1]
    const t = Math.min(Math.max((clockMin - leg.dep) * 60, 0), leg.T)
    const ramp = leg.v / ACCEL
    const speed = (t < ramp ? ACCEL * t : t > leg.T - ramp ? ACCEL * (leg.T - t) : leg.v) * leg.scale
    return {
      ...base,
      chainageM: leg.a.chainageM + trapezoid(t, leg.T, leg.v, ACCEL) * leg.scale,
      prevIdx: leg.a.idx,
      nextIdx: leg.b.idx,
      state: 'running',
      speedKmh: Math.min(speed * 3.6, 160),
    }
  }

  return { positionAt, start: absolute(first, 'depMin'), end: absolute(last, 'arrMin') }
}

export function sourceAt(chainageM, header) {
  const inTunnel = (header.tunnels ?? []).some((t) => chainageM >= t.fromM && chainageM <= t.toM)
  return inTunnel ? { kind: 'cell', accuracyM: 2000 } : { kind: 'gps', accuracyM: 15 }
}

export function etaWindow({ etaMin, kind, accuracyM, speedKmh }) {
  let half
  if (kind === 'gps') half = 1
  else if (kind === 'cell') half = Math.max(1, Math.round((accuracyM / 1000 / Math.max(speedKmh, 30)) * 60))
  else half = 10
  return { earlyMin: etaMin - half, lateMin: etaMin + half }
}
