import * as T from 'three'
import { beds, courts, courtHeight, hoop, scope, zenithZone } from './zenith'
import type { Kit, Point } from './zenith-kit'

export const brass = 0xc18c46,
  plum = 0x413342,
  honey = 0xffd487

export function observatory({ box, post, rod, ring, glow, pearl }: Kit) {
  const { x, s, height: y, radius: r } = hoop
  const floor = courtHeight(x, s)!
  ring(x, y, s, r, 0.23, brass)
  ring(x, y + 0.17, s, r - 0.42, 0.07, plum)
  for (const [a, b, c, d] of beds) {
    const u = (a + b) / 2,
      v = (c + d) / 2
    if (courtHeight(u, v) !== floor) continue
    const base: Point = [u, floor + 0.4, v]
    post(u, floor + 1, v, 0.64, 2, 0.64, plum)
    const bearing = Math.atan2(v - s, u - x)
    for (const delta of [-0.22, 0.22]) {
      const t = bearing + delta
      const end: Point = [x + r * Math.cos(t), y, s + r * Math.sin(t)]
      rod(base, end, 0.19, plum)
      rod([u, floor + 2, v], end, 0.102, brass)
      pearl(...end, 0.27, 0.27, 0.27, honey)
    }
  }
  // Two parallel bars on the rim echo the bridges on the canal.
  for (const sign of [-1, 1]) {
    for (const h of [-0.18, 0.18])
      glow(x + sign * 0.8, y + h, s + r, 1.15, 0.08, 0.58, honey)
    for (const off of [-1, 1])
      box(x + sign * 0.8 + off * 0.52, y, s + r, 0.08, 0.42, 0.56, brass)
  }
  // A small plan of the canal on the far handrail.
  const edge = courts.find((d) => d.name === 'eye')!.at[1]
  box(edge - 0.2, floor + 1.15, s, 0.35, 0.055, 2.3, brass)
  box(edge - 0.2, floor + 1.181, s, 0.19, 0.01, 2.12, 0x235663)
  for (const sign of [-1, 1])
    box(edge - 0.2, floor + 1.19, s + sign * 0.46, 0.3, 0.016, 0.06, honey)
  const { yaw, pitch } = zenithZone.scopes![0]
  const axis = new T.Vector3(
    -Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch),
  )
  const origin = new T.Vector3(scope.x, floor + scope.eye, scope.s)
  const at = (t: number): Point =>
    origin.clone().addScaledVector(axis, t).toArray()
  const [u, , v] = at(-0.93)
  post(u, floor + 0.34, v, 0.15, 0.68, 0.15, plum)
  for (const [h, w] of [
    [0.06, 0.34],
    [0.17, 0.24],
    [0.53, 0.18],
    [0.62, 0.25],
  ])
    post(u, floor + h, v, w, 0.11, w, brass)
  // The virtual eye sits just outside the front glass, even at full swing.
  for (const [a, b, w, color] of [
    [-1.04, -0.25, 0.157, brass],
    [-0.93, -0.75, 0.19, plum],
    [-0.7, -0.66, 0.17, honey],
    [-0.48, -0.42, 0.17, plum],
    [-0.35, -0.09, 0.216, plum],
    [-0.15, -0.035, 0.236, brass],
    [-0.035, -0.02, 0.205, 0x20435a],
  ])
    rod(at(a), at(b), w, color)
  for (const sign of [-1, 1]) {
    rod([u, floor + 0.55, v], [u + sign * 0.246, floor + 0.85, v], 0.044, brass)
    rod([u + sign * 0.246, floor + 0.85, v], [u, floor + 0.85, v], 0.071, plum)
  }
  pearl(...at(-0.04), 0.21, 0.042, 0.21, 0x61c4cf)
  for (const r of [0.63, 1.45, 1.52])
    ring(scope.x, floor + 0.009, scope.s, r, 0.021, brass)
  for (let i = 0; i < 36; i++) {
    const a = (Math.PI * i) / 18
    const tick = i % 3 ? box : glow
    tick(
      scope.x + 1.28 * Math.sin(a),
      floor + 0.009,
      scope.s + 1.28 * Math.cos(a),
      0.036,
      0.014,
      i % 3 ? 0.12 : 0.31,
      i % 3 ? brass : honey,
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a),
    )
  }
}
