// Route pack v1 reader. The pack is gzip of: "WIMT", uint32 LE header length, UTF-8 JSON header,
// zero padding to 4 bytes, then little-endian sections listed in header.sections
// ({name, type, offset, count}, offsets counted from the end of the header padding).

export class PackLoadError extends Error {
  constructor(reason, message) {
    super(message ?? `route pack could not be loaded (${reason})`)
    this.name = 'PackLoadError'
    this.reason = reason // 'no-decompression' | 'bad-magic' | 'http'
  }
}

const ARRAYS = { float32: Float32Array, int16: Int16Array, uint8: Uint8Array }

export function parsePack(buffer) {
  const bytes = new Uint8Array(buffer)
  if (bytes.length < 8 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'WIMT') {
    throw new PackLoadError('bad-magic', 'not a route pack')
  }
  const headerLength = new DataView(buffer).getUint32(4, true)
  const header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + headerLength)))
  const base = 8 + headerLength + ((4 - ((8 + headerLength) % 4)) % 4)
  const sections = {}
  for (const s of header.sections) {
    sections[s.name] = new ARRAYS[s.type](buffer, base + s.offset, s.count)
  }
  // Terrain rows are stored as differences from the row above; rebuild absolute metres.
  const cols = header.offsetsM.length
  const terrain = Int16Array.from(sections.terrain)
  for (let i = cols; i < terrain.length; i++) terrain[i] += terrain[i - cols]
  return {
    header,
    centre: sections.centre,
    heading: sections.heading,
    trackElev: sections.trackElev,
    terrain,
    water: sections.water,
  }
}

export async function loadPack(url, { fetchImpl = globalThis.fetch } = {}) {
  if (typeof globalThis.DecompressionStream === 'undefined') {
    throw new PackLoadError('no-decompression', 'this browser cannot unpack the route data')
  }
  const response = await fetchImpl(url)
  if (!response.ok) throw new PackLoadError('http', `route pack request failed: HTTP ${response.status}`)
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return parsePack(await new Response(stream).arrayBuffer())
}
