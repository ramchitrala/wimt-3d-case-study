<p align="center">
  <img src="public/og-card.png" alt="Where is my Train in 3D, a feature concept" width="760">
</p>

# Where is my Train in 3D

*Concept · not affiliated with Google or Where is my Train*

A feature concept for Where is my Train: one new option, 3D, on the tracking screen the app already has. Tap it
and the station list turns into your train on its real route. Tap it again and you're back on the list.

[Live site](https://wimt-3d-case-study.vercel.app) · [Prototype](https://wimt-3d-case-study.vercel.app/prototype) ·
[Concept film](https://wimt-3d-case-study.vercel.app/film)

## Why I built it

Where is my Train already knows almost everything a 3D view would need. It has the timetable for every train,
where each station is, the rake type and the coach order, and it can place your train from GPS or from cell
towers when there's no internet. Today all of that shows up as a list of stations.

I wanted to show that 3D could be one more chip on that screen, next to Today, Alarm, Coach and Share, with the
rest of the app left as it is. The 3D view keeps the app's own header and colours. The ground is plain terrain,
with no trees or station buildings, and the train is drawn from data the app already has. The only new things the
app would need are a terrain strip for each route and a small 3D renderer.

The [case study](https://wimt-3d-case-study.vercel.app) walks through it: the feature, what it reuses from the
app, how big the download is, and the projects that came closest before.

## Try it

The prototype runs three real trains on the Konkan line, from Mumbai CSMT to Madgaon:

| Train | From the app's coach list |
| --- | --- |
| [22229 Madgaon Vande Bharat Express](https://wimt-3d-case-study.vercel.app/prototype?train=22229) | TrainSet Rake · 8 coaches |
| [10103 Mandovi Express](https://wimt-3d-case-study.vercel.app/prototype?train=10103) | LHB Rake · 23 coaches |
| [11003 Tutari Express](https://wimt-3d-case-study.vercel.app/prototype?train=11003) | ICF-CBC Rake · 19 coaches, 2 locomotives |

Press play to run the timetable, then tap 3D. The camera button switches between views. What you see is a replay
of the timetable, labelled Replay, so it doesn't track a real train. The app's other buttons stay on the screen
but do nothing here; tap one and it tells you that only 3D is new.

On a computer the prototype sits in a phone frame with a short guide and a train picker beside it. On a phone it
fills the screen.

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/images/prototype-list.png" width="250" alt="The app's tracking screen for 22229 with the new 3D chip next to Today, Alarm, Coach and Share"><br>The tracking screen, with the 3D chip</td>
    <td align="center" width="33%"><img src="docs/images/prototype-3d.png" width="250" alt="The same screen in 3D: the Vande Bharat trainset on its track near Khed, with the next-station card"><br>After tapping 3D</td>
    <td align="center" width="33%"><img src="docs/images/film.png" width="250" alt="A frame from the concept film: the route from above with a speed and next-station card"><br>The concept film</td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/prototype-desktop.png" width="900" alt="The prototype on a computer: the phone in 3D on the left, the guide and the train picker on the right"><br>
  The prototype on a computer
</p>

<p align="center">
  <img src="docs/images/case-study.png" width="900" alt="The case study page: the title, a short summary and the concept film in the app's blue"><br>
  The case study
</p>

## How it works

### The route

The 581 km from Mumbai CSMT to Madgaon fit in one 358 KB file: 11,628 rows, one every 50 m, each
with 31 terrain heights across 6.6 km, stored as differences from the row before and gzipped. The same file
carries the track, water, tunnels and bridges. Track height is the terrain smoothed to a 1% grade. Tunnels and
bridges come from OpenStreetMap, and a few short bridges are inferred from the terrain. In the app this file would
ride along in the existing offline download, so 3D would keep working in tunnels and without signal.

### The trains

`public/data/trains.json` has each train's stops, timings, rake type and coach order, from the
timetable the app bundles (September 2026). The 3D train is built car by car in that order: a Vande Bharat
trainset, or LHB and ICF coaches with their locomotives. The Mandovi Express list has no locomotive, so one is drawn
in front and the 3D card says so. Liveries are illustrative, because the app's data doesn't include them.

I prepared the route file and the train data offline with a separate set of scripts that aren't in this repo.
What they produced is in `public/data/`.

### Rendering

The 3D view uses three.js r149, with a quality tier chosen for the device. On the lowest tier it held 30 fps or
better with both the 8-car trainset and the 24-vehicle Mandovi Express, with median frames of 1.5 ms and 4 ms in a
desktop browser. I haven't measured real phones yet.

### Download size

The prototype's first load is about 1.4 MB, including the route file and three.js. The fonts are
self-hosted, and nothing loads from a CDN.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest
npm run build    # builds dist/, then runs the publish checks
```

The publish check (`scripts/check-publish.mjs`) fails the build if a page is missing the concept line, if anything
loads from a CDN, or if the prototype's first load goes over 3 MB.

The prototype takes a few URL options:

| Option | What it does |
| --- | --- |
| `?train=22229`, `10103` or `11003` | picks the train |
| `?view=3d` | opens straight in 3D |
| `?t=<minutes after midnight>` | sets the replay clock |
| `?quality=low`, `medium` or `high` | overrides the detail tier |
| `?motion=reduce` | forces reduced motion |
| `?debug=fps` | shows the frame rate |
| `?debug=world` | opens the bare 3D world (dev server only) |

The live site is a static build on Vercel. `node scripts/vercel-output.mjs dist <folder>` writes a prebuilt output
to that folder, and `vercel deploy --prebuilt --prod` from inside it publishes it.

## Project layout

```
index.html, prototype.html, film.html   the three pages
src/page/      the case study
src/ui/        the prototype: app screen, controls, 3D card, cameras, URL options
src/screens/   the app's existing screens, recreated
src/scene/     the 3D world: terrain, track, structures, train, labels, quality tiers
src/replay/    the timetable replay
src/data/      the route file and train data loaders
src/film/      the concept film (React)
src/site/      the top bar every page shares
src/styles/    the app's colours and type, and the film's styles
public/data/   the route file and trains.json
test/          vitest tests
scripts/       publish checks, the Vercel output, screenshot capture
docs/images/   the screenshots above
```

## Credits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The route file is a
  derived database and is shared under the ODbL too.
- Terrain: [Terrain Tiles](https://github.com/tilezen/joerd/blob/master/docs/attribution.md). The full attribution
  list is in the credits on the site.
- Timetable and train data: Where is my Train's bundled data (September 2026), which is the Konkan Railway monsoon
  timetable.
- Fonts: Roboto, and in the film IBM Plex Sans, Noto Sans Devanagari, Cormorant Garamond and Lora, all under the
  SIL Open Font License and self-hosted through Fontsource.
- Icons: [Lucide](https://lucide.dev/license) (ISC). 3D: [three.js](https://threejs.org) (MIT). The film uses
  React (MIT).

## Disclaimer

This is an independent design concept. Google and the makers of Where is my Train didn't make, endorse or review
it, and it uses no Google logos. Where is my Train, its name and its screens belong to their owners. Values
marked Example or Illustrative aren't real data.

## License

My code is under the [MIT License](LICENSE). The map, terrain and timetable data, the fonts, and the app's name and
screens keep their own licenses and owners.

Made by Ram ([@ramchitrala](https://github.com/ramchitrala)).
