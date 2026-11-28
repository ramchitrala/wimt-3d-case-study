// 22229's halts as the app's bundled timetable gives them (Sept 2026), with the app's station titles.
// Distances are the timetable's cumulative km. Delays and platform numbers on the screens are not
// data and are labelled "Example" there.
export const TRAIN = { no: '22229', name: 'Madgaon Vande Bharat Express' }
export const HALTS = [
  { name: 'CSMT', km: 0, arr: null, dep: '05:25' },
  { name: 'Dadar Central', km: 9, arr: '05:32', dep: '05:34' },
  { name: 'Thane', km: 33, arr: '05:52', dep: '05:54' },
  { name: 'Panvel', km: 66, arr: '06:25', dep: '06:27' },
  { name: 'Khed', km: 239, arr: '08:44', dep: '08:46' },
  { name: 'Ratnagiri', km: 344, arr: '10:40', dep: '10:45' },
  { name: 'Kankavali', km: 456, arr: '12:50', dep: '12:52' },
  { name: 'Thivim', km: 534, arr: '14:20', dep: '14:22' },
  { name: 'Madgaon Junction', km: 580, arr: '16:00', dep: null },
]
export const COACHES = ['C7', 'C6', 'E1', 'C5', 'C4', 'C3', 'C2', 'C1']
export const RUNS_ON = ['Mon', 'Wed', 'Fri']
