// Today's station list while online: scheduled times, live delay underneath, platform when known.
import { phoneFrame } from '../phone-frame.js'
import { days, example, header, modes, RECREATED, rows, toolbar } from './parts.js'

export function render() {
  const inner = `<div class="app">${toolbar()}${days()}
    <div class="a-status">Departed Khed · Updated 1 min ago</div>${header()}
    ${rows([{ i: 3, late: 6, passed: true }, { i: 4, late: 8, pf: 1, passed: true }, { i: 5, late: 8, pf: 1, train: true }, { i: 6, late: 6, pf: 2 }, { i: 7, late: 5 }, { i: 8, late: 4 }])}
    ${modes('Internet')}${example('Example delays and platforms')}</div>`
  return phoneFrame(inner, { label: `${RECREATED} · station list, online` })
}
