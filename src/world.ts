import { spine } from './spine'
import { districts } from './districts'
import { capitalDistrict, reflectingPool } from './capital'
import { aftWorks } from './aft-scene'
import { northBasin } from './basin-scene'
import { zenithGardens } from './zenith-scene'
import { orchardArc } from './orchard-scene'
import { hearthFields } from './hearth-scene'
import { valley } from './valley'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { gardens, distantCity } from './landscape'
import { drawBranch } from './greenery'
import { castConcrete, promenade, glazing, atmosphere } from './materials'
import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { reflected, scatter } from './detail'
import { ship, bridges, deck, slope, deckHeight, rearEnd } from './ship'
const R = ship.radius,
  L = ship.length,
  tau = 2 * Math.PI
let seed = 812
function rand() {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return seed / 4294967296
}
const pick = (a: number[]) => a[Math.floor(rand() * a.length)]
function texture(size: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  paint(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return map
}
export function build(scene: T.Scene) {
  seed = 812
  const sun = new T.DirectionalLight(0xffda9e, 4.1)
  sun.position.set(75, 86, -87)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -125,
    right: 125,
    bottom: -125,
    top: 125,
    near: 1,
    far: 380,
  })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.055
  sun.shadow.bias = -0.00015
  const fill = new T.HemisphereLight()
  scene.add(sun, sun.target, fill)
  const fog = new T.Color(0xaccbdc)
  scene.fog = new T.FogExp2(fog, 0.00039)
  scene.background = fog
  const paving = promenade()
  const stone = castConcrete()
  const glass = glazing()
  const facade = glass
  const alloy = new T.MeshStandardMaterial({ roughness: 0.38, metalness: 0.32 })
  const light = new T.MeshBasicMaterial({ toneMapped: false })
  const skyline = distantCity()
  const simple = new T.MeshLambertMaterial()
  const cube = new T.BoxGeometry(),
    foliage = new T.PlaneGeometry(2.4, 2.4)
  const groups = new Map<T.Material, { matrix: T.Matrix4; color: number }[]>()
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    mat: T.Material = stone,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    const matrix = new T.Matrix4().makeRotationFromEuler(
      new T.Euler(rx, ry, rz, 'ZXY'),
    )
    matrix.scale(new T.Vector3(w, h, d)).setPosition(x, y, z)
    if (mat === stone && (color === metal || color === trim || color === gold))
      mat = alloy
    if (!groups.has(mat)) groups.set(mat, [])
    groups.get(mat)!.push({ matrix, color })
  }
  const white = 0xe6e0d4,
    metal = 0x354553,
    trim = 0x89949a,
    gold = 0xe28b43,
    warm = 0xffedbc
  // A cylindrical landscape, with a longitudinal gap below the reservoir.
  function polar(
    a: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: number,
    mat: T.Material = simple,
  ) {
    box(
      (R - y) * Math.sin(a),
      R - (R - y) * Math.cos(a),
      z,
      w,
      h,
      d,
      col,
      mat,
      a,
    )
  }
  districts(scene, polar, skyline, light, rand)
  function tube(
    radius: number,
    length: number,
    z: number,
    col: number,
    lit = false,
  ) {
    const m = new T.Mesh(
      new T.CylinderGeometry(radius, radius, length, 128),
      new T.MeshBasicMaterial({ color: col, fog: !lit, toneMapped: !lit }),
    )
    m.rotation.x = Math.PI / 2
    m.position.set(0, R, z)
    scene.add(m)
    return m.material
  }
  const core = tube(ship.spineRadius, L, 0, 0xfffae2, true)
  spine(core)
  // Feathered halo around the axial daylight tube.
  const halo = new T.Mesh(
    new T.PlaneGeometry(410, L),
    new T.ShaderMaterial({
      uniforms: { radiance: { value: new T.Color() } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 vUv;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        #include <logdepthbuf_vertex>
      }`,
      fragmentShader: `uniform vec3 radiance; varying vec2 vUv;
      #include <logdepthbuf_pars_fragment>
      void main(){
      #include <logdepthbuf_fragment>
      float a=pow(1.-abs(vUv.x*2.-1.),3.);
      gl_FragColor=vec4(radiance,a*.84);}`,
    }),
  )
  halo.rotation.order = 'ZXY'
  halo.rotation.x = Math.PI / 2
  halo.position.y = R
  scene.add(halo)
  for (let z = -L / 2; z <= L / 2; z += 750) {
    const cap = Math.abs(z) === L / 2
    if (z === L / 2) tube(R, 25, z, 0x394754)
    tube(62, 56, z, metal)
    for (const dz of [-32, 32]) tube(54, 7, z + dz, gold)
    if (z === -L / 2) continue
    for (let i = 0; i < 128; i++) {
      if ((i < 5 || i > 123) && !cap && (Math.abs(z) <= 750 || z === -5250))
        continue
      const a = (i * tau) / 128
      // Open aqueduct trusses preserve sightlines along the landscapes.
      if (i % 4 === 0 || i === 5 || i === 123)
        polar(a, 64, z, 15, 165, 26, metal)
      polar(a, 133, z, 68, 12, 26, metal)
      for (const sign of [-1, 1]) {
        const b = a + sign * 0.011
        const radius = R - 113
        box(
          radius * Math.sin(b),
          R - radius * Math.cos(b),
          z,
          49,
          4,
          9,
          trim,
          simple,
          b + sign * 0.72,
        )
      }
      polar(a, 149, z, 67, 6, 43, trim)
      polar(a, 138, z, 67, 2.8, 28, 0xffdfaa, light)
      if (i % 16 === 8) {
        for (const sign of [-1, 1])
          polar(a, R / 2, z + sign * 10, 9, R - 95, 5, trim)
        for (let k = 170; k < R - 60; k += 70) polar(a, k, z, 11, 4, 25, metal)
      }
    }
  }
  // The quay has a tiled walking surface, cantilevered decks and a descending ramp.
  function slab(x: number, y: number, z: number, w: number, d: number, rx = 0) {
    box(x, y - 0.53, z, w, 1, d, metal, stone, 0, rx)
    pave(x, y, z, w, d, rx)
  }
  function pave(x: number, y: number, z: number, w: number, d: number, rx = 0) {
    const tile = new T.Mesh(new T.PlaneGeometry(w, d), paving)
    tile.receiveShadow = true
    tile.rotation.x = -Math.PI / 2 + rx
    tile.position.set(x, y, z)
    scene.add(tile)
  }
  // Cutout clusters break up the silhouette of the tree canopy.
  const leafMap = texture(512, (c) => drawBranch(c, rand))
  leafMap.wrapS = leafMap.wrapT = T.ClampToEdgeWrapping
  const leaves = new T.MeshLambertMaterial({
    map: leafMap,
    alphaTest: 0.28,
    side: T.DoubleSide,
    emissive: 0x19200a,
  })
  const bark = new T.MeshLambertMaterial()
  const stem = new T.CylinderGeometry(0.33, 0.54, 1, 7)
  function tree(x: number, y: number, z: number, s: number) {
    const tint = pick([0x99ab4b, 0x6c9449, 0xbac15f, 0x829f4a])
    const height = 3.8 * s
    box(x, y + height / 2, z, 0.38 * s, height, 0.38 * s, 0x69574a, bark)
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4
      const r = (1 - i * 0.074) * s
      const by = y + (2.25 + i * 0.19) * s
      box(
        x + r * 0.68 * Math.sin(a),
        by + 0.77 * s,
        z + r * 0.68 * Math.cos(a),
        0.17 * s,
        2.35 * s,
        0.17 * s,
        0x685240,
        bark,
        0,
        0.68,
        a,
      )
      for (let k = 0; k < 3; k++) {
        const b = a + k * 2.09
        box(
          x + 1.48 * r * Math.sin(a) + 0.47 * s * Math.sin(b),
          by + 2.23 * s + rand() * 0.39 * s,
          z + 1.48 * r * Math.cos(a) + 0.47 * s * Math.cos(b),
          s * (1.07 + rand() * 0.4),
          s * (1.12 + rand() * 0.32),
          s,
          k === 1 ? 0xc3c76b : tint,
          leaves,
          0,
          rand() * 0.95,
          b,
        )
      }
    }
  }
  function hedge(
    x: number,
    y: number,
    z: number,
    length: number,
    height: number,
    angle = 0,
  ) {
    for (let t = -length / 2; t < length / 2; t += height * 0.56) {
      const size = height * (0.35 + rand() * 0.32)
      box(
        x + (rand() - 0.5) * height,
        y + size * 0.63 - t * Math.tan(angle),
        z + t,
        size,
        size,
        size,
        pick([0x719245, 0x97ac56, 0xb7bd5b, 0x527241]),
        leaves,
        rand() - 0.5,
        rand() - 0.5,
        rand() * tau,
      )
    }
  }
  function rail(x: number, y: number, z: number, d: number, angle = 0) {
    box(x, y + 1.124, z, 0.135, 0.047, d, 0xae7544, alloy, 0, angle)
    box(x, y + 0.99, z, 0.096, 0.018, d, 0xffda8e, light, 0, angle)
    for (const h of [0.14, 0.84, 1.06])
      box(
        x,
        y + h,
        z,
        0.085,
        h === 1.06 ? 0.09 : 0.04,
        d,
        metal,
        stone,
        0,
        angle,
      )
    for (let i = 0; i <= Math.ceil(d / 3); i++) {
      const t = d * (i / Math.ceil(d / 3) - 0.5)
      box(
        x,
        y + 0.53 - t * Math.sin(angle),
        z + t * Math.cos(angle),
        0.084,
        1.06,
        0.09,
        metal,
      )
    }
  }
  // Planters mounted outside the balustrade leave the full route clear.
  for (const z of [-8, 2, 11, 20]) {
    box(-43.73, 9.32, z, 0.72, 0.76, 4.2, 0x735138, alloy)
    box(-43.73, 9.7, z, 0.76, 0.08, 4.26, metal)
    hedge(-43.66, 9.74, z, 4.1, 0.66)
    hedge(-43.89, 9.74, z, 4.1, 0.47)
  }
  slab(-52, 9, 7, 16, 34)
  const tilt = -Math.atan(slope),
    run = deck.front - deck.end
  slab(-52, 5.5, -31, 16, run / Math.cos(tilt), tilt)
  slab(-52, 5.5, 45, 16, run / Math.cos(tilt), -tilt)
  for (const x of [-44.1, -59.9]) {
    rail(x, 5.5, 45, run / Math.cos(tilt), -tilt)
    box(x, 5.6, 45, 0.15, 0.07, run / Math.cos(tilt), warm, light, 0, -tilt)
    rail(x, 9, 7, 34)
    rail(x, 5.5, -31, run / Math.cos(tilt), tilt)
    box(x, 5.6, -31, 0.15, 0.07, run / Math.cos(tilt), warm, light, 0, tilt)
  }
  // Keep the pier inside the deck, clear of its top and side faces.
  box(-52, 4.5, 16, 15.8, 7, 15.8, trim)

  for (const side of [-1, 1]) {
    // The retaining wall supports the paving directly. A second slab here
    // would duplicate the canal-facing surface along the entire waterfront.
    pave(53 * side, 2, 0, 18, 600)
    box(76.94 * side, -1, 0, 66.12, 5.94, 600, trim)
    for (const [start, end] of [
      [-300, -115],
      [-105, 95],
      [105, 300],
    ])
      rail(44 * side, 2, (start + end) / 2, end - start)
    for (let z = -288; z < 300; z += 12) {
      const raised = side < 0 && z >= deck.end && z <= rearEnd
      const y = raised ? deckHeight(z) : 2
      const x = side * (raised ? 58.5 : 60.8)
      box(
        x,
        y + 0.4,
        z,
        2.7,
        0.82,
        9,
        white,
        stone,
        0,
        raised && z < -10 ? tilt : raised && z > 24 ? -tilt : 0,
      )
      const bankAngle = raised && z < -10 ? tilt : raised && z > 24 ? -tilt : 0
      box(x, y + 0.83, z, 2.45, 0.09, 8.8, 0x42452d, alloy, 0, bankAngle)
      hedge(x - side * 0.82, y + 0.84, z, 8.45, 0.96, bankAngle)
      tree(x, y + 0.8, z, 1.05 + rand() * 0.68)
      if (z % 36 === 0) {
        box(side * 62, 6, z, 0.21, 9, 0.21, metal)
        box(side * 60, 10.5, z, 4.2, 0.23, 0.42, metal)
        box(side * 59, 10.37, z, 2, 0.04, 0.25, warm, light)
      }
    }
    for (let i = -7; i <= 7; i++) {
      const z = i * 43,
        levels = 3 + Math.floor(rand() * 9)
      const accent = pick([0xbb673b, 0xbb8b58, 0x40605b, 0x677878])
      const shell = pick([white, 0xe4dac7, 0xb0bdc0, 0x9aabb0])
      const garden = i % 3 === 0
      for (let j = 0; j < levels; j++) {
        const x = side * (80 + Math.floor(j / 4) * 4),
          y = 2 + j * 4.2
        box(x, y + 2, z, 29, 4.2, 38, 0xffffff, facade)
        box(x, y, z, 34, 0.6, 40, shell)
        box(x - side * 17.04, y + 0.18, z, 0.12, 0.085, 40, metal)
        if (j % 3 === 1 || garden) {
          box(x - side * 16.9, y + 0.55, z - 3, 0.84, 0.68, 20, 0x596055, alloy)
          hedge(x - side * 17.1, y + 0.81, z - 3, 19.7, 1.24)
        }
        if (j % 2 === 0) {
          box(x - side * 16.61, y - 0.39, z + 5, 0.11, 0.06, 11, warm, light)
        }
        for (let k = 0; k < 9; k++)
          box(
            x - side * 16.97,
            y + 2.1,
            z + 9.5 + k * 0.66,
            0.65,
            4.1,
            0.19,
            accent,
            alloy,
            0,
            0,
            0.33,
          )

        box(x - side * 16.7, y + 1.31, z, 0.13, 0.11, 39, metal)
        for (const k of [-18, -8, 8, 18])
          box(x - side * 15.5, y + 2, z + k, 3.5, 4.3, 0.46, white)
        box(x - side * 15.3, y + 2, z + 13, 3.8, 4.3, 3, accent)
        if (j % 3 === 0) tree(x - side * 15, y, z - 11, 0.65)
      }
      const roof = levels * 4.2 + 2
      box(
        side * (80 + Math.floor((levels - 1) / 4) * 4),
        roof,
        z,
        35,
        1,
        41,
        white,
      )
      box(side * 87, roof + 2, z, 14, 5, 20, trim)
      const front = side * (63 + Math.floor((levels - 1) / 4) * 4)
      hedge(front, roof + 0.54, z, 38, 1.72)
      if (garden) {
        for (let k = -15; k <= 15; k += 5)
          box(front + side * 6, roof + 2.6, z + k, 0.28, 5, 0.28, metal)
        for (let k = -16; k <= 16; k++)
          box(front + side * 8, roof + 5, z + k, 10, 0.21, 0.6, accent, alloy)
      }
      for (let k = 0; k < 3; k++)
        tree(side * (68 + rand() * 6), roof, z + rand() * 26 - 13, 1)
      // Tall apartment clusters behind the podiums
      const h = 42 + rand() ** 2 * 165
      const tx = side * (132 + rand() * 38)
      const style = (i + 7) % 3
      const crown = style === 0 ? 0xd7d1bb : style === 1 ? 0x506673 : 0xa7825c
      for (let k = 0; k < h; k += 32) {
        box(tx, k + 16, z, 32, 32, 33, 0xffffff, glass)
        box(tx, k + 32, z, 35, 2, 36, crown)
        box(
          tx,
          k + 30.9,
          z,
          34,
          0.22,
          35,
          k % 64 === 0 ? warm : metal,
          k % 64 === 0 ? light : alloy,
        )
        if (style === 0)
          for (let t = -15; t <= 15; t += 3)
            box(tx + t, k + 16, z + 16.7, 0.55, 32, 1.25, white)
        if (style === 1) {
          box(tx - side * 16, k + 16, z - 9, 5, 33, 7, crown)
          box(tx - side * 18.56, k + 16, z - 9, 0.12, 31, 0.53, 0xfac576, light)
        }
      }
      const top = Math.ceil(h / 32) * 32
      for (const dx of [-13, 13])
        box(tx + dx, top / 2, z, 2.3, top + 6, 36, white)
      for (const sign of [-1, 1]) {
        for (let t = 0; t < top; t += 4)
          box(tx + sign * 16.3, t + 1, z, 0.7, 0.34, 35, trim)
        for (let t = -12; t <= 12; t += 6)
          box(tx + sign * 16.35, top / 2, z + t, 0.8, top, 0.53, white)
      }
      box(tx, top / 2, z - 16, 7, top + 12, 5, trim)
      box(tx, top + 2, z, 30, 5, 32, crown)
      if (style !== 0) {
        box(tx, top + 7, z, 24, 9, 24, 0xffffff, glass)
        box(tx, top + 12, z, 26, 1.2, 26, crown)
        box(tx, top + 11.29, z, 25, 0.28, 25, warm, light)
      }
      box(tx, top + 9, z, 0.65, 16, 0.65, metal)
      box(tx, top + 17, z, 0.85, 1, 0.85, 0xff6136, light)
    }
  }
  for (const b of bridges) {
    slab(0, 2, b, 88, 10)
    for (const sign of [-1, 1]) {
      const z = b + sign * 4.9
      box(0, 3, z, 88, 0.13, 0.15, metal)
      for (let i = -22; i <= 22; i++) box(i * 2, 2.5, z, 0.09, 1, 0.09, metal)
      for (let i = -16; i < 16; i++) {
        const a = (i * Math.PI) / 32
        const p = (t: number) => [43 * Math.sin(t), 2 + 13 * Math.cos(t)]
        const [x, y] = p(a),
          [x1, y1] = p(a + Math.PI / 32)
        box(
          (x + x1) / 2,
          (y + y1) / 2,
          z,
          Math.hypot(x1 - x, y1 - y) + 0.12,
          0.8,
          0.8,
          white,
          stone,
          Math.atan2(y1 - y, x1 - x),
        )
        box(
          (x + x1) / 2,
          (y + y1) / 2 - 0.32,
          z + sign * 0.415,
          Math.hypot(x1 - x, y1 - y) + 0.1,
          0.13,
          0.042,
          warm,
          light,
          Math.atan2(y1 - y, x1 - x),
        )
        if (sign === 1 && i % 4 === 0 && Math.abs(i) < 16)
          box(x, y, b, 0.3, 0.24, 10.5, metal)
        box(x, (y + 2) / 2, z, 0.085, y - 2, 0.085, trim)
      }
    }
  }
  // Garden courts and service streets behind the promenade.
  for (const side of [-1, 1]) {
    for (let j = -7; j <= 7; j++) {
      const z = 43 * j
      box(146 * side, 3.4, z, 96, 1.45, 40, 0x657956, simple)
      box(146 * side, 4.15, z, 96, 0.12, 5, 0x928d80, simple)
      for (let k = 0; k < 7; k++) {
        const x = side * (102 + k * 14)
        box(x, 4.13, z + 15, 1.9, 0.22, 34, 0x9a907e, simple)
      }
    }
    box(side * 105, 4.5, 0, 10, 2, 646, 0x49545a, alloy)
    for (const dx of [-4.4, 4.4]) {
      box(side * (105 + dx), 5.54, 0, 0.17, 0.06, 646, white)
      for (let j = -31; j <= 31; j++) {
        if (dx < 0) box(side * 105, 5.55, j * 10, 0.18, 0.07, 4, white)
        tree(side * (105 + dx * 1.41), 4.12, j * 10, 0.85 + rand() * 0.59)
      }
    }
  }
  for (const sign of [-1, 1]) {
    box(0, -1, sign * 316, 124, 6, 32, trim)
    // The northern crossing is part of the continuous Ring.
    if (sign > 0) {
      for (const offset of [-5, 5]) {
        box(0, 30, sign * 356 + offset, 560, 2.5, 8, white)
        box(0, 29.8, sign * 356 + offset, 561, 1.1, 8.4, metal)
        box(0, 30.62, sign * 356 + offset, 561, 0.2, 8.5, warm, light)
      }
      for (let x = -264; x <= 264; x += 48) {
        box(x, 12, sign * 356, 3.2, 35, 6, white)
        for (const k of [-1, 1])
          box(x + k * 4, 24, sign * 356, 2, 13, 15, white, stone, -k * 0.79)
      }
    }
    for (let x = -54; x <= 54; x += 6) {
      if (sign < 0 && Math.abs(x) > 39) continue
      tree(x, 2, sign * 310, 1.2 + rand())
    }
  }
  valley(scene, rand, tree)
  // The capital and the zones at the other stations draw from their own
  // sequences, leaving the quay unchanged.
  const drawn = seed
  capitalDistrict(scene, { box, tree, hedge, glass, alloy, light, simple })
  seed = 2044
  hearthFields(scene, { box, tree, hedge, glass, alloy, light, simple }, rand)
  seed = 2756
  northBasin(scene, { box, tree, hedge, glass, alloy, light, simple }, rand)
  seed = 4444
  aftWorks(scene, { box, tree, hedge, glass, alloy, light, simple }, rand)
  seed = 356
  zenithGardens(scene, rand)
  seed = 1500
  const orchard = orchardArc(scene, rand)
  seed = drawn
  // Batch by stretch of the ship too, so that a view of one does not draw all.
  const batches = [...groups].flatMap(([mat, items]) => {
    const stretches = new Map<number, typeof items>()
    for (const item of items) {
      const stretch = Math.floor(item.matrix.elements[14] / 1200)
      if (!stretches.has(stretch)) stretches.set(stretch, [])
      stretches.get(stretch)!.push(item)
    }
    return [...stretches.values()].map((part) => [mat, part] as const)
  })
  for (const [mat, items] of batches) {
    const mesh = new T.InstancedMesh(
      mat === leaves ? foliage : mat === bark ? stem : cube,
      mat,
      items.length,
    )
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(color))
    })
    // Leaves and branches go together, so that no tree is left bare.
    if (mat === leaves || mat === bark) scatter(mesh, 4)
    mesh.castShadow = mesh.receiveShadow =
      mat !== simple && mat !== light && mat !== skyline
    scene.add(mesh)
  }
  const normals = texture(256, (c) => {
    for (let i = 0; i < 256; i++)
      for (let j = 0; j < 256; j++) {
        c.fillStyle =
          'rgb(' +
          (128 +
            14 * Math.sin((tau * (i * 7 + j * 4)) / 256) +
            rand() * 8 -
            4) +
          ',' +
          (128 +
            18 * Math.cos((tau * (j * 19 + i * 3)) / 256) +
            10 * Math.sin((tau * (j * 11 - i * 5)) / 256) +
            rand() * 11 -
            5) +
          ',255)'
        c.fillRect(i, j, 1, 1)
      }
  })
  normals.colorSpace = T.NoColorSpace

  // Both basins share one reflection pass. Local +Y rotates toward -Z.
  const basins = mergeGeometries([
    new T.PlaneGeometry(88, 610),
    new T.PlaneGeometry(244, 332).translate(0, 750, 0),
  ])
  const water = new Water(basins, {
    textureWidth: 768,
    textureHeight: 512,
    waterNormals: normals,
    waterColor: 0x116974,
    sunDirection: sun.position.clone().normalize(),
    distortionScale: 1.18,
    fog: true,
  })
  water.material.uniforms.size.value = 4.5
  // Still water in the upland basin picks up a cooler mineral tint.
  water.material.fragmentShader = water.material.fragmentShader.replace(
    '#include <tonemapping_fragment>',
    `if(worldPosition.z < -500.) {
      gl_FragColor.rgb *= vec3(.48,.83,.9);
      gl_FragColor.rgb += vec3(.005,.038,.049)*sunColor;
    }
    #include <tonemapping_fragment>`,
  )
  water.rotation.x = -Math.PI / 2
  scene.add(water)
  // The reflection draws the scene a second time. From afar an occasional one
  // will do, and there is no need of one within another reflection.
  const reflect = water.onBeforeRender
  let skipped = 0
  water.onBeforeRender = (...args) => {
    const camera = args[2]
    if (reflected(camera)) return
    const { x, y, z } = camera.position
    const away = Math.max(Math.abs(x) - 122, y - 500, -916 - z, z - 305)
    if (away > 500 && ++skipped < 30) return
    skipped = 0
    reflect.apply(water, args)
  }
  const mirror = reflectingPool(scene, normals, sun)
  gardens(scene, rand)
  atmosphere(scene)
  return {
    orchard,
    water,
    mirror,
    sun,
    halo,
    fill,
    core,
    fog: scene.fog,
    background: fog,
  }
}
