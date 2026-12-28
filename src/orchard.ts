// Orchard Arc: a high walk and an apple press off the Ring platform a quarter
// of the way round the ship from the quay. Laid out as in courts.ts. The
// concept and its plan are in docs/orchard-arc.
import type { Bounds, Zone } from './zones'
import { courtyard, inside, middle, pairs, type Deck } from './courts.ts'
import { press } from './machine.ts'
import { ringFloor } from './timetable.ts'

export const quarterTurn = Math.PI / 2
const high = ringFloor + 12,
  low = ringFloor - 18
export const orchardCourts: Deck[] = [
  { name: 'gate', at: [1, 7, 5.25, 22], from: ringFloor },
  { name: 'climb', at: [1, 7, 22, 60], from: ringFloor, to: high, along: 's' },
  { name: 'balance', at: [-88, 96, 60, 80], from: high },
  { name: 'chute', at: [-84, -72, 80, 164], from: high, to: low, along: 's' },
  { name: 'incline', at: [80, 92, 80, 164], from: high, to: low, along: 's' },
  { name: 'russet', at: [-108, -20, 164, 196], from: low },
  { name: 'press', at: [-20, 28, 164, 196], from: low },
  { name: 'crabapple', at: [28, 116, 164, 196], from: low },
]
const rows = [
  [166, 174],
  [186, 194],
]
export const orchardBeds = pairs(
  [
    [-106, -88],
    [-68, -48],
    [-42, -24],
    [32, 50],
    [56, 76],
    [96, 114],
  ],
  rows,
)
// The press with its cup and barrel, and the four posts of the sail.
export const pressAt: [number, number, number, number] = [0, 8, 178, 184]
export const sailPosts = pairs(
  [
    [-14, -13],
    [21, 22],
  ],
  [
    [168, 169],
    [191, 192],
  ],
)
const solids = [...orchardBeds, pressAt, ...sailPosts]
export const orchardClearing: Bounds = {
  x: [-134, 142],
  z: [middle - 10, middle + 218],
}
const gate = { stop: 1, from: 1, to: 7, label: 'Scale Gate' }
const { courtHeight, area, ...floors } = courtyard(
  orchardCourts,
  gate,
  (x, s) => solids.some((solid) => inside(x, s, solid)),
)
export const orchardHeight = courtHeight

const district = 'Orchards · 12'
export const orchardZone: Zone = {
  id: 'orchard',
  bounds: { x: [-108, 116], z: [middle + 5.25, middle + 196] },
  ...floors,
  ringGates: [gate],
  jobs: [
    {
      name: 'Apple press',
      verb: 'Turn the screw',
      x: 4,
      y: low,
      z: middle + 177,
      machine: press,
    },
  ],
  clearing: orchardClearing,
  destinations: [
    {
      id: 'scale',
      name: 'Scale Gate',
      view: 'Weighing beam by the platform',
      district,
      x: 4,
      z: middle + 12,
      yaw: Math.PI,
      pitch: 0.24,
      contains: (x, y, z) => area('gate')(x, y, z) || area('climb')(x, y, z),
    },
    {
      id: 'balance',
      name: 'Balance Walk',
      view: 'The whole curve of the ship',
      district,
      x: 4,
      z: middle + 70,
      yaw: 1.44,
      pitch: 0.55,
      contains: area('balance'),
    },
    {
      id: 'press',
      name: 'First Press',
      view: 'Shared press under a striped sail',
      district,
      x: 4,
      z: middle + 175.5,
      yaw: Math.PI,
      pitch: 0.06,
      contains: area('press'),
    },
    {
      id: 'crabapple',
      name: 'Crabapple Row',
      view: 'Picking nets and yellow fruit',
      district,
      x: 86,
      z: middle + 180,
      yaw: Math.PI / 2,
      pitch: 0.02,
      contains: (x, y, z) =>
        area('crabapple')(x, y, z) || area('incline')(x, y, z),
    },
    {
      id: 'russet',
      name: 'Russet Run',
      view: 'Old trees below the fruit chute',
      district,
      x: -78,
      z: middle + 180,
      yaw: -Math.PI / 2,
      pitch: 0.02,
      contains: (_x, y) => y < 110,
    },
  ],
}
