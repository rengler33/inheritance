import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { scatter } from './detail'

// Local Y points into the ship. Each part shares its geometry across the courts.
export type Point = [number, number, number]
export function nursery(garden: T.Group, rand: () => number) {
  const lit = new T.MeshLambertMaterial()
  const petals = new T.MeshLambertMaterial({ vertexColors: true })
  petals.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      totalEmissiveRadiance += night * diffuseColor.rgb * vec3(.39,.29,.36);
    `,
    )
  }
  const lamp = new T.MeshBasicMaterial({ toneMapped: false })
  const batches: (() => void)[] = []
  function batch(
    geometry: T.BufferGeometry,
    grain: number,
    material: T.Material = lit,
    shadow = true,
    split = false,
  ) {
    const transforms: T.Matrix4[] = []
    const colors: number[] = []
    batches.push(() => {
      // Keep the small flowers behind the walker out of the draw list.
      const tiles = new Map<number, number[]>()
      transforms.forEach((m, i) => {
        const key = split
          ? Math.floor(m.elements[12] / 64) +
            10 * Math.floor(m.elements[14] / 64)
          : 0
        if (!tiles.has(key)) tiles.set(key, [])
        tiles.get(key)!.push(i)
      })
      for (const tile of tiles.values()) {
        const mesh = new T.InstancedMesh(geometry, material, tile.length)
        tile.forEach((i, j) => {
          mesh.setMatrixAt(j, transforms[i])
          mesh.setColorAt(j, new T.Color(colors[i]))
        })
        mesh.castShadow = shadow && material !== lamp
        mesh.receiveShadow = shadow
        garden.add(scatter(mesh, grain))
      }
    })
    return (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
      q?: T.Quaternion,
    ) => {
      const m = new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        q ?? new T.Quaternion(),
        new T.Vector3(w, h, d),
      )
      transforms.push(m)
      colors.push(color)
      return m
    }
  }
  const box = batch(new T.BoxGeometry(), 1.5)
  const glow = batch(new T.BoxGeometry(), 1.2, lamp, false)
  const pearl = batch(new T.IcosahedronGeometry(1), 1.2, lamp, false)
  const bush = batch(new T.IcosahedronGeometry(1), 2.5, lit, true, true)
  const hill = batch(new T.IcosahedronGeometry(1), 6, lit, false)
  const post = batch(new T.CylinderGeometry(1, 1, 1, 12), 4)
  const branch = batch(new T.CylinderGeometry(0.52, 1, 1, 6), 2)
  // Six shared vertices per flower. The tips catch the light from below.
  const bud = mergeVertices(
    new T.OctahedronGeometry(1).deleteAttribute('uv').deleteAttribute('normal'),
  )
  bud.computeVertexNormals()
  const tint = []
  for (let i = 0; i < bud.attributes.position.count; i++) {
    const y = bud.attributes.position.getY(i)
    tint.push(
      ...new T.Color(y < 0 ? 0xfff2d4 : y > 0 ? 0x94749e : 0xe4d3ef).toArray(),
    )
  }
  bud.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  const leaf = batch(bud, 0.78, petals, false, true)
  const up = new T.Vector3(0, 1, 0)
  function rod(a: Point, b: Point, r: number, c: number, part = post) {
    const v = new T.Vector3(...b).sub(new T.Vector3(...a))
    part(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      v.length(),
      r,
      c,
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
    )
  }
  function ring(
    x: number,
    y: number,
    s: number,
    r: number,
    width: number,
    color: number,
  ) {
    const geo = new T.TorusGeometry(r, width, 8, 96)
    geo.rotateX(Math.PI / 2)
    const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ color }))
    mesh.position.set(x, y, s)
    garden.add(mesh)
  }
  const pick = (palette: number[]) =>
    palette[Math.floor(rand() * palette.length)]
  return {
    box,
    glow,
    pearl,
    bush,
    hill,
    post,
    branch,
    leaf,
    rod,
    ring,
    rand,
    pick,
    finish: () => batches.forEach((draw) => draw()),
  }
}
export type Kit = ReturnType<typeof nursery>
