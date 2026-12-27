import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as h from '../src/hearth.ts'
import { areaAt, decks, floor, landing, levels, liftAt } from '../src/zones.ts'
import { body, stride } from '../src/body.ts'
import { walker } from './walk.mjs'

const walk = walker(h.origin)
const down = h.tiers.flatMap((t) => [
  [t.ramp, t.start + 2],
  [t.ramp, t.end + 2],
])

test('the ramps lead from the station down every tier and back', () => {
  const b = walk([-8.5, 0.1, h.hill.top], down)
  assert.equal(b.y, h.base)
  const up = walk([b.x, h.hearthD(b.z), b.y], [...down].reverse())
  assert.equal(up.y, h.hill.top)
})

test('the tunnel and the yard both lead into the packing hall', () => {
  const mid = [-8.5, 50]
  const a = walk([-8.5, 190, h.base], [mid, [-8.5, -10], [-8.5, 12], [-31, 14], [-31, 94]])
  assert.equal(a.y, h.base)
  assert.equal(areaAt(a.x, a.y + 1.7, a.z, false).id, 'packing')
  assert.equal(areaAt(-8.5, 34.7, h.origin - 50, false).id, 'terraces')
})

test('railings hold at every tier edge, even against a running jump', () => {
  for (const { level, end, ramp } of h.tiers) {
    const b = body(-8.5, level, h.origin - end + 3)
    assert.ok(Math.abs(ramp + 8.5) > 5)
    for (let i = 0; i < 240; i++)
      stride(b, { x: 0, z: -1, run: true, jump: i > 5 }, 1 / 60, decks)
    assert.ok(b.y >= level && h.hearthD(b.z) < end, 'fell from ' + level)
  }
})

test('beds, machinery, buildings and the shaft are solid on each deck', () => {
  const at = (x, d, near) => decks(x, h.origin - d, near)
  assert.deepEqual(at(-60, 7, 33), [])
  assert.deepEqual(at(-24, 52, 3), [])
  assert.deepEqual(at(34, 225, 3), [])
  for (const y of [3, 21, 48]) assert.deepEqual(at(h.lift.x, h.lift.d, y), [])
  assert.deepEqual(levels(h.lift.x + 4, h.origin - h.lift.d), [48, 3])
  // Landing on a planted bed never drops into the hall below it.
  assert.equal(landing(-24, h.origin - 52, 60), null)
  assert.equal(landing(-8.5, h.origin - 52, 60), 27)
  assert.equal(landing(-8.5, h.origin - 52, 10), 3)
  assert.equal(floor(150, h.origin + 20), h.groundHeight(150))
})

test('the lift joins the hall to the balcony, with floor at both landings', () => {
  const [{ low, high }] = h.hearthZone.lifts
  for (const stop of [low, high]) {
    assert.deepEqual(decks(stop.x, stop.z, stop.y), [stop.y], stop.name)
    assert.equal(areaAt(stop.x, stop.y + 1.7, stop.z, false).name, stop.name)
    assert.equal(liftAt(stop.x, stop.y, stop.z).up, stop === low)
  }
  // It cannot be called from the tier it passes, or from across the hall.
  assert.equal(liftAt(low.x, 21, low.z), undefined)
  assert.equal(liftAt(-8.5, low.y, low.z), undefined)
  const b = walk([-8.5, 50, h.base], [[-8.5, 88], [low.x, 88]])
  assert.ok(liftAt(b.x, b.y, b.z).up)
  // The balcony rail holds against a running jump.
  const top = body(high.x, high.y, high.z)
  for (let i = 0; i < 240; i++)
    stride(top, { x: 0.6, z: -0.8, run: true, jump: true }, 1 / 60, decks)
  assert.ok(top.y >= high.y)
})

test('props stand on open paving and leave a way past them', async () => {
  const { props } = await import('../src/hearth-props.ts')
  for (const p of props) {
    const at = `${p.kind} on tier ${p.tier} at ${p.x},${p.along}`
    const tier = h.tiers[p.tier]
    assert.ok(tier, at)
    const [x1, x2] = [p.x - p.w / 2, p.x + p.w / 2]
    const [a1, a2] = [p.along - p.l / 2, p.along + p.l / 2]
    assert.ok(a1 >= 0 && a2 <= h.hill.depth, at)
    // Beside the prop there is somewhere to stand on at least one side.
    const free = (x, along) =>
      decks(x, h.origin - tier.start - along, tier.level).length > 0
    assert.ok(
      free(x1 - 0.8, p.along) || free(x2 + 0.8, p.along),
      at + ' blocks the path',
    )
    // It does not stand in a ramp or on the landing at either end of one.
    const above = h.tiers[p.tier - 1]
    const near = (ramp) => x2 > ramp - 4 && x1 < ramp + 4
    if (p.tier < h.tiers.length)
      assert.ok(!(near(tier.ramp) && a2 > 17), at + ' blocks its ramp')
    if (above) assert.ok(!(near(above.ramp) && a1 < 4), at + ' blocks a landing')
    if (!above)
      assert.ok(!(x2 > -14 && x1 < -3 && a1 < 4), at + ' blocks the station')
  }
})
