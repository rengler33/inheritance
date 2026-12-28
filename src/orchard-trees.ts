import { middle } from './courts'
import { ship } from './ship'
import {
  orchardCourts,
  orchardBeds,
  orchardHeight,
  orchardClearing,
  pressAt,
} from './orchard'
import type { Kit, Point } from './zenith-kit'

export function orchards(k: Kit) {
  const { rod, box, bush, branch, hill, leaf, pick, rand, glow } = k
  const trunk = 0x563926,
    board = 0xad6332
  for (const [a, b, c, d] of orchardBeds) {
    const x = (a + b) / 2,
      s = (c + d) / 2,
      y = orchardHeight(x, s)!
    const crab = x > pressAt[1],
      front = s < pressAt[2] ? d - 0.92 : c + 0.92
    const fruit = () =>
      pick(
        crab ? [0xffca32, 0xffa91c, 0xe89323] : [0xb82514, 0xe54418, 0xe57720],
      )
    const greens = crab
      ? [0x718d38, 0x9ea746, 0x4a6e32]
      : [0x385f37, 0x678245, 0x537335]
    box(x, y + 0.25, s, b - a, 0.5, d - c, trunk)
    box(x, y + 0.51, s, b - a, 0.08, d - c, board)
    for (let u = a + 1; u < b - 0.8; u += 1.35) {
      for (let v = c + 1; v < d - 0.8; v += 1.35)
        bush(u, y + 0.55, v, 0.76, 0.2 + rand() * 0.34, 0.72, pick(greens))
    }
    for (let u = a + 3; u < b - 2; u += 6) {
      const v = s + rand() - 0.5
      const pivot: Point = [u + rand() - 0.5, y + 3.05, v]
      rod([u, y + 0.5, v], [u, y + 2, v], 0.34, 0xeedcb1, branch)
      rod([u, y + 1.94, v], pivot, 0.22, trunk, branch)
      for (let i = 0; i < 7; i++) {
        const angle = i * 0.96 + rand() * 0.3,
          r = i === 0 ? 0.35 : 1.85 + rand() * 1.15
        const px = u + Math.cos(angle) * r,
          pz = v + Math.sin(angle) * r
        const h = y + (i === 0 ? 7.4 : 5.1) + rand() * 1.1
        const elbow: Point = [(u + px) / 2, h - 1.36, (v + pz) / 2]
        rod(pivot, elbow, 0.19, trunk, branch)
        rod(elbow, [px, h, pz], 0.125, trunk, branch)
        for (let j = 0; j < 4; j++) {
          const t = j * 1.57 + angle,
            bx = px + Math.cos(t),
            bz = pz + Math.sin(t),
            by = h + rand() * 0.9
          bush(bx, by, bz, 1.4 + rand() * 0.6, 1.24, 1.55, pick(greens))
          for (let f = 0; f < 4; f++) {
            const ox = bx + rand() * 1.59 - 0.795,
              oz = bz + rand() * 1.59 - 0.795,
              oy = by - 0.91 - rand() * 0.27
            bush(ox, oy, oz, 0.152, 0.162, 0.152, fruit())
            leaf(ox, oy + 0.29, oz, 0.022, 0.22, 0.023, trunk)
            leaf(ox + 0.08, oy + 0.16, oz, 0.136, 0.05, 0.09, 0x90a744)
          }
        }
      }
    }
    for (const u of [a + 0.6, b - 0.6]) {
      box(u, y + 1.22, front, 0.16, 1.9, 0.16, trunk)
      glow(u, y + 1.96, front, 0.29, 0.44, 0.29, 0xffc465)
      box(u, y + 2.23, front, 0.39, 0.1, 0.39, trunk)
    }
    if (crab) {
      // Slack diamond nets sag between orchard stakes.
      const point = (i: number, j: number): Point => [
        a + 0.6 + ((b - a - 1.2) * i) / 30,
        y + 1.56 + 0.38 * j - 0.61 * Math.sin((Math.PI * i) / 30),
        front + 0.45 * j,
      ]
      for (const i of [0, 30]) rod(point(i, -1), point(i, 1), 0.04, trunk)
      for (let i = 0; i < 30; i++)
        for (const sign of [-1, 1]) {
          rod(point(i, sign), point(i + 1, -sign), 0.018, 0xb99663)
          rod(point(i, sign), point(i + 1, sign), 0.024, 0x79572e)
          if (sign === 1 && i % 3 === 0)
            bush(...point(i, 0), 0.17, 0.17, 0.17, fruit())
        }
    } else {
      for (let i = -2; i <= 2; i++) {
        const u = x + i * 2.1
        for (let j = 0; j < 1 + (i % 2 === 0 ? 1 : 0); j++) {
          const h = y + 0.76 + j * 0.55
          box(u, h, front, 1.85, 0.38, 1.2, trunk)
          for (const sign of [-1, 1])
            for (const dy of [-0.13, 0.07])
              box(u, h + dy, front + sign * 0.63, 1.9, 0.155, 0.08, board)
          for (let m = 0; m < 25; m++)
            bush(
              u + rand() * 1.54 - 0.77,
              h + 0.26 + rand() * 0.12,
              front + rand() * 0.88 - 0.44,
              0.14,
              0.14,
              0.14,
              fruit(),
            )
        }
      }
    }
  }
  const {
    x: [l, r],
    z: [start, end],
  } = orchardClearing
  for (let i = 0; i < 1050; i++) {
    const x = l + rand() * (r - l),
      z = start + rand() * (end - start)
    const base = ship.radius - Math.sqrt((ship.radius + 6) ** 2 - x * x)
    const radius =
      (5 + rand() * 8) *
      Math.min(1, Math.min(x - l, r - x, z - start, end - z) / 19)
    hill(
      x,
      base,
      z - middle,
      radius,
      radius * (0.42 + rand() * 0.66),
      radius * 1.25,
      pick([0x466137, 0x768949, 0x91a043, 0x35563b]),
    )
  }
  // The picking rows run on beside the ramps below the public decks.
  for (const {
    name,
    at: [a, b, c, d],
  } of orchardCourts) {
    if (name !== 'chute' && name !== 'incline') continue
    for (const x of [a - 7, b + 7]) {
      for (let s = c + 10; s < d - 5; s += 7) {
        const h = 6 + rand() * 4
        rod([x, -7, s], [x, h, s], 0.65, trunk, branch)
        for (let j = 0; j < 7; j++)
          hill(
            x + Math.sin(j) * 2,
            h + rand() * 3,
            s + Math.cos(j) * 2,
            3,
            3,
            3,
            pick([0x52743b, 0x7c963d, 0x426038]),
          )
      }
    }
  }
}
