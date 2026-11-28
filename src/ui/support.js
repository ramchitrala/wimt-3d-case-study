// Can this browser run the viewer? WebGL draws it; DecompressionStream unpacks the route pack.

export function detectSupport(win = globalThis) {
  const reasons = []
  let gl = null
  try {
    const canvas = win.document.createElement('canvas')
    gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
  } catch {
    gl = null
  }
  if (!gl) reasons.push('webgl')
  if (typeof win.DecompressionStream === 'undefined') reasons.push('decompression')
  return { ok: reasons.length === 0, reasons }
}

// The list-to-3D bend. Reduced motion cuts straight to 3D.
export const transformDuration = (reducedMotion) => (reducedMotion ? 0 : 2200)

export const prefersReducedMotion = (win = globalThis) =>
  Boolean(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches)
