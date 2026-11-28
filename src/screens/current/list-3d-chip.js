// Today's station list with the one new control the concept adds: a 3D chip after Today, Alarm, Coach and
// Share. Everything else is the app's screen as it is.
import { phoneFrame } from '../phone-frame.js'
import { days, example, header, modes, rows, toolbar } from './parts.js'

export function render() {
  const inner = `<div class="app">${toolbar(undefined, { with3d: true })}${days()}
    <div class="a-status">Departed Khed · Updated 1 min ago</div>${header()}
    ${rows([{ i: 3, late: 6, passed: true }, { i: 4, late: 8, pf: 1, passed: true }, { i: 5, late: 8, pf: 1, train: true }, { i: 6, late: 6, pf: 2 }, { i: 7, late: 5 }, { i: 8, late: 4 }])}
    ${modes('Internet')}${example('Example delays and platforms')}</div>`
  return phoneFrame(inner, { label: 'Concept · the only new control: 3D' })
}
