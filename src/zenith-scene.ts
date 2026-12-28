import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ship } from './ship'
import { beds, courts, courtHeight, half, middle, rail, scope } from './zenith'
import { nursery, type Kit, type Point } from './zenith-kit'
import { observatory, plum, honey, brass } from './zenith-eye'
import { plant } from './zenith-plant'
import { beacon } from './beacon'

function paving(rand: () => number, lamps: Point[]) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#86756c'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 8; j++) {
      const x = i * 128,
        y = j * 64
      ctx.fillStyle = ['#dacdb9', '#dfd0bd', '#d7c9b8', '#e0d4c1'][
        Math.floor(rand() * 4)
      ]
      ctx.fillRect(x + 1, y + 1, 127, 63)
      ctx.fillStyle = '#fff5da'
      ctx.fillRect(x + 1, y + 1, 126, 1)
    }
  for (let i = 0; i < 28000; i++) {
    ctx.fillStyle = i % 2 ? '#623c2415' : '#fffaf121'
    ctx.fillRect(rand() * 512, rand() * 512, rand() * 3, 1.6)
  }
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  // Bake pools of lamplight once, in local metres, for the habitat clock.
  const light = document.createElement('canvas')
  light.width = light.height = 512
  const brush = light.getContext('2d')!
  brush.scale(2, 2)
  brush.fillStyle = '#000'
  brush.fillRect(0, 0, 256, 256)
  brush.globalCompositeOperation = 'lighter'
  function pool(x: number, s: number, r: number, colour: string) {
    const gradient = brush.createRadialGradient(x, s, 0, x, s, r)
    gradient.addColorStop(0, colour)
    gradient.addColorStop(1, '#000')
    brush.fillStyle = gradient
    brush.fillRect(x - r, s - r, r * 2, r * 2)
  }
  pool(scope.x, scope.s, 3.4, '#c37e49')
  for (const [x, , s] of lamps) pool(x, s, 4.5, '#6a3816')
  for (const [a, b, c, d] of beds) {
    for (let x = a + 1; x < b; x += 4)
      for (const s of [c, d]) pool(x, s, 6, '#412416')
    for (let s = c + 1; s < d; s += 4)
      for (const x of [a, b]) pool(x, s, 6, '#412416')
  }
  const emissiveMap = new T.CanvasTexture(light)
  emissiveMap.flipY = false
  emissiveMap.channel = 1
  const stone = new T.MeshLambertMaterial({
    map,
    emissiveMap,
    emissive: 0xaaaaaa,
  })
  stone.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      totalEmissiveRadiance *= night * diffuseColor.rgb;
    `,
    )
  }
  return stone
}

function paths(garden: T.Group, k: Kit) {
  const { box, rod, post, glow, pearl } = k
  const lamps: Point[] = []
  const decks: T.BufferGeometry[] = []
  const gate = courts.find((d) => d.name === 'gate')!
  const [left, right, start] = gate.at
  const mid = (left + right) / 2
  for (const { at, from, to = from, along, name } of courts) {
    const [a, b, c, d] = at,
      w = b - a,
      l = d - c
    const geo = new T.BoxGeometry(w, 1.12, l)
    const p = geo.getAttribute('position'),
      uv = geo.getAttribute('uv')
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + (a + b) / 2,
        z = p.getZ(i) + (c + d) / 2
      p.setXYZ(i, x, courtHeight(x, z)! + p.getY(i) - 0.56, z)
      uv.setXY(i, x / 8, z / 8)
    }
    const uv1 = uv.clone()
    for (let i = 0; i < p.count; i++)
      uv1.setXY(i, p.getX(i) / 256, p.getZ(i) / 256)
    geo.setAttribute('uv1', uv1)
    geo.computeVertexNormals()
    decks.push(geo)
    // A sheared strip follows the ramp all the way to the level seam.
    function strip(
      x: number,
      s: number,
      dx: number,
      ds: number,
      y: number,
      h: number,
      col: number,
      part = box,
    ) {
      const m = part(x, courtHeight(x, s)! + y, s, dx, h, ds, col)
      m.elements[along === 's' ? 9 : 1] =
        (to - from) * (along === 's' ? ds / l : dx / w)
    }
    if (name === 'walk' || name === 'rise' || name === 'eye') {
      const lo = Math.max(mid, a),
        hi = Math.min(scope.x, b)
      for (const sign of [-1, 1])
        strip(
          (lo + hi) / 2,
          scope.s + sign * 0.16,
          hi - lo,
          0.055,
          0.009,
          0.012,
          brass,
        )
      strip((lo + hi) / 2, scope.s, hi - lo, 0.19, 0.006, 0.01, plum)
      // Paired bridge marks point back to the two crossings on the quay.
      for (let x = lo + 4; x < hi - 2; x += 8)
        for (const dx of [-0.16, 0.16]) {
          strip(x + dx, scope.s, 0.064, 0.68, 0.019, 0.008, brass)
          strip(x + dx, scope.s, 0.066, 0.16, 0.025, 0.007, honey, glow)
        }
    }
    if (name === 'gate' || name === 'walk') {
      const top = Math.min(scope.s, d)
      strip(mid, (c + top) / 2, 0.19, top - c, 0.006, 0.01, brass)
    }
    for (const alongX of [true, false])
      for (const sign of [-1, 1]) {
        const [lo, hi] = alongX ? [a, b] : [c, d]
        const fixed = alongX ? (sign < 0 ? c : d) : sign < 0 ? a : b
        const point = (t: number, h: number, offset = 0): Point => {
          const side = fixed + sign * offset
          const x = alongX ? t : side,
            s = alongX ? side : t
          return [
            x,
            courtHeight(alongX ? t : fixed, alongX ? fixed : t)! + h,
            s,
          ]
        }
        // Each interval between neighbouring corners is entirely open or guarded.
        const cuts = [
          ...new Set([
            lo,
            hi,
            ...courts
              .flatMap(({ at }) => (alongX ? at.slice(0, 2) : at.slice(2)))
              .filter((t) => t > lo && t < hi),
          ]),
        ].sort((a, b) => a - b)
        for (let j = 1; j < cuts.length; j++) {
          const u = cuts[j - 1],
            v = cuts[j],
            t = (u + v) / 2
          const [x, y, s] = point(t, 0, rail)
          if (
            (name === 'gate' && alongX && sign < 0) ||
            Math.abs((courtHeight(x, s) ?? -100) - y) < rail
          )
            continue
          const [cx, , cs] = point(t, 0, -0.17)
          for (const [h, height, color] of [
            [-0.69, 0.6, plum],
            [0.065, 0.14, brass],
          ])
            strip(
              cx,
              cs,
              alongX ? v - u : 0.34,
              alongX ? 0.34 : v - u,
              h,
              height,
              color,
            )
          for (const h of [0.4, 0.76, 1.12])
            rod(
              point(u, h, -0.17),
              point(v, h, -0.17),
              h === 1.12 ? 0.06 : 0.024,
              h === 1.12 ? brass : plum,
            )
          const count = Math.ceil((v - u) / 3.6)
          for (let i = 0; i <= count; i++) {
            const t = u + ((v - u) * i) / count
            box(...point(t, 0.58, -0.17), 0.105, 1.16, 0.105, plum)
            if (i % 2 === 0 && i < count) {
              glow(...point(t, 0.72, -0.17), 0.135, 0.54, 0.135, honey)
              lamps.push(point(t, 0))
              pearl(...point(t, 1.2, -0.17), 0.095, 0.095, 0.095, honey)
            }
          }
          if (to !== from)
            strip(
              cx,
              cs,
              alongX ? v - u : 0.07,
              alongX ? 0.07 : v - u,
              0.19,
              0.06,
              honey,
              glow,
            )
        }
      }
    const nx = Math.ceil(w / 24),
      nz = Math.ceil(l / 24)
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = a + (w * (i + 0.5)) / nx,
          s = c + (l * (j + 0.5)) / nz
        const y = courtHeight(x, s)!
        post(x, y / 2 - 4.4, s, 1, y + 7.2, 1, plum)
        post(x, y - 3, s, 1.28, 1.3, 1.28, brass)
        for (const sign of [-1, 1]) {
          const foot = x + sign * Math.min(5, w / 3)
          rod([x, y - 7, s], [foot, courtHeight(foot, s)! - 1, s], 0.36, plum)
        }
      }
  }
  const stone = new T.Mesh(mergeGeometries(decks), paving(k.rand, lamps))
  stone.receiveShadow = stone.castShadow = true
  garden.add(stone)
  // The amber portal stands within the guard strips on both sides.
  for (const z of [start + 0.32, start + 1.1]) {
    for (const side of [left + 0.19, right - 0.19]) {
      box(side, gate.from + 2.5, z, 0.31, 5, 0.26, plum)
      glow(side, gate.from + 2.9, z - 0.14, 0.17, 3.95, 0.05, 0xffaa41)
      for (const y of [1.4, 4.45])
        box(side, gate.from + y, z, 0.37, 0.18, 0.33, brass)
    }
    box(mid, gate.from + 5, z, right - left, 0.32, 0.36, brass)
    glow(mid, gate.from + 4.78, z, right - left - 0.5, 0.12, 0.24, 0xffb246)
  }
  box(mid, gate.from + 4.96, start + 0.71, right - left - 0.3, 0.42, 0.52, plum)
  for (let i = -5; i <= 5; i++) {
    const h = 1.12 - 0.12 * Math.abs(i)
    glow(
      mid + i * 0.46,
      gate.from + 4.76 - h / 2,
      start + 0.71,
      0.39,
      h,
      0.12,
      i % 2 ? 0xe38938 : 0xffbe64,
    )
    box(
      mid + i * 0.46,
      gate.from + 4.74 - h,
      start + 0.71,
      0.41,
      0.06,
      0.18,
      brass,
    )
  }
  for (let i = 0; i < 13; i++)
    box(
      left + 0.3 + (i * (right - left - 0.6)) / 12,
      gate.from + 5.21,
      start + 0.71,
      0.09,
      0.14,
      1.4,
      plum,
    )
}

export function zenithGardens(scene: T.Scene, rand: () => number) {
  const garden = new T.Group()
  garden.rotation.z = half
  garden.position.set(
    ship.radius * Math.sin(half),
    ship.radius * (1 - Math.cos(half)),
    middle,
  )
  const k = nursery(garden, rand)
  paths(garden, k)
  observatory(k)
  plant(k)
  k.finish()
  beacon(garden, courts, honey)
  scene.add(garden)
}
