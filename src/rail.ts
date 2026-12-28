import { air } from './sky'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ship } from './ship'
import { gateAt, lifts, ringGateAt } from './zones'
import {
  lines,
  trains,
  schedule,
  expressZ,
  ringFloor,
  junction,
  type Station,
} from './timetable'

export const expressFloor = ship.radius - ship.spineRadius - 100
const R = ship.radius,
  radius = R - ringFloor + 1,
  ringZ = expressZ(junction)
const steel = 0x22343e,
  silver = 0x9eafb5,
  ivory = 0xeeeae1,
  black = 0x0d1a23
// Track-local X points along the route, Y toward the axis, Z onto the platform.
export function railFrame(line: number, position: number, along = 0) {
  const frame = new T.Matrix4()
  if (line === 0) {
    const a = (position * Math.PI) / 2 + along / radius
    frame
      .makeRotationZ(a)
      .setPosition(radius * Math.sin(a), R - radius * Math.cos(a), ringZ)
  } else
    frame
      .makeRotationY(Math.PI / 2)
      .setPosition(-16, expressFloor - 1, expressZ(position) - along)
  return frame
}
const solid = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.55,
  metalness: 0.18,
})
// Approximate spill from the ceiling strips in each car or platform's local frame.
solid.onBeforeCompile = (shader) => {
  shader.uniforms.night = air.night
  shader.vertexShader =
    'varying vec3 railLocal;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    railLocal=position;
  `,
    )
  shader.fragmentShader =
    'varying vec3 railLocal; uniform float night;\n' +
    shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
    #include <emissivemap_fragment>
    float z=railLocal.z;
    float lampDist=min(abs(z-6.),min(abs(z-2.),abs(z-10.)));
    float platformSpill=.31*exp(-lampDist*lampDist*.14)*step(2.1,z)*step(z,12.5);
    float cabinSpill=.65*exp(-z*z*.22)*step(abs(railLocal.x),9.4)*step(abs(z),2.1);
    totalEmissiveRadiance+=night*diffuseColor.rgb*vec3(1.,.84,.62)*(platformSpill+cabinSpill);
  `,
    )
}
const lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const pane = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.18,
  depthWrite: false,
})
// Batch each static structure or moving car into one draw per material.
function assembly() {
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    mat: T.Material = solid,
    tilt = 0,
  ) {
    const g = new T.BoxGeometry(w, h, d)
    g.rotateZ(tilt)
    g.translate(x, y, z)
    const c = new T.Color(color)
    const tint = new T.BufferAttribute(
      new Float32Array(g.attributes.position.count * 3),
      3,
    )
    for (let i = 0; i < tint.count; i++) tint.setXYZ(i, c.r, c.g, c.b)
    g.setAttribute('color', tint)
    if (!parts.has(mat)) parts.set(mat, [])
    parts.get(mat)!.push(g)
  }
  function finish() {
    const group = new T.Group()
    for (const [material, geos] of parts) {
      const mesh = new T.Mesh(mergeGeometries(geos), material)
      mesh.receiveShadow = material === solid
      group.add(mesh)
    }
    return group
  }
  return { box, finish }
}
function carriage(accent: number) {
  const { box, finish } = assembly()
  box(0, 0.55, 0, 18.5, 0.74, 3.86, steel)
  box(0, 0.93, 0, 18.5, 0.12, 3.86, 0x675449)
  box(0, 4.27, 0, 18.4, 0.31, 3.92, ivory)
  box(0, 4.48, 0, 16, 0.18, 3.25, silver)
  box(0, 4.08, 0, 17.8, 0.09, 1.55, 0xffefce, lit)
  for (const sign of [-1, 1]) {
    box(0, 1.29, sign * 1.94, 18.5, 0.76, 0.16, ivory)
    box(0, 1.45, sign * 2.03, 18.5, 0.24, 0.04, accent, lit)
    box(0, 3.96, sign * 1.94, 18.5, 0.36, 0.15, black)
    box(0, 3.92, sign * 2.025, 18.5, 0.075, 0.035, accent, lit)
    box(0, 2.72, sign * 1.95, 18.15, 2.15, 0.02, 0x387d91, pane)
    for (let i = -9; i <= 9; i += 3)
      box(i, 2.7, sign * 1.94, 0.14, 2.28, 0.16, steel)
    for (const i of [-4.5, 0, 4.5]) {
      box(i, 1.29, sign * 1.45, 2.64, 0.42, 0.72, 0x36616a)
      box(i, 1.73, sign * 1.78, 2.64, 0.8, 0.16, 0x28535a)
      box(i, 1.52, sign * 1.45, 2.6, 0.09, 0.72, 0x64949b)
    }
    // The observation window has a recessed sill and reading rail.
    box(sign * 8.91, 1.48, 0, 0.53, 0.22, 3.72, steel)
    box(sign * 8.88, 1.62, 0, 0.62, 0.065, 3.74, 0xad8057)
    box(sign * 8.59, 1.475, 0, 0.03, 0.025, 3.51, accent, lit)
    box(sign * 8.93, 3.94, 0, 0.53, 0.22, 3.76, steel)
    box(sign * 8.64, 3.87, 0, 0.065, 0.04, 3.57, 0xfff2cb, lit)
    box(0, 1.64, sign * 1.84, 18.25, 0.08, 0.27, 0xad8057)
    box(0, 1.56, sign * 1.7, 18.25, 0.022, 0.03, accent, lit)
    box(sign * 9.19, 1.22, 0, 0.24, 0.7, 3.94, ivory)
    box(sign * 9.11, 2.73, 0, 0.035, 2.34, 3.78, 0x387d91, pane)
    box(sign * 9.21, 3.98, 0, 0.18, 0.38, 3.98, black)
    box(sign * 9.33, 1.3, 0, 0.05, 0.13, 3.7, 0xfff5ce, lit)
    box(sign * 9.32, 0.8, 0, 0.44, 0.46, 3.51, steel)
    for (const k of [-1, 1])
      box(sign * 9.11, 2.7, k * 1.86, 0.29, 2.6, 0.19, steel)
  }
  return finish()
}
function signboard(station: Station) {
  const { line, stop } = station
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 192
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#10232f'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.fillStyle = line ? '#46d6da' : '#f3a340'
  ctx.fillRect(0, 0, 15, 192)
  ctx.font = 'bold 36px monospace'
  ctx.fillText(lines[line].name.toUpperCase() + '   /   0' + (stop + 1), 48, 55)
  ctx.font = '500 85px system-ui'
  ctx.fillStyle = 'white'
  ctx.fillText(lines[line].stops[stop], 42, 151)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.Mesh(
    new T.PlaneGeometry(6, 1.125),
    new T.MeshBasicMaterial({ map }),
  )
}
// Paired stays run from the outboard edges of the guideway to saddles on
// the luminous spine. Keeping attachment points outside the loading gauge
// leaves both the track and the passenger windows unobstructed.
function suspension(scene: T.Scene) {
  const parts: T.Matrix4[] = []
  const colors: number[] = []
  const up = new T.Vector3(0, 1, 0)
  function stay(from: T.Vector3, to: T.Vector3, width: number, color: number) {
    const axis = to.clone().sub(from)
    const scale = new T.Vector3(width, axis.length(), width)
    const rotation = new T.Quaternion().setFromUnitVectors(up, axis.normalize())
    parts.push(
      new T.Matrix4().compose(from.clone().lerp(to, 0.5), rotation, scale),
    )
    colors.push(color)
  }
  function hanger(foot: T.Vector3, side: number) {
    const x = -12 + side * 19
    const anchor = new T.Vector3(
      x,
      R - Math.sqrt(ship.spineRadius ** 2 - x * x),
      foot.z + side * 17,
    )
    stay(foot, anchor, 0.52, 0x637987)
    stay(foot, foot.clone().lerp(anchor, 0.04), 0.94, steel)
    stay(anchor, anchor.clone().lerp(foot, 0.045), 1.6, steel)
    stay(
      anchor.clone().lerp(foot, 0.045),
      anchor.clone().lerp(foot, 0.055),
      1.8,
      0x7edbda,
    )
    const normal = new T.Vector3(x, anchor.y - R, 0).normalize()
    stay(
      anchor.clone().addScaledVector(normal, -1),
      anchor.clone().addScaledVector(normal, 3),
      6,
      steel,
    )
  }
  for (let along = -80; along <= 9680; along += 160) {
    const frame = railFrame(1, 0, along)
    const point = (z: number) => new T.Vector3(0, -1.55, z).applyMatrix4(frame)
    stay(point(-3.9), point(3.9), 1.22, steel)
    for (const s of [-1, 1]) hanger(point(s * 3.52), s)
  }
  for (let i = 0; i < lines[1].stops.length; i++) {
    const frame = railFrame(1, i)
    for (const x of [-39, 39]) {
      for (const side of [-1, 1]) {
        hanger(
          new T.Vector3(x, 7.55, side < 0 ? 1.25 : 12.6).applyMatrix4(frame),
          side,
        )
      }
    }
  }
  const stays = new T.InstancedMesh(
    new T.CylinderGeometry(0.5, 0.5, 1, 8),
    new T.MeshLambertMaterial(),
    parts.length,
  )
  parts.forEach((m, i) => {
    stays.setMatrixAt(i, m)
    stays.setColorAt(i, new T.Color(colors[i]))
  })
  scene.add(stays)
}
export function railway(scene: T.Scene) {
  suspension(scene)
  const base = new T.Object3D()
  const rails = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    9500,
  )
  let n = 0
  function beam(
    frame: T.Matrix4,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
  ) {
    base.position.set(0, y, z)
    base.scale.set(w, h, d)
    base.updateMatrix()
    rails.setMatrixAt(n, base.matrix.premultiply(frame))
    rails.setColorAt(n++, new T.Color(color))
  }
  for (const [line, route] of lines.entries()) {
    const sections = line === 0 ? 720 : 120
    const span =
      line === 0 ? (2 * Math.PI * radius) / sections : 9800 / sections
    for (let i = 0; i < sections; i++) {
      const frame = railFrame(line, 0, (i + 0.5) * span - (line ? 100 : 0))
      beam(frame, -1.25, 0, span + 0.08, 2, 5.8, silver)
      beam(frame, -0.24, 0, span, 0.09, 2.16, steel)
      beam(frame, -0.155, 0, 0.26, 0.085, 2.22, route.color)
      for (const edge of [-1, 1])
        beam(frame, -0.55, edge * 2.9, span + 0.08, 0.26, 0.16, route.color)
      beam(frame, -2.62, 0, span + 0.08, 0.8, 4.6, steel)
      for (const s of [-1, 1])
        beam(frame, -0.09, s * 1.38, span + 0.05, 0.32, 0.31, steel)
      if (line === 0 && i % 6 === 0) beam(frame, -24, 0, 3.1, 44, 3.1, silver)
    }
    for (const [stop] of route.stops.entries()) {
      const { box, finish } = assembly()
      box(0, 0.33, 7.45, 88, 1.32, 10.5, silver)
      box(0, 1.003, 10.6, 87, 0.03, 0.12, steel)
      box(0, 1.004, 4.2, 87, 0.03, 0.08, steel)
      for (let k = -42; k <= 42; k += 3)
        box(k, 1.015, 3.78, 0.32, 0.065, 0.17, route.color, lit)
      box(0, 0.997, 2.76, 88, 0.025, 0.42, route.color, lit)
      box(0, 0.999, 3.28, 88, 0.028, 0.1, ivory, lit)
      box(0, 7.5, 7, 83, 0.4, 13, ivory)
      box(0, 7.1, 7, 82, 0.48, 12, steel)
      for (const z of [4, 8]) box(0, 6.84, z, 81, 0.09, 1.05, 0x885d45)
      for (const z of [2, 6, 10]) box(0, 6.84, z, 82, 0.09, 0.21, 0xfff2d8, lit)
      for (let i = -40; i <= 40; i += 8) {
        if (
          (line === 1 && i === -16) ||
          (line === 0 && stop === 0 && (i === 0 || Math.abs(i) === 40))
        )
          continue
        box(i, 3.95, 11.75, 0.45, 6, 0.5, steel)
        box(i, 6.65, 7, 0.26, 0.36, 11, steel)
        box(i, 4, 11.47, 0.13, 5.8, 0.04, route.color, lit)
        box(i, 1, 7.7, 0.044, 0.018, 9, steel)
      }
      const way = line === 0 ? ringGateAt(stop) : undefined
      const barriers =
        line === 1
          ? [
              [-44, -18.5],
              [-13.5, 44],
            ]
          : stop === 0
            ? [
                [-39, -2.5],
                [2.5, 39],
              ]
            : way
              ? [
                  [-44, way.from],
                  [way.to, 44],
                ]
              : [[-44, 44]]
      for (const [a, b] of barriers) {
        box((a + b) / 2, 1.62, 12.1, b - a, 1.24, 0.17, steel)
        box((a + b) / 2, 2.28, 12.1, b - a, 0.09, 0.23, route.color, lit)
      }
      for (const s of [-1, 1]) {
        box(s * 43.8, 1.59, 7.45, 0.21, 1.2, 10.4, steel)
        if (line === 0) box(s * 30, -20, 8, 4, 42, 5, silver)
        else {
          box(s * 39, 7.78, 7, 1.3, 0.5, 13.5, steel)
          box(s * 39, 3.8, 11.86, 1.1, 7.6, 0.64, steel)
        }
      }
      const group = finish()
      for (const x of [-28, -8, 12, 32]) {
        const label = signboard({ line, stop })
        label.position.set(x, 5.71, 3.85)
        if (x === -28 || x === 12) group.add(label)
        if (x === -8 || x === 32)
          for (const s of [-1, 1]) {
            const other = label.clone()
            other.rotation.y = (s * Math.PI) / 2
            other.position.set(x + s * 0.06, 5.71, 8)
            group.add(other)
          }
      }
      group.applyMatrix4(railFrame(line, stop))
      scene.add(group)
    }
  }
  rails.count = n
  scene.add(rails)
  const models = lines.map((route) => carriage(route.color))
  const fleet = trains.map((train) =>
    [-2, -1, 0, 1, 2].map(() => {
      const car = models[train.line].clone()
      car.matrixAutoUpdate = false
      scene.add(car)
      return car
    }),
  )
  return (time: number) => {
    fleet.forEach((cars, i) => {
      const state = schedule(i, time)
      cars.forEach((car, k) => {
        car.matrix.copy(railFrame(state.line, state.position, (k - 2) * 19.4))
        car.matrixWorldNeedsUpdate = true
      })
    })
  }
}

// The district platforms and glass cabins sit outside the train envelope.
// At Aster the Ring platform itself is the lower landing.
export function landingFrame(stop: number) {
  return railFrame(1, stop).setPosition(-16, ringFloor - 1, expressZ(stop))
}
export function elevators(scene: T.Scene) {
  const station = assembly()
  const cab = assembly()
  const teal = 0x83f3ee
  cab.box(0, -0.04, 0, 3.42, 0.08, 3.42, 0x779992, pane)
  for (const s of [-1, 1]) {
    cab.box(s * 2, -0.16, 0, 0.8, 0.32, 4.8, steel)
    cab.box(0, -0.16, s * 2, 3.2, 0.32, 0.8, steel)
    cab.box(s * 1.92, 0.01, 0, 0.52, 0.025, 4.32, 0x907359)
    cab.box(0, 0.01, s * 1.92, 3.3, 0.025, 0.52, 0x907359)
    cab.box(s * 1.615, 0.012, 0, 0.03, 0.028, 3.2, teal, lit)
    cab.box(0, 0.012, s * 1.615, 3.2, 0.028, 0.03, teal, lit)
  }
  cab.box(0, 3.72, 0, 4.8, 0.3, 4.8, steel)
  cab.box(0, 3.55, 0, 3.88, 0.04, 3.88, 0xffedcf, lit)
  for (const s of [-1, 1]) {
    for (const z of [-2.2, 2.2]) {
      cab.box(s * 2.2, 1.76, z, 0.13, 3.6, 0.13, steel)
      cab.box(s * 2.1, 1.76, z * 0.965, 0.025, 3.6, 0.025, teal, lit)
    }
    for (const flip of [true, false]) {
      const wall = (
        h: number,
        w: number,
        d: number,
        col: number,
        mat = solid as T.Material,
      ) => {
        cab.box(
          flip ? 2.22 * s : 0,
          h,
          flip ? 0 : 2.22 * s,
          flip ? d : 4.5,
          w,
          flip ? 4.5 : d,
          col,
          mat,
        )
      }
      wall(1.78, 3.52, 0.02, 0x699baf, pane)
      wall(0.16, 0.28, 0.18, steel)
      wall(0.32, 0.035, 0.17, teal, lit)
      wall(0.92, 0.045, 0.085, silver)
      wall(3.42, 0.15, 0.16, black)
    }
  }
  const model = cab.finish()
  const cars: T.Group[] = []
  function shaft(x: number, z: number, low: number, high: number) {
    const car = model.clone()
    car.position.set(x, low, z)
    cars.push(car)
    scene.add(car)
    for (const dx of [-2.45, 2.45])
      for (const dz of [-2.45, 2.45]) {
        station.box(
          x + dx,
          (low + high) / 2 + 2,
          z + dz,
          0.095,
          high - low + 5,
          0.095,
          steel,
        )
      }
    for (const y of [low, high]) {
      // The lower landing has an open top for the moving cabin.
      if (y === high) {
        station.box(x, y + 4.45, z, 5.65, 0.32, 5.65, steel)
        station.box(x, y + 4.23, z, 5.2, 0.08, 5.2, teal, lit)
      } else
        for (const side of [-1, 1]) {
          station.box(x + side * 2.61, y + 4.25, z, 0.2, 0.24, 5.4, teal, lit)
        }
      for (const dx of [-2.5, 2.5])
        for (const dz of [-2.5, 2.5])
          station.box(x + dx, y + 2, z + dz, 0.19, 4.6, 0.19, silver)
    }
  }
  for (const [stop] of lines[1].stops.entries()) {
    const z = expressZ(stop)
    shaft(0, z + 16, ringFloor, expressFloor)
    for (const y of [ringFloor, expressFloor]) {
      if (y === ringFloor && stop === junction) continue
      station.box(-2.95, y - 0.31, z + 16, 1.3, 0.6, 4.5, silver)
      station.box(-2.9, y + 4.45, z + 16, 1.8, 0.3, 4.8, steel)
    }
    if (stop === junction) continue
    station.box(-8.55, ringFloor - 0.62, z, 10.5, 1.22, 88, silver)
    for (const x of [-13.7, -3.4]) {
      for (const [a, b] of x === -3.4
        ? [
            [-44, 13.5],
            [18.5, 44],
          ]
        : [[-44, 44]]) {
        station.box(
          x,
          ringFloor + 0.55,
          z + (a + b) / 2,
          0.16,
          1.1,
          b - a,
          steel,
        )
        station.box(
          x,
          ringFloor + 1.14,
          z + (a + b) / 2,
          0.19,
          0.06,
          b - a,
          teal,
          lit,
        )
      }
    }
    for (const offset of [-42, 42]) {
      // An open end needs neither a railing nor a column in the way.
      if (gateAt(stop, -Math.sign(offset))) continue
      station.box(-8.55, ringFloor + 0.55, z + offset, 10.5, 1.1, 0.16, steel)
      station.box(-8.55, ringFloor - 24, z + offset, 3, 47, 3, silver)
    }
  }
  // Short local lifts at either end of the Aster platform.
  for (const side of [-1, 1]) {
    shaft(side * 41.5, ringZ + 16, 2, ringFloor)
    for (const x of side === 1 ? [0, side * 41.5] : [side * 41.5])
      station.box(x, ringFloor - 0.31, ringZ + 13.1, 4.5, 0.6, 1.2, silver)
    station.box(side * 43.1, 1.7, ringZ + 16, 5, 0.56, 4.8, silver)
  }
  scene.add(station.finish())
  // Lifts inside zones follow the station cabins. Their zones draw the shafts.
  for (const { x, z, low } of lifts) {
    const car = model.clone()
    car.position.set(x, low.y, z)
    cars.push(car)
    scene.add(car)
  }
  return cars
}
