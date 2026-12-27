import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as a from '../src/aft.ts'
import { areaAt, decks, landing, levels, liftAt } from '../src/zones.ts'
import { body, stride } from '../src/body.ts'
import { walker } from './walk.mjs'

const walk = walker(a.origin)
const start = [-8.5, 0.1, a.gantry]
const at = (x, d, near) => decks(x, a.origin - d, near)

test('the gantry circles the dock and the long ramp reaches its floor', () => {
  const w = walk(start, [
    [-8.5, 6],
    [-34, 6],
    [-34, 100],
    [34, 100],
    [34, 8],
    [34, 203],
    [-34, 203],
    [-34, 190],
    [-34, 203],
    [40, 203],
    [40, 120],
  ])
  assert.equal(w.y, a.base)
  walk([w.x, a.aftD(w.z), w.y], [[40, 198], [40, 203]])
})

test('the quarters step down from the gantry to the dock and back', () => {
  const down = [
    [-8.5, 6],
    [-109, 6],
    [-109, 38],
    [-99, 44],
    [-99, 137],
    [-87, 137],
    [-87, 166],
    [-74, 166],
    [-74, 43],
    [-57, 43],
    [-57, 80],
    [-26, 80],
  ]
  const w = walk(start, down)
  assert.equal(w.y, a.base)
  const back = walk([w.x, a.aftD(w.z), w.y], [...down].reverse())
  assert.equal(back.y, a.gantry)
})

test('the shop opens to the dock and to the yard under the station', () => {
  const w = walk(
    [54, 70, a.base],
    [
      [67, 70],
      [90, 70],
      [90, 30],
      [96, 26],
      [96, 10],
      [70, 14],
      [44, 12],
    ],
  )
  assert.equal(w.y, a.base)
  assert.ok(liftAt(w.x, w.y, w.z).up)
  walk([67, 70, a.base], [[90, 82], [90, 114], [124, 114], [124, 26]])
})

test('the lift joins the dock floor to the gantry', () => {
  for (const stop of Object.values(a.aftZone.lifts[0]).filter((s) => s.name)) {
    assert.deepEqual(decks(stop.x, stop.z, stop.y), [stop.y], stop.name)
    assert.equal(areaAt(stop.x, stop.y + 1.7, stop.z, false).name, stop.name)
    assert.equal(liftAt(stop.x, stop.y, stop.z).up, stop.y === a.base)
  }
})

test('railings, walls and the vessel hold against a running jump', () => {
  for (const [x, d, y, wx, wz] of [
    [0, 9, a.gantry, 0, -1],
    [30, 6, a.gantry, 0, 1],
    [-34, 60, a.gantry, -1, 0],
    [-34, 60, a.gantry, 1, 0],
    [0, 100, a.gantry, 0, -1],
    [10, 208, a.gantry, 0, -1],
    [40, 160, a.longRampHeight(40, 160), 1, 0],
    [-94, 80, a.upper, 1, 0],
    [-64, 60, a.lower, 1, 0],
    [-87, 137, a.upper, 1, 0],
    [-57, 43, a.lower, 1, 0],
    [-74, 176, a.lower, 0, -1],
    [-16, 90, a.base, 1, 0],
    [67, 30, a.base, -1, 0],
  ]) {
    const w = body(x, y, a.origin - d)
    for (let i = 0; i < 300; i++)
      stride(w, { x: wx, z: wz, run: true, jump: i > 5 }, 1 / 60, decks)
    assert.ok(w.y >= y - 0.5, `fell from ${x},${d} to ${w.y}`)
    assert.ok(Math.hypot(w.x - x, a.origin - d - w.z) < 9, `passed ${x},${d}`)
  }
})

test('the dock floor is open under the gantry but not under low ramps', () => {
  assert.deepEqual(levels(34, a.origin - 50), [a.gantry, a.base])
  assert.deepEqual(at(34, 50, a.base), [a.base])
  assert.deepEqual(levels(40, a.origin - 190).length, 2)
  assert.deepEqual(at(40, 129, a.base + 1), [a.longRampHeight(40, 129)])
  assert.equal(landing(0, a.origin - 70, 60), null)
  assert.equal(landing(90, a.origin - 70, 60), null)
  assert.equal(landing(90, a.origin - 70, 10), a.base)
})
