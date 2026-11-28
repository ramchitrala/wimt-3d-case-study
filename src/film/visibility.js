// Tells the film whether it can be seen. Inside the case study the film is an iframe, and an observer
// with no root measures it against the top-level viewport, so a reader who scrolls past the film stops it.
export function watchVisibility(target, onChange, IO = globalThis.IntersectionObserver) {
  if (typeof IO !== 'function') return () => {}
  const io = new IO((entries) => {
    for (const e of entries) onChange(e.isIntersecting)
  })
  io.observe(target)
  return () => io.disconnect()
}
