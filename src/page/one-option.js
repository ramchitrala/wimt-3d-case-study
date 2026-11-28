import * as chip from '../screens/current/list-3d-chip.js'
import * as today from '../screens/current/list-online.js'

export function render() {
  return `<section id="one-option" class="section">
  <h2>One new option, nothing else changes</h2>
  <p class="intro">A 3D chip joins Today, Alarm, Coach and Share. Tap it to see the train on its route; tap it again to return.</p>
  <ol class="steps">
    <li class="step"><h3>Today</h3>${today.render()}</li>
    <li class="step"><h3>With one new option</h3>${chip.render()}</li>
    <li class="step step-live"><h3>Tap 3D</h3>
      <p class="live-badge">Live prototype · try it</p>
      <div class="phone-live"><iframe src="/prototype?view=3d" title="The tracking screen in 3D, prototype" loading="lazy"></iframe></div>
      <img class="still" src="/shots/3d-view.png" width="360" height="640" alt="The tracking screen in 3D: 22229 on a viaduct before Karbude Tunnel, under the app's own header and colours" loading="lazy" onerror="this.hidden=true">
      <p class="actions"><a class="btn btn-tonal" href="/prototype?view=3d">Open the 3D view</a></p>
    </li>
  </ol>
</section>`
}
