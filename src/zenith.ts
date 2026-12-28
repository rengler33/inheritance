// Zenith Gardens: a loop of raised courts off the Ring platform opposite the
// quay. Coordinates are those of the ship turned half a turn, so that up is
// +Y here as well and the hull is at zero. The concept and its plan are in
// docs/zenith-gardens.
import type { Bounds, Zone } from './zones'
import {
  aft,
  courtyard,
  inside,
  middle,
  pairs,
  rail,
  type Deck,
  type Edges,
} from './courts.ts'
import { ship } from './ship.ts'
import { ringFloor } from './timetable.ts'

export { middle, rail, aft as zenithS }
export const half = Math.PI

const h = (above: number) => ringFloor + above
export const courts: Deck[] = [
  { name: 'gate', at: [33, 39, 5.25, 24], from: h(0) },
  { name: 'walk', at: [20, 100, 24, 40], from: h(0) },
  { name: 'rise', at: [100, 148, 24, 40], from: h(0), to: h(12), along: 'x' },
  { name: 'eye', at: [148, 196, 14, 50], from: h(12) },
  {
    name: 'descent',
    at: [168, 180, 50, 104],
    from: h(12),
    to: h(-6),
    along: 's',
  },
  { name: 'grove', at: [116, 196, 104, 162], from: h(-6) },
  {
    name: 'saddle',
    at: [92, 116, 120, 128],
    from: h(-14),
    to: h(-6),
    along: 'x',
  },
  { name: 'violet', at: [20, 92, 82, 162], from: h(-14) },
  { name: 'return', at: [32, 40, 40, 82], from: h(0), to: h(-14), along: 's' },
]
export const beds: Edges[] = [
  ...pairs(
    [
      [150, 160],
      [184, 194],
    ],
    [
      [16, 24],
      [40, 48],
    ],
  ),
  ...pairs(
    [
      [120, 140],
      [148, 164],
      [182, 192],
    ],
    [
      [108, 116],
      [132, 158],
    ],
  ),
  ...pairs(
    [
      [24, 30],
      [44, 60],
      [68, 88],
    ],
    [
      [86, 115],
      [133, 158],
    ],
  ),
]
// The ring overhead frames the view. Its feet stand in the corner beds.
export const hoop = { x: 174, s: 32, radius: 12, height: h(22) }
// A telescope trained on the quay, on a post that is walked around.
export const scope = { x: 180, s: 32, radius: 0.5, eye: 1.6 }
export const clearing: Bounds = {
  x: [-60, 225],
  z: [middle - 30, middle + 190],
}

const gate = { stop: 2, from: 33, to: 39, label: 'Amber Gate' }
const {
  courtHeight: heightAt,
  area,
  ...floors
} = courtyard(
  courts,
  gate,
  (x, s) =>
    beds.some((bed) => inside(x, s, bed)) ||
    Math.hypot(x - scope.x, s - scope.s) < scope.radius,
)
export const courtHeight = heightAt

// Line of sight from the telescope to the middle of the canal at the quay,
// which is overhead at the far side of the ship.
const reach = {
  x: 0 - scope.x,
  y: 2 * ship.radius - 2 - (h(12) + scope.eye),
  z: 0 - (middle + scope.s),
}
const sight = {
  yaw: Math.atan2(-reach.x, -reach.z),
  pitch: Math.atan2(reach.y, Math.hypot(reach.x, reach.z)),
}

const named = { district: 'Gardens · 11', yaw: 0 }
export const zenithZone: Zone = {
  id: 'zenith',
  bounds: { x: [18, 198], z: [middle + 5.25, middle + 164] },
  ...floors,
  ringGates: [gate],
  scopes: [
    {
      name: 'Aster Quay',
      x: scope.x,
      y: h(12),
      z: middle + scope.s,
      eye: scope.eye,
      ...sight,
    },
  ],
  clearing,
  destinations: [
    {
      ...named,
      id: 'eye',
      name: 'Quay Eye',
      view: 'High court facing home',
      x: 178,
      z: middle + 32,
      yaw: -Math.PI / 2,
      pitch: 0.15,
      contains: area('eye'),
    },
    {
      ...named,
      id: 'grove',
      name: 'Moon Grove',
      view: 'Silver pears and small lights',
      x: 174,
      z: middle + 110,
      yaw: Math.PI,
      pitch: 0.02,
      contains: area('grove'),
    },
    {
      ...named,
      id: 'violet',
      name: 'Violet Court',
      view: 'Iris beds below the Ring',
      x: 36,
      z: middle + 154,
      yaw: 0,
      pitch: 0.08,
      contains: area('violet'),
    },
    {
      ...named,
      id: 'skywalk',
      name: 'Sky Walk',
      view: 'Brass line up from the platform',
      x: 36,
      z: middle + 30,
      yaw: -Math.PI / 2,
      pitch: 0.05,
      contains: (_x, y) => y < 110,
    },
  ],
}
