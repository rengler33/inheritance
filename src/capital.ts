import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import {
  approach,
  beds,
  capital,
  dining,
  flights,
  fountain,
  monument,
  pool,
  ship,
  terraceLevel,
  well,
} from './ship'
import { masonry, plaza } from './materials'

type Box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  material?: T.Material,
  rz?: number,
  rx?: number,
  ry?: number,
) => void
export type Kit = {
  box: Box
  tree: (x: number, y: number, z: number, size: number) => void
  hedge: (
    x: number,
    y: number,
    z: number,
    length: number,
    height: number,
  ) => void
  glass: T.Material
  alloy: T.Material
  light: T.Material
  simple: T.Material
}

const R = ship.radius
const ivory = 0xe6e0d4,
  sand = 0xd6c4a3,
  slate = 0x8e9aa0,
  bronze = 0xb07a45,
  iron = 0x354553,
  warm = 0xffedbc,
  soil = 0x4a5a36,
  lawn = 0x657956
const Z = (d: number) => approach.start - d
const sides = [-1, 1]

// The civic district between Forward Terminal and the bow promenade.
// Positions use d, metres forward of the terminal landing.
export function capitalDistrict(scene: T.Scene, kit: Kit) {
  const { box, tree, hedge, glass, alloy, light, simple } = kit
  const stone = masonry(false),
    fluted = masonry(true)
  let seed = 4711
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function block(
    x1: number,
    x2: number,
    y1: number,
    y2: number,
    d1: number,
    d2: number,
    color: number,
    material: T.Material = stone,
  ) {
    box(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      Z((d1 + d2) / 2),
      Math.abs(x2 - x1),
      y2 - y1,
      d2 - d1,
      color,
      material,
    )
  }
  const rounds = new Map<T.Material, { matrix: T.Matrix4; color: number }[]>()
  const pose = new T.Object3D()
  // An upright drum, or one laid along X when a tilt is given.
  function drum(
    x: number,
    base: number,
    d: number,
    radius: number,
    height: number,
    color: number,
    material: T.Material = fluted,
  ) {
    pose.position.set(x, base + height / 2, Z(d))
    pose.scale.set(radius * 2, height, radius * 2)
    pose.updateMatrix()
    if (!rounds.has(material)) rounds.set(material, [])
    rounds.get(material)!.push({ matrix: pose.matrix.clone(), color })
  }
  // Low-poly tree crowns for roofs and parkland, upright in the local frame.
  const canopy = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial(),
    1900,
  )
  canopy.count = 0
  const tint = new T.Color()
  function crown(
    arc: number,
    d: number,
    base: number,
    size: number,
    flat = false,
  ) {
    if (canopy.count >= canopy.instanceMatrix.count) return
    const a = flat ? 0 : arc / R,
      r = R - base - size * 0.45
    if (flat) pose.position.set(arc, R - r, Z(d))
    else pose.position.set(r * Math.sin(a), R - r * Math.cos(a), Z(d))
    pose.rotation.set(0, rand() * 6, a)
    pose.scale.set(size, size * (0.7 + rand() * 0.5), size)
    pose.updateMatrix()
    pose.rotation.set(0, 0, 0)
    canopy.setMatrixAt(canopy.count, pose.matrix)
    canopy.setColorAt(
      canopy.count++,
      tint.setHSL(0.21 + rand() * 0.08, 0.3, 0.05 + rand() * 0.1),
    )
  }
  const paving = plaza()
  function pave(x1: number, x2: number, d1: number, d2: number, y: number) {
    const tile = new T.Mesh(new T.PlaneGeometry(x2 - x1, d2 - d1), paving)
    tile.rotation.x = -Math.PI / 2
    tile.position.set((x1 + x2) / 2, y, Z((d1 + d2) / 2))
    tile.receiveShadow = true
    scene.add(tile)
    block(x1, x2, y - 1.03, y - 0.03, d1, d2, slate)
  }
  // Bronze rails with a lit underside, along the ship or across it.
  function fence(x1: number, d1: number, x2: number, d2: number, y: number) {
    const across = d1 === d2
    const length = across ? Math.abs(x2 - x1) : d2 - d1
    const part = (
      h: number,
      w: number,
      t: number,
      color: number,
      m: T.Material,
    ) =>
      block(
        across ? x1 : x1 - t / 2,
        across ? x2 : x1 + t / 2,
        y + h - w / 2,
        y + h + w / 2,
        across ? d1 - t / 2 : d1,
        across ? d1 + t / 2 : d2,
        color,
        m,
      )
    part(1.1, 0.07, 0.16, bronze, alloy)
    part(1.03, 0.02, 0.1, warm, light)
    for (const h of [0.2, 0.62]) part(h, 0.04, 0.06, iron, alloy)
    const posts = Math.max(1, Math.round(length / 2.5))
    for (let i = 0; i <= posts; i++) {
      const t = i / posts
      const x = x1 + (x2 - x1) * t,
        d = d1 + (d2 - d1) * t
      block(x - 0.05, x + 0.05, y, y + 1.08, d - 0.05, d + 0.05, iron, alloy)
    }
  }
  const edge = capital.half

  // Courts, with openings for the escalator well and the reflecting pool.
  const [wl, wr] = [well.left - 0.4, well.right + 0.4]
  pave(-edge, wl, 0, 140, 33)
  pave(wr, edge, 0, 140, 33)
  pave(wl, wr, 0, well.start, 33)
  pave(wl, wr, well.open, 140, 33)
  pave(-edge, -pool.half, 152, 400, 39)
  pave(pool.half, edge, 152, 400, 39)
  pave(-pool.half, pool.half, 152, pool.start, 39)
  pave(-pool.half, pool.half, pool.end, 400, 39)
  pave(-edge, edge, 414, 640, 46)
  pave(-edge, edge, 676, capital.length, 58)

  for (const [start, end, half] of flights) {
    const low = terraceLevel(start),
      high = terraceLevel(end)
    const count = Math.round((high - low) / 0.25),
      run = (end - start) / count
    for (let i = 0; i < count; i++) {
      const y = low + 0.25 * (i + 1),
        d = start + i * run
      block(-half, half, low - 1, y, d, d + run, ivory)
      if (i % 4 === 1)
        block(
          -half + 0.6,
          half - 0.6,
          y - 0.07,
          y - 0.03,
          d - 0.03,
          d,
          warm,
          light,
        )
    }
    // Planted terraces retain the upper court on either side of each flight.
    const tiers = Math.round((end - start) / 12)
    for (const s of sides)
      for (let k = 0; k < tiers; k++) {
        const top = low + ((high - low) * (k + 1)) / tiers,
          d1 = start + ((end - start) * k) / tiers,
          d2 = start + ((end - start) * (k + 1)) / tiers
        block(s * half, s * edge, low - 1, top + 0.5, d1, d2, ivory)
        block(
          s * (half + 0.6),
          s * (edge - 0.6),
          top + 0.5,
          top + 0.56,
          d1 + 0.6,
          d2 - 0.6,
          soil,
          simple,
        )
        block(
          s * half,
          s * edge,
          top - 0.7,
          top - 0.45,
          d1 - 0.12,
          d1,
          bronze,
          alloy,
        )
        block(
          s * half,
          s * edge,
          top - 0.9,
          top - 0.84,
          d1 - 0.05,
          d1,
          warm,
          light,
        )
        for (let x = half + 5; x < edge - 3; x += 7.5)
          tree(
            s * x,
            top + 0.5,
            Z((d1 + d2) / 2 + rand() * 2 - 1),
            1.3 + rand() * 0.6,
          )
        for (const x of [half + 1.4, edge - 1.6])
          hedge(s * x, top + 0.55, Z((d1 + d2) / 2), d2 - d1 - 1.6, 1.1)
      }
  }
  // Beacons mark the head of the last flight, on the axis of the bridge.
  for (const s of sides) {
    block(s * 48, s * 52, 58.5, 60.5, 668, 672, ivory)
    block(s * 49, s * 51, 60.5, 86, 669, 671, ivory)
    block(s * 49.4, s * 50.6, 86, 96, 669.4, 670.6, 0xfff2cb, light)
    block(s * 48.7, s * 51.3, 85.4, 86, 668.7, 671.3, bronze, alloy)
    block(s * 48.7, s * 51.3, 96, 96.6, 668.7, 671.3, bronze, alloy)
  }

  for (const [bx, bd, w, l] of beds) {
    const y = terraceLevel(bd)
    for (const s of sides) {
      const x = s * bx
      block(
        x - w / 2,
        x + w / 2,
        y - 0.03,
        y + 0.5,
        bd - l / 2,
        bd + l / 2,
        ivory,
      )
      block(
        x - w / 2 + 0.4,
        x + w / 2 - 0.4,
        y + 0.5,
        y + 0.56,
        bd - l / 2 + 0.4,
        bd + l / 2 - 0.4,
        soil,
        simple,
      )
      for (const dx of [-w / 2 + 1, w / 2 - 1])
        hedge(x + dx, y + 0.55, Z(bd), l - 1.6, 0.9)
      const rows = w > 10 ? [-3.6, 3.6] : [0]
      for (const row of rows)
        for (let t = -l / 2 + 4; t <= l / 2 - 4; t += 8)
          tree(x + row, y + 0.5, Z(bd + t), 1.5 + rand() * 0.7)
    }
  }
  // Lamp standards. The paving shader places pools of light at the same spacing.
  for (let d = 12; d < capital.length; d += 24) {
    if (flights.some(([a, b]) => d > a - 2 && d < b + 2)) continue
    const y = terraceLevel(d)
    for (const s of sides) {
      block(s * 52.9, s * 53.1, y, y + 7.2, d - 0.1, d + 0.1, iron, alloy)
      block(
        s * 50,
        s * 53.1,
        y + 7.1,
        y + 7.22,
        d - 0.09,
        d + 0.09,
        iron,
        alloy,
      )
      block(
        s * 49.9,
        s * 51.4,
        y + 7.02,
        y + 7.1,
        d - 0.16,
        d + 0.16,
        warm,
        light,
      )
    }
  }

  // Low bollards light the central walk, and benches face the planting.
  for (let d = 6; d < capital.length; d += 12) {
    if (flights.some(([a, b]) => d > a - 1 && d < b + 1)) continue
    if (Math.abs(d - fountain.d) < 26 || Math.abs(d - monument.d) < 20) continue
    const y = terraceLevel(d)
    for (const s of sides) {
      block(s * 24.86, s * 25.14, y, y + 0.9, d - 0.14, d + 0.14, iron, alloy)
      block(
        s * 24.84,
        s * 25.16,
        y + 0.9,
        y + 0.98,
        d - 0.16,
        d + 0.16,
        warm,
        light,
      )
    }
  }
  for (const [bx, bd, w, l] of beds) {
    const y = terraceLevel(bd)
    for (const s of sides)
      for (let t = -l / 2 + 6; t <= l / 2 - 6; t += 9) {
        const x = s * (bx - w / 2 - 1.1)
        block(x - 0.3, x + 0.3, y, y + 0.42, bd + t - 1.5, bd + t + 1.5, ivory)
        block(
          x - 0.34,
          x + 0.34,
          y + 0.42,
          y + 0.5,
          bd + t - 1.56,
          bd + t + 1.56,
          0x8a6240,
          alloy,
        )
      }
  }
  // Banner masts line the approach to each flight.
  for (const [start, , half] of flights) {
    const y = terraceLevel(start)
    for (const s of sides)
      for (const d of [start - 22, start - 12, start - 2]) {
        const x = s * (half + 4)
        block(x - 0.12, x + 0.12, y, y + 15, d - 0.12, d + 0.12, iron, alloy)
        block(
          x + s * 0.12,
          x + s * 1.7,
          y + 7.5,
          y + 14.6,
          d - 0.03,
          d + 0.03,
          d === start - 12 ? 0xe9e2d0 : 0x2e6f78,
          simple,
        )
        block(
          x - 0.22,
          x + 0.22,
          y + 15,
          y + 15.3,
          d - 0.22,
          d + 0.22,
          bronze,
          alloy,
        )
      }
  }

  // Terminal Court: fountain, escalator canopy and the aft retaining wall.
  const jets = new T.MeshBasicMaterial({
    color: 0xdff3f6,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  })
  const still = new T.MeshStandardMaterial({
    color: 0x1d5560,
    roughness: 0.08,
    metalness: 0.55,
  })
  drum(0, 33, fountain.d, fountain.radius, 0.85, ivory)
  drum(0, 33.86, fountain.d, fountain.radius - 0.5, 0.04, 0xffffff, still)
  drum(0, 33, fountain.d, 1.1, 4.6, ivory)
  drum(0, 35.9, fountain.d, 4.2, 0.4, ivory)
  drum(0, 36.31, fountain.d, 3.9, 0.03, 0xffffff, still)
  drum(0, 37.6, fountain.d, 2, 0.34, ivory)
  drum(0, 37.6, fountain.d, 0.42, 7.5, 0xffffff, jets)
  drum(0, 33.9, fountain.d, 4.1, 2.4, 0xffffff, jets)
  drum(0, 36.3, fountain.d, 1.9, 1.3, 0xffffff, jets)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    drum(
      7 * Math.sin(a),
      33.9,
      fountain.d + 7 * Math.cos(a),
      0.16,
      2.3,
      0xffffff,
      jets,
    )
  }
  for (const x of [wl, wr]) fence(x, well.start, x, well.open, 33)
  fence(wl, well.open, wr, well.open, 33)
  for (const x of [wl - 0.3, wr + 0.3])
    for (const d of [well.start - 3, well.open + 1.5])
      block(x - 0.18, x + 0.18, 33, 37.6, d - 0.18, d + 0.18, iron, alloy)
  block(wl - 1.6, wr + 1.6, 37.6, 37.95, well.start - 5, well.open + 3, ivory)
  for (const x of [wl - 1.2, wr + 0.9])
    block(
      x,
      x + 0.3,
      37.5,
      37.6,
      well.start - 4.6,
      well.open + 2.6,
      warm,
      light,
    )
  block(
    wl - 1.62,
    wr + 1.62,
    37.2,
    37.56,
    well.start - 5.02,
    well.start - 4.9,
    0x7ff0e6,
    light,
  )
  for (const [a, b] of [
    [-edge, approach.x - 5.25],
    [approach.x + 5.25, edge],
  ])
    fence(a, 0, b, 0, 33)
  block(-edge - 2, edge + 2, -2, 32.97, 0, 5, ivory)
  block(-edge - 2, edge + 2, 31.4, 32.2, -0.5, 0, sand)
  // The wall returns along the podiums of the Terminal halls.
  for (const s of sides) block(s * (edge + 2), s * 126, -2, 33.3, 0, 5, ivory)
  block(-edge - 2, edge + 2, 9, 9.8, -0.4, 0, sand)
  for (let x = -55.8; x <= 56; x += 12.4) {
    block(x - 1.3, x + 1.3, -2, 31.4, -3.2, 0, ivory)
    block(x - 1.9, x + 1.9, -2, 9, -4.4, 0, sand)
    if (x > 50) continue
    // Louvred intakes for the service decks behind the wall.
    const mid = x + 6.2
    block(mid - 3.8, mid + 3.8, 12, 27, -0.3, 0, iron, alloy)
    for (let y = 12.6; y < 27; y += 1.2)
      block(mid - 3.6, mid + 3.6, y, y + 0.5, -0.62, -0.28, 0x52636e, alloy)
    block(mid - 3.8, mid + 3.8, 11.6, 12, -0.5, 0, bronze, alloy)
    block(mid - 2.6, mid + 2.6, 27.4, 27.62, -0.36, -0.3, 0xffb565, light)
  }

  // Mirror Court: coping and a dark basin under the reflecting water.
  const ph = pool.half
  block(-ph, ph, 37.6, 38.1, pool.start, pool.end, 0x16282e, simple)
  for (const s of sides) {
    block(
      s * ph,
      s * (ph + 0.6),
      38.96,
      39.2,
      pool.start - 0.6,
      pool.end + 0.6,
      ivory,
    )
    block(
      s * (ph - 0.03),
      s * ph,
      38.2,
      39.19,
      pool.start,
      pool.end,
      0x4a5a5c,
      simple,
    )
  }
  for (const d of [pool.start - 0.6, pool.end])
    block(-ph, ph, 38.96, 39.2, d, d + 0.6, ivory)
  block(-ph, ph, 38.2, 39.19, pool.start, pool.start + 0.03, 0x4a5a5c, simple)
  block(-ph, ph, 38.2, 39.19, pool.end - 0.03, pool.end, 0x4a5a5c, simple)

  // Assembly Plaza: an armillary monument on a stepped plinth.
  const md = monument.d
  drum(0, 46, md, monument.radius, 0.9, ivory)
  drum(0, 46.9, md, 6.2, 0.9, ivory)
  drum(0, 47.8, md, 4.4, 0.9, sand)
  drum(0, 48.7, md, 1.5, 4.6, ivory)
  drum(0, 53.2, md, 2.1, 0.5, bronze, alloy)
  const brass = new T.MeshStandardMaterial({
    color: 0xc08a48,
    roughness: 0.36,
    metalness: 0.45,
    emissive: 0x1c1005,
  })
  const heart = new T.Vector3(0, 62.5, Z(md))
  for (const [radius, rx, ry] of [
    [7.4, 0, 0],
    [6.5, 1.1, 0.5],
    [5.6, 1.35, -0.9],
    [4.7, 0.5, 2.2],
  ]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, 0.24, 10, 96), brass)
    ring.rotation.set(rx, ry, 0)
    ring.position.copy(heart)
    ring.castShadow = true
    scene.add(ring)
  }
  const axis = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 18, 8), brass)
  axis.position.copy(heart)
  axis.rotation.z = 0.41
  const star = new T.Mesh(
    new T.SphereGeometry(1.5, 24, 16),
    new T.MeshBasicMaterial({ color: 0xffdca4, toneMapped: false }),
  )
  star.position.copy(heart)
  scene.add(axis, star)

  // A hall on one flank of a court: a colonnade in front of a glazed block.
  function frontage(
    s: number,
    d1: number,
    d2: number,
    level: number,
    order: number,
    floors: number,
    tint: number,
    round: boolean,
  ) {
    const top = level + order + 2.2 + floors * 4
    const depth = 54 + floors * 2
    block(s * 59.2, s * 64.5, level - 1, level + 0.32, d1, d2, tint)
    block(s * 64.5, s * (64 + depth), -2, level + 0.3, d1, d2, tint)
    block(
      s * 64.5,
      s * (64 + depth),
      level + 0.3,
      top,
      d1 + 1,
      d2 - 1,
      0xffffff,
      glass,
    )
    block(s * 59.6, s * 66, level + order, level + order + 2.2, d1, d2, tint)
    block(
      s * 59.5,
      s * 59.62,
      level + order + 0.5,
      level + order + 0.72,
      d1 + 2,
      d2 - 2,
      bronze,
      alloy,
    )
    block(
      s * 60.4,
      s * 64.3,
      level + order - 0.12,
      level + order,
      d1 + 1,
      d2 - 1,
      warm,
      light,
    )
    const bays = Math.round((d2 - d1) / 8),
      bay = (d2 - d1) / bays
    for (let i = 0; i <= bays; i++) {
      const d = d1 + i * bay
      const inset = Math.min(Math.max(d, d1 + 1.1), d2 - 1.1)
      if (round) {
        drum(s * 61, level + 0.32, inset, 0.95, order - 0.32, tint)
        drum(s * 61, level + 0.32, inset, 1.15, 0.5, tint)
        drum(s * 61, level + order - 0.5, inset, 1.15, 0.5, tint)
      } else
        block(
          s * 60.1,
          s * 61.9,
          level + 0.32,
          level + order,
          inset - 0.9,
          inset + 0.9,
          tint,
        )
      // Stone fins carry the rhythm of the colonnade up the facade.
      block(
        s * 63.7,
        s * 64.6,
        level + order + 2.2,
        top,
        inset - 0.45,
        inset + 0.45,
        tint,
      )
    }
    for (let y = level + order + 2.2 + 4; y < top - 1; y += 4)
      block(s * 64.2, s * 64.62, y - 0.2, y + 0.2, d1 + 1, d2 - 1, tint)
    block(s * 63.2, s * (65 + depth), top, top + 1.1, d1, d2, tint)
    block(
      s * 63.3,
      s * 63.4,
      top + 0.2,
      top + 0.42,
      d1 + 1,
      d2 - 1,
      warm,
      light,
    )
    block(
      s * 66,
      s * (62 + depth),
      top + 1.1,
      top + 1.2,
      d1 + 2,
      d2 - 2,
      lawn,
      simple,
    )
    hedge(s * 66, top + 1.1, Z((d1 + d2) / 2), d2 - d1 - 6, 1.5)
    for (let d = d1 + 8; d < d2 - 6; d += 13)
      tree(s * (70 + rand() * 8), top + 1.1, Z(d), 1.4 + rand() * 0.8)
    const mid = (d1 + d2) / 2,
      far = 62 + depth
    const pavilion = Math.min(20, (d2 - d1) / 2 - 12)
    block(
      s * 84,
      s * (far - 8),
      top + 1.1,
      top + 6.5,
      mid - pavilion,
      mid + pavilion,
      0xffffff,
      glass,
    )
    block(
      s * 82,
      s * (far - 6),
      top + 6.5,
      top + 7.1,
      mid - pavilion - 2,
      mid + pavilion + 2,
      tint,
    )
    // Paths, skylights and planting break up the roof garden.
    block(s * 76, s * 78.4, top + 1.2, top + 1.26, d1 + 3, d2 - 3, sand)
    for (let d = d1 + 14; d < d2 - 10; d += 28) {
      if (Math.abs(d - mid) < pavilion + 6) continue
      block(
        s * 66,
        s * (far - 2),
        top + 1.2,
        top + 1.26,
        d - 1.2,
        d + 1.2,
        sand,
      )
      block(
        s * 92,
        s * (far - 12),
        top + 1.1,
        top + 2.3,
        d + 6,
        d + 16,
        0xffffff,
        glass,
      )
      block(
        s * 91,
        s * (far - 11),
        top + 2.3,
        top + 2.6,
        d + 5.4,
        d + 16.6,
        tint,
      )
      for (let k = 0; k < 5; k++)
        crown(
          s * (82 + rand() * (depth - 28)),
          d - 5 - rand() * 9,
          top + 1.1,
          3 + rand() * 2.4,
          true,
        )
    }
    return top
  }
  for (const s of sides) {
    frontage(s, 5, 138, 33, 9, 4, ivory, false)
    frontage(s, 154, 398, 39, 11, 3, sand, true)
    frontage(s, 416, 468, 46, 9, 5, ivory, false)
    frontage(s, 586, 638, 46, 9, 5, ivory, false)
  }

  // Gatehouses close the gaps beside each flight and receive the bridges.
  for (const s of sides) {
    for (const [d1, d2, top] of [
      [138, 154, 61],
      [398, 416, 69],
    ]) {
      block(s * 59.2, s * 104, -2, top, d1, d2, ivory)
      block(s * 58.9, s * 105, top, top + 1.2, d1 - 0.5, d2 + 0.5, sand)
      block(
        s * 59.1,
        s * 59.2,
        top - 6,
        top - 1.5,
        d1 + 3,
        d2 - 3,
        0xffc47c,
        light,
      )
    }
    block(s * 59.2, s * 110, -2, 58.3, 638, 688, ivory)
    block(s * 62, s * 108, 58.3, 58.42, 641, 686, lawn, simple)
    hedge(s * 61.5, 58.3, Z(663), 44, 1.3)
    for (let d = 646; d < 686; d += 9)
      for (const x of [72, 88, 102]) crown(s * x, d, 58.3, 4 + rand() * 2, true)
  }

  // Twin civic halls face each other across the plaza behind giant porticos.
  for (const s of sides) {
    const level = 46,
      order = 25,
      d1 = 470,
      d2 = 584
    block(s * 59.2, s * 70, level - 1, level + 0.9, d1, d2, ivory)
    block(s * 58.9, s * 59.2, level - 1, level + 0.45, d1, d2, ivory)
    block(s * 70, s * 170, -2, level + order + 6, d1, d2, sand)
    block(
      s * 69.4,
      s * 70,
      level + 0.9,
      level + order,
      d1 + 6,
      d2 - 6,
      0xffffff,
      glass,
    )
    block(
      s * 59.4,
      s * 73,
      level + order,
      level + order + 6,
      d1 - 2,
      d2 + 2,
      ivory,
    )
    block(
      s * 59.3,
      s * 59.42,
      level + order + 2.2,
      level + order + 2.9,
      d1 + 4,
      d2 - 4,
      bronze,
      alloy,
    )
    block(
      s * 60,
      s * 69.3,
      level + order - 0.14,
      level + order,
      d1 + 2,
      d2 - 2,
      warm,
      light,
    )
    block(
      s * 58.6,
      s * 74,
      level + order + 6,
      level + order + 7.2,
      d1 - 3,
      d2 + 3,
      ivory,
    )
    for (let i = 0; i < 8; i++) {
      const d = d1 + 8 + (i * (d2 - d1 - 16)) / 7
      drum(s * 63.2, level + 0.9, d, 1.9, order - 0.9, ivory)
      drum(s * 63.2, level + 0.9, d, 2.4, 1.1, ivory)
      drum(s * 63.2, level + order - 1.2, d, 2.4, 1.2, ivory)
    }
    // Tall bronze doors and the lit vestibule behind them.
    for (const d of [505, 527, 549]) {
      block(
        s * 69.1,
        s * 69.5,
        level + 0.9,
        level + 15,
        d - 4.2,
        d + 4.2,
        0x6b4a2c,
        alloy,
      )
      block(
        s * 69,
        s * 69.14,
        level + 0.9,
        level + 13.6,
        d - 0.07,
        d + 0.07,
        0xffc47c,
        light,
      )
      block(
        s * 69,
        s * 69.14,
        level + 15,
        level + 15.3,
        d - 4.4,
        d + 4.4,
        0xffc47c,
        light,
      )
    }
    const top = level + order + 7.2
    if (s < 0) {
      // The assembly chamber rises as a drum and dome.
      drum(s * 122, top, 527, 39, 13, ivory)
      drum(s * 122, top + 13, 527, 40.5, 1.6, sand)
      for (let i = 0; i < 28; i++) {
        const a = (i * Math.PI) / 14
        drum(
          s * 122 + 39.2 * Math.sin(a),
          top + 1,
          527 + 39.2 * Math.cos(a),
          1,
          11.6,
          sand,
        )
      }
      const shell = new T.Mesh(
        new T.SphereGeometry(38, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2),
        new T.MeshStandardMaterial({
          color: 0x9fbdb4,
          roughness: 0.52,
          metalness: 0.25,
        }),
      )
      shell.scale.y = 0.74
      shell.position.set(s * 122, top + 14.6, Z(527))
      shell.castShadow = true
      scene.add(shell)
      drum(s * 122, top + 41.8, 527, 5.4, 4.6, 0xfff2cb, light)
      drum(s * 122, top + 46.4, 527, 6.2, 1.1, bronze, alloy)
      drum(s * 122, top + 47.5, 527, 0.4, 13, bronze, alloy)
    } else {
      // The archive opposite steps back to a glazed lantern.
      let w = 78,
        y = top
      for (let k = 0; k < 4; k++) {
        const h = 16 - k * 2
        block(
          s * (122 - w / 2),
          s * (122 + w / 2),
          y,
          y + h,
          527 - w / 2,
          527 + w / 2,
          k % 2 ? 0xffffff : ivory,
          k % 2 ? glass : stone,
        )
        block(
          s * (122 - w / 2 - 1),
          s * (122 + w / 2 + 1),
          y + h,
          y + h + 1,
          527 - w / 2 - 1,
          527 + w / 2 + 1,
          sand,
        )
        y += h + 1
        w -= 17
      }
      block(s * 116, s * 128, y, y + 10, 521, 533, 0xfff2cb, light)
      block(s * 115, s * 129, y + 10, y + 11, 520, 534, bronze, alloy)
      block(s * 121.6, s * 122.4, y + 11, y + 25, 526.6, 527.4, bronze, alloy)
    }
  }

  // Covered bridges cross the axis above the first two flights.
  for (const [d, y] of [
    [146, 52.5],
    [407, 60.5],
  ]) {
    block(-64.5, 64.5, y, y + 0.9, d - 3.2, d + 3.2, ivory)
    block(-64.5, 64.5, y + 0.9, y + 4.2, d - 2.8, d + 2.8, 0xffffff, glass)
    block(-64.5, 64.5, y + 4.2, y + 4.8, d - 3.4, d + 3.4, ivory)
    block(-62, 62, y - 0.12, y, d - 0.3, d + 0.3, warm, light)
    for (let i = -8; i < 8; i++) {
      const point = (t: number) => [t * 7.5, y - 9.5 * (t / 8) ** 2]
      const [x1, y1] = point(i),
        [x2, y2] = point(i + 1)
      for (const dz of [-2.9, 2.9])
        box(
          (x1 + x2) / 2,
          (y1 + y2) / 2 - 0.5,
          Z(d + dz),
          Math.hypot(x2 - x1, y2 - y1) + 0.2,
          1,
          0.7,
          ivory,
          stone,
          Math.atan2(y2 - y1, x2 - x1),
        )
    }
  }

  // Star Terrace: glass lounges with deep eaves and planted roofs.
  for (const s of sides) {
    block(s * 59.2, s * 116, -2, 58.3, 688, 838, ivory)
    block(s * 66, s * 112, 58.3, 64.6, 694, 832, 0xffffff, glass)
    block(s * 59.6, s * 115, 64.6, 65.5, 690, 836, ivory)
    block(s * 59.5, s * 59.62, 64.8, 65.1, 692, 834, bronze, alloy)
    block(s * 60.5, s * 65.6, 64.48, 64.6, 692, 834, warm, light)
    for (let d = 692; d <= 834; d += 11.8)
      drum(s * 61.4, 58.3, d, 0.34, 6.3, bronze, alloy)
    block(s * 74, s * 108, 65.5, 70.8, 716, 810, 0xffffff, glass)
    block(s * 70, s * 111, 70.8, 71.5, 712, 814, ivory)
    block(s * 70.5, s * 73.6, 70.68, 70.8, 714, 812, warm, light)
    hedge(s * 62.5, 65.5, Z(763), 138, 1.2)
    for (let d = 698; d < 712; d += 5) tree(s * 68, 65.5, Z(d), 1.2)
    for (let d = 816; d < 832; d += 5) tree(s * 68, 65.5, Z(d), 1.2)
    // Parasols on the open roof terrace.
    for (let d = 722; d < 806; d += 9) {
      block(s * 66.9, s * 67.1, 65.5, 68.2, d - 0.1, d + 0.1, iron, alloy)
      block(
        s * 65,
        s * 69,
        68.2,
        68.36,
        d - 2,
        d + 2,
        d % 2 ? 0xd9683d : 0xf2e6cf,
      )
    }
  }

  // Dining terraces: timber decks behind a rail, set with tables and parasols.
  const timber = 0x8a6240
  for (const [cx, cd, w, l] of dining)
    for (const s of sides) {
      const x1 = s * cx - w / 2,
        x2 = s * cx + w / 2,
        d1 = cd - l / 2,
        d2 = cd + l / 2,
        y = 58.16
      block(x1, x2, 57.9, y, d1, d2, timber)
      for (const x of [x1 + 0.1, x2 - 0.1]) fence(x, d1 + 0.1, x, d2 - 0.1, y)
      for (const d of [d1 + 0.1, d2 - 0.1]) fence(x1 + 0.1, d, x2 - 0.1, d, y)
      for (const x of [x1 + 0.7, x2 - 0.7]) {
        block(x - 0.4, x + 0.4, y, y + 0.55, d1 + 0.8, d2 - 0.8, ivory)
        hedge(x, y + 0.55, Z(cd), l - 2, 0.5)
      }
      for (let d = d1 + 3.6, i = 0; d < d2 - 3; d += 4.6, i++) {
        for (const x of [s * cx - 1.9, s * cx + 1.9]) {
          drum(x, y, d, 0.07, 0.72, iron, alloy)
          drum(x, y + 0.72, d, 0.56, 0.05, 0xf3eee4, alloy)
          drum(x, y + 0.78, d, 0.06, 0.12, 0xffc98a, light)
          for (const [dx, dd] of [
            [-0.9, 0],
            [0.9, 0],
            [0, -0.9],
            [0, 0.9],
          ]) {
            drum(x + dx, y, d + dd, 0.2, 0.46, timber, alloy)
            if (dd)
              block(
                x - 0.2,
                x + 0.2,
                y + 0.46,
                y + 0.9,
                d + dd * 1.2 - 0.03,
                d + dd * 1.2 + 0.03,
                timber,
              )
          }
        }
        // One parasol shades each pair of tables.
        const x = s * cx
        block(x - 0.06, x + 0.06, y, y + 2.9, d - 0.06, d + 0.06, iron, alloy)
        block(
          x - 3.4,
          x + 3.4,
          y + 2.9,
          y + 3.02,
          d - 1.9,
          d + 1.9,
          i % 2 ? 0xd9683d : 0xf2e6cf,
        )
        block(
          x - 3.2,
          x + 3.2,
          y + 2.86,
          y + 2.9,
          d - 0.05,
          d + 0.05,
          warm,
          light,
        )
      }
    }

  // Outer rows lean with the hull, so each one is set out in a radial frame.
  function radial(arc: number, d: number) {
    const a = arc / R
    return (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      depth: number,
      color: number,
      material: T.Material = stone,
    ) =>
      box(
        (R - y) * Math.sin(a) + x * Math.cos(a),
        R - (R - y) * Math.cos(a) + x * Math.sin(a),
        Z(d) + z,
        w,
        h,
        depth,
        color,
        material,
        a,
      )
  }
  const taken: number[][] = []
  for (const s of sides) {
    // Garden terraces step down from the halls toward the parkland.
    for (const [d1, d2, level] of [
      [8, 136, 30],
      [158, 276, 34],
      [282, 396, 34],
      [600, 686, 38],
      [700, 836, 40],
    ]) {
      const at = radial(s * 176, (d1 + d2) / 2)
      const length = d2 - d1
      taken.push([176, (d1 + d2) / 2, 66, length])
      for (let k = 0; k < 3; k++) {
        const x = s * (-22 + k * 22),
          top = level - k * 9
        at(x, top / 2, 0, 22, top, length, 0xffffff, glass)
        at(x, top + 0.5, 0, 23.4, 1, length + 1.4, ivory)
        at(x, top + 1.06, 0, 20, 0.12, length - 2, lawn, simple)
        for (let t = -length / 2 + 6; t < length / 2 - 4; t += 9.5) {
          at(x - s * 11.3, top / 2 + 1, t, 0.8, top + 2, 1.5, ivory)
          crown(s * 176 + x + s * 2, (d1 + d2) / 2 - t, top + 1, 3 + rand() * 2)
        }
      }
    }
    // Towers close the skyline behind them.
    for (const [arc, d, h, style] of [
      [246, 40, 120, 0],
      [288, 150, 196, 1],
      [240, 250, 148, 2],
      [300, 360, 236, 0],
      [232, 452, 110, 1],
      [296, 560, 178, 2],
      [240, 664, 132, 0],
      [300, 770, 96, 1],
    ]) {
      const at = radial(s * arc, d)
      taken.push([arc, d, 60, 64])
      at(0, 4, 0, 62, 8, 62, sand)
      at(0, 8.1, 0, 58, 0.2, 58, lawn, simple)
      const tiers = style === 1 ? 3 : 1
      let base = 8,
        w = 36
      for (let k = 0; k < tiers; k++) {
        const part = h / tiers
        if (style === 2) {
          for (const dz of [-13, 13]) {
            at(0, base + part / 2, dz, w, part, 20, 0xffffff, glass)
            at(0, base + part + 1, dz, w + 2, 2, 22, ivory)
          }
          for (let y = base + 36; y < base + part - 10; y += 44)
            at(0, y, 0, 12, 5, 8, 0xffffff, glass)
        } else {
          at(0, base + part / 2, 0, w, part, w, 0xffffff, glass)
          at(0, base + part + 1, 0, w + 3, 2, w + 3, k % 2 ? sand : ivory)
          at(0, base + part + 0.2, 0, w + 3.2, 0.3, w + 3.2, warm, light)
        }
        const reach = style === 2 ? 23.5 : w / 2
        for (const dx of [-1, 1])
          for (const dz of [-1, 1]) {
            at((dx * w) / 2, base + part / 2, dz * reach, 3, part, 3, ivory)
            at(
              (dx * w) / 2 + dx * 0.5,
              base + part / 2,
              (dz * reach) / 3,
              1.1,
              part,
              0.9,
              ivory,
            )
            at(
              (dx * w) / 3,
              base + part / 2,
              dz * (reach + 0.5),
              0.9,
              part,
              1.1,
              ivory,
            )
          }
        base += part + 2
        w -= 8
      }
      at(0, base + 5, 0, 12, 10, 12, 0x50616a)
      at(0, base + 22, 0, 0.8, 24, 0.8, iron, alloy)
      at(0, base + 34.5, 0, 1.2, 1.2, 1.2, 0xff6136, light)
    }
  }
  // Parkland fills the ground between the outer rows.
  for (let i = 0; i < 3200 && canopy.count < 1500; i++) {
    const arc = 122 + rand() * 250,
      d = rand() * 850 - 30
    if (
      taken.some(
        ([ta, td, w, l]) =>
          Math.abs(arc - ta) < w / 2 + 3 && Math.abs(d - td) < l / 2 + 3,
      ) ||
      (arc < 152 && d > 0) ||
      Math.sin(arc * 0.07) + Math.sin(d * 0.045) < -0.7
    )
      continue
    crown((i % 2 ? 1 : -1) * arc, d, 3, 5 + rand() * 7)
  }
  scene.add(canopy)

  const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 28)
  for (const [material, items] of rounds) {
    const mesh = new T.InstancedMesh(cylinder, material, items.length)
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(color))
    })
    mesh.castShadow = mesh.receiveShadow =
      material !== jets && material !== light
    scene.add(mesh)
  }
}

// Still water with a true planar reflection of the halls, bridges and dome.
export function reflectingPool(
  scene: T.Scene,
  normals: T.Texture,
  sun: T.DirectionalLight,
) {
  const length = pool.end - pool.start
  const water = new Water(new T.PlaneGeometry(pool.half * 2, length), {
    textureWidth: 768,
    textureHeight: 768,
    waterNormals: normals,
    waterColor: 0x0f4a55,
    sunDirection: sun.position.clone().normalize(),
    distortionScale: 0.42,
    fog: true,
  })
  water.material.uniforms.size.value = 9
  water.rotation.x = -Math.PI / 2
  water.position.set(0, pool.level, Z((pool.start + pool.end) / 2))
  scene.add(water)
  return water
}
