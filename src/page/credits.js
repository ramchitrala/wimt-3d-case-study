import { CONCEPT } from '../screens/phone-frame.js'
import { esc } from '../ui/format.js'

const TERRAIN = `* ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and
  funded under National Science Foundation awards 1043681, 1559691, and 1542736;
* Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017;
* Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM)
  Österreich;
* Canada terrain data contains information licensed under the Open Government
  Licence – Canada;
* Europe terrain data produced using Copernicus data and information funded by the
  European Union - EU-DEM layers;
* Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration
* Mexico terrain data source: INEGI, Continental relief, 2016;
* New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New
  Zealand and the New Zealand Government (All rights reserved);
* Norway terrain data © Kartverket;
* United Kingdom terrain data © Environment Agency copyright and/or database right
  2015. All rights reserved;
* United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data
  courtesy of the U.S. Geological Survey.`

export function render() {
  return `<section id="credits" class="section">
  <h2>Credits</h2>
  <ul class="credits">
    <li>Map data <a href="https://www.openstreetmap.org/copyright" rel="noopener" target="_blank">© OpenStreetMap contributors</a>, ODbL.</li>
    <li>Terrain: Terrain Tiles (<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" rel="noopener" target="_blank">attribution</a>):
      <pre>${esc(TERRAIN)}</pre></li>
    <li>Timetable and train data: Where is my Train app, bundled data (Sept 2026), which is the Konkan Railway monsoon timetable.
      The replay follows it; it is not live tracking.</li>
    <li>Fonts: Roboto, and in the film IBM Plex Sans, Noto Sans Devanagari, Cormorant Garamond and Lora (all SIL Open Font
      License), self-hosted. Icons: <a href="https://lucide.dev/license" rel="noopener" target="_blank">Lucide</a> (ISC). 3D: three.js (MIT).</li>
  </ul>
  <p class="disclaimer">${CONCEPT}. An independent design concept, not made, endorsed or reviewed by Google or the makers of
    Where is my Train; it uses no Google logos. Values marked “Example” or “Illustrative” are not data.</p>
</section>`
}
