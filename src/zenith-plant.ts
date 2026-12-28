import * as T from 'three'
import { beds, courts, courtHeight, clearing, middle } from './zenith'
import { ship } from './ship'
import { brass, plum, honey } from './zenith-eye'
import type { Kit, Point } from './zenith-kit'

const tau = 2 * Math.PI
export function plant(k: Kit) {
  const { box, glow, rod, pearl, leaf, branch, bush, hill, rand, pick } = k
  const silver = [0x89ad89, 0xb3c89c, 0x649379, 0x608877, 0xd3dcc5]
  const flowers = [0x9b62cd, 0x673ab1, 0xd49ae7, 0x8752cc, 0x53328c]
  const ivory = [0xffead7, 0xfff9eb, 0xe6dcdf, 0xffd7d0]
  const green = [0x294d49, 0x486841, 0x487961, 0x718b51]
  const grove = courts.find((d) => d.name === 'grove')!
  const violet = courts.find((d) => d.name === 'violet')!
  function pear(x: number, y: number, s: number, size: number, vine: boolean) {
    const fork: Point = [x + rand() - 0.5, y + size * 0.46, s + rand() - 0.5]
    rod([x, y, s], fork, 0.34, 0x59434a, branch)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + rand() * 0.58
      const span = i === 0 ? 0.45 : size * (0.24 + rand() * 0.22)
      const u = x + span * Math.cos(a),
        v = s + span * Math.sin(a)
      const h = y + size * (i === 0 ? 1 : 0.67 + rand() * 0.24)
      const elbow: Point = [(u + fork[0]) / 2, h - 1.7, (v + fork[2]) / 2]
      rod(fork, elbow, 0.19, 0x6b5050, branch)
      rod(elbow, [u, h, v], 0.106, 0x785654, branch)
      for (let j = 0; j < 5; j++) {
        const t = (j * tau) / 5,
          r = 0.62 + rand() * 0.85
        const px = u + r * Math.cos(t),
          pz = v + r * Math.sin(t),
          py = h + rand() * 0.95
        bush(
          px,
          py,
          pz,
          1.25 + rand(),
          0.92 + rand() * 0.48,
          1.38 + rand(),
          pick(vine ? green : silver),
        )
        for (let n = 0; n < 5; n++) {
          const ox = px + rand() * 2.8 - 1.4,
            oz = pz + rand() * 2.8 - 1.4
          const length = vine ? 0.4 + rand() * 1.06 : 0.19 + rand() * 0.32
          leaf(
            ox,
            py - (vine ? length * 0.86 : rand() * 0.92),
            oz,
            vine ? 0.22 : 0.46,
            length,
            vine ? 0.23 : 0.4,
            pick(vine ? flowers : ivory),
          )
        }
        if (j === 0) {
          rod([px, py, pz], [px, py - 1.66, pz], 0.012, plum)
          pearl(px, py - 1.72, pz, 0.125, 0.21, 0.125, honey)
        }
      }
    }
  }

  for (const [a, b, c, d] of beds) {
    const x = (a + b) / 2,
      s = (c + d) / 2,
      y = courtHeight(x, s)!
    const iris = y === violet.from,
      moon = y === grove.from
    box(x, y + 0.25, s, b - a, 0.5, d - c, plum)
    box(x, y + 0.51, s, b - a, 0.08, d - c, brass)
    box(x, y + 0.564, s, b - a - 0.3, 0.04, d - c - 0.3, 0x443432)
    for (const sign of [-1, 1]) {
      glow(
        x + sign * ((b - a) / 2 - 0.013),
        y + 0.38,
        s,
        0.035,
        0.044,
        d - c - 0.4,
        honey,
      )
      glow(
        x,
        y + 0.38,
        s + sign * ((d - c) / 2 - 0.013),
        b - a - 0.4,
        0.044,
        0.035,
        honey,
      )
    }
    if (moon || iris) {
      for (let u = a + 3; u < b - 2; u += 10)
        for (let v = c + 4; v < d - 2; v += iris ? 16 : 9) {
          if (!iris || rand() < 0.56)
            pear(u, y + 0.55, v, 8.5 + rand() * 3, iris)
        }
    }
    for (let u = a + 1; u < b - 0.8; u += 1.45)
      for (let v = c + 1; v < d - 0.8; v += 1.45) {
        const px = Math.min(b - 1, u + rand() * 0.32 - 0.16),
          pz = Math.min(d - 1, v + rand() * 0.32 - 0.16)
        bush(px, y + 0.68, pz, 0.81, 0.33 + rand() * 0.41, 0.82, pick(green))
        const hue = pick(iris ? flowers : ivory)
        for (let j = 0; j < 4; j++) {
          const ox = px + rand() - 0.5,
            oz = pz + rand() - 0.5,
            h = y + 1.04 + rand() * (iris ? 0.69 : 0.37)
          const lean = new T.Quaternion().setFromEuler(
            new T.Euler(rand() - 0.5, rand() * tau, rand() - 0.5),
          )
          leaf(ox, y + 0.99, oz, 0.084, 0.57, 0.14, pick(green), lean)
          if (j < 2) {
            leaf(
              ox,
              (h + y + 0.8) / 2,
              oz,
              0.029,
              (h - y - 0.8) / 2,
              0.029,
              0x528252,
            )
            leaf(ox, h, oz, 0.156, 0.21, 0.14, hue, lean)
            leaf(
              ox,
              h - 0.035,
              oz,
              0.24,
              0.069,
              0.15,
              pick(iris ? flowers : ivory),
              lean,
            )
            if (iris) leaf(ox, h + 0.11, oz, 0.066, 0.095, 0.06, 0xffcc62)
          }
        }
      }
  }
  // Festoon cables between the pears, well above the crossing.
  for (const [a, b, c, d] of beds) {
    const y = courtHeight(a, c)!
    if (y !== grove.from || d - c > 10) continue
    const far = beds.find(([l, r, s]) => l === a && r === b && s > d)!
    let last: Point = [a + 3, y + 6.7, c + 4]
    for (let i = 1; i <= 18; i++) {
      const t = i / 18
      const p: Point = [
        a + 3,
        y + 6.7 - 2.4 * Math.sin(Math.PI * t),
        c + 4 + t * (far[2] - c),
      ]
      rod(last, p, 0.025, plum)
      pearl(...p, 0.115, 0.15, 0.115, honey)
      last = p
    }
  }
  const [lo, hi] = clearing.x
  const [start, end] = clearing.z
  for (let i = 0; i < 640; i++) {
    const x = lo + rand() * (hi - lo),
      s = start + rand() * (end - start) - middle
    const y = ship.radius - Math.sqrt((ship.radius + 6) ** 2 - x * x)
    const r = 3 + rand() * 8
    hill(x, y, s, r, r * 0.56, r * 1.4, pick(green))
    if (i % 3 === 0) {
      const h = 5 + rand() * 7
      hill(x, y + h * 0.55, s, r * 0.56, h * 0.65, r * 0.55, pick(silver))
    }
  }
}
