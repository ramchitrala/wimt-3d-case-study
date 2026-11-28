import { expect, test } from 'vitest'
import * as THREE from 'three'

test('three is pinned to r149', () => {
  expect(THREE.REVISION).toBe('149')
})
