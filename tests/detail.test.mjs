import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layerFor } from '../src/detail.ts'

test('detail is dropped with distance, from reflections first', () => {
  const sign = (distance) => layerFor(3, distance)
  assert.equal(sign(2), 0)
  assert.equal(sign(100), 0)
  assert.equal(sign(600), 1)
  assert.equal(sign(2000), 31)
  // Anything the camera is inside of, or that is large, is always drawn.
  assert.equal(layerFor(6000, 5900), 0)
  assert.equal(layerFor(400, 3000), 0)
  // Large things stay in the distance, where they hide what is behind them.
  assert.equal(layerFor(400, 9000), 0)
})
