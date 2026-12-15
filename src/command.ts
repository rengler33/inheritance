import * as T from 'three'
import { bridge, terraces, stations, deckLevel } from './ship'
import { lines, trains, schedule } from './timetable'
import { daylight, displayTime } from './clock'

function instrument(transit: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 320
  const c = canvas.getContext('2d')!
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  const ice = '#8ffaff',
    gold = '#ffbb77'
  function label(
    text: string,
    x: number,
    y: number,
    size = 24,
    color = '#c5efff',
  ) {
    c.fillStyle = color
    c.font = '500 ' + size + 'px monospace'
    c.fillText(text, x, y)
  }
  function draw(time: number, minutes: number, running: boolean) {
    c.fillStyle = '#04121e'
    c.fillRect(0, 0, 1024, 320)
    c.fillStyle = '#153345'
    c.fillRect(0, 0, 1024, 56)
    label(
      transit ? '02   /   TRANSIT CONTROL' : '01   /   HABITAT SYSTEMS',
      24,
      38,
      27,
      ice,
    )
    label('●  LIVE', 858, 38, 24, gold)
    if (transit) {
      trains.forEach((_, i) => {
        const s = schedule(i, time),
          line = lines[s.line]
        const y = 99 + i * 48
        label(
          line.name.toUpperCase() + ' 0' + (i + 1),
          24,
          y,
          23,
          s.line ? ice : gold,
        )
        label(
          (s.parked ? 'AT   ' : 'TO   ') +
            line.stops[s.parked ? s.stop : s.next],
          230,
          y,
        )
        c.fillStyle = '#275364'
        c.fillRect(590, y - 11, 265, 4)
        c.fillStyle = ice
        c.fillRect(590 + 265 * (s.position / 4) - 5, y - 18, 10, 18)
        label(Math.ceil(s.remaining) + ' s', 905, y)
      })
    } else {
      label(displayTime(minutes), 30, 184, 102)
      label('HABITAT TIME', 35, 229, 26, ice)
      c.fillStyle = '#194454'
      c.fillRect(32, 246, 342, 58)
      label(running ? 'Ⅱ  HOLD TIME' : '▶  AUTO CYCLE', 65, 285, 30, gold)
      label('AXIAL LIGHT', 450, 111, 24, ice)
      label(Math.round(daylight(minutes).day * 100) + '%', 875, 111, 28, gold)
      for (let i = 0; i < 96; i++) {
        const height = daylight(i * 15).day * 86 + 4
        c.fillStyle = i <= minutes / 15 ? ice : '#25485b'
        c.fillRect(450 + i * 5.5, 232 - height, 4, height)
      }
      c.fillStyle = gold
      c.fillRect(450 + (528 * minutes) / 1440, 133, 4, 106)
      label('00         06         12         18', 450, 266, 20)
      label('CLICK GRAPH TO SET TIME', 450, 302, 21, ice)
    }
    map.needsUpdate = true
  }
  return { draw, material }
}

export function commandDeck(scene: T.Scene) {
  const room = new T.Group()
  room.position.set(0, bridge.height, bridge.z)
  scene.add(room)

  const metal = (color: number) =>
    new T.MeshStandardMaterial({ color, roughness: 0.76, metalness: 0.36 })
  const dark = metal(0x14212b),
    steel = metal(0x455362),
    shell = metal(0xa4adb0),
    brass = metal(0xaf7244)
  const lamps = [0xbffaff, 0xffb568, 0xfff1da].map(
    (color) => new T.MeshBasicMaterial({ color, toneMapped: false }),
  )
  const [cyan, amber, white] = lamps
  const cube = new T.BoxGeometry()
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    rx = 0,
  ) {
    const mesh = new T.Mesh(cube, m)
    mesh.scale.set(w, h, d)
    mesh.position.set(x, y, z)
    mesh.rotation.x = rx
    room.add(mesh)
    return mesh
  }
  const { front, width } = bridge
  const span = width * 2
  // Keep the panel seams and inset guide lights flush with each ramp.
  for (let i = 1; i < terraces.length; i++) {
    const [a, low] = terraces[i - 1],
      [b, high] = terraces[i]
    const angle = -Math.atan2(high - low, b - a),
      length = Math.hypot(b - a, high - low)
    function inset(
      x: number,
      y: number,
      t: number,
      w: number,
      h: number,
      d: number,
      m: T.Material,
    ) {
      box(
        x,
        low + y * Math.cos(angle) - t * Math.sin(angle),
        a + t * Math.cos(angle) + y * Math.sin(angle),
        w,
        h,
        d,
        m,
        angle,
      )
    }
    inset(0, -0.42, length / 2, span, 0.8, length, dark)
    const count = Math.round(length / 3)
    for (let k = 0; k < count; k++) {
      const t = (length * (k + 0.5)) / count
      for (let j = -15; j < 15; j++) {
        inset(
          4 * j + 2,
          -0.06,
          t,
          3.975,
          0.12,
          length / count - 0.026,
          Math.abs(4 * j + 2) < 4 ? dark : steel,
        )
      }
    }
    for (const side of [-1, 1]) {
      for (const x of [3.72, 8, 19.75, 38, 53]) {
        if (i === 3 && x < 10) continue
        inset(x * side, 0.006, length / 2, 0.24, 0.012, length, dark)
        inset(
          x * side,
          0.017,
          length / 2,
          0.052,
          0.012,
          length,
          x === 3.72 ? amber : cyan,
        )
      }
      for (let j = 0; j < length - 0.4; j += 1) {
        if (i !== 3)
          inset(side * 3.45, 0.01, j + 0.34, 0.28, 0.018, 0.048, brass)
        if (high > low)
          inset(side * 31, 0.011, j + 0.34, 53, 0.018, 0.07, steel)
      }
      inset(side * (width - 0.56), 0.48, length / 2, 0.86, 1, length, dark)
      inset(side * (width - 1.01), 0.74, length / 2, 0.05, 0.06, length, amber)
    }
  }
  // Flush compass rose at the intersection of the two main aisles.
  for (const [r, w, m] of [
    [7.6, 0.09, brass],
    [7.23, 0.038, cyan],
    [5.8, 0.025, brass],
    [2, 0.055, amber],
  ] as const) {
    const ring = new T.Mesh(new T.RingGeometry(r - w, r, 192), m)
    ring.rotation.x = -Math.PI / 2
    ring.position.y = deckLevel(0) + 0.026
    room.add(ring)
  }
  for (let i = 0; i < 120; i++) {
    const a = (i * Math.PI) / 60
    box(
      6.74 * Math.sin(a),
      deckLevel(0) + 0.018,
      6.74 * Math.cos(a),
      0.045,
      0.024,
      i % 10 === 0 ? 0.87 : 0.27,
      i % 10 === 0 ? amber : brass,
    ).rotation.y = a
  }
  box(0, 0.39, front, span, 0.78, 0.56, dark)
  box(0, 0.79, front, span, 0.075, 0.62, shell)
  box(0, 0.66, front + 0.3, span, 0.046, 0.045, cyan)
  // The command terraces are an open spur of the bow promenade.
  box(0, -2, 0, span, 3.1, 80, dark)
  for (const side of [-1, 1]) {
    for (const z of [-21, 9]) {
      const level = deckLevel(z)
      box(side * 54, level + 15, z, 1.2, 30, 1.5, steel)
      box(side * 54, level + 15, z + 0.8, 0.24, 29, 0.15, amber)
      box(side * 40, level + 30, z, 30, 1.3, 1.6, shell)
      box(side * 40, level + 29.3, z, 29, 0.14, 0.65, white)
      box(side * 50, level + 26, z, 1, 11, 1, brass).rotation.z =
        (side * Math.PI) / 4
    }
    // Cantilever trusses tie the open deck back to the promenade.
    for (const x of [16, 53]) {
      box(side * x, -7, 1, 2.8, 2, 82, steel)
      box(side * x, -8.06, 1, 0.24, 0.12, 82, cyan)
      for (let i = 0; i < 8; i++) {
        const z = front + 5 + i * 10
        const h = deckLevel(z) + 6
        box(
          side * x,
          h / 2 - 6,
          z,
          1.2,
          1.3,
          Math.hypot(10, h),
          steel,
          (i % 2 ? 1 : -1) * Math.atan2(h, 10),
        )
      }
      box(side * x, 0, 40, 3, 16, 3, steel)
    }
  }
  const controls = new Set<T.Mesh>()
  const panels = [instrument(false), instrument(true)]
  for (const side of [-1, 1]) {
    const panel = panels[side > 0 ? 1 : 0]
    // Overhead repeaters hang above the outer aisles.
    for (const z of [-21, 9]) {
      const roof = deckLevel(z) + 30
      const x = side * 35,
        y = z < 0 ? 15 : 22
      for (const dx of [-8, 8]) {
        box(x + dx, (roof + y) / 2, z, 0.52, roof - y, 0.68, steel)
        box(x + dx, (roof + y) / 2, z + 0.36, 0.09, roof - y, 0.08, amber)
      }
      box(x, y, z, 21, 7.3, 1.05, dark)
      for (const dx of [-8, 8])
        box(x + dx, y, z - 0.58, 0.58, 7.28, 0.18, steel)
      for (let k = 0; k < 12; k++)
        box(x, y - 2.75 + k * 0.5, z - 0.58, 14, 0.18, 0.16, steel)
      box(x, y - 3.72, z, 21, 0.17, 1.16, shell)
      box(x, y - 3.84, z, 19, 0.07, 0.18, cyan)
      const screen = new T.Mesh(new T.PlaneGeometry(20, 6.25), panel.material)
      screen.position.set(x, y, z + 0.55)
      room.add(screen)
      if (side < 0) controls.add(screen)
    }
    for (const { z, columns } of stations)
      for (const column of columns) {
        const x = side * column
        const base = deckLevel(z)
        box(x, base + 0.11, z, 3.86, 0.22, 1.34, dark)
        box(x, base + 0.24, z, 3.61, 0.04, 1.2, cyan)
        box(x, base + 0.55, z, 3.55, 0.6, 1.17, steel)
        box(x, base + 0.82, z, 3.92, 0.16, 1.46, shell)
        box(x, base + 0.916, z, 3.83, 0.05, 1.4, dark)
        box(x, base + 1.4, z - 0.27, 3.76, 1.2, 0.18, dark, -0.37)
        const display = new T.Mesh(
          new T.PlaneGeometry(3.56, 1.11),
          panel.material,
        )
        display.rotation.x = -0.37
        display.position.set(x, base + 1.44, z - 0.17)
        room.add(display)
        if (side < 0) controls.add(display)
        for (const s of [-1, 1]) {
          box(
            x + s * 1.92,
            base + 1.4,
            z - 0.27,
            0.095,
            1.26,
            0.25,
            shell,
            -0.37,
          )
          box(
            x + s * 1.92,
            base + 1.44,
            z - 0.14,
            0.055,
            0.66,
            0.02,
            amber,
            -0.37,
          )
        }
        for (let i = 0; i < 16; i++)
          box(
            x - 1.68 + i * 0.222,
            base + 0.95,
            z + 0.42,
            0.17,
            0.023,
            0.075,
            i % 5 === 0 ? amber : i % 3 === 0 ? cyan : steel,
          )
      }
  }
  // Batch the fixed fittings, leaving the live displays independent.
  for (const mat of [dark, steel, shell, brass, ...lamps]) {
    const parts = room.children.filter(
      (p): p is T.Mesh =>
        p instanceof T.Mesh && p.geometry === cube && p.material === mat,
    )
    const batch = new T.InstancedMesh(cube, mat, parts.length)
    parts.forEach((p, i) => {
      p.updateMatrix()
      batch.setMatrixAt(i, p.matrix)
      room.remove(p)
    })
    room.add(batch)
  }
  // Use local material brightness so dimming never changes the rest of the ship.
  const surfaces = [steel, dark, brass, shell]
  const finishes = surfaces.map((m) => m.color.clone())
  for (const m of [...surfaces, ...lamps, ...panels.map((p) => p.material)])
    m.fog = false
  const colors = lamps.map((m) => m.color.clone())
  let last = -1,
    clock = -1
  function interact(
    camera: T.Camera,
    pointer: T.Vector2,
    clockControl: ReturnType<typeof import('./clock').setupClock>,
  ) {
    const ray = new T.Raycaster()
    ray.setFromCamera(pointer, camera)

    const hit = ray
      .intersectObjects(room.children, false)
      .find((h) => h.object instanceof T.Mesh)
    if (!hit?.uv || !controls.has(hit.object as T.Mesh)) return false
    const x = hit.uv.x * 1024,
      y = (1 - hit.uv.y) * 320
    if (x >= 450 && x <= 978 && y >= 128 && y <= 268)
      clockControl.set(Math.min(1439, Math.floor(((x - 450) * 1440) / 528)))
    else if (x >= 32 && x <= 374 && y >= 246 && y <= 304) clockControl.toggle()
    else return false
    last = -1
    return true
  }
  function update(
    time: number,
    minutes: number,
    dim: boolean,
    running: boolean,
    cameraDistance: number,
  ) {
    if (cameraDistance > 1800 && last >= 0) return
    if (last !== Math.floor(time * 4) || clock !== Math.floor(minutes)) {
      panels.forEach((p) => p.draw(time, minutes, running))
      last = Math.floor(time * 4)
      clock = Math.floor(minutes)
    }
    surfaces.forEach((m, i) => {
      m.color.copy(finishes[i]).multiplyScalar(dim ? 0.025 : 0.38)
      m.emissive.copy(finishes[i]).multiplyScalar(dim ? 0.009 : 0.058)
    })
    panels.forEach((p) => p.material.color.setScalar(dim ? 0.028 : 1))
    lamps.forEach((m, i) =>
      m.color.copy(colors[i]).multiplyScalar(dim ? 0.022 : 1),
    )
  }
  return { update, interact }
}
