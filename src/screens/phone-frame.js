// A 360-wide phone that every app screen sits in, with the concept label on the screen itself.
import { esc } from '../ui/format.js'

export const CONCEPT = 'Concept · not affiliated with Google or Where is my Train'

export function phoneFrame(inner, { label, theme = 'app' }) {
  return `<figure class="ph ph-${theme}">
  <div class="ph-screen">${inner}<div class="ph-concept">${CONCEPT}</div></div>
  <figcaption class="ph-cap">${esc(label)}</figcaption>
</figure>`
}
