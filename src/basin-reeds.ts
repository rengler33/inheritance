import * as T from 'three'
import { groundHeight, origin, water } from './basin'

// Angles along the curved shore, leaving long stretches of open beach.
// Each patch spreads sideways along the contour more than it grows offshore.
const patches = [
  0.18, 0.55, 0.93, 1.13, 1.67, 2.04, 2.16, 2.29, 2.46, 2.72, 2.95,
]

export function reedBeds(scene: T.Scene, rand: () => number) {
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  const tint = new T.Color()
  for (const angle of patches) {
    const span = 5 + rand() * 5
    const tufts = angle > 2.1 && angle < 2.8 ? 13 : 8
    for (let i = 0; i < 8; i++) {
      const along = (i + rand()) / 8 - 0.5
      const distance = water.half + 0.55 + rand() * 1.43
      const height = (1.15 + rand() * 0.68) * (1 - 0.62 * Math.abs(along))
      const lean = rand() * 0.32 - 0.05
      for (let j = 0; j < tufts; j++) {
        const a = angle + (along * span + rand() * 1.5 - 0.75) / water.half
        const r = distance + rand() * 0.87 - 0.435
        const x = r * Math.cos(a),
          d = water.straight + r * Math.sin(a)
        const y = groundHeight(x, d)
        if (y > water.level + 0.24 || y < water.level - 0.94) continue
        const h = height * (0.78 + rand() * 0.4)

        // Two joined sections let the tip bend further than the base.
        for (let k = 0; k < 7; k++) {
          const seed = k === 0 && j % 3 === 0
          const turn = k * 2.4 + rand()
          const u = Math.sin(turn),
            v = Math.cos(turn)
          const reach = seed ? 0.06 : 0.13 + rand() * 0.51
          const length = h * (seed ? 1.18 : 0.6 + rand() * 0.46)
          const width = seed ? 0.016 : 0.024 + rand() * 0.024
          tint.setHex(
            seed ? 0xb49a42 : [0x719042, 0x698331, 0x9faf4e, 0xc0b458][k % 4],
          )
          const first = positions.length / 3
          function vertex(t: number, side: number, shade: number) {
            const bend = reach * t * t
            positions.push(
              x + lean * t + u * bend + v * side,
              y - 0.09 + length * t,
              origin - d + v * bend - u * side,
            )
            colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
          }
          vertex(0, -width, 0.22)
          vertex(0, width, 0.22)
          vertex(0.58, -width * 0.72, 0.82)
          vertex(0.58, width * 0.72, 0.82)
          vertex(1, 0, 1.28)
          indices.push(
            first,
            first + 1,
            first + 2,
            first + 2,
            first + 1,
            first + 3,
            first + 2,
            first + 3,
            first + 4,
          )
          if (seed) {
            tint.setHex(j === 0 ? 0xe1b455 : 0x935128)
            vertex(0.86, -0.032, 0.84)
            vertex(0.86, 0.032, 0.84)
            vertex(0.99, -0.023, 1.34)
            vertex(0.99, 0.023, 1.34)
            indices.push(
              first + 5,
              first + 6,
              first + 7,
              first + 7,
              first + 6,
              first + 8,
            )
          }
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  const reeds = new T.Mesh(geo, material)
  reeds.receiveShadow = true
  scene.add(reeds)
}
