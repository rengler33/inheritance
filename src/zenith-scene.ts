import * as T from 'three'
import { ship } from './ship'
import { beds, courts, half, hoop, middle, scope } from './zenith'

// A plain blockout of Zenith Gardens, to test the walk and the view home. It
// is drawn upright and the whole group is then turned to its place.
export function zenithGardens(scene: T.Scene, _rand: () => number) {
  const garden = new T.Group()
  garden.rotation.z = half
  garden.position.set(
    ship.radius * Math.sin(half),
    ship.radius * (1 - Math.cos(half)),
    middle,
  )
  const stone = new T.MeshLambertMaterial({ color: 0xc9bfae })
  const leaf = new T.MeshLambertMaterial({ color: 0x56705a })
  const brass = new T.MeshLambertMaterial({ color: 0xb98a3e })
  const add = (geo: T.BufferGeometry, mat: T.Material) => {
    const mesh = new T.Mesh(geo, mat)
    garden.add(mesh)
    return mesh
  }
  for (const { at, from, to = from, along } of courts) {
    const [a, b, c, d] = at
    const geo = new T.BoxGeometry(b - a, 1, d - c)
    const p = geo.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const t =
        along === 's' ? p.getZ(i) / (d - c) + 0.5 : p.getX(i) / (b - a) + 0.5
      p.setY(i, p.getY(i) - 0.5 + from + (to - from) * t)
    }
    geo.computeVertexNormals()
    add(geo, stone).position.set((a + b) / 2, 0, (c + d) / 2)
  }
  for (const [a, b, c, d] of beds) {
    const [x, s] = [(a + b) / 2, (c + d) / 2]
    const { from } = courts.find(
      ({ at }) => x > at[0] && x < at[1] && s > at[2] && s < at[3],
    )!
    add(new T.BoxGeometry(b - a, 1, d - c), leaf).position.set(x, from + 0.5, s)
  }
  const ring = add(new T.TorusGeometry(hoop.radius, 0.25, 8, 96), brass)
  ring.rotation.x = Math.PI / 2
  ring.position.set(hoop.x, hoop.height, hoop.s)
  const floor = courts.find((d) => d.name === 'eye')!.from
  add(new T.CylinderGeometry(0.12, 0.3, 1.4, 12), brass).position.set(
    scope.x,
    floor + 0.7,
    scope.s,
  )
  scene.add(garden)
}
