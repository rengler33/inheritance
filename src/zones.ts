// The walkable zones of the ship and every question asked about them: which
// decks are at a position, what is overhead and what the place is called.
// Nothing here draws, so the tests can walk the whole ship without a renderer.
import {
  forwardZone,
  nearest,
  overview,
  quayZone,
  ship,
  valleyZone,
  type Destination,
} from './ship.ts'
import { aftZone } from './aft.ts'
import { basinZone } from './basin.ts'
import { hearthZone } from './hearth.ts'
import { half, zenithZone } from './zenith.ts'
import { orchardZone, quarterTurn } from './orchard.ts'
import type { Machine } from './machine.ts'
import { expressZ, ringFloor } from './timetable.ts'

// Metres in the world frame, both ends included.
export type Bounds = { x: [number, number]; z: [number, number] }

// An Express terrace with one end left open, so that it can be walked off
// into the zone. End 1 faces the bow and -1 the stern.
export type Gate = { stop: number; end: 1 | -1; label: string }

// An opening in the back rail of a Ring platform, as a span along the Ring.
export type RingGate = { stop: number; from: number; to: number; label: string }

// Something to set going with E from beside it.
export type Job = {
  name: string
  verb: string
  x: number
  y: number
  z: number
  machine: Machine
}
// A telescope: where it stands, the height of its eyepiece above that deck and
// where it points at first.
export type Scope = {
  name: string
  x: number
  y: number
  z: number
  eye: number
  yaw: number
  pitch: number
}

// A place to stand beside a lift, with the view on stepping out there.
export type Landing = {
  name: string
  x: number
  y: number
  z: number
  yaw: number
}
// A lift within a zone. Heights are of the cabin floor, level with each
// landing. The zone keeps its shaft solid and draws it.
export type Lift = {
  x: number
  z: number
  seconds: number
  low: Landing
  high: Landing
}

export type Zone = {
  id: string
  // Footprint of the walkable ground. Zones may touch but not overlap.
  bounds: Bounds
  // Uppermost deck at a position, or null where nothing can be stood on.
  surface: (x: number, z: number) => number | null
  // Any further decks beneath it.
  under?: (x: number, z: number) => number[]
  // Decks in reach of a walker. All of them by default, which suits balconies
  // and open floors. Override it where a slab or water seals off a lower deck.
  decks?: (x: number, z: number, feet: number) => number[]
  // Deck reached by landing from flight. The first one below by default.
  landing?: (x: number, z: number, eye: number) => number | null
  // Underside of whatever is overhead, where it is low enough to matter.
  soffit?: (x: number, z: number, feet: number) => number
  destinations: Destination[]
  gates?: Gate[]
  lifts?: Lift[]
  ringGates?: RingGate[]
  scopes?: Scope[]
  jobs?: Job[]
  // Distant scenery to remove. The ground there sinks out of sight and the
  // zone draws its own. Allow for terrain blending over 140 m around it.
  clearing?: Bounds
}

// Answers for a set of zones. The fallback names anywhere left unclaimed.
export function chart(zones: Zone[], fallback: Destination[] = []) {
  const zoneAt = (x: number, z: number) =>
    zones.find(
      ({ bounds: b }) =>
        x >= b.x[0] && x <= b.x[1] && z >= b.z[0] && z <= b.z[1],
    )
  const destinations = [...zones.flatMap((z) => z.destinations), ...fallback]
  const gates = zones.flatMap((z) => z.gates ?? [])
  const lifts = zones.flatMap((z) => z.lifts ?? [])
  const ringGates = zones.flatMap((z) => z.ringGates ?? [])
  const scopes = zones.flatMap((z) => z.scopes ?? [])
  const jobs = zones.flatMap((z) => z.jobs ?? [])
  const clearings = zones.flatMap((z) => z.clearing ?? [])

  function surface(x: number, z: number) {
    return zoneAt(x, z)?.surface(x, z) ?? null
  }
  function levels(x: number, z: number) {
    const zone = zoneAt(x, z)
    if (!zone) return []
    const top = zone.surface(x, z)
    const below = zone.under?.(x, z) ?? []
    return top === null ? below : [top, ...below]
  }
  // Where decks overlap, this is the level nearest the given height. Without
  // one, the uppermost level is used.
  function floor(x: number, z: number, near = Infinity) {
    return nearest(levels(x, z), near)
  }
  function decks(x: number, z: number, feet: number) {
    return zoneAt(x, z)?.decks?.(x, z, feet) ?? levels(x, z)
  }
  function soffit(x: number, z: number, feet: number) {
    return zoneAt(x, z)?.soffit?.(x, z, feet) ?? Infinity
  }
  function landing(x: number, z: number, eye: number) {
    const zone = zoneAt(x, z)
    if (zone?.landing) return zone.landing(x, z, eye)
    const all = levels(x, z)
    const below = all.filter((h) => h <= eye)
    return below.length ? Math.max(...below) : nearest(all, eye)
  }
  function areaAt(x: number, y: number, z: number, flying: boolean) {
    return destinations.find((dest) => dest.contains(x, y, z, flying))
  }
  // The open end of a terrace, if it has one there.
  function gateAt(stop: number, end: number) {
    return gates.find((g) => g.stop === stop && g.end === end)
  }
  // The gate a walker passes by going from z to next, onto the terrace.
  function entering(x: number, eye: number, z: number, next: number) {
    if (Math.abs(x - terrace.x) >= terrace.half || eye <= ringFloor) return
    return gates.find((g) => {
      const beyond = (at: number) => (gateZ(g) - at) * g.end
      return beyond(z) >= 0 && beyond(next) < 0
    })
  }
  // The lift a walker is beside, and whether it would take them up.
  function liftAt(x: number, feet: number, z: number) {
    for (const [index, lift] of lifts.entries()) {
      if (Math.hypot(x - lift.x, z - lift.z) > 6.5) continue
      if (Math.abs(feet - lift.low.y) < 1.5) return { index, lift, up: true }
      if (Math.abs(feet - lift.high.y) < 1.5) return { index, lift, up: false }
    }
  }
  function scopeAt(x: number, feet: number, z: number) {
    return scopes.find(
      (s) => Math.hypot(x - s.x, z - s.z) < 2.5 && Math.abs(feet - s.y) < 1,
    )
  }
  function jobAt(x: number, feet: number, z: number) {
    return jobs.find(
      (j) => Math.hypot(x - j.x, z - j.z) < 2 && Math.abs(feet - j.y) < 1,
    )
  }
  // Metres to the nearest cleared ground, negative inside it.
  function clearance(x: number, z: number) {
    let least = Infinity
    for (const { x: a, z: b } of clearings)
      least = Math.min(least, Math.max(a[0] - x, x - a[1], b[0] - z, z - b[1]))
    return least
  }
  return {
    zones,
    zoneAt,
    ringGates,
    scopes,
    scopeAt,
    jobAt,
    destinations,
    gates,
    lifts,
    surface,
    levels,
    floor,
    decks,
    soffit,
    landing,
    areaAt,
    gateAt,
    entering,
    liftAt,
    clearance,
  }
}

// Express terraces near the hull: centre line, half the clear width at the
// open end and distance from the middle of the terrace to that end.
export const terrace = { x: -8.55, half: 4.65, reach: 44 }
export const gateZ = ({ stop, end }: Pick<Gate, 'stop' | 'end'>) =>
  expressZ(stop) - end * terrace.reach

// The quay and everything in line with it. Add new zones here. The jump menu
// lists destinations in the same order.
const quarter = chart(
  [quayZone, valleyZone, aftZone, hearthZone, basinZone, forwardZone],
  [overview],
)
export const {
  zones,
  destinations,
  gates,
  lifts,
  surface,
  levels,
  floor,
  decks,
  soffit,
  landing,
  areaAt,
  gateAt,
  entering,
  liftAt,
} = quarter

// Zones elsewhere around the hull. Each is laid out as though the ship were
// turned by its angle to bring it to the bottom, so up is always +Y and the
// same walking code serves everywhere.
export type Quarter = { angle: number; chart: ReturnType<typeof chart> }
const below: Quarter = { angle: 0, chart: quarter }
export const around: Quarter[] = [
  { angle: quarterTurn, chart: chart([orchardZone]) },
  { angle: half, chart: chart([zenithZone]) },
]
export const chartAt = (angle: number) =>
  [below, ...around].find((q) => q.angle === angle)!.chart

type Point = { x: number; y: number; z: number }
// Turn a point about the axis of the ship, in place.
export function turn<P extends Point>(p: P, angle: number) {
  if (!angle) return p
  const x = p.x,
    y = p.y - ship.radius
  p.x = x * Math.cos(angle) - y * Math.sin(angle)
  p.y = x * Math.sin(angle) + y * Math.cos(angle) + ship.radius
  return p
}
// The angle of the ship at which the light should fall straight down for
// someone here. It is exact for 500 metres around the quay and each Ring
// platform, swings over between them, and settles on the quay near the spine.
export function overhead(x: number, y: number) {
  const degree = Math.PI / 180
  const a = Math.atan2(x, ship.radius - y) / degree
  const nearest = Math.round(a / 90) * 90
  const off = a - nearest
  const swing = Math.sign(off) * Math.max(0, Math.abs(off) - 20) * (45 / 25)
  const out = (Math.hypot(x, y - ship.radius) - 600) / 500
  const depth = Math.min(1, Math.max(0, out))
  // Whole degrees, as every change redraws the shadows.
  return Math.round((nearest + swing) * depth) * degree
}
// The quarter a point belongs to, with the point as that quarter sees it.
export function standing({ x, y, z }: Point) {
  for (const quarter of around) {
    const at = turn({ x, y, z }, -quarter.angle)
    if (at.y < 200 && quarter.chart.zoneAt(at.x, at.z)) return { quarter, at }
  }
  return { quarter: below, at: { x, y, z } }
}
// Every place in the jump menu, with the angle of its quarter. The flight
// overview stays last.
export const places = [
  ...destinations.slice(0, -1).map((place) => ({ place, angle: 0 })),
  ...around.flatMap(({ angle, chart }) =>
    chart.destinations.map((place) => ({ place, angle })),
  ),
  { place: overview, angle: 0 },
]
export const ringGateAt = (stop: number) =>
  around.flatMap(({ chart }) => chart.ringGates).find((g) => g.stop === stop)
// Metres to cleared ground from a point on the hull, by angle and length.
export const clearance = (angle: number, z: number) =>
  Math.min(
    ...[below, ...around].map((quarter) => {
      const a = angle - quarter.angle
      const near = Math.atan2(Math.sin(a), Math.cos(a))
      return quarter.chart.clearance(near * ship.radius, z)
    }),
  )
