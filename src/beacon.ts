import * as T from 'three'
import type { Deck } from './courts'

// Lights the outline of some courts after dark for anyone looking from the
// far side of the ship, where their own lamps are too small to be seen. It is
// drawn wide enough to make out from there and fades away on approach.
export function beacon(garden: T.Group, courts: Deck[], color: number) {
  const wide = 5
  const shape: number[] = []
  const covered = (x: number, s: number) =>
    courts.some(({ at: [a, b, c, d] }) => x > a && x < b && s > c && s < d)
  const quad = (x: number, s: number, y: number, step: number) => {
    const [l, r, n, f] = [x - step, x + step, s - step, s + step]
    shape.push(l, y, n, l, y, f, r, y, n, r, y, n, l, y, f, r, y, f)
  }
  // Squares just outside the edge follow it round every corner.
  const step = 1
  const edges = courts.map((d) => d.at)
  const from = [0, 2].map((k) => Math.min(...edges.map((e) => e[k])) - wide)
  const to = [1, 3].map((k) => Math.max(...edges.map((e) => e[k])) + wide)
  const sides = [-wide, 0, wide]
  for (let x = from[0] + step; x < to[0]; x += step * 2)
    for (let s = from[1] + step; s < to[1]; s += step * 2) {
      if (covered(x, s)) continue
      const beside = courts.find(({ at: [a, b, c, d] }) =>
        sides.some((dx) =>
          sides.some(
            (ds) => x + dx > a && x + dx < b && s + ds > c && s + ds < d,
          ),
        ),
      )
      if (beside) quad(x, s, Math.max(beside.from, beside.to ?? 0) + 1, step)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(shape, 3))
  const material = new T.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
  })
  // `night` and `airRay` come from the haze that every material is given.
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      diffuseColor.a *= night * smoothstep(900., 1600., length(airRay));
    `,
    )
  }
  garden.add(new T.Mesh(geo, material))
}
