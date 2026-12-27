import * as T from 'three'
import type { Kit } from './capital'
import { origin } from './aft'
import { masonry } from './materials'

export const iron = 0x303442,
  zinc = 0x77818b,
  cream = 0xe4dac0,
  red = 0xb34027,
  gold = 0xf5aa28,
  warm = 0xffcf76,
  arc = 0xa5f6ff,
  sides = [-1, 1]

// Local batches keep dock detail out of the other districts' draw lists.
export function workshop(scene: T.Scene, kit: Kit) {
  const { light, simple } = kit
  const metal = new T.MeshLambertMaterial()
  metal.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 dock;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      dock=(instanceMatrix*vec4(position,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      'varying vec3 dock;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      vec2 q=vec2(dock.x,${origin.toFixed(1)}-dock.z);
      float bay=exp(-.003*q.x*q.x)*(.5+.5*cos(q.y*.78));
      totalEmissiveRadiance+=night*diffuseColor.rgb*(vec3(.27,.154,.095)+bay*vec3(.2,.55,.87));
    `,
      )
  }
  const wall = masonry(false)
  const cube = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 16)
  const batches = new Map<
    T.BufferGeometry,
    Map<T.Material, { matrix: T.Matrix4; color: number }[]>
  >()
  function box(
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    l: number,
    color: number,
    mat: T.Material = metal,
    rz = 0,
    rx = 0,
    shape: T.BufferGeometry = cube,
    ry = 0,
  ) {
    const matrix = new T.Matrix4().makeRotationFromEuler(
      new T.Euler(rx, ry, rz, 'YXZ'),
    )
    matrix.scale(new T.Vector3(w, h, l)).setPosition(x, y, origin - d)
    if (!batches.has(shape)) batches.set(shape, new Map())
    const group = batches.get(shape)!
    if (!group.has(mat)) group.set(mat, [])
    group.get(mat)!.push({ matrix, color })
  }
  // Signs share one atlas, including the lettering on the hull.
  const atlas = document.createElement('canvas')
  atlas.width = 1024
  atlas.height = 2048
  const c = atlas.getContext('2d')!
  const vertices: number[] = [],
    uv: number[] = []
  function sign(
    label: string,
    x: number,
    y: number,
    d: number,
    w: number,
    angle = 0,
  ) {
    const id = vertices.length / 18
    const u = (id % 2) * 512,
      v = Math.floor(id / 2) * 96
    c.fillStyle = '#282838'
    c.fillRect(u, v, 512, 96)
    c.fillStyle = '#ff9c31'
    c.fillRect(u, v, 14, 96)
    c.fillStyle = '#fff1cf'
    c.font = 'bold 54px sans-serif'
    c.textAlign = 'center'
    c.fillText(label, u + 263, v + 68, 465)
    for (const i of [0, 1, 2, 2, 1, 3]) {
      const dx = ((i % 2) - 0.5) * w
      vertices.push(
        x + Math.cos(angle) * dx,
        y + ((i > 1 ? 0.5 : -0.5) * w * 96) / 512,
        origin - d - Math.sin(angle) * dx,
      )
      uv.push(
        (u + (i % 2 ? 511 : 1)) / atlas.width,
        1 - (v + (i > 1 ? 1 : 95)) / atlas.height,
      )
    }
  }
  function finish() {
    const map = new T.CanvasTexture(atlas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const labels = new T.BufferGeometry()
    labels.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    labels.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    scene.add(
      new T.Mesh(labels, new T.MeshBasicMaterial({ map, toneMapped: false })),
    )
    for (const [shape, group] of batches)
      for (const [material, items] of group) {
        const mesh = new T.InstancedMesh(shape, material, items.length)
        const tint = new T.Color()
        items.forEach(({ matrix, color }, i) => {
          mesh.setMatrixAt(i, matrix)
          mesh.setColorAt(i, tint.setHex(color))
        })
        mesh.castShadow = mesh.receiveShadow =
          material === wall || material === metal
        scene.add(mesh)
      }
  }
  return { box, sign, metal, wall, simple, light, cylinder, finish }
}
export type Tools = ReturnType<typeof workshop>
