import * as T from 'three'
import { base, craneLegs, gantry, origin, vessel } from './aft'
import {
  arc,
  cream,
  gold,
  iron,
  red,
  sides,
  warm,
  zinc,
  type Tools,
} from './aft-kit'

export function repairDock(
  scene: T.Scene,
  { box, metal, light, cylinder, sign }: Tools,
  rand: () => number,
) {
  const [x, d, w, l] = vessel
  const start = d - l / 2,
    end = d + l / 2,
    axis = base + 13
  const r = w * 0.417
  // A pressure vessel inside a stripped outer shell. Omitted fairings expose
  // the frames, service conduits and collars instead of an empty interior.
  function axial(
    u: number,
    y: number,
    v: number,
    size: number,
    length: number,
    color: number,
    lit = false,
  ) {
    box(
      u,
      y,
      v,
      size,
      length,
      size,
      color,
      lit ? light : metal,
      0,
      Math.PI / 2,
      cylinder,
    )
  }
  axial(x, axis, d, r * 1.15, l * 0.8, iron)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    axial(
      x + Math.cos(a) * r * 0.57,
      axis + Math.sin(a) * r * 0.57,
      d,
      1.28,
      l * 0.79,
      i % 3 === 0 ? red : zinc,
    )
  }
  for (let i = 0; i < 11; i++) {
    const v = start + l * (0.13 + i * 0.071)
    axial(x, axis, v, r * 1.36, 1.17, iron)
    axial(x, axis, v + 0.61, r * 1.33, 0.14, i % 3 ? gold : arc, i % 3 === 0)
  }
  // Feed lines and couplings run through the open bays.
  for (const side of sides) {
    for (let k = 0; k < 4; k++) {
      const a = 0.56 + k * 0.26
      const u = x + side * 7.4 * Math.cos(a),
        y = axis + 7.4 * Math.sin(a)
      axial(u, y, d, 0.46, l * 0.66, k % 2 ? gold : cream)
      for (let j = 0; j < 8; j++)
        axial(u, y, d + (j - 3.5) * 8, 0.69, 0.37, iron)
    }
  }
  const points: number[] = [],
    colors: number[] = []
  const tint = new T.Color()
  const n = 22,
    m = 16
  const station = (i: number) => start + 9 + (i * (l - 9)) / n
  function radius(i: number) {
    const t = i / n
    return (
      r *
      (t < 0.15
        ? 0.79 + t * 1.4
        : t < 0.73
          ? 1
          : Math.sqrt(Math.max(0.006, 1 - ((t - 0.73) / 0.27) ** 2)))
    )
  }
  function corner(i: number, j: number) {
    const a = ((j + 0.5) * Math.PI * 2) / m
    return new T.Vector3(
      x + Math.cos(a) * radius(i),
      axis + Math.sin(a) * radius(i),
      origin - station(i),
    )
  }
  function panel(i: number, j: number, color: number) {
    const p = [
      corner(i, j),
      corner(i + 1, j),
      corner(i + 1, j + 1),
      corner(i, j + 1),
    ]
    const centre = p
      .reduce((a, v) => a.add(v), new T.Vector3())
      .multiplyScalar(0.25)
    tint.setHex(color).multiplyScalar(0.77 + rand() * 0.32)
    for (const k of [0, 1, 2, 2, 3, 0]) {
      const v = p[k].clone().lerp(centre, 0.018)
      points.push(v.x, v.y, v.z)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j < m; j++) {
      const a = ((j + 1) * Math.PI * 2) / m
      const exposed =
        (i >= 5 && i <= 9 && j <= 8) ||
        (i === 12 && j < 7) ||
        (i >= 14 && i <= 16 && j >= 3 && j < 9)
      if (i < n && !exposed) {
        const stripe = i === 3 || i === 13 || i === 19 || j === 7 || j === 15
        const window = i >= 17 && i <= 18 && j >= 1 && j <= 5
        panel(
          i,
          j,
          window ? 0x193750 : stripe ? red : j > 8 && j < 14 ? zinc : cream,
        )
      }
      if (i < n && !exposed && i >= 3 && i < 17 && j % 2 === 0) {
        const reach = radius(i) * Math.cos(Math.PI / m)
        const v = (station(i) + station(i + 1)) / 2
        box(
          x + Math.cos(a) * reach,
          axis + Math.sin(a) * reach,
          v,
          0.18,
          1.34,
          2.86,
          iron,
          metal,
          a,
        )
        for (let k = -2; k <= 2; k++)
          box(
            x + Math.cos(a) * (reach + 0.12),
            axis + Math.sin(a) * (reach + 0.12),
            v + k * 0.5,
            0.12,
            1.22,
            0.18,
            zinc,
            metal,
            a,
          )
      }
      if (i % 2 === 0 || exposed) {
        const reach = radius(i) * Math.cos(Math.PI / m)
        box(
          x + Math.cos(a) * reach,
          axis + Math.sin(a) * reach,
          station(i),
          0.35,
          2 * radius(i) * Math.sin(Math.PI / m) + 0.07,
          0.28,
          exposed ? gold : iron,
          metal,
          a,
        )
      }
    }
  }
  const shell = new T.BufferGeometry()
  shell.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shell.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  shell.computeVertexNormals()
  const skin = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  skin.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      float lightBay=.5+.5*cos(airRay.z*.38+cameraPosition.z*.38);
      totalEmissiveRadiance+=night*diffuseColor.rgb*(vec3(.21,.14,.12)+vec3(.07,.19,.3)*lightBay);
    `,
    )
  }
  const hull = new T.Mesh(shell, skin)
  hull.castShadow = hull.receiveShadow = true
  scene.add(hull)
  axial(x, axis, end - 0.2, 2.6, 0.4, iron)
  axial(x, axis, start + 9.3, 1.61 * r, 0.64, iron)
  // Reinforced lips on the three drive bells.
  const rim = new T.TorusGeometry(1, 0.055, 6, 24)
  // Three drive bells with concentric lips, cooling fins and a dark throat.
  for (const [u, y] of [
    [x - 3.95, axis - 2.18],
    [x + 3.95, axis - 2.18],
    [x, axis + 4],
  ]) {
    box(u, y, start + 0.91, 2.89, 2.89, 2.89, zinc, metal, 0, 0, rim)
    box(u, y, start + 0.33, 2.14, 2.14, 2.14, red, metal, 0, 0, rim)
    axial(u, y, start + 5.9, 5.4, 7.4, zinc)
    for (let i = 0; i < 5; i++)
      axial(u, y, start + 2.7 + i * 1.24, 6.05, 0.47, i === 3 ? gold : iron)
    for (const [offset, size, color] of [
      [1.87, 7.22, red],
      [1.5, 7.02, cream],
      [1.17, 6.54, iron],
      [0.83, 5.72, 0x161d29],
      [0.52, 3.6, arc],
      [0.21, 3.26, 0x101724],
    ])
      axial(u, y, start + offset, size, 0.37, color, color === arc)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      box(
        u + Math.cos(a) * 2.54,
        y + Math.sin(a) * 2.54,
        start + 0.72,
        0.41,
        0.22,
        0.56,
        j % 3 ? zinc : gold,
        metal,
        a,
      )
      box(
        u + Math.cos(a) * 3.04,
        y + Math.sin(a) * 3.04,
        start + 5,
        0.33,
        0.29,
        5.9,
        iron,
        metal,
        a,
      )
    }
  }
  box(x, base + 0.48, d, w, 0.96, l, iron)
  for (const s of sides) {
    const u = x + s * (w / 2 - 0.32)
    box(u, base + 1, d, 0.55, 0.32, l, gold)
    for (let j = 0; j < 14; j++) {
      const v = start + 4 + (j * (l - 8)) / 13
      box(x + s * 7, base + 4, v, 1.4, 10, 1.6, red, metal, s * 0.52)
      if (s > 0) box(x, base + 1.2, v, w - 0.5, 0.65, 1.7, zinc)
      box(x + s * 9.45, base + 2.23, v, 2.6, 1.41, 1.74, iron)
      box(x + s * 9.45, base + 2.96, v, 2.66, 0.12, 1.76, gold)
      box(u, base + 1.5, v, 0.55, 0.66, 2.16, iron)
      box(u, base + 1.86, v, 0.49, 0.12, 1.27, warm, light)
    }
    for (const i of [5, 7, 9, 14, 16]) {
      const v = station(i)
      box(u, axis - 0.6, v, 0.23, 22, 0.25, gold)
      box(u, axis + 10.4, v, 0.52, 0.49, 1.13, arc, light)
      for (const h of [axis - 6, axis + 1, axis + 8]) {
        box(x + s * 10.58, h, v, 2.74, 0.38, 4.4, zinc)
        box(u, h + 1, v, 0.09, 0.1, 4.4, gold)
        box(x + s * 10.58, h - 0.21, v, 1.5, 0.08, 2.7, arc, light)
      }
    }
    for (const [i, j] of [
      [5, 9],
      [14, 16],
    ]) {
      const run = station(j) - station(i)
      for (const h of [axis - 6, axis + 1, axis + 8]) {
        box(
          x + s * 10.6,
          h - 0.02,
          (station(i) + station(j)) / 2,
          2.65,
          0.29,
          run,
          iron,
        )
        box(u, h + 1.04, (station(i) + station(j)) / 2, 0.11, 0.13, run, gold)
        for (let k = i; k < j; k++)
          box(u, h + 0.51, station(k), 0.12, 1.16, 0.13, iron)
      }
      for (let k = 0; k < 3; k++)
        box(
          u,
          axis - 5 + k * 6,
          (station(i) + station(j)) / 2,
          0.14,
          0.16,
          run,
          gold,
        )
      for (let k = i; k < j; k++) {
        const z = (station(k) + station(k + 1)) / 2
        box(
          u,
          axis,
          z,
          0.15,
          0.15,
          Math.hypot(10, station(k + 1) - station(k)),
          red,
          metal,
          0,
          (k % 2 ? 1 : -1) * Math.atan2(10, station(k + 1) - station(k)),
        )
      }
    }
    sign(
      'K E S T R E L   /   07',
      x + s * (r + 0.07),
      axis,
      station(11),
      8,
      (s * Math.PI) / 2,
    )
  }
  // The travelling hoist is high enough for both service walks.
  const height = gantry + 15
  const [[left, at], [right]] = craneLegs
  for (const [u, v, width, len] of craneLegs) {
    box(u, base + 1, v, width, 2, len, iron)
    for (const s of sides) {
      box(
        u,
        (height + base) / 2,
        v + s * (len / 2 - 0.76),
        width,
        height - base,
        1.52,
        gold,
      )
      box(
        u,
        (height + base) / 2,
        v + s * (len / 2 - 0.76),
        width + 0.03,
        height - base,
        0.46,
        iron,
      )
    }
    for (let i = 0; i < 6; i++) {
      const step = (height - base) / 6
      box(
        u,
        base + step * (i + 0.5),
        v,
        width * 0.78,
        0.65,
        Math.hypot(step, len - 2),
        gold,
        metal,
        0,
        (i % 2 ? 1 : -1) * Math.atan2(step, len - 2),
      )
    }
  }
  for (const s of sides) {
    for (let j = -10; j <= 10; j++) {
      box(j * 4.4, height, at + s * 4.22, 0.24, 3.8, 0.15, iron)
      box(
        j * 4.4,
        height,
        at + s * 4.24,
        0.21,
        4.7,
        0.17,
        red,
        metal,
        (j % 2 ? 1 : -1) * 0.72,
      )
    }
    box(
      (left + right) / 2,
      height,
      at + s * 3,
      right - left + 6,
      3.8,
      2.4,
      gold,
    )
    box(
      (left + right) / 2,
      height - 1.91,
      at + s * 3,
      right - left + 6,
      0.26,
      2.7,
      iron,
    )
    for (let i = -5; i <= 5; i++)
      box(i * 8, height - 2.09, at + s * 3, 3.5, 0.15, 0.73, warm, light)
    box(x + s * 2.2, height - 10, at, 0.1, 18, 0.1, iron)
  }
  box(x, height + 1, at, 10, 4.7, 10, red)
  box(x, height - 19, at, 6, 1.9, 2.3, gold)
  sign('AFT   /   10', x, height + 1, at - 5.03, 9)
}
