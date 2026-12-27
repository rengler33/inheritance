import type { Zone } from './zones'

// Metres. The ship rotates about Z. The residential quay sits at angle zero.
export const ship = {
  radius: 1500,
  length: 12000,
  capacity: 300000,
  spineRadius: 45,
}
export const bridges = [-110, 100]
export const deck = {
  left: -60,
  right: -44,
  back: 24,
  front: -10,
  end: -52,
  rise: 7,
}
export const slope = deck.rise / (deck.front - deck.end)
export const rearEnd = deck.back + deck.front - deck.end
export function deckHeight(z: number) {
  return 2 + Math.min(deck.rise, (z - deck.end) * slope, (rearEnd - z) * slope)
}
export const bridge = {
  z: -ship.length / 2 - 120,
  height: 48,
  width: 60,
  front: -40,
  rear: 40,
  roof: 42,
}
// Local longitudinal position and elevation of each break in the deck.
export const terraces = [
  [bridge.front, 0],
  [-20, 0],
  [-8, 5],
  [8, 5],
  [20, 10],
  [bridge.rear, 10],
]
export function deckLevel(z: number) {
  for (let i = 1; i < terraces.length; i++) {
    const [end, h] = terraces[i],
      [start, base] = terraces[i - 1]
    if (z <= end) return base + ((h - base) * (z - start)) / (end - start)
  }
  return 10
}
// Shared by the renderer and the walking collision checks.
export const stations = [
  { z: 25, columns: [6, 11, 21, 26, 31, 43, 48] },
  { z: 3.5, columns: [12, 17, 28, 33, 45] },
  { z: -4, columns: [12, 17, 23, 28, 33, 40, 45] },
  { z: -24, columns: [16, 21, 36, 41] },
]
export const bow = -ship.length / 2
export const rim = {
  front: bridge.z + bridge.rear,
  rear: bow - 40,
  height: bridge.height + 10,
}
export const approach = { start: -5200, x: -8.55, height: 33 }
export function inRim(z: number) {
  return z >= rim.front && z <= rim.rear
}
// A short flat chord joins the circular promenade to the command terraces.
export function rimRadius(angle: number) {
  return (ship.radius - rim.height) / Math.max(Math.cos(angle), Math.cos(0.052))
}
export function onRim(p: { x: number; y: number; z: number }, angle: number) {
  const r = rimRadius(angle) - 1.7
  p.x = r * Math.sin(angle)
  p.y = ship.radius - r * Math.cos(angle)
}
export function constrainFlight(p: { x: number; y: number; z: number }) {
  const R = ship.radius
  const r = Math.hypot(p.x, p.y - R)
  p.z = Math.max(bow - R + 6, Math.min(-bow - 20, p.z))
  const forward = Math.max(0, bow - p.z)
  const limit = Math.sqrt((R - 5) ** 2 - forward ** 2)
  const radial = Math.min(
    limit,
    Math.max(forward < 44 ? ship.spineRadius + 25 : 0, r),
  )
  if (r > 0) {
    p.x *= radial / r
    p.y = R + ((p.y - R) * radial) / r
  } else p.y = R - radial
  if (inRim(p.z)) {
    // The promenade is solid from above. The space beneath its soffit is open.
    const a = Math.atan2(p.x, R - p.y)
    const deck = rimRadius(a)
    if (radial > deck - 1.7 && radial < deck + 11) {
      if (radial < deck + 4.5) onRim(p, a)
      else {
        p.x = (deck + 11) * Math.sin(a)
        p.y = R - (deck + 11) * Math.cos(a)
      }
    }
  } else if (
    Math.abs(p.x) < bridge.width &&
    p.y < 150 &&
    p.z >= bridge.z + bridge.front &&
    p.z < rim.front
  ) {
    const base = bridge.height + deckLevel(p.z - bridge.z)
    if (p.y > base - 12)
      p.y = Math.max(p.y, base + (bridgeDeck(p.x, p.z) === null ? 2.45 : 1.7))
  }
}
export function landAtBow(p: { x: number; y: number; z: number }) {
  if (
    p.y < 180 &&
    Math.abs(p.x) < bridge.width - 1.5 &&
    p.z < rim.front &&
    p.z >= bridge.z + bridge.front + 1
  ) {
    if (bridgeDeck(p.x, p.z) === null) {
      const row = stations.find(
        (row) => Math.abs(p.z - bridge.z - row.z) < 1.14,
      )
      if (row) p.z = bridge.z + row.z + 1.5
    }
    p.y = bridge.height + deckLevel(p.z - bridge.z) + 1.7
  } else {
    p.z = Math.max(rim.front + 1, Math.min(rim.rear - 1, p.z))
    onRim(p, Math.atan2(p.x, ship.radius - p.y))
  }
}
export const command: Destination = {
  id: 'command',
  name: 'Command Center',
  view: 'Dome · Command terraces',
  district: 'Flight deck · 04',
  x: 0,
  z: bridge.z + 20.3,
  yaw: 0,
  pitch: -0.115,
  contains: (x, y, z) =>
    Math.abs(x) <= bridge.width &&
    z >= bridge.z + bridge.front &&
    z < rim.front &&
    y > bridge.height - 12 &&
    y < bridge.height + bridge.roof + 8,
}
// The capital climbs from the terminal landing to the bow promenade in four
// courts joined by stairs. d is metres forward of the landing.
export const capital = { half: 60, edge: 58.6, length: 840 }
export const courts = [
  [0, 33],
  [140, 33],
  [152, 39],
  [400, 39],
  [414, 46],
  [640, 46],
  [676, 58],
  [capital.length, 58],
]
// Each stair is walked as a ramp between its start, end and half width.
export const flights = [
  [140, 152, 24],
  [400, 414, 30],
  [640, 676, 40],
]
export const pool = { half: 20, start: 178, end: 378, level: 38.7 }
export const fountain = { d: 78, radius: 10 }
// The monument stands on three round steps, each too high to walk up.
export const monument = { d: 527, radius: 8, rise: 0.9, tiers: [8, 6.2, 4.4] }
// Raised stone rim around the reflecting pool.
export const coping = { width: 0.6, rise: 0.2 }
// Planting beds on both sides as centre offset, centre d, width and length.
export const beds = [
  [48, 28, 8, 34],
  [48, 116, 8, 34],
  [44, 206, 6, 40],
  [44, 252, 6, 40],
  [44, 298, 6, 40],
  [44, 344, 6, 40],
  [44, 446, 16, 40],
  [44, 608, 16, 40],
  [48, 720, 8, 40],
  [48, 792, 8, 40],
]
// Railed dining terraces on the Star Terrace, in the same form as the beds.
export const dining = [
  [33, 722, 10, 30],
  [33, 794, 10, 30],
]
export const rose = { d: 758, radius: 18 }
export function terraceLevel(d: number) {
  for (let i = 1; i < courts.length; i++) {
    const [end, h] = courts[i],
      [start, base] = courts[i - 1]
    if (d <= end)
      return base + ((h - base) * Math.max(0, d - start)) / (end - start)
  }
  return rim.height
}
function terrace(x: number, d: number) {
  const side = Math.abs(x)
  const flight = flights.find(([a, b]) => d > a && d < b)
  if (side > (flight ? flight[2] : capital.edge)) return null
  if (
    side < pool.half + coping.width &&
    d > pool.start - coping.width &&
    d < pool.end + coping.width
  )
    return side < pool.half && d > pool.start && d < pool.end
      ? null
      : terraceLevel(d) + coping.rise
  const plinth = Math.hypot(x, d - monument.d)
  if (plinth < monument.radius)
    return plinth < 1.9
      ? null
      : terraceLevel(d) +
          monument.rise * monument.tiers.filter((r) => plinth < r).length
  if (
    x > well.left - 0.4 &&
    x < well.right + 0.4 &&
    d > well.start &&
    d <= well.open
  )
    return null
  if (
    Math.hypot(x, d - fountain.d) < fountain.radius ||
    [...beds, ...dining].some(
      ([bx, bd, w, l]) =>
        Math.abs(side - bx) < w / 2 && Math.abs(d - bd) < l / 2,
    )
  )
    return null
  return terraceLevel(d)
}

// Service decks under the courts. An escalator well in the first court
// descends to a floor a metre above the hull plating.
export const well = { left: 34, right: 42, start: 40, open: 63, end: 98 }
export const worksFloor = 4
export const halls = { turbine: 178, cistern: 404, riser: 560, tunnel: 700 }
// Clear floor as [x1, x2, d1, d2].
export const basins = [217, 287, 357]
export const aisles = [
  [-9, 31, 22, 176],
  [31, 42, 98, 176],
  [-55, -9, 70, 80],
  [-55, -9, 120, 130],
  [-8.5, 8.5, 176, 412],
  [-56, 56, 179.5, 186.5],
  [-56, 56, 247.5, 256.5],
  [-56, 56, 317.5, 326.5],
  [-56, 56, 387.5, 402],
  [-56, -53.5, 180, 402],
  [53.5, 56, 180, 402],
  ...basins.map((d) => [-53.5, 53.5, d - 1.2, d + 1.2]),
  [-44, 44, 412, 558],
  [-5, 5, 558, halls.tunnel],
  [-40, -5, 590, 606],
  [5, 40, 640, 656],
  [-3.6, 3.6, halls.tunnel, capital.length],
  [-18.5, 18.5, capital.length, 889],
]
// Benches in the gallery under the bow, as centre offsets at one distance.
export const pews = { d: 880.3, at: [-13, -5, 5, 13] }
export const risers = [
  [-24, 445],
  [24, 445],
  [-24, 515],
  [24, 515],
]
function service(x: number, d: number) {
  const out: number[] = []
  if (
    x > well.left + 0.4 &&
    x < well.right - 0.4 &&
    d >= well.start &&
    d <= well.end
  )
    out.push(courts[0][1] - (d - well.start) / 2)
  if (
    aisles.some(([a, b, c, e]) => x >= a && x <= b && d >= c && d <= e) &&
    !risers.some(([rx, rd]) => Math.hypot(x - rx, d - rd) < 7.5) &&
    !(
      Math.abs(d - pews.d) < 0.9 && pews.at.some((at) => Math.abs(x - at) < 2.3)
    )
  )
    out.push(worksFloor)
  return out
}

// The command terraces, between and around their consoles.
function bridgeDeck(x: number, z: number) {
  const depth = z - bridge.z,
    side = Math.abs(x)
  if (
    side > bridge.width - 1.5 ||
    depth < bridge.front + 0.95 ||
    depth > bridge.rear
  )
    return null
  for (const row of stations) {
    if (
      Math.abs(depth - row.z) < 1.14 &&
      row.columns.some((x) => Math.abs(side - x) < 2.36)
    )
      return null
  }
  return bridge.height + deckLevel(depth)
}
function forwardSurface(x: number, z: number) {
  if (inRim(z)) return Math.abs(x) < 70 ? rim.height : null
  return z > rim.rear ? terrace(x, approach.start - z) : bridgeDeck(x, z)
}
function valleySurface(x: number, z: number) {
  const d = -z
  if (d <= 332) return Math.abs(x) >= 44.45 && Math.abs(x) <= 59 ? 2 : null
  // The gravel trails pass through the fence line at the quay.
  const trail = d <= farTrail + 10 && trailDistance(x, d) <= trailWidth(d)
  if (
    !trail &&
    (d < meadow.south || d > meadow.north || Math.abs(x) > meadow.half)
  )
    return null
  const h = valleyHeight(x, d)
  if (h < -meadow.wade) return null
  const top = solid(x, z)
  return top === undefined ? h : top === Infinity ? null : Math.max(h, top)
}
function quaySurface(x: number, z: number) {
  const crossing = bridges.some((b) => Math.abs(z - b) < 4.5)
  if (crossing && Math.abs(x) < 45) return 2
  if (Math.abs(x) < 44.45 || Math.abs(x) > 59) return null
  if (x < -56.65 && z >= deck.end && z <= rearEnd) return null
  if (x <= deck.right && x >= deck.left && z <= rearEnd && z >= deck.end)
    return deckHeight(z)
  return 2
}

// The level nearest a height, or the uppermost if that is infinite.
export function nearest(levels: number[], near: number) {
  let best: number | null = null
  for (const h of levels)
    if (
      best === null ||
      (near === Infinity
        ? h > best
        : Math.abs(h - near) < Math.abs(best - near))
    )
      best = h
  return best
}
function forwardLevels(x: number, z: number) {
  const top = forwardSurface(x, z)
  const below = service(x, approach.start - z)
  return top === null ? below : [top, ...below]
}
const inWell = (x: number, d: number) =>
  x > well.left && x < well.right && d > well.start && d < well.open
// Landing from flight stops at the first deck below the camera, so a pool or
// planting bed in a court never drops the player into the service decks.
function forwardLanding(x: number, z: number, eye: number) {
  const d = approach.start - z
  if (d > capital.length || Math.abs(x) >= capital.half || inWell(x, d))
    return nearest(forwardLevels(x, z), eye - 1.7)
  if (eye > terraceLevel(d) - 2) return forwardSurface(x, z)
  const below = service(x, d)
  return below.length ? Math.min(...below) : null
}
// A court and the service deck beneath it are separated by a slab, so only
// one of them is in reach. Water and planting have no deck, even where an
// aisle runs below them.
function forwardDecks(x: number, z: number, feet: number) {
  const d = approach.start - z
  if (inWell(x, d)) return forwardLevels(x, z)
  const top = forwardSurface(x, z)
  if (feet > (top ?? terraceLevel(d)) - 2) return top === null ? [] : [top]
  return service(x, d)
}
// Only the tunnel to the bow is low enough to matter to someone jumping.
function forwardSoffit(x: number, z: number, feet: number) {
  const d = approach.start - z
  if (Math.abs(x) > capital.half || feet > 30) return Infinity
  return d > halls.tunnel - 2 && d <= capital.length ? 6.2 : Infinity
}

// Tree trunks and boulders. The scene registers each one as it is planted,
// in a grid so that thousands can stand in the valley.
const plot = 8
const solids = new Map<number, number[][]>()
const patch = (i: number, j: number) => (i + 2048) * 4096 + j + 2048
// A round obstacle. Give the height of its top if it can be stood on.
export function plant(x: number, z: number, radius: number, top = Infinity) {
  for (
    let i = Math.floor((x - radius) / plot);
    i <= Math.floor((x + radius) / plot);
    i++
  )
    for (
      let j = Math.floor((z - radius) / plot);
      j <= Math.floor((z + radius) / plot);
      j++
    ) {
      const key = patch(i, j)
      if (!solids.has(key)) solids.set(key, [])
      solids.get(key)!.push([x, z, radius, top])
    }
}
// The top of the tallest obstacle at a point, if there is one.
function solid(x: number, z: number) {
  let top: number | undefined
  for (const [sx, sz, radius, height] of solids.get(
    patch(Math.floor(x / plot), Math.floor(z / plot)),
  ) ?? [])
    if (Math.hypot(x - sx, z - sz) < radius && !(top! >= height)) top = height
  return top
}
// The whole valley floor can be walked, inside a fence where it meets the
// districts on either side. The lake can be waded to knee depth.
export const meadow = { half: 250, south: 334, north: 1040, wade: 0.5 }
// North of the quay, distance d increases along -Z. Two trails skirt the
// reservoir and meet on its far side. All dimensions below are in metres.
export const overlook = 570
export const farTrail = 960
export function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export function trailX(d: number) {
  const rise = smooth(366, 438, d)
  const spread = smooth(536, 709, d) - smooth(786, 960, d)
  return (
    51 +
    rise *
      (10 * Math.sin((d - 366) * 0.041) + 7 * Math.sin((d - 366) * 0.071)) +
    spread * 90
  )
}
export function trailDistance(x: number, d: number) {
  const u = Math.abs(x)
  const side = Math.hypot(
    u - trailX(Math.min(d, farTrail)),
    Math.max(0, d - farTrail),
  )
  const beach = Math.hypot(Math.max(0, u - trailX(750), 91 - u), d - 750)
  return Math.min(
    beach,
    side,
    Math.hypot(Math.max(0, u - trailX(farTrail)), d - farTrail),
  )
}
export function trailWidth(d: number) {
  return (
    6 +
    2 * (1 - smooth(335, 358, d)) +
    9 * (1 - smooth(8, 38, Math.abs(d - overlook))) +
    4 * smooth(600, 680, d)
  )
}
export function shore(x: number, d: number) {
  return (
    Math.hypot(x, (d - 750) * 0.72) -
    99 +
    5 * Math.sin(0.061 * x + 0.037 * d) +
    3 * Math.sin(0.09 * d - 0.048 * x)
  )
}
export function valleyHeight(x: number, d: number) {
  const distance = trailDistance(x, d)
  const rise = smooth(362, 530, d)
  const path =
    2 + rise * 31 - 29 * smooth(539, 699, d) + 5 * smooth(814, 960, d)
  const bend = ship.radius - Math.sqrt(ship.radius ** 2 - x * x)
  const ridge =
    28 +
    13 * Math.sin(0.046 * x + 0.019 * d) +
    9 * Math.sin(0.029 * d - 0.025 * x) +
    3 * Math.cos(0.12 * x + 0.063 * d)
  const rugged = bend + ridge * (0.4 + smooth(100, 260, Math.abs(x)))
  const innerBank = 1 - smooth(10, 32, Math.abs(x) - trailX(d))
  const clearing = innerBank * smooth(504, 555, d) * (1 - smooth(840, 908, d))
  const hillside =
    path +
    (rugged - path) *
      smooth(trailWidth(d), 65, distance) *
      smooth(333, 435, d) *
      (1 - clearing)

  const bank = shore(x, d)
  const lakeside = -5 + (hillside + 5) * smooth(-12, 22, bank)
  const isle =
    1 -
    smooth(4, 24, Math.hypot((x - 28) * 0.8, d - 785 + 3 * Math.sin(x * 0.15)))
  return (
    isle * 10 +
    lakeside +
    (bend - 6 - lakeside) *
      Math.max(smooth(218, 296, Math.abs(x)), smooth(995, 1112, d))
  )
}

// Ground destinations follow the walkable surface. An explicit altitude
// starts the player in free flight instead.
export type Destination = {
  id: string
  name: string
  view: string
  x: number
  z: number
  district: string
  contains: (x: number, y: number, z: number, flying: boolean) => boolean
  altitude?: number
  // Height of the intended deck where several overlap.
  near?: number
  yaw: number
  pitch: number
}

const watershed =
  (start: number, end: number) => (x: number, y: number, z: number) =>
    -z >= start && -z < end && Math.abs(x) < 300 && y < 380

// Courts include low flight above them. Service decks end below each court.
const forward =
  (start: number, end: number, under = false) =>
  (x: number, y: number, z: number) => {
    const d = approach.start - z,
      deck = terraceLevel(d) - 1
    return (
      Math.abs(x) < capital.half + 2 &&
      d >= start &&
      d < end &&
      (under ? y < Math.min(deck, 32) : y >= deck && y < deck + 45)
    )
  }
const civic = { district: 'Capital · 06', x: 0, yaw: 0 }
const works = { district: 'Underworks · 07', near: worksFloor, yaw: 0 }

// The zones as built so far. src/zones.ts assembles them.
const quayEnd = 295
export const quayZone: Zone = {
  id: 'quay',
  bounds: { x: [-60, 60], z: [-300, quayEnd] },
  surface: quaySurface,
  destinations: [
    {
      id: 'quay',
      district: 'Residential · 01',
      contains: (x, _y, z, fly) =>
        !fly && z > -300 && z <= quayEnd && Math.abs(x) <= 60,
      name: 'Aster Quay',
      view: 'Waterfront balcony',
      x: -45.3,
      z: -4,
      yaw: -0.48,
      pitch: 0.09,
    },
  ],
}
export const valleyZone: Zone = {
  id: 'valley',
  bounds: { x: [-meadow.half, meadow.half], z: [-meadow.north, -300] },
  surface: valleySurface,
  destinations: [
    {
      id: 'rise',
      district: 'Watershed · 02',
      contains: watershed(300, 500),
      name: 'Cedar Rise',
      view: 'Woodland trail',
      x: -trailX(399),
      z: -399,
      yaw: 0,
      pitch: 0.1,
    },
    {
      id: 'overlook',
      district: 'Watershed · 02',
      contains: watershed(500, 580),
      name: 'Meridian Overlook',
      view: 'Hilltop panorama',
      x: 6 - trailX(overlook),
      z: -overlook,
      yaw: -0.37,
      pitch: -0.065,
    },
    {
      id: 'lake',
      district: 'Watershed · 02',
      contains: watershed(580, 1112),
      name: 'Meridian Lake',
      view: 'Western shore',
      x: -112,
      z: -750,
      yaw: -1.72,
      pitch: 0.01,
    },
  ],
}
// The capital, the service decks under it and the bow share one stretch of
// the ship and overlap, so they answer together.
export const forwardZone: Zone = {
  id: 'forward',
  bounds: { x: [-70, 70], z: [-Infinity, approach.start] },
  surface: forwardSurface,
  under: (x, z) => service(x, approach.start - z),
  decks: forwardDecks,
  landing: forwardLanding,
  soffit: forwardSoffit,
  gates: [{ stop: 4, end: 1, label: 'Capital terraces' }],
  destinations: [
    {
      ...civic,
      id: 'court',
      name: 'Mirror Court',
      view: 'Reflecting pool',
      contains: forward(0, 407),
      z: approach.start - 166,
      pitch: 0.06,
    },
    {
      ...civic,
      id: 'plaza',
      name: 'Assembly Plaza',
      view: 'Civic halls and monument',
      contains: forward(407, 658),
      z: approach.start - 436,
      pitch: 0.1,
    },
    {
      ...civic,
      id: 'terrace',
      name: 'Star Terrace',
      view: 'Lounges beneath the dome',
      contains: forward(658, capital.length),
      z: approach.start - 700,
      pitch: 0.2,
    },
    command,
    {
      ...works,
      id: 'turbines',
      name: 'Turbine Hall',
      view: 'Power deck beneath the courts',
      contains: forward(0, halls.turbine, true),
      x: 11,
      z: approach.start - 28,
      yaw: 0.42,
      pitch: 0.08,
    },
    {
      ...works,
      id: 'cisterns',
      name: 'Cistern Hall',
      view: 'Water treatment basins',
      contains: forward(halls.turbine, halls.riser, true),
      x: 0,
      z: approach.start - 183,
      pitch: 0.06,
    },
    {
      ...works,
      id: 'sector',
      name: 'Sector Nine',
      view: 'Disused service deck',
      contains: forward(halls.riser, capital.length, true),
      x: 0,
      z: approach.start - 566,
      pitch: 0.02,
    },
    {
      ...works,
      id: 'keel',
      name: 'Keel Gallery',
      view: 'Forgotten window under the bow',
      contains: forward(capital.length, 900, true),
      x: 0,
      z: approach.start - 852,
      pitch: 0.12,
    },
    {
      id: 'dome',
      name: 'Forward Dome',
      view: 'Panoramic promenade',
      district: 'Bow · 05',
      contains: (_x, _y, z) => z <= approach.start,
      x: 0,
      z: rim.front + 14,
      altitude: 385,
      yaw: 0,
      pitch: 0.17,
    },
  ],
}
// Names wherever no zone does, in flight.
export const overview: Destination = {
  id: 'habitat',
  district: 'Free camera',
  contains: (_x, _y, _z, fly) => fly,
  name: 'Habitat overview',
  view: 'Free flight above the quay',
  x: -90,
  z: 340,
  altitude: 345,
  yaw: -0.18,
  pitch: -0.57,
}
