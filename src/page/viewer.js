const TRAINS = [
  // the same words as the prototype's side panel (rakeSummary, from the app's rake label and coach list)
  ['22229', 'Madgaon Vande Bharat Express', 'TrainSet Rake · 8 coaches'],
  ['10103', 'Mandovi Express', 'LHB Rake · 23 coaches'],
  ['11003', 'Tutari Express', 'ICF-CBC Rake · 19 coaches, 2 locomotives'],
]

export function render() {
  return `<section id="viewer" class="section">
  <h2>Try it: three trains, one route</h2>
  <p class="intro">Open a train, press play, then tap 3D. Movement is a replay of the timetable, labelled “Replay”.</p>
  <ul class="trains">${TRAINS.map(([no, name, rake]) => `<li><a class="train-card" href="/prototype?train=${no}">
    <strong>${no} ${name}</strong><span>${rake}</span></a></li>`).join('')}</ul>
  <p class="note">Each train is drawn from its rake and coach list in the app's data. Liveries are illustrative. The Mandovi
    Express list has no locomotive, so one is drawn in front and the 3D card says so.</p>
</section>`
}
