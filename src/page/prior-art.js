const ITEMS = [
  ['The app’s own 2D map view', 'Where is my Train', 'the train as a marker on a map', []],
  ['RailView', '56steve', 'a 3D map of the Mumbai suburban network',
    [['GitHub', 'https://github.com/56steve/rail-view'], ['site', 'https://rail-view.vercel.app']]],
  ['3d-train-tracker', 'kishlaykumar94', 'live trains over photoreal terrain',
    [['GitHub', 'https://github.com/kishlaykumar94/3d-train-tracker'], ['site', 'https://3d-train-tracker.vercel.app']]],
  ['RailPulse', 'Mohammed-Ashraf-Shaik', 'camera modes inspired by Where is my Train',
    [['GitHub', 'https://github.com/Mohammed-Ashraf-Shaik/where_is_my_train']]],
  ['IRCTC Train Running Status, UI animation', 'Shyamhari Radhakrishnan, Jan 2024', 'a running-status timeline in motion',
    [['Dribbble', 'https://dribbble.com/shots/23459504-IRCTC-Train-Running-Status-UI-Animation']]],
  ['Train Finder app UI', 'VMXDESIGNS', 'a Where is my Train concept with a map',
    [['Figma', 'https://www.figma.com/community/file/1321838406175890863/train-finder-app-ui']]],
]

export function render() {
  return `<section id="prior-art" class="section">
  <h2>Who came close</h2>
  <p class="intro">No public 3D proposal for Where is my Train turned up; these come closest.</p>
  <ul class="prior">${ITEMS.map(([name, by, note, links]) => `<li><strong>${name}</strong> <span class="muted">· ${by}</span> — ${note}${
    links.length ? ` · ${links.map(([t, h]) => `<a href="${h}" rel="noopener" target="_blank">${t}</a>`).join(' · ')}` : ''}</li>`).join('')}</ul>
</section>`
}
