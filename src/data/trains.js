// The trains the prototype can show (trains.json): each one's stops on the route, rake and coach order,
// all from the app's bundled data. The replay reads a train's stops; the 3D view reads its coaches.
export const DEFAULT_TRAIN = '22229'

// A locomotive in the app's coach list: its code's letters are just 'L' ('L', 'L1'; not 'LPR', a parcel van).
export const isLocomotive = (code) => (String(code).match(/^[A-Za-z]+/)?.[0] ?? '').toUpperCase() === 'L'

// A train's vehicles as the side panel and the case study state them: the app's rake label, then the
// coaches, with locomotives counted apart, since some trains' lists include them.
export function rakeSummary(train) {
  const codes = train.coaches ?? []
  const locos = codes.filter(isLocomotive).length
  const loco = locos ? `, ${locos} locomotive${locos === 1 ? '' : 's'}` : ''
  return `${train.rake ?? 'Rake not listed'} · ${codes.length - locos} coaches${loco}`
}

export async function loadTrains(url, { fetchImpl = globalThis.fetch } = {}) {
  let res
  try {
    res = await fetchImpl(url)
  } catch (e) {
    throw Object.assign(new Error(`could not fetch ${url}`), { reason: 'http', cause: e })
  }
  if (!res.ok) throw Object.assign(new Error(`${url} answered ${res.status}`), { reason: 'http' })
  const data = await res.json()
  return { replayDate: data.replayDate, trains: data.trains }
}

export function pickTrain(data, no) {
  const { trains } = data
  return trains.find((t) => t.no === no) ?? trains.find((t) => t.no === DEFAULT_TRAIN) ?? trains[0]
}

export const halts = (train) => train.stops.filter((s) => s.halt)
