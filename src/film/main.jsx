// /film — the concept film, compiled by Vite and fed real data. Modules load in their original order.
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import '@fontsource/ibm-plex-sans/600.css'
import '@fontsource/ibm-plex-sans/700.css'
import '@fontsource/noto-sans-devanagari/600.css'
import '@fontsource/noto-sans-devanagari/700.css'
import '@fontsource/cormorant-garamond/400.css'
import '@fontsource/cormorant-garamond/400-italic.css'
import '@fontsource/lora/400.css'
import '@fontsource/lora/400-italic.css'
import '../styles/classical.css'
import './globals.js'
import './animations-v3.jsx'
import './tweaks-panel.jsx'
import './konkan-world.js'
import './konkan-piece.jsx'
import { watchVisibility } from './visibility.js'

const root = window.ReactDOM.createRoot(document.getElementById('film'))
root.render(<window.KonkanApp />)

// Pause while the film is out of view (in the case study it is an iframe the reader scrolls past).
watchVisibility(document.documentElement, (visible) => {
  window.dispatchEvent(new CustomEvent('film-visibility', { detail: { visible } }))
})
