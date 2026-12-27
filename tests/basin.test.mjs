import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as b from '../src/basin.ts'
import { areaAt, decks, landing, levels, liftAt } from '../src/zones.ts'
import { body, stride } from '../src/body.ts'
import { walker } from './walk.mjs'

const walk = walker(b.origin)
const { crest } = b.dam
const at = (x, d, near) => decks(x, b.origin - d, near)

test('the crest leads from the station to both banks and the valve tower', () => {
  const start = [-8.5, 0.1, crest]
  for (const side of [-1, 1]) {
    const w = walk(start, [
      [-8.5, 10],
      [side * 126, 10],
      [side * 136, 10],
    ])
    assert.ok(Math.abs(w.y - crest) < 0.5, String(w.y))
  }
  const t = walk(start, [
    [-8.5, 7],
    [-64, 7],
    [-64, 27],
    [-69, 27],
    [-69, 37],
    [-59, 37],
  ])
  assert.equal(t.y, crest)
  assert.equal(areaAt(t.x, t.y + 1.7, t.z, false).id, 'dam')
})

test('a path circles the reservoir and reaches the end of the jetty', () => {
  walk(
    [128, 7, crest],
    [
      [136, 12],
      [136, 130],
      [95, 230],
      [0, 268],
      [-95, 230],
      [-126, 150],
      [-126, 110],
      [-75, 110],
      [-75, 120],
    ],
  )
})

test('the valley climbs to the crest on foot, on either side', () => {
  for (const side of [-1, 1]) {
    const w = walk(
      [side * 100, -108, b.groundHeight(100, -108)],
      [
        [side * 140, -60],
        [side * 140, 6],
        [side * 126, 7],
      ],
    )
    assert.equal(w.y, crest)
  }
})

test('the stream is crossed by its bridge to the pump house and the lift', () => {
  const w = walk(
    [-70, -50, b.groundHeight(-70, -50)],
    [
      [-20, -50],
      [32, -44],
      [32, -30],
      [38, -26],
      [38, -4],
      [32, -1],
    ],
  )
  assert.equal(w.y, b.base)
  const [{ low, high }] = b.basinZone.lifts
  assert.ok(liftAt(w.x, w.y, w.z).up)
  for (const stop of [low, high]) {
    assert.deepEqual(decks(stop.x, stop.z, stop.y), [stop.y], stop.name)
    assert.equal(areaAt(stop.x, stop.y + 1.7, stop.z, false).name, stop.name)
    assert.equal(liftAt(stop.x, stop.y, stop.z).up, stop === low)
  }
  // The walkway passes behind the shaft on the crest.
  walk([20, 10, crest], [[44, 10]])
})

test('water, walls and railings hold against a running jump', () => {
  for (const [x, d, y, wx, wz] of [
    [0, 12, crest, 0, -1],
    [60, 2, crest, 0, 1],
    [-69, 27, crest, -1, 0],
    [-75, 118, b.jettyLevel, 1, 0],
    [-31, -80, b.base, -1, 0],
    [14, -6, b.base, -1, 0],
  ]) {
    const w = body(x, y, b.origin - d)
    for (let i = 0; i < 300; i++)
      stride(w, { x: wx, z: wz, run: true, jump: i > 5 }, 1 / 60, decks)
    assert.ok(w.y >= y - 0.01, `fell from ${x},${d} to ${w.y}`)
    assert.ok(Math.hypot(w.x - x, b.origin - d - w.z) < 9, `passed ${x},${d}`)
  }
  assert.deepEqual(at(0, 100, 29), [])
  assert.deepEqual(at(b.stream.x, -80, 3), [])
  assert.deepEqual(at(20, -17, 3), [])
})

test('landing never passes through the water, the roof or the dam', () => {
  assert.equal(landing(0, b.origin - 100, 60), null)
  assert.equal(landing(30, b.origin + 20, 60), null)
  assert.equal(landing(38, b.origin + 5, 10), b.base)
  assert.equal(landing(-8.5, b.origin - 7, 60), crest)
  assert.deepEqual(levels(32, b.origin - 1), [crest, b.base])
})
