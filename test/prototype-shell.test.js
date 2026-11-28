// @vitest-environment happy-dom
// The prototype page's shell, loaded as the browser loads it: the top bar must not wait for the train data,
// or a slow or failed load leaves the page with no way back to the case study.
import { afterEach, describe, expect, test, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())

describe('the prototype page shell', () => {
  test('the top bar is there before the train data arrives, and stays on the load-failure screen', async () => {
    document.documentElement.className = ''
    document.body.innerHTML = '<div class="proto-layout"><div class="phone"><main id="app" class="proto"></main></div></div>'
    let fail
    vi.stubGlobal('fetch', () => new Promise((_, reject) => { fail = reject }))
    await import('../src/ui/prototype-app.js')

    expect(document.body.firstElementChild.matches('header.site-bar')).toBe(true)
    expect(document.querySelector('.site-links [aria-current="page"]').textContent).toBe('Prototype')

    fail(new Error('offline'))
    await vi.waitFor(() => expect(document.getElementById('app').textContent).toMatch(/could not be loaded/))
    expect(document.querySelectorAll('header.site-bar .site-links a')).toHaveLength(3)
  })
})
