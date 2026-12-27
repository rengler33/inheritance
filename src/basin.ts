// North Basin: a reservoir held by a dam whose crest meets the Express
// station. This file holds the layout and the walking checks.
// src/basin-scene.ts draws it from the same numbers.
import type { Bounds, Zone } from './zones'
import { ship, smooth } from './ship.ts'
import { stacked, type Slabs } from './slabs.ts'

// d is metres forward of the open end of the station terrace, along -Z. The
// dam stands at d = 0 with the water beyond it and the stream valley behind.
// Rectangles are [centre x, centre d, width across, length along d].
export const origin = -2800
export const basinD = (z: number) => origin - z
type Rect = [number, number, number, number]
const inside = (x: number, d: number, [cx, cd, w, l]: Rect, by = 0) =>
  Math.abs(x - cx) < w / 2 + by && Math.abs(d - cd) < l / 2 + by

export const base = 3
export const field = { half: 200, aft: -110, end: 300 }
export const rail = 0.5
export const dam = { half: 130, depth: 14, crest: 33 }
export const water = { level: 29, half: 110, straight: 130, wade: 0.5 }
// The valve tower stands in the water, joined to the crest by a bridge.
export const tower: Rect = [-64, 32, 14, 14]
export const towerBridge: Rect = [-64, 19.5, 4, 11]
// Solid valve house in the middle of the tower deck.
export const valves: Rect = [-64, 32, 5, 5]
export const jetty: Rect[] = [
  [-95.5, 110, 37, 4],
  [-75, 110, 8, 24],
]
export const jettyLevel = 30
export const sheds: Rect[] = [
  [-140, 88, 14, 12],
  [-140, 130, 14, 12],
]
// The spillway empties into a stream, crossed by one footbridge.
export const stream = { x: -40, half: 6, level: 1.8 }
export const footbridge: Rect = [-40, -50, 16, 5]
// Pump house at the foot of the dam, open to the valley through one door.
export const house = { left: 10, right: 54, start: -34, wall: 0.8, roof: 18 }
export const door = { x: 32, half: 4, height: 6 }
export const pumps: Rect[] = [
  [20, -17, 6, 16],
  [44, -17, 6, 16],
  [32, -15, 5, 10],
]
// The lift climbs inside the dam from an alcove off the pump house.
export const lift = { x: 32, d: 4.6, half: 2.6, low: base, high: dam.crest }
export const alcove = { half: 3.4, end: 2 }
// Column carrying the aft end of the station terrace.
export const column: Rect = [-8.55, -86, 3, 3]
export const clearing: Bounds = {
  x: [-230, 230],
  z: [origin - 330, origin + 140],
}

// Metres to the waterline, negative over the reservoir.
export function shore(x: number, d: number) {
  const beyond = Math.max(0, d - water.straight)
  return Math.hypot(x, beyond) - water.half
}
// Natural ground. Behind the dam the valley sides climb to its crest, so it
// can be reached on foot. Beyond it the land shelves into the water.
export function groundHeight(x: number, d: number) {
  const bend = ship.radius - Math.sqrt(ship.radius ** 2 - x * x)
  const outer = bend * smooth(140, 200, Math.abs(x)) * 0.5
  if (d <= dam.depth) {
    const side = smooth(50, 128, Math.abs(x))
    return (
      base +
      (dam.crest - base) * side * smooth(-110, 0, d) +
      outer * smooth(-110, 0, d)
    )
  }
  const bank = smooth(-20, 14, shore(x, d))
  return 20 + 13 * bank + outer
}
const inShaft = (x: number, d: number) =>
  Math.abs(x - lift.x) < lift.half && Math.abs(d - lift.d) < lift.half

function onCrest(x: number, d: number) {
  if (inShaft(x, d)) return null
  // Railed on both sides, except at the station and the tower bridge.
  if (d < rail && (x < -13.2 || x > -3.9)) return null
  if (
    d > dam.depth - rail &&
    Math.abs(x - towerBridge[0]) >= towerBridge[2] / 2 - rail
  )
    return null
  return dam.crest
}
function onHouseFloor(x: number, d: number) {
  const { left, right, start, wall } = house
  const room =
    x > left + wall && x < right - wall && d > start + wall && d <= 0
  const entry =
    Math.abs(x - door.x) < door.half && d >= start && d <= start + wall
  const recess =
    Math.abs(x - lift.x) < alcove.half && d >= 0 && d <= alcove.end
  return (room || entry || recess) && !pumps.some((r) => inside(x, d, r))
    ? base
    : null
}
function slabs(x: number, d: number): Slabs {
  if (d >= 0 && d <= dam.depth && Math.abs(x) <= dam.half)
    return [
      [dam.crest, onCrest(x, d)],
      [base, onHouseFloor(x, d)],
    ]
  if (d > dam.depth) {
    // Bridge and tower are railed all round but open where they join.
    const bridged =
      Math.abs(x - towerBridge[0]) < towerBridge[2] / 2 - rail &&
      d < tower[1] - tower[3] / 2 + rail * 2
    const decked = inside(x, d, tower, -rail) && !inside(x, d, valves)
    if (bridged || decked) return [[dam.crest, dam.crest]]
    if (inside(x, d, tower) || inside(x, d, towerBridge))
      return [[dam.crest, null]]
    if (jetty.some((r) => inside(x, d, r))) return [[jettyLevel, jettyLevel]]
    const h = groundHeight(x, d)
    const wet = h < water.level - water.wade
    if (wet) return [[water.level, null]]
    return [[h, sheds.some((r) => inside(x, d, r)) ? null : h]]
  }
  if (x > house.left && x < house.right && d > house.start && d < 0)
    return [
      [house.roof, null],
      [base, onHouseFloor(x, d)],
    ]
  if (inside(x, d, footbridge)) return [[base, base]]
  if (Math.abs(x - stream.x) < stream.half) return [[stream.level, null]]
  const h = groundHeight(x, d)
  return [[h, inside(x, d, column) ? null : h]]
}

const named = { district: 'Reservoir · 09', yaw: 0 }
const within = (x: number, z: number) =>
  Math.abs(x) <= field.half &&
  basinD(z) >= field.aft &&
  basinD(z) <= field.end
export const basinZone: Zone = {
  id: 'basin',
  bounds: {
    x: [-field.half, field.half],
    z: [origin - field.end, origin - field.aft],
  },
  ...stacked((x, z) => slabs(x, basinD(z))),
  gates: [{ stop: 3, end: 1, label: 'Dam crest' }],
  lifts: [
    {
      x: lift.x,
      z: origin - lift.d,
      seconds: 7,
      low: {
        name: 'Pump House',
        x: lift.x,
        y: lift.low,
        z: origin - 0.6,
        yaw: Math.PI,
      },
      high: {
        name: 'North Dam',
        x: lift.x,
        y: lift.high,
        z: origin - 10,
        yaw: 0,
      },
    },
  ],
  clearing,
  destinations: [
    {
      ...named,
      id: 'dam',
      name: 'North Dam',
      view: 'Crest between water and valley',
      near: dam.crest,
      // At the rail, looking along the water past the valve tower.
      x: -27,
      z: origin - 13.4,
      yaw: 0.98,
      pitch: -0.095,
      contains: (x, y, z) => {
        const d = basinD(z)
        const crest = d >= 0 && d <= dam.depth && Math.abs(x) <= dam.half
        return (
          (crest || inside(x, d, tower) || inside(x, d, towerBridge)) &&
          y > dam.crest - 1 &&
          y < 90
        )
      },
    },
    {
      ...named,
      id: 'pumps',
      name: 'Pump House',
      view: 'Machinery at the foot of the dam',
      near: base,
      x: door.x,
      z: origin + 31,
      pitch: 0.05,
      contains: (x, y, z) => {
        const d = basinD(z)
        return (
          x > house.left &&
          x < house.right &&
          d > house.start &&
          d <= alcove.end &&
          y < house.roof
        )
      },
    },
    {
      ...named,
      id: 'jetty',
      name: 'Boat Sheds',
      view: 'Jetty on the western shore',
      near: jettyLevel,
      x: -110,
      z: origin - 110,
      yaw: -Math.PI / 2,
      pitch: 0,
      contains: (x, y, z) =>
        x > -160 && x < -68 && Math.abs(basinD(z) - 110) < 34 && y < 60,
    },
    {
      ...named,
      id: 'valley',
      name: 'Spillway Valley',
      view: 'Stream below the dam',
      x: -20,
      z: origin + 90,
      pitch: 0.16,
      contains: (x, y, z) => within(x, z) && basinD(z) < 0 && y < 60,
    },
    {
      ...named,
      id: 'shore',
      name: 'Basin Shore',
      view: 'Far side of the reservoir',
      x: -75,
      z: origin - 228,
      yaw: -3.04,
      pitch: -0.072,
      contains: (x, y, z) => within(x, z) && y < 90,
    },
  ],
}
