// The prototype's own controls: the replay bar (play, speed, scrubber, clock) and the camera button with
// its menu. Every control is a native <button> or <input> with an accessible name.
import { CAMERAS } from './cameras.js'
import { esc, fmtClock } from './format.js'
import { ICONS, icon } from './icons.js'

const SPEEDS = [1, 10, 60]

function slot(root, cls) {
  return root.querySelector(`.${cls}`) ?? root.appendChild(Object.assign(document.createElement('div'), { className: cls }))
}

export function mount(root, { start, end, on = {} }) {
  const call = (name, ...args) => on[name] && on[name](...args)

  const bar = slot(root, 'replaybar')
  bar.setAttribute('role', 'group')
  bar.setAttribute('aria-label', 'Replay time')
  bar.innerHTML = `<span class="rb-label">Replay · by timetable</span>
    <button type="button" class="rb-play" aria-label="Play replay">${icon(ICONS.Play)}</button>
    <span class="rb-speeds" role="group" aria-label="Replay speed">
      ${SPEEDS.map((s) => `<button type="button" class="rb-speed" data-speed="${s}" aria-pressed="${s === 60}" aria-label="Speed ×${s}">×${s}</button>`).join('')}
    </span>
    <input class="rb-scrub" type="range" min="${start}" max="${end}" step="0.25" value="${start}" aria-label="Replay time" aria-valuetext="${fmtClock(start)}">
    <span class="rb-clock" aria-hidden="true">${fmtClock(start)}</span>`

  const cam = slot(root, 'cam')
  cam.innerHTML = `<button type="button" class="cam-btn" aria-haspopup="true" aria-expanded="false" aria-label="Camera">${icon(ICONS.Camera)}</button>
    <div class="cam-menu" role="group" aria-label="Camera" hidden>
      ${CAMERAS.map((c) => `<button type="button" class="cam-item" data-camera="${c.id}" aria-pressed="${c.id === 'chase'}">${esc(c.label)}</button>`).join('')}
    </div>`

  const play = bar.querySelector('.rb-play')
  const scrub = bar.querySelector('.rb-scrub')
  const clock = bar.querySelector('.rb-clock')
  const camBtn = cam.querySelector('.cam-btn')
  const menu = cam.querySelector('.cam-menu')

  const closeMenu = ({ focus = false } = {}) => {
    const wasOpen = !menu.hidden
    menu.hidden = true
    camBtn.setAttribute('aria-expanded', 'false')
    if (focus && wasOpen) camBtn.focus({ preventScroll: true })
  }
  camBtn.addEventListener('click', () => {
    if (!menu.hidden) return closeMenu()
    menu.hidden = false
    camBtn.setAttribute('aria-expanded', 'true')
    menu.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true })
  })
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-camera]')
    if (!b) return
    call('camera', b.dataset.camera)
    closeMenu({ focus: true })
  })
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      e.stopPropagation()
      closeMenu({ focus: true })
    }
  })

  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b === play) call('play')
    if (b.dataset.speed) call('speed', Number(b.dataset.speed))
  })
  // While a finger or mouse drags the thumb, the clock must not pull it back; at any other time the
  // thumb follows the clock, even when the scrubber has keyboard focus.
  let dragging = false
  scrub.addEventListener('pointerdown', () => { dragging = true })
  const release = () => { dragging = false }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  scrub.addEventListener('input', () => call('scrub', Number(scrub.value)))

  return {
    update({ playing, speed, clockMin, camera }) {
      const label = playing ? 'Pause replay' : 'Play replay'
      if (play.getAttribute('aria-label') !== label) {
        play.setAttribute('aria-label', label)
        play.innerHTML = icon(playing ? ICONS.Pause : ICONS.Play)
      }
      for (const b of bar.querySelectorAll('[data-speed]')) b.setAttribute('aria-pressed', String(Number(b.dataset.speed) === speed))
      for (const b of menu.querySelectorAll('[data-camera]')) b.setAttribute('aria-pressed', String(b.dataset.camera === camera))
      if (!dragging) scrub.value = String(clockMin)
      scrub.setAttribute('aria-valuetext', fmtClock(clockMin))
      clock.textContent = fmtClock(clockMin)
    },
    closeMenu,
  }
}
