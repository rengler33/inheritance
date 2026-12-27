// Hearth Fields: a hillside of crop terraces below the Express station, with a
// packing hall inside the hill. This file holds the layout and the walking
// checks. src/hearth-scene.ts draws it from the same numbers.
import type { Bounds, Zone } from './zones'
import { ship, smooth } from './ship.ts'

// d is metres forward of the open end of the station terrace, along -Z. All
// rectangles are [centre x, centre d, width across, length along d].
export const origin = 2000
export const hearthD = (z: number) => origin - z
type Rect = [number, number, number, number]
const inside = (x: number, d: number, [cx, cd, w, l]: Rect, by = 0) =>
  Math.abs(x - cx) < w / 2 + by && Math.abs(d - cd) < l / 2 + by

export const base = 3
export const field = { half: 200, aft: -110, end: 300 }
// Five tiers step down 6 m at a time, each with one ramp cut into its front.
export const hill = { left: -90, right: 74, top: 33, drop: 6, depth: 36 }
export const tiers = [0, 1, 2, 3, 4].map((i) => ({
  level: hill.top - i * hill.drop,
  start: i * hill.depth,
  end: (i + 1) * hill.depth,
  ramp: i % 2 ? -36 : 20,
}))
export const ramp = { half: 3, length: 15 }
export const hillEnd = tiers.length * hill.depth
// Solid width of a railing, along every drop deeper than a step.
export const rail = 0.5
// Planted beds on every tier, as spans of x and of distance from its start.
// The two wide gaps are for the ramps and the narrow one is a footpath.
export const bedsAcross = [
  [-84, -42],
  [-30, -12],
  [-5, 14],
  [26, 68],
]
export const bedsAlong = [
  [4, 11],
  [13, 19],
  [23, 32],
]
// Shaded hall inside the hill, reached from the yard under the station and by
// a tunnel from the lower fields. The floor is level with the ground outside.
export const hall = { left: -50, right: 34, start: 8, end: 100, ceiling: 17 }
export const portal = { x: -8.5, half: 8, height: 9 }
export const tunnel = { x: -8.5, half: 4, height: 4 }
export const packing: Rect[] = [
  [-38, 52, 5, 56],
  [-24, 52, 5, 56],
  [7, 52, 5, 56],
  [20, 46, 5, 44],
]
// A lift shaft from the hall, through the third tier, to a lookout balcony.
export const lift = { x: 28, d: 88, half: 2.6, low: base, high: 48 }
export const balcony: Rect = [28, 88, 26, 22]
// Ground level structures, all solid: glasshouses, market stalls in the yard
// and the column that carries the aft end of the station terrace.
export const glasshouses: Rect[] = [
  [-70, 225, 26, 60],
  [-34, 225, 26, 60],
  [34, 225, 26, 60],
  [70, 225, 26, 60],
]
export const stalls: Rect[] = [
  [-30, -24, 8, 5],
  [-30, -40, 8, 5],
  [-30, -56, 8, 5],
  [14, -24, 8, 5],
  [14, -40, 8, 5],
  [14, -56, 8, 5],
]
export const column: Rect = [-8.55, -86, 3, 3]
export const clearing: Bounds = {
  x: [-230, 230],
  z: [origin - 330, origin + 140],
}

// Open ground, level around the hill and following the hull beyond it.
export function groundHeight(x: number) {
  const bend = ship.radius - Math.sqrt(ship.radius ** 2 - x * x)
  return base + bend * smooth(110, 200, Math.abs(x))
}
// Top of the hill at a position, planting aside, or null off the hill.
export function tierHeight(x: number, d: number) {
  if (x < hill.left || x > hill.right) return null
  const tier = d < 0 ? undefined : tiers.find((t) => d <= t.end)
  if (!tier) return null
  const down = d - (tier.end - ramp.length)
  return Math.abs(x - tier.ramp) < ramp.half && down > 0
    ? tier.level - (down * hill.drop) / ramp.length
    : tier.level
}
function onTier(x: number, d: number) {
  const top = tierHeight(x, d)
  if (top === null) return null
  const tier = tiers.find((t) => d <= t.end)!
  const side = Math.abs(x - tier.ramp),
    along = d - tier.start
  if (side >= ramp.half) {
    const beside = along > hill.depth - ramp.length && side < ramp.half + rail
    if (beside || tier.end - d < rail) return null
  }
  if (x < hill.left + rail || x > hill.right - rail) return null
  // The hill is a cliff above the yard, except where the station meets it.
  if (tier.level === hill.top && d < rail && (x < -13.2 || x > -3.9))
    return null
  const planted =
    bedsAcross.some(([a, b]) => x > a && x < b) &&
    bedsAlong.some(([a, b]) => along > a && along < b)
  return planted || inShaft(x, d) ? null : top
}
const inShaft = (x: number, d: number) =>
  Math.abs(x - lift.x) < lift.half && Math.abs(d - lift.d) < lift.half
function onHallFloor(x: number, d: number) {
  const open =
    (x > hall.left && x < hall.right && d >= hall.start && d <= hall.end) ||
    (Math.abs(x - portal.x) < portal.half && d >= 0 && d <= hall.start) ||
    (Math.abs(x - tunnel.x) < tunnel.half && d >= hall.end && d <= hillEnd)
  return open && !inShaft(x, d) && !packing.some((r) => inside(x, d, r))
    ? base
    : null
}
// Slabs at a position from the top down, each with the deck on it. A deck is
// null where something stands on the slab, which blocks the way there without
// opening the way to whatever lies beneath.
function slabs(x: number, d: number): [number, number | null][] {
  const out: [number, number | null][] = []
  if (inside(x, d, balcony))
    out.push([
      lift.high,
      inside(x, d, balcony, -rail) && !inShaft(x, d) ? lift.high : null,
    ])
  const top = tierHeight(x, d)
  if (top !== null) out.push([top, onTier(x, d)], [base, onHallFloor(x, d)])
  else {
    const h = groundHeight(x)
    const taken = [...glasshouses, ...stalls, column].some((r) =>
      inside(x, d, r),
    )
    out.push([h, taken ? null : h])
  }
  return out
}
const reach = (x: number, z: number, height: number) =>
  slabs(x, hearthD(z)).find(([slab]) => height > slab - 2)?.[1] ?? null
const decksAt = (x: number, z: number) =>
  slabs(x, hearthD(z)).flatMap(([, deck]) => deck ?? [])

const named = {
  district: 'Fields · 08',
  yaw: 0,
}
const within = (x: number, z: number) =>
  Math.abs(x) <= field.half &&
  hearthD(z) >= field.aft &&
  hearthD(z) <= field.end
export const hearthZone: Zone = {
  id: 'hearth',
  bounds: {
    x: [-field.half, field.half],
    z: [origin - field.end, origin - field.aft],
  },
  surface: (x, z) => decksAt(x, z)[0] ?? null,
  under: (x, z) => decksAt(x, z).slice(1),
  decks: (x, z, feet) => {
    const deck = reach(x, z, feet)
    return deck === null ? [] : [deck]
  },
  landing: (x, z, eye) => reach(x, z, eye),
  gates: [{ stop: 1, end: 1, label: 'Crop terraces' }],
  lifts: [
    {
      x: lift.x,
      z: origin - lift.d,
      seconds: 9,
      low: {
        name: 'Packing Hall',
        x: lift.x - 4.5,
        y: lift.low,
        z: origin - lift.d,
        yaw: Math.PI / 2,
      },
      high: {
        name: 'Fieldwatch',
        x: lift.x,
        y: lift.high,
        z: origin - lift.d - 4.5,
        yaw: 0,
      },
    },
  ],
  clearing,
  destinations: [
    {
      ...named,
      id: 'packing',
      name: 'Packing Hall',
      view: 'Shaded hall inside the hill',
      near: base,
      x: -8.5,
      z: origin - 14,
      pitch: 0.04,
      contains: (x, y, z) => {
        const d = hearthD(z),
          top = tierHeight(x, d)
        return top !== null && y < Math.min(top, hall.ceiling)
      },
    },
    {
      ...named,
      id: 'fieldwatch',
      name: 'Fieldwatch',
      view: 'Lookout over the terraces',
      near: lift.high,
      x: lift.x,
      // Close to the rail, to see over it to the terraces below.
      z: origin - lift.d - 10.45,
      yaw: 0.29,
      pitch: -0.53,
      contains: (x, y, z) =>
        inside(x, hearthD(z), balcony) && y > lift.high - 1 && y < 90,
    },
    {
      ...named,
      id: 'terraces',
      name: 'Crop Terraces',
      view: 'Stepped fields below the station',
      near: hill.top,
      x: -8.5,
      z: origin - 2,
      pitch: -0.18,
      contains: (x, y, z) => {
        const top = tierHeight(x, hearthD(z))
        return top !== null && y >= top - 1 && y < 90
      },
    },
    {
      ...named,
      id: 'lowfields',
      name: 'Lower Fields',
      view: 'Glasshouses and open ground',
      x: 0,
      z: origin - 190,
      pitch: 0.03,
      contains: (x, y, z) => within(x, z) && y < 90,
    },
  ],
}
