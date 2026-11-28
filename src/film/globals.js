// Globals the concept film's modules read, set before any of them loads: libraries from npm (no CDN,
// no in-browser compiler), the real data, and the composition settings.
import React from 'react'
import * as ReactDOM from 'react-dom'
import { createRoot } from 'react-dom/client'
import * as THREE from 'three'
import { filmAutoplay } from './motion.js'
import realData from './real-data.js'

window.React = React
window.ReactDOM = { ...ReactDOM, createRoot }
window.THREE = THREE
window.FILM_DATA = realData

window.OM_SCENES = JSON.stringify([
  { name: 'List', dur: 5, desc: 'The familiar linear station list; the train icon pulses between Khed and Ratnagiri' },
  { name: 'Transform', dur: 6, desc: 'The timeline tilts back, bends into the coast, terrain rises and the camera dives to the train' },
  { name: 'Viaduct', dur: 5, desc: `Chase camera through a laterite cutting and over ${realData.bridgeName}` },
  { name: 'Tunnel', dur: 4.3, desc: `Terrain turns x-ray as the train runs through ${realData.tunnelName}` },
  { name: 'Cab', dur: 2.5, desc: 'Switch to the cab view, running past a level crossing' },
  { name: 'Side', dur: 3.2, desc: 'Side tracking past Bhoke, where 22229 runs through without stopping' },
  { name: 'Orbit', dur: 4, desc: 'Free orbit around the train through a short monsoon shower' },
  { name: 'Arrival', dur: 6, desc: 'The train slows into Ratnagiri at 10:40 and the status changes to Arrived' },
  { name: 'Network', dur: 4, desc: 'Pull back to the Konkan corridor with other trains placed by timetable, and the tagline' },
])
window.OM_PLAYBACK = '{"mode":"loop"}'
window.FILM_AUTOPLAY = filmAutoplay(window)
window.TWEAK_DEFAULTS = { motionEditor: false, rain: true, motionBlur: true, hudAccent: '#f4f2ee' }
