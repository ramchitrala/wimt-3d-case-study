// Inside the train: the speed card over the same list, and the nudge towards cell-tower mode.
import { phoneFrame } from '../phone-frame.js'
import { days, example, header, modes, RECREATED, rows, toolbar } from './parts.js'

export function render() {
  const inner = `<div class="app">${toolbar()}
    <div class="a-speed"><span class="a-speed-v">74</span><span>kmph</span></div>${days()}${header()}
    ${rows([{ i: 4, late: 8, passed: true }, { i: 5, late: 8, train: true }, { i: 6, late: 6 }, { i: 7, late: 5 }])}
    <div class="a-suggest">Choose Cell Tower mode to use without Internet</div>
    ${modes('Internet')}${example('Example speed and delays')}</div>`
  return phoneFrame(inner, { label: `${RECREATED} · inside the train` })
}
