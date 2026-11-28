import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, test } from 'vitest'
import { loadPack, PackLoadError } from '../src/data/pack.js'

const fixture = new URL('./fixtures/tiny.pack', import.meta.url)
const servePack = (bytes) => async () => new Response(bytes)

describe('loadPack', () => {
  const realDecompression = globalThis.DecompressionStream
  afterEach(() => { globalThis.DecompressionStream = realDecompression })

  test('reads the fixture written by pipeline/pack_format.py', async () => {
    const pack = await loadPack('/tiny.pack', { fetchImpl: servePack(readFileSync(fixture)) })
    expect(pack.header.rows).toBe(41)
    expect(pack.header.train.coaches).toEqual(['C2', 'E1', 'C1'])
    expect(pack.centre).toBeInstanceOf(Float32Array)
    expect(pack.centre.length).toBe(82)
    expect(pack.centre[2 * 40 + 1]).toBe(2000)
    expect(Array.from(pack.trackElev.slice(0, 3))).toEqual([100, 101, 102])
    expect(pack.heading[0]).toBe(15708)
    // terrain comes back as absolute metres: 10 + row % 5 + |column - 15|
    expect(pack.terrain[0]).toBe(25)
    expect(pack.terrain[15]).toBe(10)
    expect(pack.terrain[3 * 31 + 15]).toBe(13)
    expect(pack.terrain[40 * 31 + 30]).toBe(25)
    expect(pack.water[0]).toBe(1)
    expect(pack.water[1]).toBe(0)
  })

  test('rejects with no-decompression when DecompressionStream is missing', async () => {
    globalThis.DecompressionStream = undefined
    await expect(loadPack('/tiny.pack', { fetchImpl: servePack(readFileSync(fixture)) }))
      .rejects.toMatchObject({ name: 'PackLoadError', reason: 'no-decompression' })
  })

  test('rejects with http on a failed response', async () => {
    const notFound = async () => new Response('missing', { status: 404 })
    await expect(loadPack('/tiny.pack', { fetchImpl: notFound })).rejects.toMatchObject({ reason: 'http' })
  })

  test('rejects with bad-magic when the file is not a route pack', async () => {
    const gz = await new Response(new Blob([new TextEncoder().encode('NOPE0000')]).stream()
      .pipeThrough(new CompressionStream('gzip'))).arrayBuffer()
    const err = await loadPack('/x.pack', { fetchImpl: servePack(gz) }).catch((e) => e)
    expect(err).toBeInstanceOf(PackLoadError)
    expect(err.reason).toBe('bad-magic')
  })
})
