// Zenith Gardens: a loop of raised courts off the Ring platform opposite the
// quay. Coordinates are those of the ship turned half a turn, so that up is
// +Y here as well and the hull is at zero. The concept and its plan are in
// docs/zenith-gardens.
import type { Bounds, Zone } from './zones'
import { ship } from './ship.ts'
import { stacked, type Slabs } from './slabs.ts'
import { expressZ, junction, ringFloor } from './timetable.ts'

export const half = Math.PI
// Metres aft of the middle of the platform deck, which lies beside the track.
export const middle = expressZ(junction) + 7.45
export const zenithS = (z: number) => z - middle
export const rail = 0.5

// Edges as [x1, x2, s1, s2] with heights above the hull. A ramp climbs or
// falls evenly from `from` to `to` along the axis named.
export type Deck = {
  name: string
  at: [number, number, number, number]
  from: number
  to?: number
  along?: 'x' | 's'
}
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
// The platform is not walked here, but the gate is open where it joins.
const station: Deck = { name: 'station', at: [33, 39, 2, 5.25], from: h(0) }
type Edges = [number, number, number, number]
const pairs = (xs: number[][], ss: number[][]) =>
  xs.flatMap(([a, b]) => ss.map(([c, d]): Edges => [a, b, c, d]))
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

const inside = (x: number, s: number, [a, b, c, d]: Edges) =>
  x >= a && x <= b && s >= c && s <= d
function height(deck: Deck, x: number, s: number) {
  const { at, from, to = from, along } = deck
  const [a, b, c, d] = at
  return (
    from + (to - from) * (along === 's' ? (s - c) / (d - c) : (x - a) / (b - a))
  )
}
export function courtHeight(x: number, s: number) {
  const deck = courts.find((d) => inside(x, s, d.at))
  return deck ? height(deck, x, s) : null
}
// Whether a deck carries on at a point beside one of the given height.
function joins(x: number, s: number, level: number) {
  return [...courts, station].some(
    (d) => inside(x, s, d.at) && Math.abs(height(d, x, s) - level) < 0.5,
  )
}
function slabs(x: number, z: number): Slabs {
  const s = zenithS(z)
  const level = courtHeight(x, s)
  if (level === null) return []
  const exposed =
    !joins(x - rail, s, level) ||
    !joins(x + rail, s, level) ||
    !joins(x, s - rail, level) ||
    !joins(x, s + rail, level)
  const taken =
    beds.some((bed) => inside(x, s, bed)) ||
    Math.hypot(x - scope.x, s - scope.s) < scope.radius
  return [[level, exposed || taken ? null : level]]
}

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

const area = (name: string) => {
  const [a, b, c, d] = courts.find((deck) => deck.name === name)!.at
  return (x: number, y: number, z: number) =>
    inside(x, zenithS(z), [a - 1, b + 1, c - 1, d + 1]) && y < 110
}
const named = { district: 'Gardens · 11', yaw: 0 }
export const zenithZone: Zone = {
  id: 'zenith',
  bounds: { x: [18, 198], z: [middle + 5.25, middle + 164] },
  ...stacked(slabs),
  ringGates: [{ stop: 2, from: 33, to: 39, label: 'Amber Gate' }],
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
