import meta from '../data/pack-meta.json'
import { CONCEPT } from '../screens/phone-frame.js'
import { fmtSize } from '../ui/format.js'

export function render() {
  return `<section id="hero" class="hero">
  <div class="hero-inner">
    <div class="hero-text">
      <p class="kicker">A feature concept for Where is my Train</p>
      <h1>Your train. <em>In 3D.</em></h1>
      <p class="lede">Where is my Train gets one new option on the tracking screen the app already has: 3D. It shows your
        train on its real route, built from data the app already carries, plus a ${fmtSize(meta.bytes)} terrain strip.</p>
      <p class="actions"><a class="btn btn-light" href="/prototype">Open the prototype</a>
        <a class="btn btn-ghost" href="#one-option">See the feature</a></p>
      <p class="concept-note">${CONCEPT}</p>
    </div>
    <figure class="film">
      <div class="film-frame"><iframe src="/film" title="Concept film: the station list bends into a 3D route along the Konkan line" loading="lazy"></iframe>
        <img class="film-poster" src="/film-poster.png" alt="" aria-hidden="true"></div>
      <figcaption>Concept film · scenery stylized · numbers from the app's timetable (Sept 2026)</figcaption>
    </figure>
  </div>
</section>`
}
