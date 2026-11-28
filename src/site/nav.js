// The top bar every page shares: the site's name and links to the case study, the prototype and the film.
// Pages framed inside the case study (the film, the live 3D phone) hide it.

const LINKS = [
  ['home', 'Case study', '/'],
  ['prototype', 'Prototype', '/prototype'],
  ['film', 'Film', '/film'],
]

export function renderSiteBar(current) {
  const links = LINKS.map(([id, label, href]) =>
    `<a href="${href}"${id === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')
  return `<header class="site-bar">
  <a class="site-brand" href="/">Where is my Train in 3D <small><span class="site-sep">· </span>a concept</small></a>
  <nav class="site-links" aria-label="Site">${links}</nav>
</header>`
}

// True inside a frame. A frame from another origin cannot even ask, which also means framed.
export function isEmbedded(win = globalThis) {
  try {
    return win.self !== win.top
  } catch {
    return true
  }
}

// Puts the bar first in the body of a page opened on its own; a framed page instead gets the 'embedded' class
// on <html> and no bar. Returns whether the page is framed.
export function mountSiteBar(current, { doc = globalThis.document, win = globalThis } = {}) {
  const embedded = isEmbedded(win)
  doc.documentElement.classList.toggle('embedded', embedded)
  if (!embedded) doc.body.insertAdjacentHTML('afterbegin', renderSiteBar(current))
  return embedded
}
