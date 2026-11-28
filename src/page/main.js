// The case study page. ?debug=screens shows every recreated phone screen side by side for review.
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '../styles/site.css'
import '../styles/screens.css'
import '../styles/page.css'
import { renderPage } from './render.js'

const params = new URLSearchParams(location.search)

async function screensGallery() {
  const current = import.meta.glob('../screens/current/*.js')
  const html = []
  for (const name of ['list-online', 'list-3d-chip', 'inside-train', 'map-view', 'coach-layout', 'platform-info', 'cell-tower']) {
    html.push((await current[`../screens/current/${name}.js`]()).render())
  }
  document.body.style.margin = '0'
  document.body.innerHTML = `<main class="screens-grid">${html.join('')}</main>`
}

if (params.get('debug') === 'screens') screensGallery()
else {
  document.getElementById('app').innerHTML = renderPage()
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
}
