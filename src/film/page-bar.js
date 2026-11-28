// The film page's shell, loaded before the film: the site's top bar when the film is opened on its own. Inside
// the case study's frame there is no bar and the film keeps the whole frame. Only the bar's own styles come in,
// so the film looks exactly as before under it.
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '../styles/site-bar.css'
import { mountSiteBar } from '../site/nav.js'

mountSiteBar('film')
