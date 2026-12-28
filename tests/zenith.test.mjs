import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as a from '../src/zenith.ts'
import {
  areaAt,
  around,
  chartAt,
  clearance,
  overhead,
  places,
  ringGateAt,
  standing,
  turn,
  zones,
} from '../src/zones.ts'
import { ship } from '../src/ship.ts'
import { ringFloor } from '../src/timetable.ts'
import { body, stride } from '../src/body.ts'
import { walker } from './walk.mjs'

const garden = chartAt(a.half)
// The walker's second coordinate runs forward, and the garden's runs aft.
const walk = walker(a.middle, garden.decks)
const path = (points) => points.map(([x, s]) => [x, -s])
const loop = [
  [36, 32],
  [98, 32],
  [172, 28],
  [174, 45],
  [174, 104],
  [174, 124],
  [116, 124],
  [92, 124],
  [36, 124],
  [36, 84],
  [36, 40],
  [36, 7],
]

test('the garden loop can be walked both ways from the gate', () => {
  const w = walk([36, -6, ringFloor], path(loop))
  assert.ok(Math.abs(w.y - ringFloor) < 0.01)
  walk([36, -7, ringFloor], path([...loop].reverse().slice(1)))
})

test('the rails hold a running jump on every court', () => {
  for (const { at, name } of a.courts) {
    const x = (at[0] + at[1]) / 2 + (name === 'eye' ? -4 : 0),
      s = (at[2] + at[3]) / 2
    const y = garden.floor(x, s + a.middle)
    if (y === null) continue
    for (let i = 0; i < 24; i++) {
      const b = body(x, y, s + a.middle)
      const t = (i / 24) * Math.PI * 2
      for (let f = 0; f < 60 * 12; f++) {
        const wish = { x: Math.cos(t), z: Math.sin(t), run: true, jump: true }
        stride(b, wish, 1 / 60, garden.decks)
        // Through the gate is the platform, which the game takes over.
        if (b.z < a.middle + 5.3) break
        assert.notEqual(
          a.courtHeight(b.x, a.zenithS(b.z)),
          null,
          `${name} let go at ${b.x.toFixed(1)}, ${a.zenithS(b.z).toFixed(1)}`,
        )
      }
    }
  }
})

test('turning there and back returns the same point', () => {
  const p = { x: 176, y: 46, z: -300 }
  const q = turn({ ...p }, a.half)
  assert.ok(Math.abs(q.x + 176) < 1e-6 && Math.abs(q.y - 2954) < 1e-6)
  const r = turn(q, -a.half)
  assert.ok(Math.hypot(r.x - p.x, r.y - p.y, r.z - p.z) < 1e-6)
})

test('a point belongs to the garden only when it is up there', () => {
  const p = { x: 36, y: 34.7, z: a.middle + 30 }
  assert.equal(standing(p).quarter.angle, 0)
  assert.equal(standing(turn({ ...p }, a.half)).quarter.angle, a.half)
})

test('every garden destination stands on a floor and is named', () => {
  const mine = places.filter((p) => p.angle === a.half)
  assert.equal(mine.length, 4)
  for (const { place } of mine) {
    const y = garden.floor(place.x, place.z)
    assert.notEqual(y, null, place.name)
    const area = garden.areaAt(place.x, y + 1.7, place.z, false)
    assert.equal(area.name, place.name)
  }
  assert.equal(new Set(places.map((p) => p.place.id)).size, places.length)
  assert.equal(places.at(-1).place.altitude !== undefined, true)
  assert.ok(areaAt(0, 5, 0, false))
})

test('the platform gate lines up with the first court', () => {
  const gate = ringGateAt(2)
  assert.equal(ringGateAt(1), undefined)
  for (let x = gate.from + 0.6; x <= gate.to - 0.6; x += 0.2)
    assert.equal(garden.floor(x, a.middle + 5.3), ringFloor)
})

test('the telescope is in reach and points at the canal', () => {
  const [scope] = around[0].chart.scopes
  assert.equal(garden.floor(scope.x, scope.z), null)
  const { place } = places.find((p) => p.place.id === 'eye')
  assert.ok(garden.scopeAt(place.x, scope.y, place.z))
  assert.equal(garden.scopeAt(scope.x - 8, scope.y, scope.z), undefined)
  // Follow the sight line down to the quay in the ship's own frame.
  const eye = { x: scope.x, y: scope.y + scope.eye, z: scope.z }
  const c = Math.cos(scope.pitch)
  const far = (t) =>
    turn(
      {
        x: eye.x - Math.sin(scope.yaw) * c * t,
        y: eye.y + Math.sin(scope.pitch) * t,
        z: eye.z - Math.cos(scope.yaw) * c * t,
      },
      a.half,
    )
  const top = far(0).y,
    t = (top - 2) / (top - far(1).y)
  const hit = far(t)
  assert.ok(Math.hypot(hit.x, hit.z) < 1, `${hit.x}, ${hit.z}`)
  // The spine runs along the axis and must not cross the line.
  let near = Infinity
  for (let d = 0; d < t; d += 1) {
    const p = far(d)
    near = Math.min(near, Math.hypot(p.x, p.y - ship.radius))
  }
  assert.ok(near > 40, `passes ${near.toFixed(0)} m from the axis`)
})

test('scenery is cleared under the garden and nowhere new', () => {
  const z = a.middle + 60
  assert.ok(clearance(a.half + 100 / ship.radius, z) < 0)
  assert.ok(clearance(-a.half + 100 / ship.radius, z) < 0)
  assert.ok(clearance(Math.PI / 2, z) > 1000)
})

test('light falls straight down in every zone and at each Ring platform', () => {
  for (const { id, bounds } of zones)
    for (const x of bounds.x)
      for (const y of [0, 60, 385]) assert.ok(overhead(x, y) === 0, id)
  for (const angle of [a.half, a.half / 2, -a.half / 2])
    for (const x of [-200, 0, 200]) {
      const p = turn({ x, y: 35, z: 0 }, angle)
      const lit = overhead(p.x, p.y)
      assert.ok(Math.cos(lit - angle) > 0.99999, `${lit} at ${angle}`)
    }
})

test('light swings round the ship without a jump', () => {
  let last = overhead(0, 0)
  for (let i = 0; i <= 3600; i++) {
    const p = turn({ x: 0, y: 33, z: 0 }, (i / 3600) * Math.PI * 2)
    const next = overhead(p.x, p.y)
    assert.ok(Math.cos(next - last) > Math.cos(Math.PI / 80))
    last = next
  }
})
