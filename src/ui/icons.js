// Lucide icons (ISC licence) as inline SVG strings.
import { Camera, ChevronDown, ChevronLeft, ChevronUp, CloudRain, Info, Layers, ListOrdered, Pause, Play, RadioTower, Satellite, TrainFront, Waypoints, X } from 'lucide'

export const ICONS = { Camera, ChevronDown, ChevronLeft, ChevronUp, CloudRain, Info, Layers, ListOrdered, Pause, Play, RadioTower, Satellite, TrainFront, Waypoints, X }

export function icon(node, { size = 20, stroke = 2 } = {}) {
  const inner = node.map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`
}
