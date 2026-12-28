import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { middle, rail } from './courts'
import { orchardCourts, orchardHeight, quarterTurn, pressAt } from './orchard'
import { ship } from './ship'
import { nursery, type Kit } from './zenith-kit'
import { canopy, ciderPress } from './orchard-press'
import { orchards } from './orchard-trees'

const wood = 0x7d422a,
  red = 0xa13824,
  trim = 0x452e26,
  milk = 0xe3d9bc,
  amber = 0xffbc57
function paving(k: Kit, brick: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#52372b'
  ctx.fillRect(0, 0, 512, 512)
  const w = brick ? 64 : 256,
    h = 32
  for (let j = 0; j < 512 / h; j++)
    for (let i = -1; i < 512 / w; i++) {
      const x = w * (i + (j % 2) / 2),
        y = h * j
      ctx.fillStyle =
        '#' +
        k
          .pick(
            brick
              ? [0xb36645, 0xba6846, 0xa95336, 0xbb7451]
              : [0xba8658, 0xc48e5d, 0xac7649, 0xc69262],
          )
          .toString(16)
      ctx.fillRect(x + 1, y + 1, w - 1, h - 2)
      ctx.fillStyle = '#ffdc9977'
      ctx.fillRect(x + 1, y + 1, w - 1, 1)
      for (let n = 0; n < 100; n++) {
        ctx.fillStyle = n % 2 ? '#572c1c1a' : '#ffe1ae1a'
        ctx.fillRect(
          x + w * k.rand(),
          y + h * k.rand(),
          k.rand() * (brick ? 4 : 52),
          1,
        )
      }
    }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  const mat = new T.MeshLambertMaterial({ map })
  const [a, b, c, d] = pressAt
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.pressCentre = {
      value: new T.Vector2((a + b) / 2, (c + d) / 2),
    }
    shader.fragmentShader =
      'uniform vec2 pressCentre;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    vec2 delta=vMapUv*8.-pressCentre;
    float pool=exp(-dot(delta,delta)*.014);
    totalEmissiveRadiance+=diffuseColor.rgb*(vec3(.66,.34,.13)*pool+night*vec3(.08,.046,.022));
  `,
      )
  }
  return mat
}
function courts(root: T.Group, k: Kit) {
  const { box, glow, post, rod } = k
  const groups: T.BufferGeometry[][] = [[], []]
  for (const {
    name,
    at: [a, b, c, d],
    from,
    to = from,
  } of orchardCourts) {
    const w = b - a,
      l = d - c,
      slope = (to - from) / l
    const geo = new T.BoxGeometry(w, 1, l)
    const p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = (a + b) / 2 + p.getX(i),
        s = (c + d) / 2 + p.getZ(i)
      p.setXYZ(i, x, orchardHeight(x, s)! + p.getY(i) - 0.5, s)
      geo.attributes.uv.setXY(i, x / 8, s / 8)
    }
    geo.computeVertexNormals()
    groups[Number(['russet', 'press', 'crabapple'].includes(name))].push(geo)
    const y = (s: number) => from + (s - c) * slope
    // A neighbouring deck covers either all or none of each edge interval.
    for (const horizontal of [true, false])
      for (const sign of [-1, 1]) {
        if (name === 'gate' && horizontal && sign < 0) continue
        const [lo, hi] = horizontal ? [a, b] : [c, d]
        const edge = horizontal ? (sign < 0 ? c : d) : sign < 0 ? a : b
        const cuts = [
          ...new Set([
            lo,
            hi,
            ...orchardCourts
              .flatMap(({ at }) => (horizontal ? at.slice(0, 2) : at.slice(2)))
              .filter((t) => lo < t && t < hi),
          ]),
        ].sort((x, y) => x - y)
        for (let j = 1; j < cuts.length; j++) {
          const u = cuts[j - 1],
            v = cuts[j],
            t = (u + v) / 2,
            out = edge + sign * rail
          const other = horizontal
            ? orchardHeight(t, out)
            : orchardHeight(out, t)
          if (
            other !== null &&
            Math.abs(other - y(horizontal ? edge : t)) < rail
          )
            continue
          const side = edge - sign * 0.18
          for (const [h, width, height, col] of [
            [-0.65, 0.4, 0.58, trim],
            [0.08, 0.34, 0.16, wood],
            [0.48, 0.045, 0.048, trim],
            [0.79, 0.045, 0.048, trim],
            [1.13, 0.14, 0.12, red],
          ]) {
            const m = box(
              horizontal ? t : side,
              y(horizontal ? side : t) + h,
              horizontal ? side : t,
              horizontal ? v - u : width,
              height,
              horizontal ? width : v - u,
              col,
            )
            m.elements[9] = slope * (horizontal ? width : v - u)
          }
          const n = Math.ceil((v - u) / 3.6)
          for (let i = 0; i <= n; i++) {
            const q = u + ((v - u) * i) / n,
              x = horizontal ? q : side,
              s = horizontal ? side : q
            box(x, y(s) + 0.56, s, 0.115, 1.14, 0.115, trim)
            if (name !== 'balance' && i % 2 === 0 && i < n)
              glow(x, y(s) + 0.59, s, 0.14, 0.38, 0.14, amber)
          }
        }
      }
    const nx = Math.ceil(w / 23),
      nz = Math.ceil(l / 23)
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = a + (w * (i + 0.5)) / nx,
          s = c + (l * (j + 0.5)) / nz,
          h = y(s)
        post(x, h / 2 - 4.5, s, 0.83, h + 7, 0.83, milk)
        post(x, h - 2.4, s, 1, 0.48, 1, red)
        for (const side of [-1, 1])
          rod(
            [x, h - 6, s],
            [x + side * Math.min(w * 0.4, 5), h - 1, s],
            0.28,
            trim,
          )
      }
    if (name === 'gate') {
      const x = (a + b) / 2,
        s = c + 0.62
      for (const u of [a + 0.22, b - 0.22]) {
        box(u, from + 3.2, s, 0.38, 6.4, 0.46, red)
        for (const h of [1.3, 5.6, 6.22])
          box(u, from + h, s, 0.42, 0.14, 0.52, trim)
        glow(u, from + 3.5, s, 0.4, 3, 0.12, amber)
      }
      box(x, from + 6, s, w, 0.38, 0.6, red)
      post(x, from + 4.14, s, 0.61, 0.08, 0.61, trim)
      post(x, from + 4.21, s, 0.91, 0.17, 0.91, wood)
      post(x, from + 4.35, s, 1.1, 0.14, 1.1, 0xd49745)
      for (const side of [-1, 1])
        for (const dz of [-1, 1])
          rod(
            [x + side * 0.8, from + 4.4, s + dz * 0.56],
            [x, from + 5.9, s],
            0.035,
            trim,
          )
    }
    if (name === 'balance') {
      // Painted silhouettes of the canal towers and the garden hoop.
      for (const side of [-1, 1]) {
        const x = side < 0 ? a + 0.19 : b - 0.19,
          s = (c + d) / 2
        box(x, from + 0.79, s, 0.09, 0.63, 3.2, 0x265055)
        const face = x - side * 0.059
        for (let i = -12; i <= 12; i++) {
          const h = side < 0 ? 0.09 + 0.33 * Math.sin(i * 3.7) ** 4 : 0.04
          box(face, from + 0.56 + h / 2, s + i * 0.12, 0.03, h, 0.105, milk)
          if (side > 0)
            k.bush(
              face,
              from + 0.82 + 0.19 * Math.cos((i * Math.PI) / 12),
              s + 0.62 * Math.sin((i * Math.PI) / 12),
              0.02,
              0.024,
              0.092,
              0xd59a58,
            )
        }
      }
    }
    if (name === 'chute' || name === 'incline') {
      const chute = name === 'chute',
        x = chute ? a - 0.8 : b + 0.8
      for (const offset of [-0.47, 0.47]) {
        const rim = chute && offset > 0 ? 0.084 : 0.22
        const m = box(
          x + offset,
          y((c + d) / 2) + 1.35 + rim / 2,
          (c + d) / 2,
          0.09,
          rim,
          l,
          trim,
        )
        m.elements[9] = to - from
      }
      if (chute)
        box(
          x,
          y((c + d) / 2) + 1.35,
          (c + d) / 2,
          0.94,
          0.1,
          l,
          wood,
        ).elements[9] = to - from
      for (let s = c + 2; s < d; s += 4) {
        box(x + (chute ? 0.29 : -0.29), y(s) + 0.32, s, 1.6, 0.14, 0.14, trim)
        box(x, y(s) + 0.87, s, 0.13, 1.17, 0.13, red)
        if (chute) {
          for (let i = 0; i < 8; i++) {
            const z = s - k.rand() * 1.6
            k.bush(
              x + k.rand() * 0.55 - 0.275,
              y(z) + 1.51,
              z,
              0.11,
              0.11,
              0.11,
              k.pick([0xb43b16, 0xde7a22]),
            )
          }
        } else {
          for (let i = 0; i < 5; i++)
            post(
              x,
              y(s) + 1.49 + i * 0.1,
              s,
              0.34 + i * 0.026,
              0.091,
              0.34 + i * 0.026,
              i % 2 ? wood : 0xcc8a43,
            )
          post(x, y(s) + 1.94, s, 0.37, 0.01, 0.37, trim)
          for (const side of [-1, 1])
            rod(
              [x, y(s) + 1.94, s + side * 0.4],
              [x, y(s) + 2.27, s],
              0.03,
              wood,
            )
        }
      }
    }
  }
  groups.forEach((g, i) => {
    const mesh = new T.Mesh(mergeGeometries(g), paving(k, !!i))
    mesh.receiveShadow = mesh.castShadow = true
    root.add(mesh)
  })
}

export function orchardArc(scene: T.Scene, rand: () => number) {
  const root = new T.Group()
  root.rotation.z = quarterTurn
  root.position.set(
    ship.radius * Math.sin(quarterTurn),
    ship.radius * (1 - Math.cos(quarterTurn)),
    middle,
  )
  const k = nursery(root, rand)
  courts(root, k)
  canopy(k)
  orchards(k)
  k.finish()
  // Small pools of warm reflected light on fruit and timber after dark.
  root.traverse((m) => {
    if (
      m instanceof T.InstancedMesh &&
      m.material instanceof T.MeshLambertMaterial &&
      !m.material.vertexColors
    ) {
      m.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
       #include <color_fragment>
       totalEmissiveRadiance += night*diffuseColor.rgb*vec3(.17,.093,.038);
      `,
        )
      }
    }
  })
  scene.add(root)
  return ciderPress(root, rand)
}
