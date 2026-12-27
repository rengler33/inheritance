import * as T from 'three'
import type { Kit } from './capital'
import {
  balcony,
  base,
  bedsAcross,
  bedsAlong,
  field,
  glasshouses,
  groundHeight,
  hall,
  hill,
  hillEnd,
  lift,
  origin,
  portal,
  rail,
  ramp,
  stalls,
  tierHeight,
  tiers,
  tunnel,
} from './hearth'
import { terrace } from './zones'
import { masonry } from './materials'
import { crops, meadow } from './hearth-growing'
import { equipment } from './hearth-equipment'
import { packingHall, workLight } from './hearth-hall'

const ivory = 0xece3cc,
  iron = 0x304550,
  jade = 0x20776e,
  copper = 0xba7640,
  yellow = 0xfab944,
  warm = 0xffe6a1
const sides = [-1, 1]

export function hearthFields(scene: T.Scene, kit: Kit, rand: () => number) {
  meadow(scene)
  const plants = crops(scene, rand)
  const { alloy, light, simple } = kit
  const stone = masonry(false),
    shade = workLight()
  const paving = new T.MeshLambertMaterial()
  paving.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 yard;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      yard=(instanceMatrix*vec4(position,1.)).xz;
    `,
      )
    shader.fragmentShader =
      'varying vec2 yard;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 tile=yard/vec2(1.6,2.);
      float edge=max(abs(fract(tile.x)-.5),abs(fract(tile.y)-.5));
      float seam=smoothstep(.49-fwidth(edge),.5,edge)*(1.-smoothstep(.01,.25,fwidth(edge)));
      float tint=fract(sin(dot(floor(tile),vec2(15.12,94.7)))*7342.);
      float noise=texture2D(weather,yard*.091).r;
      diffuseColor.rgb*=(.81+.13*tint+.21*noise)*(1.-.35*seam);
    `,
      )
  }
  const glass = new T.MeshPhongMaterial({
    transparent: true,
    opacity: 0.43,
    shininess: 72,
    depthWrite: false,
    emissive: 0x244839,
  })
  // Local batches let the renderer cull the farm from the quay.
  const groups = new Map<T.Material, { matrix: T.Matrix4; color: number }[]>()
  function box(
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    l: number,
    color: number,
    material: T.Material = alloy,
    rz = 0,
    rx = 0,
  ) {
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz))
    matrix.scale(new T.Vector3(w, h, l)).setPosition(x, y, origin - d)
    if (!groups.has(material)) groups.set(material, [])
    groups.get(material)!.push({ matrix, color })
  }
  function block(
    a: number,
    b: number,
    low: number,
    high: number,
    start: number,
    end: number,
    color: number,
    material: T.Material = stone,
  ) {
    if (a >= b || start >= end || low >= high) return
    box(
      (a + b) / 2,
      (low + high) / 2,
      (start + end) / 2,
      b - a,
      high - low,
      end - start,
      color,
      material,
    )
  }
  const labels = document.createElement('canvas')
  labels.width = 512
  labels.height = 4096
  const c = labels.getContext('2d')!
  const signs: number[] = [],
    uv: number[] = []
  function sign(
    label: string,
    x: number,
    y: number,
    d: number,
    width: number,
    angle = 0,
  ) {
    const row = signs.length / 18
    c.fillStyle = '#124946'
    c.fillRect(0, row * 96, 512, 96)
    c.fillStyle = '#ffb747'
    c.fillRect(0, row * 96, 11, 96)
    c.fillStyle = '#fff3cc'
    c.textAlign = 'center'
    c.font = 'bold 52px sans-serif'
    c.fillText(label, 260, row * 96 + 66, 470)
    for (const j of [0, 1, 2, 2, 1, 3]) {
      const dx = ((j % 2) - 0.5) * width
      signs.push(
        x + Math.cos(angle) * dx,
        y + ((j > 1 ? 0.5 : -0.5) * width * 96) / 512,
        origin - d - Math.sin(angle) * dx,
      )
      uv.push(
        (j % 2 ? 511 : 1) / labels.width,
        1 - (row * 96 + (j > 1 ? 1 : 95)) / labels.height,
      )
    }
  }
  function fence(
    x: number,
    d: number,
    u: number,
    v: number,
    y: number,
    rise = 0,
    spacing = 4,
  ) {
    const across = d === v,
      len = Math.hypot(u - x, v - d, rise)
    const slope = Math.atan2(rise, Math.hypot(u - x, v - d))
    function bar(h: number, size: number, color: number, mat: T.Material) {
      box(
        (x + u) / 2,
        y + rise / 2 + h,
        (d + v) / 2,
        across ? len : size,
        size,
        across ? size : len,
        color,
        mat,
        across ? slope : 0,
        across ? 0 : slope,
      )
    }
    bar(0.51, 0.065, iron, simple)
    bar(1.08, 0.12, copper, alloy)
    if (spacing === 4) bar(1, 0.038, warm, light)
    const count = Math.ceil(len / spacing)
    for (let j = 0; j <= count; j++) {
      const t = j / count
      box(
        x + (u - x) * t,
        y + rise * t + 0.53,
        d + (v - d) * t,
        0.12,
        1.1,
        0.12,
        iron,
        simple,
      )
    }
  }
  // Slabs, beds and ceilings share the same clear opening for the cabin.
  const { x, d, half: r, high, low } = lift
  function around(
    a: number,
    b: number,
    start: number,
    end: number,
    draw: (a: number, b: number, start: number, end: number) => void,
  ) {
    if (a >= x + r || b <= x - r || start >= d + r || end <= d - r)
      return draw(a, b, start, end)
    if (a < x - r) draw(a, x - r, start, end)
    if (b > x + r) draw(x + r, b, start, end)
    if (start < d - r)
      draw(Math.max(a, x - r), Math.min(b, x + r), start, d - r)
    if (end > d + r) draw(Math.max(a, x - r), Math.min(b, x + r), d + r, end)
  }
  const { left, right, drop, top } = hill
  const inset = rail / 2
  function facade(mouth: typeof portal, at: number, height: number) {
    const { x, half, height: h } = mouth
    const a = at === 0 ? at : at - 0.35,
      b = a + 0.35
    block(left, x - half, base, height, a, b, ivory)
    const exit = tiers[tiers.length - 1].ramp
    block(x + half, at ? exit - ramp.half : right, base, height, a, b, ivory)
    if (at) block(exit + ramp.half, right, base, height, a, b, ivory)
    block(x - half, x + half, base + h, height, a, b, jade)
    sign(
      at ? 'PACKING HALL' : 'HEARTH   /   08',
      x,
      base + h + (at ? 0.98 : 2),
      at + (at ? 0.03 : -0.03),
      at ? 8 : 15,
      at ? Math.PI : 0,
    )
  }
  // Relieve the long retaining wall under the station with service bays.
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const u = portal.x + s * (portal.half + 5 + i * 14)
      box(u, (base + top) / 2, 0.13, 1.36, top - base, 0.3, jade)
      box(u, base + 4, -0.045, 0.25, 6, 0.05, warm, light)
      for (let j = 0; j < 5; j++)
        box(u, base + 9 + j * 0.65, -0.04, 1.22, 0.25, 0.14, copper)
    }
    const topOfHill = tierHeight(x, d)!
    const shaftMid = (hall.ceiling + topOfHill) / 2
    box(
      x + s * (r + 0.05),
      shaftMid,
      d,
      0.1,
      topOfHill - hall.ceiling,
      2 * r,
      iron,
      shade,
    )
    box(
      x,
      shaftMid,
      d + s * (r + 0.05),
      2 * r,
      topOfHill - hall.ceiling,
      0.1,
      iron,
      shade,
    )
  }
  facade(portal, 0, top)
  facade(tunnel, hillEnd, base + drop)
  fence(left + inset, inset, terrace.x - terrace.half, inset, top)
  fence(terrace.x + terrace.half, inset, right - inset, inset, top)
  const cheeks: number[] = []
  tiers.forEach(({ level: y, start, end, ramp: cx }, i) => {
    const cut = end - ramp.length,
      a = cx - ramp.half,
      b = cx + ramp.half
    const bottom = tierHeight(cx, end)!
    function pave(l: number, h: number, s: number, e: number) {
      block(l, h, y - 0.36, y, s, e, 0xd8c6a4, paving)
    }
    around(left, right, start, cut, pave)
    pave(left, a, cut, end)
    pave(b, right, cut, end)
    for (const [l, h] of [
      [left, a],
      [b, right],
    ]) {
      if (end < hillEnd)
        block(l, h, bottom - 0.2, y - 0.36, end - 0.35, end, ivory)
      fence(l + inset, end - inset, h - inset, end - inset, y)
      block(l, h, y - 0.66, y - 0.4, end - 0.36, end + 0.03, jade, alloy)
    }
    const slope = -Math.atan2(drop, ramp.length),
      len = Math.hypot(ramp.length, drop)
    box(
      cx,
      (y + bottom) / 2 - 0.1 / Math.cos(slope),
      (cut + end) / 2,
      2 * ramp.half,
      0.2,
      len,
      ivory,
      paving,
      0,
      slope,
    )
    for (const s of sides) {
      const side = (s < 0 ? left : right) - s * inset,
        u = cx + s * (ramp.half + inset)
      box(
        side,
        (y + base - 0.36) / 2,
        (start + end) / 2,
        rail,
        y - base - 0.36,
        end - start,
        0xd1bfa1,
        stone,
      )
      fence(side, start, side, end - inset, y)
      const edge = cx + s * ramp.half
      cheeks.push(
        edge + s * 0.008,
        y,
        origin - cut,
        edge + s * 0.008,
        y,
        origin - end,
        edge + s * 0.008,
        bottom - 0.2,
        origin - end,
      )
      fence(u, cut, u, end - inset, y)
      box(
        cx + s * (ramp.half - 0.3),
        (y + bottom) / 2 + 0.018,
        (cut + end) / 2,
        0.13,
        0.02,
        len,
        yellow,
        simple,
        0,
        slope,
      )
      for (let k = 1; k < ramp.length; k += 2)
        if (k > 1)
          box(
            cx + s * (ramp.half - 0.024),
            tierHeight(cx, cut + k)! + 0.44,
            cut + k,
            0.06,
            0.1,
            0.7,
            warm,
            light,
            0,
            slope,
          )
    }
    sign(
      cx > portal.x ? 'RAMP   →' : '←   RAMP',
      portal.x,
      y + 0.62,
      end - rail,
      4,
    )
    for (const s of sides) {
      box(cx + s * (ramp.half + 0.25), y + 0.89, cut, 0.4, 1.78, 0.4, jade)
      box(
        cx + s * (ramp.half + 0.25),
        y + 1.67,
        cut,
        0.42,
        0.16,
        0.42,
        warm,
        light,
      )
    }
    bedsAcross.forEach(([l, h], j) =>
      bedsAlong.forEach(([p, q], k) => {
        around(l, h, start + p, start + q, (a, b, s, e) => {
          const type = (i + j + k + 3) % 4
          block(a, b, y, y + 0.28, s, e, 0x573c27, simple)
          for (const side of sides) {
            const u = side < 0 ? a + 0.08 : b - 0.08,
              v = side < 0 ? s + 0.08 : e - 0.08
            box(u, y + 0.2, (s + e) / 2, 0.16, 0.4, e - s, jade)
            box((a + b) / 2, y + 0.2, v, b - a, 0.4, 0.16, copper)
            box(u, y + 0.41, (s + e) / 2, 0.085, 0.06, e - s, warm, light)
          }
          if ((j === 1 || j === 2) && k === 0) {
            const post = j === 1 ? b - 0.7 : a + 0.7
            box(post, y + 0.77, s + 0.13, 0.1, 1.54, 0.12, iron)
            sign(
              ['VINE', 'GRAIN', 'LEAF', 'SEED'][type] + '   /   0' + (i + 1),
              post,
              y + 1.42,
              s + 0.025,
              1.34,
            )
          }
          plants.sow(a, b, s, e, y + 0.26, type)
        })
      }),
    )
  })
  const walls = new T.BufferGeometry()
  walls.setAttribute('position', new T.Float32BufferAttribute(cheeks, 3))
  walls.computeVertexNormals()
  scene.add(
    new T.Mesh(
      walls,
      new T.MeshLambertMaterial({ color: jade, side: T.DoubleSide }),
    ),
  )
  around(hall.left, hall.right, hall.start, hall.end, (a, b, s, e) =>
    block(a, b, hall.ceiling, hall.ceiling + 0.25, s, e, iron, shade),
  )
  packingHall(block, sign, shade, light, rand)

  const [bx, bd, w, l] = balcony
  around(bx - w / 2, bx + w / 2, bd - l / 2, bd + l / 2, (a, b, s, e) =>
    block(a, b, high - 0.65, high, s, e, ivory, paving),
  )
  const roof = high + 4.6
  for (const s of sides) {
    const u = bx + s * (w / 2 - inset),
      v = bd + s * (l / 2 - inset)
    fence(u, bd - l / 2 + inset, u, bd + l / 2 - inset, high)
    fence(bx - w / 2 + inset, v, bx + w / 2 - inset, v, high)
    box(u, high - 0.43, bd, rail + 0.02, 0.43, l, jade)
    box(bx, high - 0.43, v, w, 0.43, rail + 0.02, jade)
    box(
      x + s * (r - 0.05),
      (roof + low + (s < 0 ? 4 : 0)) / 2,
      d,
      0.1,
      roof - low - (s < 0 ? 4 : 0),
      2 * r,
      0x6fa7a2,
      glass,
    )
    box(
      x,
      ((s > 0 ? high : roof) + low) / 2,
      d + s * (r - 0.05),
      2 * r,
      (s > 0 ? high : roof) - low,
      0.1,
      0x6fa7a2,
      glass,
    )
    for (const t of sides) {
      const px = x + s * (r - 0.09),
        pd = d + t * (r - 0.09)
      box(px, (roof + low) / 2, pd, 0.18, roof - low, 0.18, iron)
      box(
        px + s * 0.095,
        (roof + low) / 2,
        pd,
        0.025,
        roof - low,
        0.07,
        0x99fff0,
        light,
      )
      // A cantilever keeps the path under the lookout open.
      const run = w / 2 - r - 1,
        rise = 10
      box(
        px + s * (run / 2 + 0.24),
        high - 0.79 - rise / 2,
        pd + t * 0.3,
        Math.hypot(run, rise),
        0.68,
        0.66,
        jade,
        alloy,
        s * Math.atan2(rise, run),
      )
      if (s > 0) box(x, high - 0.85, pd + t * 0.3, w, 0.51, 0.69, copper)
    }
  }
  box(x - r, low + 4.5, d, 0.32, 1.15, 2 * r, jade, shade)
  box(x, high + 4.48, d + r, 2 * r, 1.03, 0.32, jade)
  for (let h = low + 4; h < high; h += 4) {
    for (const s of sides) {
      box(x + s * (r - 0.09), h, d, 0.18, 0.17, 2 * r, copper)
      box(x, h, d + s * (r - 0.09), 2 * r, 0.17, 0.18, copper)
    }
  }
  box(x, roof, d, 2 * r, 0.47, 2 * r, jade)
  box(x, roof - 0.26, d, 2 * r, 0.04, 2 * r, warm, light)
  sign('FIELDWATCH   ↑', x - r - 0.18, low + 4.48, d, 5, -Math.PI / 2)
  sign('PACKING   ↓', x, high + 4.46, d + r + 0.18, 5, Math.PI)

  glasshouses.forEach(([x, d, w, l], i) => {
    const eave = base + 7,
      rise = 5,
      span = Math.hypot(w / 2, rise)
    const angle = Math.atan2(rise, w / 2)
    box(x, base + 0.48, d, w, 0.96, l, jade)
    for (const s of sides) {
      box(x + s * (w / 2 - 0.1), base + 3.9, d, 0.13, 6.2, l, 0x85ccca, glass)
      box(
        x + (s * w) / 4,
        eave + rise / 2,
        d,
        span,
        0.14,
        l,
        0xa4e3de,
        glass,
        -s * angle,
      )
      box(x, base + 3.9, d + s * (l / 2 - 0.1), w, 6.2, 0.13, 0xa4e3de, glass)
      box(x, eave, d + s * (l / 2 - 0.12), w, 0.29, 0.32, ivory)
      for (let j = 0; j < 12; j++) {
        const height = rise * (1 - (j + 0.5) / 12)
        box(
          x + (s * (j + 0.5) * w) / 24,
          eave + height / 2,
          d - l / 2 + 0.1,
          w / 24,
          height,
          0.14,
          0x92caca,
          glass,
        )
        box(
          x + (s * (j + 0.5) * w) / 24,
          eave + height / 2,
          d + l / 2 - 0.1,
          w / 24,
          height,
          0.14,
          0x92caca,
          glass,
        )
      }
      for (const h of [1.18, 4.5, 6.87]) {
        box(x + s * (w / 2 - 0.1), base + h, d, 0.2, 0.18, l, jade)
        box(
          x + s * (w / 2 - 0.035),
          base + h - 0.13,
          d,
          0.08,
          0.065,
          l,
          warm,
          light,
        )
      }
      for (let j = -l / 2 + 0.15; j < l / 2; j += 5) {
        box(x + s * (w / 2 - 0.15), base + 3.5, d + j, 0.3, 7, 0.32, ivory)
        box(
          x + (s * w) / 4,
          eave + rise / 2,
          d + j,
          span,
          0.28,
          0.32,
          ivory,
          alloy,
          -s * angle,
        )
      }
      for (let k = 1; k <= 4; k++) {
        box(
          x + (s * k * w) / 8,
          eave + rise * (1 - k / 4),
          d,
          0.19,
          0.25,
          l,
          ivory,
        )
        box(
          x + (s * (k - 0.5) * w) / 8,
          base + 5,
          d,
          0.12,
          0.09,
          l,
          warm,
          light,
        )
        plants.sow(
          x + (s * (k - 0.5) * w) / 8 - 1,
          x + (s * (k - 0.5) * w) / 8 + 1,
          d - l / 2 + 1,
          d + l / 2 - 1,
          base + 0.93,
          i,
        )
      }
      box(
        x + s * (w / 2 - 0.15),
        base + 3.5,
        d + l / 2 - 0.15,
        0.3,
        7,
        0.3,
        ivory,
      )
      box(
        x + (s * w) / 4,
        eave + rise / 2,
        d + l / 2 - 0.15,
        span,
        0.28,
        0.3,
        ivory,
        alloy,
        -s * angle,
      )
      box(x, base + 3, d + s * (l / 2 - 0.1), 5.5, 5.95, 0.27, iron)
      for (let j = 0; j < 9; j++)
        box(
          x,
          base + 1.4 + j * 0.43,
          d + s * (l / 2 - 0.08),
          5,
          0.38,
          0.3,
          0x67928e,
        )
    }
    for (const side of sides) {
      for (let j = -3; j <= 3; j++) {
        const h = eave - base + rise * (1 - Math.abs(j) / 4)
        box(
          x + (j * w) / 8,
          base + h / 2,
          d + side * (l / 2 - 0.09),
          0.18,
          h,
          0.18,
          ivory,
        )
      }
    }
    box(x, eave + rise, d, 0.55, 0.48, l, jade)
    sign('NURSERY   0' + (i + 1), x, base + 5.48, d - l / 2 - 0.06, 5.2)
  })
  stalls.forEach(([x, d, w, l], i) => {
    const tint = [0xd14e2b, jade, 0xe1972d][i % 3]
    box(x, base + 0.54, d, w, 1.08, l, copper)
    for (let j = 0; j < 10; j++) {
      const u = x - w / 2 + (w * (j + 0.5)) / 10,
        color = j % 2 ? ivory : tint
      for (const s of sides) {
        box(
          u,
          base + 3.45,
          d + (s * l) / 4,
          w / 10,
          0.13,
          l * 0.53,
          color,
          simple,
          0,
          -s * 0.33,
        )
        box(
          u,
          base + 2.86,
          d + s * (l / 2 - 0.06),
          w / 10,
          0.4,
          0.12,
          color,
          simple,
        )
      }
      for (let k = -2; k <= 2; k++)
        box(
          u,
          base + 1.17,
          d + k * 0.92,
          0.72,
          0.2 + rand() * 0.38,
          0.82,
          [0xe26824, 0xb2c945, 0xf8c052][(i + j) % 3],
          simple,
        )
    }
    for (const s of sides)
      for (const t of sides)
        box(
          x + s * (w / 2 - 0.14),
          base + 1.54,
          d + t * (l / 2 - 0.14),
          0.22,
          3.08,
          0.22,
          iron,
        )
    box(x, base + 3, d, w - 0.5, 0.12, 0.23, warm, light)
  })
  for (const side of sides) {
    const x = side * (field.half - 0.1)
    fence(x, field.aft, x, field.end, groundHeight(x), 0, 8)
    const d = side < 0 ? field.aft + 0.1 : field.end - 0.1
    for (let u = -field.half; u < field.half; u += 10)
      fence(
        u,
        d,
        u + 10,
        d,
        groundHeight(u),
        groundHeight(u + 10) - groundHeight(u),
        10,
      )
  }
  plants.finish()
  const gear = equipment(scene, box, light, rand)
  const map = new T.CanvasTexture(labels)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const boards = new T.BufferGeometry()
  boards.setAttribute('position', new T.Float32BufferAttribute(signs, 3))
  boards.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  scene.add(
    new T.Mesh(boards, new T.MeshBasicMaterial({ map, toneMapped: false })),
  )
  const cube = new T.BoxGeometry()
  for (const [mat, items] of groups) {
    const mesh = new T.InstancedMesh(cube, mat, items.length)
    const color = new T.Color()
    items.forEach(({ matrix, color: tint }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color.setHex(tint))
    })
    mesh.castShadow = mesh.receiveShadow =
      mat === stone || mat === alloy || mat === paving || mat === gear
    scene.add(mesh)
  }
}
