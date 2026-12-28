import assert from 'node:assert/strict'
import { body, stride } from '../src/body.ts'
import { decks } from '../src/zones.ts'

// Walk from [x, d, height] to each [x, d] in turn, where d runs forward from
// a zone's origin. Fails if anything stops the walker short.
export function walker(origin, floors = decks) {
  return (start, points) => {
    const b = body(start[0], start[2], origin - start[1])
    for (const [x, d] of points) {
      for (let i = 0; i < 60 * 60; i++) {
        const dx = x - b.x,
          dz = origin - d - b.z,
          gap = Math.hypot(dx, dz)
        if (gap < 0.6) break
        const wish = { x: dx / gap, z: dz / gap, run: gap > 4, jump: false }
        stride(b, wish, 1 / 60, floors)
      }
      const off = Math.hypot(x - b.x, origin - d - b.z)
      assert.ok(off < 0.7, `stopped ${off.toFixed(1)} m short of ${x},${d}`)
    }
    return b
  }
}
