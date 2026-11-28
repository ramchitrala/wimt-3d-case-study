// The prototype's URL switches. Anything unknown falls back to a safe default, so a mistyped link
// still opens the default train in the list.
import { DEFAULT_TRAIN } from '../data/trains.js'

const VIEWS = new Set(['2d', '3d'])
const QUALITIES = new Set(['low', 'medium', 'high'])

export function readParams(search, trainNos) {
  const q = new URLSearchParams(search)
  const train = trainNos.includes(q.get('train')) ? q.get('train') : DEFAULT_TRAIN
  const view = VIEWS.has(q.get('view')) ? q.get('view') : '2d'
  const raw = q.get('t')
  const t = raw !== null && raw.trim() !== '' && Number.isFinite(Number(raw)) ? Number(raw) : null
  const quality = QUALITIES.has(q.get('quality')) ? q.get('quality') : null
  return { train, view, t, quality, reduceMotion: q.get('motion') === 'reduce' }
}
