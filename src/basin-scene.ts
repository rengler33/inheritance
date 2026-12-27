import * as T from 'three'
import type { Kit } from './capital'
import {
  alcove,
  base,
  dam,
  field,
  footbridge,
  groundHeight,
  house,
  lift,
  origin,
  rail,
  stream,
  tower,
  towerBridge,
  valves,
  water,
} from './basin'
import { terrace } from './zones'
import { masonry } from './materials'
import { basinLand, basinWater } from './basin-land'
import { pumpHouse, marina } from './basin-buildings'

const stone = 0xc9c7b9,
  slate = 0x324655,
  blue = 0x1e5674,
  brass = 0xca8c4c,
  milk = 0xffebc1
const sides = [-1, 1]

export function northBasin(scene: T.Scene, kit: Kit, rand: () => number) {
  const aft = basinLand(scene)
  basinWater(scene, aft)
  const { light, alloy, simple } = kit
  const wall = masonry(false)
  const cube = new T.BoxGeometry(),
    tube = new T.CylinderGeometry(0.5, 0.5, 1, 16)
  const groups = new Map<
    T.Material,
    Map<T.BufferGeometry, { matrix: T.Matrix4; color: number }[]>
  >()
  function box(
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    l: number,
    color: number,
    mat: T.Material = alloy,
    rz = 0,
    rx = 0,
    shape: T.BufferGeometry = cube,
  ) {
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz))
    matrix.scale(new T.Vector3(w, h, l)).setPosition(x, y, origin - d)
    if (!groups.has(mat)) groups.set(mat, new Map())
    const shapes = groups.get(mat)!
    if (!shapes.has(shape)) shapes.set(shape, [])
    shapes.get(shape)!.push({ matrix, color })
  }
  function block(
    a: number,
    b: number,
    y: number,
    h: number,
    s: number,
    e: number,
    color = stone,
    mat: T.Material = wall,
  ) {
    box((a + b) / 2, (y + h) / 2, (s + e) / 2, b - a, h - y, e - s, color, mat)
  }
  const labels = document.createElement('canvas')
  labels.width = 512
  labels.height = 1024
  const c = labels.getContext('2d')!
  const boards: number[] = [],
    uv: number[] = []
  function sign(
    text: string,
    x: number,
    y: number,
    d: number,
    w: number,
    angle = 0,
  ) {
    const row = boards.length / 18
    c.fillStyle = '#112e44'
    c.fillRect(0, 96 * row, 512, 96)
    c.fillStyle = '#f5b870'
    c.fillRect(0, 96 * row, 512, 6)
    c.textAlign = 'center'
    c.font = 'bold 50px sans-serif'
    c.fillStyle = '#fff2cd'
    c.fillText(text, 256, 96 * row + 67, 466)
    for (const i of [0, 1, 2, 2, 1, 3]) {
      const u = ((i % 2) - 0.5) * w
      boards.push(
        x + Math.cos(angle) * u,
        y + ((i > 1 ? 0.5 : -0.5) * w * 96) / 512,
        origin - d - Math.sin(angle) * u,
      )
      uv.push(i % 2 ? 0.998 : 0.002, 1 - (96 * row + (i > 1 ? 1 : 95)) / 1024)
    }
  }
  const { crest, half, depth } = dam
  const inset = rail / 2
  function fence(
    x: number,
    d: number,
    u: number,
    v: number,
    y = crest,
    rise = 0,
    outer = false,
  ) {
    const across = d === v,
      length = Math.hypot(x - u, d - v, rise)
    const angle = Math.atan2(rise, Math.hypot(x - u, d - v))
    const n = Math.ceil(length / (outer ? 12 : 4))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      box(
        x + (u - x) * t,
        y + rise * t + 0.55,
        d + (v - d) * t,
        0.13,
        1.1,
        0.13,
        slate,
        simple,
      )
    }
    for (const h of outer ? [1] : [0.43, 0.75, 1.1, 1]) {
      const r = h === 1.1 ? 0.13 : 0.056
      box(
        (x + u) / 2,
        y + rise / 2 + h,
        (d + v) / 2,
        across ? length : r,
        r,
        across ? r : length,
        h === 1.1 ? brass : outer ? slate : h === 1 ? milk : blue,
        h === 1 && !outer ? light : simple,
        across ? angle : 0,
        across ? 0 : angle,
      )
    }
  }
  // Buttresses are recessed into the face, keeping the valley path clear.
  const { x, d, half: r } = lift
  const a = x - r,
    b = x + r,
    front = d - r,
    back = d + r
  block(-half, x - alcove.half, stream.level - 0.5, crest - 0.6, 0, depth)
  block(x + alcove.half, half, base, crest - 0.6, 0, depth)
  block(x - alcove.half, x + alcove.half, base, crest - 0.6, back, depth)
  block(x - alcove.half, x + alcove.half, house.roof, crest - 0.6, 0, front)
  for (const s of sides) {
    const u = x + (s * (r + alcove.half)) / 2
    box(
      u,
      (crest + base) / 2,
      (front + back) / 2,
      alcove.half - r,
      crest - base,
      2 * r,
      slate,
      wall,
    )
    for (let j = 0; j < 10; j++) {
      const px = s * (half - 4 - j * 12)
      if (
        (px > house.left && px < house.right) ||
        Math.abs(px - stream.x) < stream.half + 2
      )
        continue
      box(px, (base + crest) / 2, 0.37, 2.2, crest - base, 0.8, slate, wall)
      box(px, crest - 7, -0.045, 0.19, 11, 0.04, milk, light)
    }
    box(
      stream.x + s * (stream.half - 0.31),
      (water.level + stream.level) / 2,
      -1,
      0.62,
      water.level - stream.level,
      2.2,
      blue,
    )
    const bank = stream.x + s * (stream.half + 0.24)
    box(
      bank,
      stream.level,
      aft / 2,
      0.48,
      2 * (base - stream.level),
      -aft,
      slate,
      wall,
    )
  }
  // The runoff disappears under a grated culvert beyond the valley fence.
  box(
    stream.x,
    stream.level,
    aft - 0.45,
    stream.half * 2 + 2.4,
    5,
    0.9,
    slate,
    wall,
  )
  box(stream.x, base + 1.28, aft, stream.half * 2 + 3, 0.45, 2, stone, wall)
  for (let i = -10; i <= 10; i++)
    box(
      stream.x + (i * stream.half) / 10,
      base,
      aft + 0.06,
      0.21,
      2.54,
      0.24,
      brass,
    )
  box(
    stream.x,
    water.level + 0.52,
    -0.21,
    stream.half * 2 + 1,
    1.06,
    0.53,
    slate,
  )
  box(stream.x, water.level, -0.48, stream.half * 2, 0.12, 0.1, milk, light)
  block(-half, a, crest - 0.6, crest, 0, depth)
  block(b, half, crest - 0.6, crest, 0, depth)
  block(a, b, crest - 0.6, crest, 0, front)
  block(a, b, crest - 0.6, crest, back, depth)
  const [tx, td, tw, tl] = tower,
    [cx, cd, cw, cl] = towerBridge
  const join = td - tl / 2
  fence(-half, inset, terrace.x - terrace.half, inset)
  fence(terrace.x + terrace.half, inset, half, inset)
  fence(-half, depth - inset, cx - cw / 2 + inset, depth - inset)
  fence(cx + cw / 2 - inset, depth - inset, half, depth - inset)
  // Lanterns sit within the rail strip, clear of the bridge and station.
  for (let j = -5; j <= 5; j++) {
    const u = j * 23 + 5
    if (Math.abs(u - cx) < cw) continue
    for (const v of [inset, depth - inset]) {
      box(u, crest + 1.47, v, 0.29, 2.94, 0.29, slate)
      box(u, crest + 3.22, v, 0.38, 0.81, 0.38, milk, light)
      box(u, crest + 3.68, v, 0.46, 0.14, 0.46, brass)
      box(u, crest + 2.82, v, 0.46, 0.14, 0.46, brass)
    }
  }
  sign('←   INTAKE', terrace.x - 4, crest + 0.62, depth - rail, 4)
  sign('PUMPS   →', terrace.x + 4, crest + 0.62, depth - rail, 4)
  for (let j = -10; j <= 10; j++) {
    const u = j * 12
    box(u, crest + 0.008, depth / 2, 0.075, 0.012, depth - 2.55, slate, simple)
    for (const s of sides)
      box(
        u + s * 0.19,
        crest + 0.009,
        depth / 2,
        0.04,
        0.013,
        depth - 2.55,
        brass,
        simple,
      )
  }
  box(cx, crest - 0.33, cd, cw, 0.66, cl, stone, wall)
  box(tx, crest - 0.54, td, tw, 1.08, tl, stone, wall)
  box(
    tx,
    water.level - 1,
    td,
    tw - 0.8,
    2 * (crest - water.level),
    tl - 0.8,
    slate,
    alloy,
    0,
    0,
    tube,
  )
  for (const s of sides) {
    const u = cx + s * (cw / 2 - inset),
      v = tx + s * (tw / 2 - inset)
    fence(u, depth - inset, u, join + inset)
    fence(Math.min(u, v), join + inset, Math.max(u, v), join + inset)
    fence(v, join + inset, v, td + tl / 2 - inset)
    box(u, crest - 0.63, cd, 0.34, 0.62, cl, blue)
    box(0, crest - 0.8, s < 0 ? 0 : depth, half * 2, 0.48, 0.12, brass)
    box(
      0,
      crest + 0.01,
      depth / 2 + s * (depth / 2 - 1.15),
      half * 2,
      0.017,
      0.17,
      blue,
      simple,
    )
  }
  fence(
    tx - tw / 2 + inset,
    td + tl / 2 - inset,
    tx + tw / 2 - inset,
    td + tl / 2 - inset,
  )
  const [vx, vd, vw, vl] = valves
  box(vx, crest + 6, vd, vw, 12, vl, blue, wall)
  for (const s of sides)
    for (const t of sides) {
      box(
        vx + s * (vw / 2 - 0.24),
        crest + 6,
        vd + t * (vl / 2 - 0.24),
        0.53,
        12,
        0.53,
        stone,
        wall,
      )
      box(
        vx + s * (vw / 2 + 0.034),
        crest + 6,
        vd + t * (vl / 2 - 0.24),
        0.05,
        10,
        0.12,
        milk,
        light,
      )
    }
  for (const [y, size, h, color, mat] of [
    [12, 7, 0.55, brass, alloy],
    [13.1, 5.4, 1.75, milk, light],
    [14.1, 7, 0.36, slate, alloy],
    [14.5, 5.8, 0.55, blue, alloy],
    [16, 1, 3, brass, alloy],
  ] as const)
    box(vx, crest + y, vd, size, h, size, color, mat, 0, 0, tube)
  for (const s of sides) {
    for (let j = 0; j < 9; j++) {
      box(
        vx,
        crest + 6.4 + j * 0.48,
        vd + (s * vl) / 2,
        vw - 0.92,
        0.12,
        0.22,
        brass,
      )
      box(
        vx + (s * vw) / 2,
        crest + 6.4 + j * 0.48,
        vd,
        0.22,
        0.12,
        vl - 0.92,
        brass,
      )
    }
    box(vx, crest + 11.4, vd + (s * vl) / 2, vw, 0.15, 0.2, milk, light)
  }
  box(vx, crest + 2, vd - vl / 2, 2.4, 4, 0.08, slate)
  sign('INTAKE   09', vx, crest + 5, vd - vl / 2 - 0.06, vw)
  const [fx, fd, fw, fl] = footbridge
  box(fx, base - 0.16, fd, fw, 0.32, fl, brass)
  for (const s of sides)
    fence(
      fx - fw / 2,
      fd + s * (fl / 2 - 0.08),
      fx + fw / 2,
      fd + s * (fl / 2 - 0.08),
      base,
    )
  for (const s of sides) {
    for (let i = 0; i < 8; i++)
      box(
        fx - fw / 2 + 1 + (i * (fw - 2)) / 7,
        base + 0.014,
        fd + s * (fl / 2 - 0.28),
        0.52,
        0.026,
        0.11,
        milk,
        light,
      )
  }
  // Follow the hill at the limit of the walking surface.
  for (const s of sides) {
    const x = s * field.half,
      d = s > 0 ? field.end : field.aft
    for (let j = field.aft; j < field.end; j += 10) {
      const y = groundHeight(x, j)
      fence(x, j, x, j + 10, y, groundHeight(x, j + 10) - y, true)
    }
    for (let j = -field.half; j < field.half; j += 10) {
      const y = groundHeight(j, d)
      fence(j, d, j + 10, d, y, groundHeight(j + 10, d) - y, true)
    }
  }
  // A broken line of scrub beyond the fence softens the terrain seam.
  const scrub = new T.IcosahedronGeometry(1)
  for (const s of sides)
    for (let i = 0; i < 23; i++) {
      const along = i % 2 === 0
      const u = along ? s * (field.half + 15) : field.half * (rand() * 2 - 1)
      const v = along
        ? field.aft + rand() * (field.end - field.aft)
        : s > 0
          ? field.end + 14
          : field.aft - 14
      for (let j = 0; j < 9; j++) {
        const x = u + (rand() - 0.5) * (along ? 12 : 28),
          d = v + (rand() - 0.5) * (along ? 28 : 12)
        if (d < field.aft && Math.abs(x - stream.x) < stream.half + 7) continue
        const size = 3 + rand() * 6
        box(
          x,
          groundHeight(x, d) - 0.6,
          d,
          size,
          size * (0.68 + rand()),
          size,
          [0x507048, 0x6d8737, 0x3b624b][j % 3],
          simple,
          rand() * 0.38,
          0,
          scrub,
        )
      }
    }
  // Reeds grow on the submerged shelf, beyond wading depth.
  for (let i = 0; i < 34; i++) {
    const a = rand() * Math.PI
    for (let j = 0; j < 10; j++) {
      const t = a + rand() * 0.065
      const u = (water.half - 1 - rand() * 0.7) * Math.cos(t)
      const v = water.straight + (water.half - 1 - rand() * 0.7) * Math.sin(t)
      const y = groundHeight(u, v),
        h = water.level - y + 0.24 + rand() * 0.86
      if (y < water.level - water.wade)
        box(
          u,
          y + h / 2,
          v,
          0.09,
          h,
          0.08,
          j % 2 ? 0x879342 : 0xc6a453,
          simple,
          rand() * 0.32 - 0.16,
        )
    }
  }
  const tools = { box, sign, wall, light, alloy, simple, tube }
  pumpHouse(tools)
  marina(tools, rand)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(boards, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const map = new T.CanvasTexture(labels)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  scene.add(
    new T.Mesh(geo, new T.MeshBasicMaterial({ map, toneMapped: false })),
  )
  for (const [mat, shapes] of groups)
    for (const [shape, items] of shapes) {
      const mesh = new T.InstancedMesh(shape, mat, items.length)
      const tint = new T.Color()
      items.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, tint.setHex(color))
      })
      mesh.castShadow = mesh.receiveShadow = mat === wall || mat === alloy
      scene.add(mesh)
    }
}
