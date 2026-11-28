// Starting the 3D view. Anything that stops it (no route pack, no graphics context) comes back as a
// reason instead of an exception, so the list keeps working. A lost graphics context is held for the
// browser to restore, and a restored one asks for a redraw.
import { createWorld } from '../scene/world.js'

export function start3d({ canvas, pack, train, quality = 'medium', reducedMotion = false, createWorldImpl = createWorld, onRestore = () => {} }) {
  if (!pack) return { ok: false, reason: 'pack' }
  let world
  try {
    world = createWorldImpl(canvas, pack, { train, quality, reducedMotion })
  } catch (error) {
    return { ok: false, reason: 'webgl', error }
  }
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault())
  canvas.addEventListener('webglcontextrestored', () => onRestore())
  return { ok: true, world }
}
