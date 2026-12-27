import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chart, gates, gateZ, terrace, zones, floor } from '../src/zones.ts'
import { body, stride } from '../src/body.ts'
import { approach, ship } from '../src/ship.ts'
import { expressZ, lines, ringFloor } from '../src/timetable.ts'

test('zones have unique IDs and do not overlap', () => {
  assert.equal(new Set(zones.map((z) => z.id)).size, zones.length)
  zones.forEach(({ id, bounds: a }, i) => {
    assert.ok(a.x[0] < a.x[1] && a.z[0] < a.z[1], id)
    for (const { id: other, bounds: b } of zones.slice(i + 1))
      assert.ok(
        a.x[1] <= b.x[0] ||
          b.x[1] <= a.x[0] ||
          a.z[1] <= b.z[0] ||
          b.z[1] <= a.z[0],
        id + ' overlaps ' + other,
      )
  })
})

test('each destination belongs to the zone that lists it', () => {
  for (const { id, bounds, destinations } of zones)
    for (const d of destinations) {
      assert.ok(d.x >= bounds.x[0] && d.x <= bounds.x[1], id + ' ' + d.id)
      assert.ok(d.z >= bounds.z[0] && d.z <= bounds.z[1], id + ' ' + d.id)
    }
})

test('every open terrace leads onto level floor in its zone', () => {
  assert.equal(gateZ({ stop: 4, end: 1 }), approach.start)
  const seen = new Set()
  for (const gate of gates) {
    assert.ok(lines[1].stops[gate.stop], gate.label)
    assert.ok(!seen.has(gate.stop + ',' + gate.end), 'one gate for each end')
    seen.add(gate.stop + ',' + gate.end)
    for (let x = -13; x <= -4; x += 0.5)
      for (const step of [0, 0.5, 1])
        assert.equal(floor(x, gateZ(gate) - gate.end * step, ringFloor), 33)
  }
})

// A stand-in for a new zone at Aft Terminal: a deck level with the terrace,
// open at both ends, over ground 30 metres below, with a balcony.
const z = expressZ(0)
const field = {
  id: 'field',
  bounds: { x: [-200, 200], z: [z - 300, z + 300] },
  surface: (x, at) => (x < 0 && Math.abs(at - z) >= 44 ? 33 : 3),
  under: (x, at) => (x < 0 && Math.abs(at - z) >= 44 ? [3] : []),
  destinations: [
    { id: 'field', contains: (_x, _y, at) => Math.abs(at - z) <= 300 },
  ],
  gates: [
    { stop: 0, end: 1, label: 'Fields' },
    { stop: 0, end: -1, label: 'Fields' },
  ],
  clearing: { x: [-220, 220], z: [z - 320, z + 320] },
}
const ground = chart([...zones, field])

test('a new zone supplies its floors, labels and landings', () => {
  assert.equal(floor(50, z), null)
  assert.equal(ground.floor(50, z), 3)
  assert.equal(ground.floor(201, z), null)
  assert.equal(ground.areaAt(50, 5, z, false).id, 'field')
  assert.deepEqual(ground.levels(-50, z - 100), [33, 3])
  // Landing takes the first deck below, not the nearest.
  assert.equal(ground.landing(-50, z - 100, 60), 33)
  assert.equal(ground.landing(-50, z - 100, 31), 3)
  assert.equal(ground.landing(0, 1e5, 31), null)
  assert.equal(ground.soffit(50, z, 3), Infinity)
  // Someone under the balcony walks on beneath it.
  const b = body(10, 3, z - 100)
  const west = { x: -1, z: 0, run: true, jump: false }
  for (let i = 0; i < 300; i++) stride(b, west, 1 / 60, ground.decks)
  assert.ok(b.x < 0 && b.y === 3)
})

test('terraces are entered from either end, inward and at their own height', () => {
  const eye = ringFloor + 1.7
  for (const end of [1, -1]) {
    const at = gateZ({ stop: 0, end })
    assert.equal(ground.gateAt(0, end).end, end)
    const cross = (x, y, from, to) =>
      ground.entering(x, y, at - end * from, at - end * to)
    assert.equal(cross(terrace.x, eye, 0.05, -0.05)?.end, end)
    assert.equal(cross(terrace.x, eye, -0.05, 0.05), undefined)
    assert.equal(cross(terrace.x, eye, 0, 0), undefined)
    assert.equal(cross(terrace.x, eye, 0.2, 0.1), undefined)
    assert.equal(cross(terrace.x + 5, eye, 0.05, -0.05), undefined)
    assert.equal(cross(terrace.x, 4.7, 0.05, -0.05), undefined)
  }
  assert.equal(ground.gateAt(2, 1), undefined)
})

test('clearance is measured from the edge of the cleared ground', () => {
  assert.equal(ground.clearance(0, z), -220)
  assert.equal(ground.clearance(230, z), 10)
  assert.equal(ground.clearance(0, z + 330), 10)
  assert.equal(chart([]).clearance(0, 0), Infinity)
  assert.ok(ground.clearance(ship.radius * Math.PI, z) > 1000)
})
