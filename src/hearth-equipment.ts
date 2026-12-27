import * as T from 'three'
import type { Kit } from './capital'
import { bedsAcross, field, groundHeight, origin, tiers } from './hearth'
import { props } from './hearth-props'

const iron = 0x293c47,
  enamel = 0x24857d,
  amber = 0xf2a334,
  cream = 0xffedc6,
  timber = 0xbb7140,
  oak = 0xe7a665,
  rubber = 0x202931
const sides = [-1, 1]

// The crops and the work lights spill a little warm light onto the equipment.
export function equipment(
  scene: T.Scene,
  box: Kit['box'],
  light: T.Material,
  rand: () => number,
) {
  const mat = new T.MeshLambertMaterial()
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `totalEmissiveRadiance += night * diffuseColor.rgb * vec3(.29,.24,.17);`,
    )
  }
  const crown = new T.IcosahedronGeometry(1)
  const cylinders = new T.CylinderGeometry(0.5, 0.5, 1, 10)
  const coil = new T.TorusGeometry(0.38, 0.021, 4, 22, Math.PI * 1.91)
  const batches = new Map<
    T.BufferGeometry,
    { matrix: T.Matrix4; color: number }[]
  >()
  const pose = new T.Object3D()
  function add(shape: T.BufferGeometry, color: number) {
    pose.updateMatrix()
    if (!batches.has(shape)) batches.set(shape, [])
    batches.get(shape)!.push({ matrix: pose.matrix.clone(), color })
  }
  for (const { kind, tier, x, along, w, l } of props) {
    const { start, level } = tiers[tier]
    const d = start + along
    // The seat or the tap faces away from the nearest bed.
    const face = bedsAcross.some(([, b]) => x > b && x - b < 2) ? 1 : -1
    function part(
      u: number,
      y: number,
      v: number,
      width: number,
      h: number,
      length: number,
      color: number,
      lit = false,
      tilt = 0,
    ) {
      box(
        x + face * u,
        level + y,
        d + v,
        width,
        h,
        length,
        color,
        lit ? light : mat,
        tilt * face,
      )
    }
    function drum(
      u: number,
      y: number,
      v: number,
      size: number,
      height: number,
      color: number,
      axle = false,
      shape: T.BufferGeometry = cylinders,
    ) {
      pose.position.set(x + face * u, level + y, origin - d - v)
      pose.rotation.set(
        shape === coil ? Math.PI / 2 : 0,
        0,
        axle ? Math.PI / 2 : 0,
      )
      pose.scale.set(size, height, size)
      add(shape, color)
    }
    function crate(y: number, v: number, loaded: boolean) {
      part(0, y + 0.175, v, 0.97, 0.35, 0.68, 0x814826)
      for (const s of sides) {
        for (const h of [0.1, 0.31])
          part(0.494 * s, y + h, v, 0.032, 0.143, 0.72, h > 0.2 ? oak : timber)
        part(0, y + 0.34, v + s * 0.35, 0.98, 0.14, 0.03, oak)
      }
      part(0.512, y + 0.3, v, 0.01, 0.1, 0.26, cream)
      if (loaded) {
        const color = [0xdf4821, 0x8bb343, 0xf2b533][Math.floor(rand() * 3)]
        for (const u of [-0.32, 0, 0.32])
          for (const offset of [-0.15, 0.15]) {
            pose.position.set(x + u, level + y + 0.423, origin - d - v - offset)
            pose.rotation.set(0, rand() * 3, 0)
            pose.scale.set(0.17, 0.13 + rand() * 0.08, 0.16)
            add(crown, color)
          }
      }
    }
    if (kind === 'cart') {
      part(0, 0.48, 0.27, 1.07, 0.12, 1.77, enamel)
      for (const s of sides) {
        part(0.48 * s, 0.4, -0.74, 0.065, 0.09, 0.39, iron)
        part(0.48 * s, 0.73, -0.89, 0.065, 0.86, 0.07, amber, false)
        part(0.5 * s, 0.58, 0.28, 0.07, 0.13, 1.75, amber)
        for (const v of [-0.35, 0.84]) {
          drum(0.544 * s, 0.235, v, 0.47, 0.15, rubber, true)
          drum(0.609 * s, 0.235, v, 0.24, 0.022, amber, true)
        }
      }
      part(0, 1.07, -0.89, 0.7, 0.034, 0.044, cream, true)
      part(0, 1.14, -0.89, 1.06, 0.088, 0.094, rubber)
      part(0, 0.34, -1.01, 1.02, 0.09, 0.3, enamel)
      crate(0.55, -0.115, true)
      crate(0.55, 0.67, true)
    }
    if (kind === 'crates') {
      part(0, 0.065, 0, w, 0.13, l, iron)
      for (const s of sides) {
        const n = s < 0 ? 1 : 2 + Math.floor(rand() * 2)
        for (let i = 0; i < n; i++)
          crate(0.13 + i * 0.425, 0.382 * s, i === n - 1)
      }
    }
    if (kind === 'bench' || kind === 'shade') {
      for (const s of sides) {
        part(0, 0.22, s * (l / 2 - 0.2), w - 0.14, 0.44, 0.12, enamel)
        part(-w / 2 + 0.06, 0.68, s * (l / 2 - 0.2), 0.08, 0.75, 0.09, iron)
      }
      for (let i = 0; i < 4; i++)
        part(-w / 2 + 0.11 + i * 0.166, 0.465, 0, 0.15, 0.075, l, oak)
      for (const h of [0.72, 0.94])
        part(-w / 2 + 0.11, h, 0, 0.08, 0.18, l, timber)
      if (kind === 'shade') {
        for (const s of sides) {
          part(-0.33, 1.39, s * (l / 2 - 0.1), 0.11, 2.78, 0.12, enamel)
          part(
            0.49,
            2.67,
            s * (l / 2 - 0.1),
            2.35,
            0.11,
            0.1,
            iron,
            false,
            -0.1,
          )
        }
        for (let i = 0; i < 9; i++) {
          const v = (i - 4) * 0.4,
            color = i % 2 ? cream : tier % 2 ? enamel : 0xd85c30
          part(0.49, 2.76, v, 2.55, 0.07, 0.4, color, false, -0.1)
          part(1.74, 2.54, v, 0.055, 0.2, 0.4, color)
        }
        part(0.18, 2.6, 0, 0.1, 0.06, l - 0.4, cream, true)
      }
    }
    if (kind === 'tank') {
      drum(0, 0.63, 0, w, 1.26, enamel)
      for (const y of [0.09, 1.2]) drum(0, y, 0, w, 0.085, iron)
      drum(0, 1.29, 0, 0.99, 0.08, cream)
      drum(0.34, 1.46, 0, 0.09, 0.32, iron)
      drum(0.34, 1.64, 0, 0.27, 0.05, 0xde482b)
      drum(0.44, 1.48, 0, 0.09, 0.25, amber, true)
      part(0.567, 0.92, 0, 0.01, 0.28, 0.11, 0x9ae9ec, true)
      // A loose turn of hose and its tail to the bed, below foot height.
      drum(0.48, 0.023, -0.94, 1, 1, 0x267a77, false, coil)
      part(0.08, 0.022, -0.93, 0.044, 0.041, 1.92, 0x267a77)
      const reach = Math.min(
        ...bedsAcross.flat().map((edge) => Math.abs(edge - x)),
      )
      part(
        (0.08 - reach) / 2,
        0.022,
        -1.87,
        reach + 0.08,
        0.041,
        0.044,
        0x267a77,
      )
      part(-reach + 0.06, 0.023, -1.87, 0.12, 0.045, 0.074, amber)
    }
    if (kind === 'tools') {
      part(0, 0.17, 0, w, 0.34, l, enamel)
      for (const s of sides) part(-0.22, 0.87, s * 0.98, 0.09, 1.74, 0.1, iron)
      part(-0.21, 1.49, 0, 0.14, 0.23, l, amber)
      part(-0.13, 1.55, 0, 0.03, 0.04, l - 0.1, cream, true)
      for (let j = 0; j < 4; j++) {
        const v = (j - 1.5) * 0.47
        part(-0.055, 1.06, v, 0.065, 1.54, 0.066, oak)
        if (j % 2) {
          part(-0.04, 1.84, v, 0.12, 0.31, 0.29, iron)
        } else {
          part(-0.04, 1.82, v, 0.09, 0.075, 0.42, iron)
          for (const offset of [-0.18, -0.06, 0.06, 0.18])
            part(0.04, 1.82, v + offset, 0.18, 0.048, 0.035, iron)
        }
      }
    }
  }
  // Low, broken shelterbelts hide the change in grass texture past the fence.
  for (const side of sides) {
    for (let i = 0; i < 16; i++) {
      const across = i < 8
      const u = across
        ? (rand() - 0.5) * field.half * 2
        : side * (field.half + 13)
      const v = across
        ? side > 0
          ? field.end + 13
          : field.aft - 13
        : field.aft + rand() * (field.end - field.aft)
      for (let j = 0; j < 8; j++) {
        const x = u + (rand() - 0.5) * (across ? 33 : 12)
        const d = v + (rand() - 0.5) * (across ? 12 : 33)
        const r = 1.7 + rand() * 3.6
        pose.position.set(x, groundHeight(x) + r * 0.18, origin - d)
        pose.scale.set(r, r * (0.6 + rand() * 0.75), r)
        pose.rotation.set(0, rand() * 6, 0)
        add(crown, [0x496536, 0x6e893d, 0x879648, 0x486c4a][j % 4])
      }
    }
  }
  for (const [shape, items] of batches) {
    const mesh = new T.InstancedMesh(shape, mat, items.length)
    const color = new T.Color()
    items.forEach(({ matrix, color: tint }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color.setHex(tint))
    })
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
  }
  return mat
}
