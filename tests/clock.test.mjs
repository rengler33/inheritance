import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, daylight, displayTime } from '../src/clock.ts'

test('clock wraps at midnight at every speed and holds when paused', () => {
  for (const rate of [1, 60, 240, 1440]) {
    assert.equal(advance(1439, 60 / rate, rate), 0)
    assert.equal(advance(540, 0, rate), 540)
  }
  assert.equal(advance(540, 24 * 60, 60), 540)
  assert.equal(displayTime(0), '00:00')
  assert.equal(displayTime(1439.9), '23:59')
})
test('lighting and dawn fog follow the habitat clock', () => {
  assert.equal(daylight(0).night, 1)
  assert.equal(daylight(720).day, 1)
  assert.deepEqual(daylight(0).day, daylight(1440).day)
  const dawn = daylight(375),
    dusk = daylight(1065)
  assert.ok(dawn.warmth > 0.9 && dusk.warmth > 0.9)
  assert.ok(dawn.mist > 0.9 && dusk.mist === 0)
  assert.ok(dawn.east > 0 && dusk.east < 0)
})
