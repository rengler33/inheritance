import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as o from '../src/orchard.ts'
import { aft, middle } from '../src/courts.ts'
import { press, pressing, running, start } from '../src/machine.ts'
import {
  chartAt,
  clearance,
  places,
  ringGateAt,
  standing,
  turn,
} from '../src/zones.ts'
import { ship } from '../src/ship.ts'
import { ringFloor } from '../src/timetable.ts'
import { body, stride } from '../src/body.ts'
import { walker } from './walk.mjs'

const orchard = chartAt(o.quarterTurn)
// The walker's second coordinate runs forward, and the orchard's runs aft.
const walk = walker(middle, orchard.decks)
const path = (points) => points.map(([x, s]) => [x, -s])
const loop = [
  [4, 70],
  [-78, 70],
  [-78, 180],
  [-16, 180],
  [-16, 176],
  [16, 176],
  [16, 180],
  [86, 180],
  [86, 70],
  [4, 70],
  [4, 7],
]

test('the orchard loop can be walked both ways from the gate', () => {
  const w = walk([4, -6, ringFloor], path(loop))
  assert.ok(Math.abs(w.y - ringFloor) < 0.01)
  walk([4, -7, ringFloor], path([...loop].reverse().slice(1)))
  // Behind the press as well as in front of it.
  walk(
    [-16, -180, 15],
    path([
      [-16, 188],
      [24, 188],
    ]),
  )
})

test('the rails hold a running jump on every orchard court', () => {
  for (const { at, name } of o.orchardCourts) {
    const x =
        name === 'russet'
          ? -78
          : name === 'press'
            ? -8
            : name === 'crabapple'
              ? 86
              : (at[0] + at[1]) / 2,
      s = (at[2] + at[3]) / 2
    const y = orchard.floor(x, s + middle)
    assert.notEqual(y, null, name)
    for (let i = 0; i < 24; i++) {
      const b = body(x, y, s + middle)
      const t = (i / 24) * Math.PI * 2
      for (let f = 0; f < 60 * 12; f++) {
        const wish = { x: Math.cos(t), z: Math.sin(t), run: true, jump: true }
        stride(b, wish, 1 / 60, orchard.decks)
        // Through the gate is the platform, which the game takes over.
        if (b.z < middle + 5.3) break
        assert.notEqual(o.orchardHeight(b.x, aft(b.z)), null, `${name} let go`)
      }
    }
  }
})

test('every orchard destination stands on a floor and is named', () => {
  const mine = places.filter((p) => p.angle === o.quarterTurn)
  assert.equal(mine.length, 5)
  for (const { place } of mine) {
    const y = orchard.floor(place.x, place.z)
    assert.notEqual(y, null, place.name)
    const area = orchard.areaAt(place.x, y + 1.7, place.z, false)
    assert.equal(area.name, place.name)
    const there = turn({ x: place.x, y: y + 1.7, z: place.z }, o.quarterTurn)
    assert.equal(standing(there).quarter.angle, o.quarterTurn)
  }
  assert.equal(new Set(places.map((p) => p.place.id)).size, places.length)
})

test('the orchard gate lines up with its platform', () => {
  const gate = ringGateAt(1)
  for (let x = gate.from + 0.6; x <= gate.to - 0.6; x += 0.2)
    assert.equal(orchard.floor(x, middle + 5.3), ringFloor)
  assert.ok(clearance(o.quarterTurn, middle + 100) < 0)
  assert.ok(clearance(-o.quarterTurn, middle + 100) > 1000)
  assert.ok(clearance(o.quarterTurn + 400 / ship.radius, middle) > 200)
})

test('the press is worked from in front and runs once at a time', () => {
  const { place } = places.find((p) => p.place.id === 'press')
  const job = orchard.jobAt(place.x, 15, place.z)
  assert.equal(job.machine, press)
  assert.equal(orchard.jobAt(4, 15, middle + 188), undefined)
  assert.deepEqual(pressing(10), { screw: 0, pour: 0, fill: 0, tip: 0 })
  start(press, 10)
  start(press, 12)
  assert.equal(press.began, 10)
  assert.ok(pressing(11.6).screw > 0.9 && pressing(12.95).tip > 0.9)
  let last = pressing(10)
  for (let t = 10; t < 14.1; t += 1 / 60) {
    const next = pressing(t)
    for (const k in next) assert.ok(Math.abs(next[k] - last[k]) < 0.12, k)
    last = next
  }
  assert.equal(running(press, 14), false)
  start(press, 14)
  assert.equal(press.began, 14)
  press.began = -Infinity
})
