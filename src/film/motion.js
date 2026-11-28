// The film loops on its own unless the visitor's system asks for reduced motion;
// then it holds still until the visitor presses play.
export function filmAutoplay(win) {
  return !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}
