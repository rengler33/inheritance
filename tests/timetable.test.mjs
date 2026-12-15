import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  schedule,
  nextTrain,
  lines,
  trains,
  dwell,
  run,
  interval,
} from '../src/timetable.ts'

test('every platform offers a train that actually stops there', () => {
  for (const [line, route] of lines.entries())
    for (const [stop] of route.stops.entries()) {
      for (const time of [0, 2, 7.1, 30, 44.5, 90, 186, 244, 367.8, 23871.8]) {
        const { train, wait } = nextTrain({ line, stop }, time)
        const arrival = schedule(train, time + wait + 0.001)
        assert.equal(arrival.line, line)
        assert.equal(arrival.stop, stop)
        assert.ok(arrival.parked)
        assert.equal(arrival.position, stop)
      }
    }
})
test('trains dwell, accelerate, coast, brake and reach their advertised stops', () => {
  trains.forEach(({ line }, i) => {
    for (let t = 0; t < interval * lines[line].cycle.length; t += interval) {
      const start = schedule(i, t),
        end = schedule(i, t + interval)
      assert.equal(start.position, schedule(i, t + dwell - 1).position)
      assert.equal(start.next, end.stop)
      const distance = (dt) =>
        Math.abs(schedule(i, t + dwell + dt).position - start.position)
      assert.ok(distance(1) < distance(2) - distance(1))
      assert.ok(Math.abs(distance(run / 2) - 0.5) < 1e-8)
      assert.ok(distance(run - 1) > 0.99)
    }
  })
})

import { liftHeight, liftSeconds } from '../src/timetable.ts'
test('each elevator eases between its landing heights in both directions', () => {
  for (const [lower, upper, long] of [
    [2, 33, false],
    [33, 1355, true],
  ]) {
    const duration = liftSeconds(long)
    for (const [from, to] of [
      [lower, upper],
      [upper, lower],
    ]) {
      const height = (t) => liftHeight(from, to, t / duration)
      assert.equal(height(-1), from)
      assert.equal(height(duration + 1), to)
      assert.ok(Math.abs(height(duration / 2) - (from + to) / 2) < 1e-6)
      for (let i = 1; i <= 100; i++) {
        assert.ok(
          (height((duration * i) / 100) - height((duration * (i - 1)) / 100)) *
            (to - from) >
            0,
        )
      }
    }
  }
})
