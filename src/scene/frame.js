// The corridor frame: where a chainage, or a pack grid vertex, sits in three.js space.
// three.js axes: +X east, +Y up, -Z north. The pack stores x east and y north in metres.

const spline = (p0, p1, p2, p3, t) =>
  0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t)
const slope = (p0, p1, p2, p3, t) =>
  0.5 * (p2 - p0 + 2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * t + 3 * (3 * p1 - p0 - 3 * p2 + p3) * t * t)

export function makeProjector(pack) {
  const { header, centre, trackElev, heading, terrain } = pack
  const step = header.stepM
  const rows = header.rows
  const cols = header.offsetsM.length
  const offsets = header.offsetsM
  const scale = header.headingScale ?? 10000
  const clampRow = (i) => Math.min(Math.max(i, 0), rows - 1)
  const cx = (i) => centre[2 * clampRow(i)]
  const cy = (i) => centre[2 * clampRow(i) + 1]

  // Position on a Catmull-Rom curve through the row centres, track elevation, and direction of travel.
  function at(chainageM) {
    const r = Math.min(Math.max(chainageM / step, 0), rows - 1)
    const i = Math.min(Math.floor(r), rows - 2)
    const t = r - i
    const x = spline(cx(i - 1), cx(i), cx(i + 1), cx(i + 2), t)
    const y = spline(cy(i - 1), cy(i), cy(i + 1), cy(i + 2), t)
    const dx = slope(cx(i - 1), cx(i), cx(i + 1), cx(i + 2), t)
    const dy = slope(cy(i - 1), cy(i), cy(i + 1), cy(i + 2), t)
    const len = Math.hypot(dx, dy) || 1
    const elev = (trackElev[i] + (trackElev[i + 1] - trackElev[i]) * t) / 10
    return { x, y: elev, z: 0 - y, dirX: dx / len, dirZ: -dy / len }
  }

  // A terrain vertex: `offset` metres to the right of the direction of travel at that row.
  function vertex(row, col) {
    const th = heading[row] / scale
    const o = offsets[col]
    return { x: centre[2 * row] + o * Math.sin(th), z: 0 - (centre[2 * row + 1] - o * Math.cos(th)) }
  }

  const ground = (row, col) => terrain[row * cols + col]

  // Ground height at a chainage and a lateral offset (right of travel), bilinear in rows and columns.
  function groundAt(chainageM, lateralM) {
    const r = Math.min(Math.max(chainageM / step, 0), rows - 1)
    const i = Math.min(Math.floor(r), rows - 2)
    const t = r - i
    const o = Math.min(Math.max(lateralM, offsets[0]), offsets[cols - 1])
    let k = 0
    while (k < cols - 2 && offsets[k + 1] < o) k++
    const u = (o - offsets[k]) / (offsets[k + 1] - offsets[k])
    const row = (rr) => ground(rr, k) + (ground(rr, k + 1) - ground(rr, k)) * u
    return row(i) + (row(i + 1) - row(i)) * t
  }

  return { at, vertex, ground, groundAt, rows, cols, step, offsets, length: header.lengthM }
}
