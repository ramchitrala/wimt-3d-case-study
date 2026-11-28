// three.js with colour management on before any THREE.Color is created, so hex colours are read as
// sRGB and converted once. Every scene module imports THREE from here.
import * as THREE from 'three'

if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false

export * from 'three'
