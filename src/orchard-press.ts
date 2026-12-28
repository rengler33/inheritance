import * as T from 'three'
import { pressing } from './machine'
import { orchardHeight, pressAt, sailPosts } from './orchard'
import { nursery, type Kit } from './zenith-kit'

const iron = 0x362b29,
  copper = 0xcc7538,
  oak = 0x8d4226,
  cream = 0xffdd93
const tau = Math.PI * 2

export function canopy(k: Kit) {
  const { box, post, glow, rod, pearl } = k
  const xs = sailPosts.map(([a, b]) => (a + b) / 2),
    zs = sailPosts.map(([, , c, d]) => (c + d) / 2)
  const left = Math.min(...xs),
    right = Math.max(...xs),
    near = Math.min(...zs),
    far = Math.max(...zs)
  const y = orchardHeight(left, near)!
  for (const [a, b, c, d] of sailPosts) {
    const x = (a + b) / 2,
      s = (c + d) / 2
    box(x, y + 3.55, s, 0.55, 7.1, 0.55, oak)
    box(x, y + 0.7, s, 0.76, 1.4, 0.76, iron)
    for (const h of [1.4, 5.7, 6.4]) post(x, y + h, s, 0.45, 0.15, 0.45, copper)
    rod([x, y + 4.65, s], [x + (x === left ? 3 : -3), y + 6.45, s], 0.14, oak)
  }
  const w = (right - left) / 20
  for (let i = 0; i < 20; i++) {
    const x = left + w * (i + 0.5),
      color = i % 2 ? 0xb13d24 : 0xffd193
    for (const sign of [-1, 1]) {
      const length = (far - near) / 2 + 0.65
      const m = box(
        x,
        y + 7.5,
        (near + far) / 2 + (sign * length) / 2,
        w,
        0.12,
        length,
        color,
      )
      m.elements[9] = -sign * 2
      box(
        x,
        y + 6.34,
        sign < 0 ? near - 0.65 : far + 0.65,
        w,
        0.38,
        0.08,
        color,
      )
    }
  }
  for (const s of [near, far]) {
    box((left + right) / 2, y + 6.4, s, right - left, 0.32, 0.39, iron)
    for (let i = 0; i <= 20; i++) {
      const x = left + i * w,
        h = y + 6.28 - 1.1 * Math.abs(Math.sin((i * Math.PI) / 10))
      if (i)
        rod(
          [
            x - w,
            y + 6.28 - 1.1 * Math.abs(Math.sin(((i - 1) * Math.PI) / 10)),
            s,
          ],
          [x, h, s],
          0.024,
          iron,
        )
      pearl(x, h - 0.1, s, 0.11, 0.16, 0.11, cream)
    }
  }
  // Lower lights mark the two open ends of the sail.
  for (const x of [left, right])
    glow(x, y + 4, (near + far) / 2, 0.08, 0.1, far - near, cream)
}

export function ciderPress(root: T.Group, rand: () => number) {
  const [a, b, c, d] = pressAt
  const stand = new T.Group()
  stand.position.set((a + b) / 2, orchardHeight(a, c)!, c)
  root.add(stand)
  const frame = new T.Group()
  stand.add(frame)
  const k = nursery(frame, rand)
  const { box, post, glow, pearl } = k
  const z = (d - c) / 2 + 0.36
  box(0, 0.13, (d - c) / 2, b - a, 0.26, d - c, iron)
  for (let i = 0; i < 20; i++)
    box(
      ((i - 9.5) * (b - a)) / 20,
      0.28,
      (d - c) / 2,
      (b - a) / 20 - 0.014,
      0.08,
      d - c,
      oak,
    )
  for (const sign of [-1, 1]) {
    const x = sign * 1.78
    box(x, 2.36, z, 0.37, 4.1, 0.52, oak)
    box(x, 0.6, z, 0.64, 0.6, 0.76, iron)
    for (const h of [1.48, 3.48, 4.15]) {
      box(x, h, z, 0.42, 0.23, 0.58, iron)
      pearl(x, h, z - 0.32, 0.057, 0.057, 0.04, copper)
    }
    box(x, 3.55, z - 0.61, 0.12, 0.13, 0.9, iron)
    glow(x, 3.24, z - 0.96, 0.26, 0.46, 0.26, cream)
    for (const h of [2.98, 3.48]) post(x, h, z - 0.96, 0.23, 0.08, 0.23, copper)
    for (const dx of [-0.12, 0.12])
      box(x + dx, 3.24, z - 1.1, 0.025, 0.5, 0.025, iron)
  }
  box(0, 4.17, z, 4.45, 0.42, 0.62, oak)
  box(0, 4.18, z - 0.33, 3.05, 0.13, 0.03, copper)
  box(0, 4.15, z, 0.61, 0.55, 0.72, iron)
  box(0, 1.59, z, 3.75, 0.24, 2.35, iron)
  function vat(
    x: number,
    s: number,
    y: number,
    r: number,
    h: number,
    n: number,
  ) {
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n
      box(
        x + r * Math.sin(t),
        y + h / 2,
        s + r * Math.cos(t),
        ((tau * r) / n) * 0.95,
        h,
        0.086,
        k.pick([0xb96832, 0xdd9349, 0xc27b40]),
        new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), t),
      )
    }
    for (const f of [0.12, 0.87])
      post(x, y + h * f, s, r * 1.044 + 0.055, 0.09, r * 1.044 + 0.055, iron)
  }
  vat(0, z, 1.7, 1, 0.72, 32)
  post(0, 2.34, z, 0.96, 0.06, 0.96, 0x672817)
  for (let i = 0; i < 60; i++) {
    const t = i * 2.4,
      r = Math.sqrt(rand()) * 0.86
    k.bush(
      r * Math.sin(t),
      2.37,
      z + r * Math.cos(t),
      0.1,
      0.1,
      0.1,
      k.pick([0xad2b16, 0xef9a25, 0xf05329]),
    )
  }
  for (const sign of [-1, 1]) {
    k.rod([sign * 1.78, 2.96, z], [sign * 1.32, 4.14, z], 0.105, oak)
    k.rod([sign * 1.78, 0.6, z], [sign * 1.78, 1.5, z - 1], 0.13, oak)
  }
  const lip = z - 1.62
  vat(-0.97, lip, 0.32, 0.46, 0.56, 18)
  post(-0.97, 0.86, lip, 0.42, 0.03, 0.42, 0x7c3815)
  for (const dz of [-0.38, 0.38])
    box(-0.33, 0.82, lip + dz, 0.07, 1, 0.07, iron)
  box(-0.33, 1.28, lip, 0.06, 0.06, 0.9, copper)
  k.finish()
  // Approximate the permanent lantern spill only on the machine.
  function warm(mat: T.MeshLambertMaterial) {
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
    #include <emissivemap_fragment>
    totalEmissiveRadiance += diffuseColor.rgb * vec3(.84,.55,.28) * (.72+.32*dot(normal,normalize(vec3(-.4,.7,.45))));
    `,
      )
    }
  }
  frame.traverse((m) => {
    if (m instanceof T.Mesh && m.material instanceof T.MeshLambertMaterial)
      warm(m.material)
  })
  function part(
    parent: T.Group,
    geo: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    s: number,
    lit = false,
  ) {
    const mat = lit
      ? new T.MeshBasicMaterial({ color })
      : new T.MeshLambertMaterial({ color })
    if (mat instanceof T.MeshLambertMaterial) warm(mat)
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, y, s)
    parent.add(mesh)
    return mesh
  }
  const screw = new T.Group(),
    cup = new T.Group()
  stand.add(screw, cup)
  const cyl = (r: number, h: number) => new T.CylinderGeometry(r, r, h, 28)
  part(screw, cyl(0.92, 0.18), iron, 0, 0, 0)
  part(screw, cyl(0.91, 0.06), copper, 0, 0.08, 0)
  part(screw, cyl(0.126, 2.5), iron, 0, 1.3, 0)
  const thread = Array.from(
    { length: 241 },
    (_, i) =>
      new T.Vector3(
        0.138 * Math.sin((i * tau) / 18),
        0.12 + i * 0.01,
        0.138 * Math.cos((i * tau) / 18),
      ),
  )
  part(
    screw,
    new T.TubeGeometry(new T.CatmullRomCurve3(thread), 240, 0.031, 5, false),
    copper,
    0,
    0,
    0,
  )
  part(
    screw,
    new T.TorusGeometry(1.18, 0.054, 6, 44),
    copper,
    0,
    0.57,
    0,
  ).rotation.x = Math.PI / 2
  for (const angle of [0, Math.PI / 2])
    part(
      screw,
      new T.BoxGeometry(2.4, 0.08, 0.08),
      iron,
      0,
      0.57,
      0,
    ).rotation.y = angle
  part(screw, cyl(0.075, 0.26), 0xcb3821, 1.18, 0.69, 0)
  cup.position.set(-0.33, 1.28, lip)
  // Open sight glass between the copper bands. Pivot at the pour lip.
  for (const h of [0, -0.32])
    part(
      cup,
      new T.TorusGeometry(0.31, 0.028, 6, 24),
      copper,
      0.33,
      h,
      0,
    ).rotation.x = Math.PI / 2
  part(cup, cyl(0.31, 0.04), iron, 0.33, -0.34, 0)
  for (const x of [0.04, 0.62]) part(cup, cyl(0.024, 0.34), copper, x, -0.16, 0)
  const glass = part(cup, cyl(0.31, 0.32), cream, 0.33, -0.16, 0)
  Object.assign(glass.material, {
    transparent: true,
    opacity: 0.19,
    depthWrite: false,
  })
  const spout = new T.Group()
  stand.add(spout)
  part(spout, new T.BoxGeometry(0.24, 0.14, 0.78), copper, 0, 1.65, 0.32)
  part(spout, cyl(0.093, 0.18), iron, 0, 1.57, 0)
  const juice = 0xffaa19
  const level = part(cup, cyl(0.297, 0.31), juice, 0.33, -0.16, 0, true)
  const stream = part(stand, cyl(0.052, 1), juice, 0, 1, lip, true)
  const spill = part(stand, cyl(0.056, 0.56), juice, -0.51, 1.09, lip, true)
  spill.rotation.z = -0.69
  return (time: number) => {
    const { screw: down, pour, fill, tip } = pressing(time)
    screw.position.set(0, 3.04 - down * 0.61, z)
    screw.rotation.y = down * tau * 2
    level.visible = fill > 0.001
    level.scale.y = Math.max(0.001, fill)
    level.position.y = -0.32 + 0.155 * fill
    // Pull the slide back into the tray before the rim swings through it.
    spout.position.z = lip + Math.min(1, tip * 5) * 0.55
    cup.rotation.z = (Math.max(0, tip - 0.12) / 0.88) * 1.95
    stream.visible = pour > 0.001
    stream.scale.set(pour, 0.56 - 0.31 * fill, pour)
    stream.position.y = 1.49 - stream.scale.y / 2
    spill.visible = tip > 0.27 && fill > 0.01
    spill.scale.x = spill.scale.z = Math.min(1, fill * 3, tip * 2)
  }
}
