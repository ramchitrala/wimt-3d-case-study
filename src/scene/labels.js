// Text sprites for station names, drawn on a canvas in the app's style: white, with ink text and an
// accent bar on the left.
import * as THREE from './three.js'
import { APP } from './palette.js'

const FONT = 'Roboto, system-ui, sans-serif'

// Labels keep a constant on-screen size (a fraction of the view height) and show only within `rangeM`.
export function textSprite(text, { color = APP.ink, background = 'rgba(255,255,255,0.94)', accent = null, screen = 0.04, sub = null, rangeM = 4000 } = {}) {
  const scale = 2
  const font = `500 ${28 * scale}px ${FONT}`
  const subFont = `400 ${18 * scale}px ${FONT}`
  const probe = document.createElement('canvas').getContext('2d')
  probe.font = font
  let width = probe.measureText(text).width
  if (sub) {
    probe.font = subFont
    width = Math.max(width, probe.measureText(sub).width)
  }
  const padX = 18 * scale
  const h = (sub ? 78 : 50) * scale
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width + padX * 2)
  canvas.height = h
  const g = canvas.getContext('2d')
  g.fillStyle = background
  g.beginPath()
  // roundRect is missing on older browsers that can still run the view; a square label is fine there
  if (g.roundRect) g.roundRect(0, 0, canvas.width, h, 10 * scale)
  else g.rect(0, 0, canvas.width, h)
  g.fill()
  if (accent) {
    g.fillStyle = accent
    g.fillRect(0, 0, 6 * scale, h)
  }
  g.fillStyle = color
  g.font = font
  g.textBaseline = 'middle'
  g.fillText(text, padX, (sub ? 26 : 25) * scale)
  if (sub) {
    g.font = subFont
    g.fillStyle = APP.ink2
    g.fillText(sub, padX, 58 * scale)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.encoding = THREE.sRGBEncoding
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true, fog: false, sizeAttenuation: false }))
  const height = screen * (sub ? 1.4 : 1)
  sprite.scale.set((height * canvas.width) / h, height, 1)
  sprite.userData.label = true
  sprite.userData.rangeM = rangeM
  sprite.center.set(0.5, 0)
  sprite.renderOrder = 30
  return sprite
}
