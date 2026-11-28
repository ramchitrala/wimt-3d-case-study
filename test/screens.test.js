import { describe, expect, test } from 'vitest'
import * as cellTower from '../src/screens/current/cell-tower.js'
import * as coachLayout from '../src/screens/current/coach-layout.js'
import * as insideTrain from '../src/screens/current/inside-train.js'
import * as listOnline from '../src/screens/current/list-online.js'
import * as mapView from '../src/screens/current/map-view.js'
import * as platformInfo from '../src/screens/current/platform-info.js'

const CONCEPT = 'Concept · not affiliated with Google or Where is my Train'
const current = { listOnline, insideTrain, mapView, coachLayout, platformInfo, cellTower }
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('recreated current screens', () => {
  test.each(Object.entries(current))('%s carries the recreation and concept labels', (_, screen) => {
    const html = screen.render()
    expect(html).toContain('Recreated from the app, v7.1.5')
    expect(html).toContain(CONCEPT)
  })

  test.each(Object.entries(current))('%s leaks no resource names or references', (_, screen) => {
    expect(screen.render()).not.toMatch(/@(string|color|layout|drawable)\/|activity_track|track_row|\bR\.id\b/)
  })

  test('the station list keeps the app’s own headings and marks invented values as Example', () => {
    const t = text(listOnline.render())
    for (const s of ['Arrival', 'Departure', 'Today', 'Alarm', 'Coach', 'Share', 'Khed', 'Ratnagiri', 'Example']) expect(t).toContain(s)
  })

  test('the coach screen shows 22229’s coach order from the app data', () => {
    expect(text(coachLayout.render())).toMatch(/C7.*C6.*E1.*C5.*C4.*C3.*C2.*C1/)
  })

  test('the cell-tower state shows today’s offline view as built', () => {
    const t = text(cellTower.render())
    expect(t).toContain('Finding nearby cell towers')
    expect(t).toContain('Cell Tower (Use Inside Train Only)')
  })

  test('platform info is asked of travellers', () => {
    const t = text(platformInfo.render())
    expect(t).toContain('Please add the platform number')
    expect(t).toContain('Your contribution will help other travellers')
  })
})

describe('the same screen with the one new chip', async () => {
  const chip = await import('../src/screens/current/list-3d-chip.js')
  test('it is today’s list plus a 3D chip, labelled as the only new control', () => {
    const html = chip.render()
    expect(html).toContain('a-chip-3d')
    expect(html).toContain(CONCEPT)
    expect(text(html)).toContain('Concept · the only new control')
    for (const s of ['Today', 'Alarm', 'Coach', 'Share', '3D', 'Arrival', 'Departure', 'Khed', 'Ratnagiri']) expect(text(html)).toContain(s)
  })
})
