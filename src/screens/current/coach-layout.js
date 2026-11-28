// The coach position screen: the rake as a strip of coaches, from the app's coach order for 22229.
import { esc } from '../../ui/format.js'
import { phoneFrame } from '../phone-frame.js'
import { COACHES, TRAIN } from '../rows.js'
import { RECREATED } from './parts.js'

export function render() {
  const strip = COACHES.map((c, i) => `<li class="a-coach${c === 'E1' ? ' exec' : ''}"><span>${c}</span><i aria-hidden="true"></i><small>${i + 1}</small></li>`).join('')
  const inner = `<div class="app a-coaches">
    <div class="a-toolbar"><span class="a-back" aria-hidden="true">←</span><span class="a-head">Coach Position · ${TRAIN.no}</span></div>
    <div class="a-card"><ol class="a-strip">${strip}</ol></div>
    <div class="a-seat"><strong>${esc(TRAIN.name)}</strong><span>8 coaches · TrainSet Rake</span>
      <span>C = Chair Car · E = Executive Chair Car</span></div>
    <div class="a-btn">Find Arriving Direction</div></div>`
  return phoneFrame(inner, { label: `${RECREATED} · coach position` })
}
