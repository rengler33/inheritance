// Aft Works: a repair dock below the Aft Terminal station, with a machine shop
// on one side and crew quarters stepping up the other. This file holds the
// layout and the walking checks. src/aft-scene.ts draws it from the same
// numbers.
import type { Bounds, Zone } from './zones'
import { ship, smooth } from './ship.ts'
import { stacked, type Slabs } from './slabs.ts'

// d is metres forward of the open end of the station terrace, along -Z.
// Rectangles are [centre x, centre d, width across, length along d].
export const origin = 4400
export const aftD = (z: number) => origin - z
type Rect = [number, number, number, number]
const inside = (x: number, d: number, [cx, cd, w, l]: Rect, by = 0) =>
  Math.abs(x - cx) < w / 2 + by && Math.abs(d - cd) < l / 2 + by

export const base = 3
// The zone stops short of the ship's rib and the station column behind it.
export const field = { half: 200, aft: -80, end: 300 }
export const rail = 0.5
// Headroom needed to walk beneath something.
const headroom = 2.6

// The gantry: a landing at the station, a catwalk down each side of the dock,
// a bridge over the vessel and a deck at the far end.
export const gantry = 33
export const landing: Rect = [-30, 6, 180, 12]
export const catwalk = { x: 34, half: 3, end: 200 }
export const span: Rect = [0, 100, 62, 5]
export const endDeck: Rect = [3, 206, 80, 12]
export const cab: Rect = [0, 207.5, 9, 5]
// The long ramp drops from the end deck to the dock floor, coming back along
// the outside of the catwalk on the machine shop side.
export const longRamp = { x: 40, half: 3, top: 200, foot: 125 }
export const lift = { x: 48, d: 7, half: 2.6, low: base, high: gantry }

// The vessel under repair fills the dock below the bridge. Keep it under 28 m.
export const vessel: Rect = [0, 105, 24, 116]
export const craneLegs: Rect[] = [
  [-46, 60, 4, 10],
  [46, 60, 4, 10],
]
// Columns under the gantry, solid at ground level.
export const posts: Rect[] = [
  ...[-116, -88, -56, -24, 24, 56].map((x): Rect => [x, 6, 2, 2]),
  ...[30, 66, 102, 138, 174].flatMap((d): Rect[] => [
    [-catwalk.x, d, 2, 2],
    [catwalk.x, d, 2, 2],
  ]),
  [-20, 206, 2, 2],
  [20, 206, 2, 2],
]

export const shop = {
  left: 62,
  right: 130,
  start: 20,
  end: 120,
  wall: 0.8,
  roof: 17,
}
// One door faces the dock and the other the yard under the station.
export const shopDoors = {
  dock: { d: 70, half: 5, height: 9 },
  yard: { x: 96, half: 4, height: 7 },
}
export const machines: Rect[] = [
  [80, 44, 8, 16],
  [80, 98, 8, 16],
  [113, 44, 10, 20],
  [113, 98, 10, 20],
  [97, 70, 6, 12],
]

// Two terraces of homes, solid below, over the far side of the dock.
export const quarters = { start: 12, end: 180, left: -120, mid: -90, right: -60 }
export const upper = 24
export const lower = 15
export const homes = {
  upper: [62, 90, 118, 146].map((d): Rect => [-114, d, 12, 22]),
  lower: [40, 66, 92].map((d): Rect => [-85, d, 10, 20]),
}
export const planters: Rect[] = [
  [-66, 90, 4, 20],
  [-66, 130, 4, 20],
]
// Ramps run along d, from the height at their start to that at their end.
// The last two begin with a level landing beside the terrace above.
type Ramp = {
  x: number
  half: number
  start: number
  end: number
  from: number
  to: number
  landing: number
}
export const ramps: Ramp[] = [
  { x: -109, half: 3, start: 12, end: 34.5, from: 33, to: 24, landing: 0 },
  { x: -87, half: 3, start: 140, end: 162.5, from: 24, to: 15, landing: 6 },
  { x: -57, half: 3, start: 46, end: 76, from: 15, to: 3, landing: 6 },
]
export const clearing: Bounds = {
  x: [-230, 230],
  z: [origin - 330, origin + 110],
}

// Level through the works, following the hull beyond them.
export function groundHeight(x: number) {
  const bend = ship.radius - Math.sqrt(ship.radius ** 2 - x * x)
  return base + bend * smooth(140, 200, Math.abs(x))
}
export function rampHeight(r: Ramp, x: number, d: number) {
  if (Math.abs(x - r.x) > r.half || d < r.start - r.landing || d > r.end)
    return null
  return r.from + ((r.to - r.from) * Math.max(0, d - r.start)) / (r.end - r.start)
}
export function longRampHeight(x: number, d: number) {
  const { top, foot } = longRamp
  if (Math.abs(x - longRamp.x) > longRamp.half || d < foot || d >= top)
    return null
  return base + ((gantry - base) * (d - foot)) / (top - foot)
}
const inShaft = (x: number, d: number) =>
  Math.abs(x - lift.x) < lift.half && Math.abs(d - lift.d) < lift.half
const between = (v: number, a: number, b: number) => v > a && v < b

// The gantry as one railed deck. Undefined where there is none.
function onGantry(x: number, d: number): number | null | undefined {
  const side = Math.abs(Math.abs(x) - catwalk.x)
  if (d >= 0 && d <= 12 && inside(x, d, landing, 1e-6)) {
    if (d < rail) return between(x, -13.2, -3.9) ? gantry : null
    const [cx, , w] = landing
    if (Math.abs(x - cx) > w / 2 - rail || inShaft(x, d)) return null
    const onto =
      side < catwalk.half - rail ||
      Math.abs(x - ramps[0].x) < ramps[0].half - rail
    return d > 12 - rail && !onto ? null : gantry
  }
  if (d > 12 && d < catwalk.end && side <= catwalk.half) {
    const joined = Math.abs(x) < catwalk.x && Math.abs(d - span[1]) < 2
    return side > catwalk.half - rail && !joined ? null : gantry
  }
  if (inside(x, d, span)) return Math.abs(d - span[1]) < 2 ? gantry : null
  if (d >= catwalk.end && inside(x, d, endDeck, 1e-6)) {
    const [cx, cd, w, l] = endDeck
    const near =
      side < catwalk.half - rail ||
      Math.abs(x - longRamp.x) < longRamp.half - rail
    if (inside(x, d, cab) || Math.abs(x - cx) > w / 2 - rail) return null
    if (d > cd + l / 2 - rail) return null
    return d < catwalk.end + rail && !near ? null : gantry
  }
}
// The two housing terraces, or undefined away from them.
function onQuarters(x: number, d: number): [number, number | null] | undefined {
  const { start, end, left, mid, right } = quarters
  const ramp = ramps.find((r) => rampHeight(r, x, d) !== null)
  if (ramp) {
    const h = rampHeight(ramp, x, d)!
    const level = d < ramp.start
    // Landings are entered from the terrace above, on their -X side.
    const edge =
      x > ramp.x + ramp.half - rail || (level && d < ramp.start - ramp.landing + rail)
    const flank = !level && Math.abs(x - ramp.x) > ramp.half - rail
    // The sides open up once the ramp is within a step of the ground.
    const low = h - ramp.to < 0.3
    return [h, (edge || flank) && !low ? null : h]
  }
  if (d < start || d > end || x < left || x > right) return
  const high = x < mid
  const h = high ? upper : lower
  if (d < start + rail || d > end - rail) return [h, null]
  const [, middle, last] = ramps
  const opening = high ? middle : last
  const edge = high ? mid : right
  const open = between(d, opening.start - opening.landing + rail, opening.start)
  if (x > edge - rail && !open) return [h, null]
  if (high && x < left + rail) return [h, null]
  const solid = high ? homes.upper : [...homes.lower, ...planters]
  return [h, solid.some((r) => inside(x, d, r)) ? null : h]
}
function onGround(x: number, d: number, over: number) {
  const h = groundHeight(x)
  if (over < h + headroom) return null
  const { left, right, start, end, wall } = shop
  if (x > left && x < right && d > start && d < end) {
    const { dock, yard } = shopDoors
    const room =
      x > left + wall && x < right - wall && d > start + wall && d < end - wall
    const entry =
      (x <= left + wall && Math.abs(d - dock.d) < dock.half) ||
      (d <= start + wall && Math.abs(x - yard.x) < yard.half)
    if (!(room || entry)) return null
  }
  const solid = [vessel, ...craneLegs, ...posts, ...machines]
  return inShaft(x, d) || solid.some((r) => inside(x, d, r)) ? null : h
}
function slabs(x: number, d: number): Slabs {
  const out: Slabs = []
  const deck = onGantry(x, d)
  if (deck !== undefined) out.push([gantry, deck])
  const slope = longRampHeight(x, d)
  if (slope !== null) {
    const edge = Math.abs(x - longRamp.x) > longRamp.half - rail
    out.push([slope, edge && slope > base + 0.3 ? null : slope])
  }
  const home = onQuarters(x, d)
  // The terraces and their ramps are solid down to the ground.
  if (home) return [...out, home]
  if (x > shop.left && x < shop.right && d > shop.start && d < shop.end)
    out.push([shop.roof, null])
  return [...out, [groundHeight(x), onGround(x, d, slope ?? Infinity)]]
}

const named = { district: 'Works · 10', yaw: 0 }
export const aftZone: Zone = {
  id: 'aft',
  bounds: {
    x: [-field.half, field.half],
    z: [origin - field.end, origin - field.aft],
  },
  ...stacked((x, z) => slabs(x, aftD(z))),
  gates: [{ stop: 0, end: 1, label: 'Dock gantry' }],
  lifts: [
    {
      x: lift.x,
      z: origin - lift.d,
      seconds: 7,
      low: {
        name: 'Repair Dock',
        x: lift.x - 4.8,
        y: lift.low,
        z: origin - lift.d,
        yaw: 0,
      },
      high: {
        name: 'Dock Gantry',
        x: lift.x - 4.8,
        y: lift.high,
        z: origin - lift.d,
        yaw: 0,
      },
    },
  ],
  clearing,
  destinations: [
    {
      ...named,
      id: 'quarters',
      name: 'Crew Quarters',
      view: 'Terraced homes above the dock',
      near: upper,
      x: -102,
      z: origin - 48,
      yaw: 0.16,
      pitch: 0.05,
      contains: (x, y, z) =>
        x >= quarters.left &&
        x <= -54 &&
        aftD(z) > 12 &&
        aftD(z) <= quarters.end &&
        y > base + 2 &&
        y < gantry + 20,
    },
    {
      ...named,
      id: 'gantry',
      name: 'Dock Gantry',
      view: 'Catwalks over the repair dock',
      near: gantry,
      x: -8.5,
      z: origin - 11.45,
      yaw: -0.13,
      pitch: -0.23,
      contains: (x, y, z) =>
        Math.abs(x) <= 122 &&
        aftD(z) >= 0 &&
        aftD(z) <= 212 &&
        y > gantry - 1 &&
        y < 90,
    },
    {
      ...named,
      id: 'shop',
      name: 'Machine Shop',
      view: 'Workshop beside the dock',
      near: base,
      x: 89,
      z: origin - 32,
      yaw: -0.44,
      pitch: 0.13,
      contains: (x, y, z) =>
        x > shop.left &&
        x < shop.right &&
        aftD(z) > shop.start &&
        aftD(z) < shop.end &&
        y < shop.roof,
    },
    {
      ...named,
      id: 'dock',
      name: 'Repair Dock',
      view: 'Floor beneath the vessel',
      near: base,
      x: -20,
      z: origin - 29,
      yaw: -0.48,
      pitch: 0.27,
      contains: (x, y, z) =>
        Math.abs(x) < 60 &&
        aftD(z) >= 0 &&
        aftD(z) <= 212 &&
        y <= gantry - 1,
    },
    {
      ...named,
      id: 'yard',
      name: 'Works Yard',
      view: 'Open ground around the dock',
      x: 0,
      z: origin - 252,
      yaw: Math.PI,
      pitch: 0.14,
      contains: (x, y, z) =>
        Math.abs(x) <= field.half &&
        aftD(z) >= field.aft &&
        aftD(z) <= field.end &&
        y < 90,
    },
  ],
}
