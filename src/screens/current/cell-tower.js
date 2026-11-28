// Offline, as built today: tower mode is a separate choice, and while it looks for towers it says so.
import { phoneFrame } from '../phone-frame.js'
import { days, header, modes, RECREATED, rows, toolbar } from './parts.js'

export function render() {
  const inner = `<div class="app">${toolbar()}
    <div class="a-acquiring">Finding nearby cell towers<small>Tip: Enable Location in Settings</small></div>${days()}${header()}
    ${rows([{ i: 4, passed: true }, { i: 5, train: true }, { i: 6 }])}
    <div class="a-dialog" role="presentation"><div class="a-dialog-h">Choose Location Mode</div>
      <span class="a-radio on">Cell Tower (Use Inside Train Only)</span><span class="a-radio">Internet</span>
      <span class="a-radio">GPS (Use Inside Train Only)</span><span class="a-dialog-c">Cancel</span></div>
    ${modes('Tower')}</div>`
  return phoneFrame(inner, { label: `${RECREATED} · offline, cell-tower mode` })
}
