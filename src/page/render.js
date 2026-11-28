// The case study page as one HTML string: the site's top bar, the hero, section links, then the sections.
import { renderSiteBar } from '../site/nav.js'
import * as credits from './credits.js'
import * as hero from './hero.js'
import * as oneOption from './one-option.js'
import * as priorArt from './prior-art.js'
import * as reuses from './reuses.js'
import * as shipsLight from './ships-light.js'
import * as viewer from './viewer.js'

const LINKS = [
  ['one-option', 'The feature'],
  ['reuses', 'What it reuses'],
  ['viewer', 'Try it'],
  ['ships-light', 'Size'],
  ['prior-art', 'Prior art'],
  ['credits', 'Credits'],
]
const sectionLinks = () =>
  `<nav class="section-links" aria-label="On this page">${LINKS.map(([id, label]) => `<a href="#${id}">${label}</a>`).join('')}</nav>`

export function renderPage() {
  const rest = [oneOption, reuses, viewer, shipsLight, priorArt, credits].map((s) => s.render()).join('')
  return `${renderSiteBar('home')}<main class="page">${hero.render()}${sectionLinks()}${rest}</main>`
}
