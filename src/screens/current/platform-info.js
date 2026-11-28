// Platform information: shown on the row when known, and asked of travellers when it is not.
import { phoneFrame } from '../phone-frame.js'
import { days, example, header, RECREATED, rows, toolbar } from './parts.js'

export function render() {
  const inner = `<div class="app">${toolbar()}${days()}${header()}
    ${rows([{ i: 4, late: 8, pf: 1, passed: true }, { i: 5, late: 8 }])}
    <div class="a-pf-card"><div class="a-pf-q">Please add the platform number</div>
      <div class="a-pf-a"><span class="yes">Yes</span><span class="no">No</span><span>Not sure</span></div>
      <div class="a-pf-info">Your contribution will help other travellers</div></div>
    ${example('Example platform')}</div>`
  return phoneFrame(inner, { label: `${RECREATED} · platform info` })
}
