// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { isEmbedded, mountSiteBar, renderSiteBar } from '../src/site/nav.js'

const here = dirname(fileURLToPath(import.meta.url)) // happy-dom replaces URL, so read by path
const bar = (current) => {
  const d = document.createElement('div')
  d.innerHTML = renderSiteBar(current)
  return d.querySelector('header.site-bar')
}

describe('the shared top bar', () => {
  test('links the case study, the prototype and the film', () => {
    const links = [...bar('home').querySelectorAll('nav a')].map((a) => [a.textContent.trim(), a.getAttribute('href')])
    expect(links).toEqual([['Case study', '/'], ['Prototype', '/prototype'], ['Film', '/film']])
  })
  test('marks the page you are on', () => {
    for (const [current, href] of [['home', '/'], ['prototype', '/prototype'], ['film', '/film']]) {
      const on = [...bar(current).querySelectorAll('nav a[aria-current="page"]')].map((a) => a.getAttribute('href'))
      expect(on, current).toEqual([href])
    }
  })
  test('names the site as a concept', () => {
    expect(bar('home').querySelector('.site-brand').textContent).toMatch(/concept/i)
  })
})

describe('isEmbedded', () => {
  test('a top-level page is not embedded; a framed one is, and so is one that cannot ask', () => {
    const w = {}
    w.self = w
    w.top = w
    expect(isEmbedded(w)).toBe(false)
    expect(isEmbedded({ self: {}, top: {} })).toBe(true)
    expect(isEmbedded({ self: {}, get top() { throw new Error('cross-origin') } })).toBe(true)
  })
})

describe('the site theme', () => {
  const siteCss = readFileSync(join(here, '../src/styles/site.css'), 'utf8')
  const barCss = readFileSync(join(here, '../src/styles/site-bar.css'), 'utf8')
  const css = siteCss + barCss
  test('the bar and the colours live in their own file, which the site stylesheet pulls in', () => {
    expect(siteCss).toMatch(/@import '\.\/site-bar\.css';/)
    expect(barCss).toMatch(/\.site-bar\s*\{/)
  })
  test('the bar file sets nothing page-wide, so the film keeps its own look under the bar', () => {
    expect(barCss).not.toMatch(/^(body|html|a|p|h[1-6]|\.btn|\.card)\b/m)
  })
  test('uses the app colours and Roboto', () => {
    expect(css).toMatch(/--app-primary:\s*#1360a5/i)
    expect(css).toMatch(/--app-bg:\s*#efefef/i)
    expect(css).toMatch(/font-family:\s*Roboto/)
  })
  test('hides the top bar inside the case study frames', () => {
    expect(css).toMatch(/\.embedded \.site-bar\s*\{[^}]*display:\s*none/)
  })
  test('on a phone the bar still says it is a concept: the narrow-screen rules keep "· a concept"', () => {
    const phone = barCss.slice(barCss.indexOf('@media (max-width: 480px)'), barCss.indexOf('@media (max-height: 450px)'))
    expect(phone).toMatch(/\.site-brand\s*\{/)
    expect(phone).not.toMatch(/\.site-brand small\s*\{[^}]*display:\s*none/)
    // on its own line under the name, without the separating dot, rather than broken mid-phrase
    expect(phone).toMatch(/\.site-brand small\s*\{[^}]*display:\s*block/)
    expect(phone).toMatch(/\.site-sep\s*\{[^}]*display:\s*none/)
    expect(bar('home').querySelector('.site-brand small .site-sep').textContent).toBe('· ')
  })
  test('on a phone the site name wraps instead of being cut off', () => {
    const phone = css.slice(css.indexOf('@media (max-width: 480px)'))
    expect(phone).toMatch(/\.site-brand\s*\{[^}]*white-space:\s*normal/)
  })
})

describe('the film page', () => {
  const html = readFileSync(join(here, '../film.html'), 'utf8')
  test('loads the top bar before the film, and the film script itself is unchanged', () => {
    const barAt = html.indexOf('<script type="module" src="/src/film/page-bar.js"></script>')
    expect(barAt).toBeGreaterThan(-1)
    expect(html.indexOf('<script type="module" src="/src/film/main.jsx"></script>')).toBeGreaterThan(barAt)
  })
  test('the bar module marks Film and brings only the bar styles and Roboto', () => {
    const src = readFileSync(join(here, '../src/film/page-bar.js'), 'utf8')
    expect(src).toMatch(/mountSiteBar\('film'\)/)
    expect(src).toContain("import '../styles/site-bar.css'")
    expect(src).toContain("import '@fontsource/roboto/500.css'")
    expect(src).not.toMatch(/styles\/site\.css|screens\.css|page\.css/)
  })
})

describe('mountSiteBar', () => {
  test('on its own a page gets the bar first in the body, with its own link marked', () => {
    document.documentElement.className = ''
    document.body.innerHTML = '<div id="film"></div>'
    const w = {}
    w.self = w
    w.top = w
    expect(mountSiteBar('film', { doc: document, win: w })).toBe(false)
    expect(document.body.firstElementChild.matches('header.site-bar')).toBe(true)
    expect(document.querySelector('.site-links [aria-current="page"]').textContent).toBe('Film')
    expect(document.documentElement.classList.contains('embedded')).toBe(false)
  })
  test('inside a frame it adds no bar and marks the page embedded', () => {
    document.documentElement.className = ''
    document.body.innerHTML = '<div id="film"></div>'
    expect(mountSiteBar('film', { doc: document, win: { self: {}, top: {} } })).toBe(true)
    expect(document.querySelector('.site-bar')).toBe(null)
    expect(document.documentElement.classList.contains('embedded')).toBe(true)
  })
})
