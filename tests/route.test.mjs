import test from 'node:test'
import assert from 'node:assert/strict'
import { bridges } from '../src/ship.ts'
import { floor } from '../src/zones.ts'
test('balcony, ramp, both bridges and opposite quay form a walkable loop', () => {
  const [north, south] = bridges
  const route = [
    [-45, -4],
    [-45, north],
    [50, north],
    [50, south],
    [-50, south],
    [-50, north],
    [-45, north],
    [-45, -4],
  ]
  let height = 9
  for (let i = 1; i < route.length; i++) {
    const [x, z] = route[i - 1],
      [a, b] = route[i]
    for (let j = 0; j <= 1000; j++) {
      const next = floor(x + ((a - x) * j) / 1000, z + ((b - z) * j) / 1000)
      assert.notEqual(next, null)
      assert.ok(Math.abs(next - height) < 0.25)
      height = next
    }
  }
  assert.equal(height, 9)
})
test('water, bridge edges, planters and the ends of the promenade are off limits', () => {
  for (const [x, z] of [
    [0, 0],
    [0, 105],
    [-58, 0],
    [61, 0],
    [50, 300],
  ])
    assert.equal(floor(x, z), null)
})

import { trailX, farTrail, overlook, valleyHeight } from '../src/ship.ts'

test('both banks reach the overlook, circle the lake and meet on the far trail', () => {
  for (const side of [-1, 1]) {
    let h = 2
    for (let d = 290; d <= farTrail; d += 0.25) {
      const x = side * trailX(d)
      const y = floor(x, -d)
      assert.ok(y !== null && Math.abs(y - h) < 0.25, 'step at ' + d)
      h = y
    }
    assert.ok(floor(side * trailX(overlook), -overlook) > 30)
    for (let x = 0; x < trailX(farTrail); x += 0.25)
      assert.equal(floor(side * x, -farTrail), h)
    for (let x = 114; x <= trailX(750); x += 0.25)
      assert.ok(floor(side * x, -750) > 0)
    assert.equal(floor(side * 80, -750), null)
  }
  assert.ok(valleyHeight(0, 750) < 0)
  assert.equal(floor(0, -750), null)
})

test('following either railing reaches the trail entrance', () => {
  for (const sign of [-1, 1])
    for (const x of [44.45, 51, 59]) {
      for (let d = 295; d <= 335; d += 0.25)
        assert.equal(floor(x * sign, -d), 2)
    }
})

import { destinations, areaAt } from '../src/zones.ts'
test('jump targets have unique IDs, valid positions and matching area labels', () => {
  assert.equal(new Set(destinations.map((d) => d.id)).size, destinations.length)
  for (const d of destinations) {
    const y = d.altitude ?? floor(d.x, d.z, d.near)
    assert.notEqual(y, null, d.name)
    assert.equal(areaAt(d.x, y, d.z, d.altitude !== undefined), d)
  }
})

import {
  bridge,
  command,
  stations,
  ship,
  bow,
  rim,
  rimRadius,
  onRim,
  approach,
  constrainFlight,
  landAtBow,
  capital,
  pool,
  fountain,
  monument,
  beds,
  dining,
  flights,
  terraceLevel,
  well,
  worksFloor,
  basins,
  risers,
  pews,
} from '../src/ship.ts'
import { landing, levels, surface } from '../src/zones.ts'
test('bridge terraces have continuous routes to the window and both wings', () => {
  let last = bridge.height + 10
  for (let z = bridge.rear - 2; z >= bridge.front + 1; z -= 0.25) {
    const h = floor(0, bridge.z + z)
    assert.notEqual(h, null)
    assert.ok(Math.abs(h - last) < 0.15)
    last = h
  }
  assert.equal(last, bridge.height)
  assert.equal(floor(command.x, command.z), bridge.height + 10)
  assert.equal(floor(0, bridge.z + bridge.front), null)
  assert.equal(floor(0, bridge.z + bridge.rear), rim.height)
  for (const x of [-bridge.width, bridge.width])
    assert.equal(floor(x, bridge.z), null)
  for (let x = -58; x <= 58; x++) {
    assert.equal(floor(x, bridge.z), bridge.height + 5)
    assert.equal(floor(x, bridge.z - 35), bridge.height)
  }
})
test('the command deck opens into the dome and landing clears each console', () => {
  for (const sign of [-1, 1]) {
    const p = { x: 200 * sign, y: bridge.height + 120, z: bridge.z }
    const start = { ...p }
    constrainFlight(p)
    assert.deepEqual(p, start)
    for (const { z, columns } of stations)
      for (const x of columns) {
        const point = { x: sign * x, y: bridge.height + 32, z: bridge.z + z }
        assert.equal(floor(point.x, point.z), null)
        landAtBow(point)
        assert.notEqual(floor(point.x, point.z), null)
        assert.equal(point.y, floor(point.x, point.z) + 1.7)
      }
  }
})

// Walk straight lines between waypoints given as [x, d], following the
// nearest deck as the player does. Returns the final height.
function follow(route, height, reach = 0.14) {
  for (let i = 1; i < route.length; i++) {
    const [x, d] = route[i - 1],
      [a, b] = route[i]
    const steps = Math.ceil(Math.hypot(a - x, b - d) / 0.25)
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const at = [x + (a - x) * t, d + (b - d) * t]
      const y = floor(at[0], approach.start - at[1], height)
      assert.notEqual(y, null, 'gap at ' + at)
      assert.ok(Math.abs(y - height) < reach, 'step at ' + at)
      height = y
    }
  }
  return height
}
test('courts and stairs connect the terminal to the promenade and bridge', () => {
  const top = follow(
    [
      [approach.x, 0],
      [-22, 30],
      [-22, 156],
      [-30, 160],
      [-30, 392],
      [-28, 407],
      [-28, 630],
      [-10, 645],
      [0, 700],
      [0, capital.length + 34],
    ],
    approach.height,
  )
  assert.equal(top, rim.height)
  assert.equal(top, bridge.height + 10)
  assert.equal(floor(approach.x, approach.start + 1), null)
  for (const d of [20, 300, 500, 800])
    for (const sign of [-1, 1])
      assert.equal(floor(sign * (capital.half + 1), approach.start - d), null)
})
test('pool, fountain, monument, beds and stair flanks block the courts', () => {
  const at = (x, d) => surface(x, approach.start - d)
  assert.equal(at(0, 250), null)
  assert.equal(at(pool.half + 1, 250), 39)
  assert.equal(at(0, fountain.d), null)
  assert.equal(at(0, monument.d), null)
  assert.equal(at(0, monument.d + monument.radius + 1), 46)
  for (const [x, d] of beds)
    for (const sign of [-1, 1]) assert.equal(at(sign * x, d), null)
  // Dining terraces are railed off, with a walk left on either side.
  for (const [x, d, w] of dining)
    for (const sign of [-1, 1]) {
      assert.equal(at(sign * x, d), null)
      assert.equal(at(sign * (x - w / 2 - 1), d), 58)
      assert.equal(at(sign * (x + w / 2 + 1), d), 58)
    }
  for (const [start, end, half] of flights) {
    const d = (start + end) / 2
    assert.equal(at(half + 1, d), null)
    assert.equal(at(half - 1, d), terraceLevel(d))
  }
  assert.equal(terraceLevel(0), approach.height)
  assert.equal(terraceLevel(capital.length), rim.height)
})
test('the escalator well leads from the first court down to the service decks', () => {
  const x = (well.left + well.right) / 2
  assert.equal(floor(x, approach.start - well.start + 1), 33)
  const foot = follow(
    [
      [x, well.start - 6],
      [x, well.end + 4],
    ],
    33,
  )
  assert.equal(foot, worksFloor)
  // The court continues above the lower part of the escalator.
  const below = approach.start - 80
  assert.equal(floor(x, below), 33)
  assert.equal(floor(x, below, 14), 13)
  assert.equal(floor(well.left - 0.2, approach.start - 50), null)
  assert.equal(landing(0, approach.start - 250, 60), null)
  assert.equal(landing(0, approach.start - 250, 20), worksFloor)
  assert.equal(landing(-30, approach.start - 250, 60), 39)
})
test('service aisles run from the turbines to the gallery under the bow', () => {
  const x = (well.left + well.right) / 2
  const end = follow(
    [
      [x, well.end],
      [20, 110],
      [0, 150],
      [0, 183],
      [-55, 183],
      [-55, 252],
      [0, 252],
      [0, basins[1]],
      [40, basins[1]],
      [0, basins[1]],
      [0, 480],
      [-40, 480],
      [-40, 540],
      [0, 550],
      [0, 600],
      [-30, 600],
      [0, 600],
      [0, 860],
      [9, 870],
      [9, 885],
      [15, 885],
    ],
    worksFloor,
  )
  assert.equal(end, worksFloor)
  const under = (x, d) => floor(x, approach.start - d, worksFloor)
  for (const d of [50, 100, 150])
    assert.ok(!levels(-30, approach.start - d).includes(worksFloor))
  for (const d of basins)
    assert.equal(levels(30, approach.start - d - 20).length, 1)
  for (const [rx, rd] of risers) assert.equal(under(rx, rd), 46)
  assert.equal(under(10, 760), 58)
  assert.ok(!levels(0, approach.start - 892).includes(worksFloor))
  assert.ok(!levels(5, approach.start - pews.d).includes(worksFloor))
  // The gallery lies below the promenade without interrupting it.
  assert.deepEqual(levels(0, rim.rear - 10), [rim.height, worksFloor])
  assert.equal(areaAt(0, worksFloor + 1.7, rim.rear - 10, false).id, 'keel')
  assert.equal(areaAt(0, rim.height + 1.7, rim.rear - 10, false).id, 'dome')
})
test('flight is free beneath the promenade and the command deck', () => {
  for (const z of [rim.rear - 10, rim.front - 8]) {
    const p = { x: 6, y: worksFloor + 5, z }
    const start = { ...p }
    constrainFlight(p)
    assert.deepEqual(p, start)
  }
  const above = { x: 0, y: rim.height + 0.5, z: rim.rear - 10 }
  constrainFlight(above)
  assert.ok(Math.abs(above.y - rim.height - 1.7) < 1e-6)
})
test('the promenade and dome boundary follow the whole circumference', () => {
  for (let i = 0; i < 360; i++) {
    const a = (i * Math.PI) / 180
    const p = { x: 0, y: 0, z: rim.front + 10 }
    onRim(p, a)
    assert.ok(
      Math.abs(Math.hypot(p.x, ship.radius - p.y) - rimRadius(a) + 1.7) < 1e-6,
    )
    assert.ok(p.z < bow)
    p.z = bow - 1280
    constrainFlight(p)
    assert.ok(Math.hypot(p.x, p.y - ship.radius, p.z - bow) < ship.radius)
    assert.equal(p.z, bow - 1280)
    landAtBow(p)
    assert.ok(p.z > rim.front && p.z < rim.rear)
    assert.equal(areaAt(p.x, p.y, p.z, false).id, 'dome')
  }
})

import { body, gait, stride, hop } from '../src/body.ts'
import { coping } from '../src/ship.ts'
import { decks, soffit } from '../src/zones.ts'

// Run the controller at 60 frames a second until a condition or a time limit.
function play(
  b,
  wish,
  seconds,
  ground = decks,
  roof = soffit,
  until = () => false,
) {
  const input = { x: 0, z: 0, run: false, jump: false, ...wish }
  let peak = b.y,
    impact = 0
  for (let t = 0; t < seconds && !until(b); t += 1 / 60) {
    stride(b, input, 1 / 60, ground, roof)
    input.jump = false
    peak = Math.max(peak, b.y)
    impact = Math.max(impact, b.impact)
  }
  return { peak, impact }
}
const flat = () => [0]

test('walking gathers speed, holds it and stops without sliding far', () => {
  const b = body()
  play(b, { z: -1 }, 0.05, flat)
  assert.ok(Math.abs(b.vz) > 0.5 && Math.abs(b.vz) < gait.walk)
  play(b, { z: -1 }, 1, flat)
  assert.ok(Math.abs(b.vz + gait.walk) < 1e-9)
  play(b, { z: -1, run: true }, 1, flat)
  assert.ok(Math.abs(b.vz + gait.run) < 1e-9)
  const z = b.z
  play(b, {}, 1, flat)
  assert.equal(Math.hypot(b.vx, b.vz), 0)
  assert.ok(z - b.z < 1, 'stopping distance ' + (z - b.z))
  assert.equal(b.y, 0)
})

test('a jump rises 1.2 m, lands where it began and cannot be repeated in the air', () => {
  const b = body()
  const { peak, impact } = play(b, { jump: true }, 2, flat)
  assert.ok(
    Math.abs(peak - gait.jump ** 2 / (2 * gait.gravity)) < 0.06,
    String(peak),
  )
  assert.ok(peak > 1.1 && peak < 1.3)
  assert.equal(b.y, 0)
  assert.ok(b.grounded && impact > 5)

  // A second press at the top of the arc does nothing.
  const c = body()
  play(c, { jump: true }, 0.35, flat)
  const rising = c.vy
  play(c, { jump: true }, 1 / 60, flat)
  assert.ok(c.vy < rising && !c.grounded)
  // Pressed just before landing, the jump happens on touchdown.
  const e = body()
  play(e, { jump: true }, 0.7, flat)
  assert.ok(!e.grounded && e.vy < 0)
  play(e, { jump: true }, 0.12, flat, undefined, (b) => b.vy > 0)
  assert.ok(e.vy > 0, 'buffered jump')
})

test('a running jump carries its momentum across a gap', () => {
  // Two decks at the same height either side of a pit four metres across.
  const gap = (x, z) => [z < -10 && z > -14 ? -5 : 0]
  const walker = body()
  play(walker, { z: -1, run: true }, 4, gap)
  assert.ok(walker.z > -10.01 && walker.z < -9.5, 'the edge stops a walker')
  const jumper = body()
  play(jumper, { z: -1, run: true }, 4, gap, undefined, (b) => b.z < -9.6)
  play(jumper, { z: -1, run: true, jump: true }, 2, gap)
  assert.ok(jumper.z < -14 && jumper.grounded, String(jumper.z))
})

test('steps are walked, kerbs are jumped, walls and ceilings stop the body', () => {
  // A 0.3 m step at z=-3, a 0.9 m kerb at z=-6 and a 3 m wall at z=-9.
  const blocks = (x, z) => [z > -3 ? 0 : z > -6 ? 0.3 : z > -9 ? 1.2 : 4.2]
  const b = body()
  play(b, { z: -1 }, 5, blocks)
  assert.equal(b.y, 0.3)
  assert.ok(b.z > -6.01 && b.z < -5.9, 'kerb stops a walk')
  play(b, { z: -1, jump: true }, 1.5, blocks)
  assert.equal(b.y, 1.2)
  play(b, { z: -1, jump: true }, 3, blocks)
  assert.ok(b.z > -9.01, 'a wall cannot be jumped')
  // Sliding: pushing diagonally into the wall still moves along it.
  const x = b.x
  play(b, { x: 0.7, z: -0.7 }, 1, blocks)
  assert.ok(b.x > x + 1.5 && b.z > -9.01)

  // Walking back off the kerb drops to the lower deck.
  const { impact } = play(b, { z: 1 }, 3, blocks)
  assert.ok(b.y === 0 && b.z > -3 && impact > 2)

  // A low soffit stops the jump short.
  const low = body()
  const { peak } = play(low, { jump: true }, 1, flat, () => 2.2)
  assert.ok(Math.abs(peak - (2.2 - gait.height)) < 1e-9, String(peak))
  assert.ok(low.grounded)
})

test('deep drops are railed for a walker', () => {
  const cliff = (x, z) => [z > -2 ? 10 : 0]
  const b = body(0, 10, 0)
  play(b, { z: -1 }, 2, cliff)
  assert.ok(b.y === 10 && b.z > -2.01)
  play(b, { z: -1, jump: true }, 3, cliff)
  assert.ok(b.y === 0 && b.z < -2)
})

test('jumping on its own deck frame', () => {
  const b = body()
  const input = { x: 1, z: 0, run: false, jump: true }
  let peak = 0
  for (let i = 0; i < 90; i++) {
    hop(b, input, 1 / 60)
    input.jump = false
    peak = Math.max(peak, b.y)
  }
  assert.ok(peak > 1.1 && b.y === 0 && b.grounded)
  assert.ok(Math.abs(b.vx - gait.walk) < 1e-9)
})

const on = (x, d, y) => body(x, y, approach.start - d)
test('the walker follows the capital stairs and the escalator', () => {
  // Up the first flight at a run.
  const b = on(20, 120, 33)
  play(b, { z: -1, run: true }, 8)
  assert.equal(b.y, 39)
  assert.ok(b.grounded)
  // Down the escalator without ever leaving the treads.
  const e = on(38, 37, 33)
  let airborne = 0
  const input = { x: 0, z: -1, run: true, jump: false }
  for (let i = 0; i < 60 * 12; i++) {
    stride(e, input, 1 / 60, decks, soffit)
    airborne += !e.grounded
  }
  assert.equal(e.y, worksFloor)
  assert.equal(airborne, 0)
})

test('jumping reaches the monument steps and the pool coping only', () => {
  // The first step of the plinth is too high to walk up.
  const b = on(0, monument.d - monument.radius - 3, 46)
  play(b, { z: -1 }, 3)
  assert.equal(b.y, 46)
  for (let tier = 1; tier <= 3; tier++) {
    play(b, { z: -1, jump: true }, 1.5)
    assert.ok(
      Math.abs(b.y - 46 - tier * monument.rise) < 1e-9,
      `tier ${tier}: ${b.y}`,
    )
  }
  // The column itself stays solid.
  play(b, { z: -1, jump: true }, 2)
  assert.ok(approach.start - b.z < monument.d - 1.8)

  // The coping is stepped onto. The water beyond it holds, even at a run and
  // a jump, although a catwalk of the Cistern Hall lies beneath it.
  const p = on(pool.half + 4, 250, 39)
  play(p, { x: -1 }, 3)
  assert.ok(Math.abs(p.y - 39 - coping.rise) < 1e-9)
  assert.ok(p.x >= pool.half && p.x < pool.half + coping.width)
  const q = on(pool.half + 8, 250, 39)
  play(q, { x: -1, run: true }, 1, decks, soffit, (b) => b.x < pool.half + 2.5)
  play(q, { x: -1, run: true, jump: true }, 3)
  assert.ok(q.x >= pool.half && q.y > 38, JSON.stringify(q))
  // Planting beds likewise.
  const [bx, bd] = beds[2]
  const r = on(bx - 8, bd, 39)
  play(r, { x: 1, run: true, jump: true }, 3)
  assert.ok(r.y === 39 && r.x < bx)
})

test('the service tunnel is too low for a full jump', () => {
  const hall = on(0, 600, worksFloor)
  assert.ok(play(hall, { jump: true }, 1).peak > worksFloor + 1.1)
  const tunnel = on(0, 760, worksFloor)
  const { peak } = play(tunnel, { jump: true }, 1)
  assert.ok(Math.abs(peak - (6.2 - gait.height)) < 1e-9, String(peak))
  // A running jump from the taller hall meets the lintel of the doorway and
  // drops, then carries on through.
  const door = on(0, 670, worksFloor)
  const d = (b) => approach.start - b.z
  play(door, { z: -1, run: true }, 9, decks, soffit, (b) => d(b) > 694)
  play(
    door,
    { z: -1, run: true, jump: true },
    1,
    decks,
    soffit,
    (b) => b.vz > -1,
  )
  assert.ok(!door.grounded && door.y > worksFloor + 0.4, JSON.stringify(door))
  assert.ok(d(door) > 697 && d(door) < 698.1, String(d(door)))
  play(door, { z: -1, run: true }, 3)
  assert.ok(d(door) > 705 && door.y === worksFloor)
})

test('steep ground is not climbed, at any frame rate, but can be descended', () => {
  for (const [slope, climbs] of [
    [0.5, true],
    [0.9, true],
    [1.2, false],
    [3, false],
  ])
    for (const rate of [20, 60, 144]) {
      // Level ground, then a hillside rising toward -z.
      const hill = (x, z) => [Math.max(0, -z - 2) * slope]
      const b = body()
      const input = { x: 0, z: -1, run: false, jump: false }
      for (let i = 0; i < rate * 4; i++) stride(b, input, 1 / rate, hill)
      assert.equal(b.z < -6, climbs, `slope ${slope} at ${rate} fps: ${b.z}`)
      if (!climbs) assert.ok(b.y < 0.6, `crept up to ${b.y}`)
      // Placed on the slope, the walker can always come back down.
      const high = body(0, 10 * slope, -12)
      input.z = 1
      for (let i = 0; i < rate * 6; i++) stride(high, input, 1 / rate, hill)
      assert.ok(high.y === 0 && high.z > -2, `descent on ${slope} at ${rate}`)
    }
  // Crossing a steep slope along its contour is level walking.
  const side = (x, z) => [x * 2]
  const b = body()
  play(b, { z: -1 }, 2, side)
  assert.ok(b.z < -6 && b.y === 0)
})

import { meadow, plant, trailDistance, trailWidth } from '../src/ship.ts'
const afoot = (x, d) => body(x, valleyHeight(x, d), -d)
test('the valley floor is open between the fence, the water and the quay', () => {
  // Off the trail the ground itself is the floor.
  for (const [x, d] of [
    [120, 450],
    [-150, 520],
    [0, 400],
    [200, 980],
    [0, 1030],
  ]) {
    assert.ok(trailDistance(x, d) > trailWidth(d), `${x},${d} is off the trail`)
    assert.equal(floor(x, -d), valleyHeight(x, d))
  }
  // The fence, with the trails passing through it at the quay.
  const { half, south, north } = meadow
  assert.equal(floor(half + 1, -600), null)
  assert.equal(floor(-half - 1, -600), null)
  assert.equal(floor(0, -north - 1), null)
  assert.equal(floor(120, -south + 1), null)
  assert.equal(floor(0, -south + 1), null)
  for (const side of [-1, 1]) assert.equal(floor(side * 51, -south + 1), 2)
  // The lake is waded to knee depth and no further.
  let depth = 0
  for (let x = 130; x > 60; x -= 0.05) {
    const h = floor(x, -750)
    if (h === null) break
    depth = Math.min(depth, h)
  }
  assert.ok(depth < -0.4 && depth >= -meadow.wade, String(depth))
})

test('a walker leaves the trail, crosses the woods and is stopped by the fence', () => {
  // East from the trail at Cedar Rise, straight through to the boundary.
  const d = 400
  const b = afoot(trailX(d), d)
  let airborne = 0,
    climbed = 0
  const input = { x: 1, z: 0, run: true, jump: false }
  for (let i = 0; i < 60 * 60 && b.x < meadow.half - 0.2; i++) {
    const y = b.y
    stride(b, input, 1 / 60, decks, soffit)
    airborne += !b.grounded
    climbed = Math.max(climbed, b.y - y)
  }
  assert.ok(b.x > meadow.half - 0.5 && b.x <= meadow.half, String(b.x))
  assert.equal(b.y, valleyHeight(b.x, d))
  assert.equal(airborne, 0, 'never leaves the ground on gentle slopes')
  assert.ok(climbed < 0.13, 'no frame climbs faster than the slope limit')
  play(b, { x: 1, run: true, jump: true }, 2)
  assert.ok(b.x <= meadow.half, 'the fence cannot be jumped')
})

test('steep hillsides, deep water, trunks and tall boulders stop a walker', () => {
  // A steep face west of the lake: walking up it stalls, around it does not.
  let steepest = { slope: 0 }
  for (let x = -240; x < -180; x += 2)
    for (let d = 660; d < 720; d += 2) {
      const slope = (valleyHeight(x - 0.5, d) - valleyHeight(x, d)) / 0.5
      if (slope > steepest.slope) steepest = { slope, x, d }
    }
  assert.ok(steepest.slope > 1.3, 'found a slope of ' + steepest.slope)
  const climber = afoot(steepest.x + 3, steepest.d)
  play(climber, { x: -1 }, 4)
  assert.ok(climber.x > steepest.x - 1, 'stalled at ' + climber.x)
  assert.ok(climber.grounded)

  // Wading in from the west shore stops at knee depth.
  const wader = afoot(-122, 750)
  play(wader, { x: 1, run: true }, 20)
  assert.ok(wader.y < -0.4 && wader.y >= -meadow.wade, String(wader.y))

  // A trunk in open ground is walked around, not through.
  const at = [140, 470]
  plant(at[0], -at[1], 0.4)
  assert.equal(floor(at[0], -at[1]), null)
  assert.equal(floor(at[0] + 0.39, -at[1]), null)
  assert.notEqual(floor(at[0] + 0.41, -at[1]), null)
  const walker = afoot(at[0] - 5, at[1])
  play(walker, { x: 1 }, 3)
  assert.ok(walker.x < at[0] - 0.39, 'stopped by the trunk at ' + walker.x)
  play(walker, { x: 0.8, z: 0.6 }, 3)
  assert.ok(walker.x > at[0] + 1, 'slid around it to ' + walker.x)

  // A low boulder is jumped onto. A tall one is a wall.
  // Its height is measured from the side it is approached from.
  const rock = [160, 470],
    ground = valleyHeight(rock[0] - 1.25, rock[1])
  plant(rock[0], -rock[1], 1.2, ground + 0.9)
  const hopper = afoot(rock[0] - 4, rock[1])
  play(hopper, { x: 1 }, 3)
  assert.ok(hopper.x < rock[0] - 1.19)
  play(hopper, { x: 1, jump: true }, 0.9)
  assert.ok(
    Math.abs(hopper.y - ground - 0.9) < 0.3 && hopper.x > rock[0] - 1.2,
    JSON.stringify(hopper),
  )
  plant(180, -470, 2, valleyHeight(180, 470) + 2.6)
  const stuck = afoot(175, 470)
  play(stuck, { x: 1, jump: true }, 3)
  assert.ok(stuck.x < 178.01)
})
