import * as T from 'three'
import {
  alcove,
  base,
  door,
  groundHeight,
  house,
  jetty,
  jettyLevel,
  lift,
  origin,
  pumps,
  sheds,
  water,
} from './basin'

type Tools = {
  box: (
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    l: number,
    color: number,
    mat?: T.Material,
    rz?: number,
    rx?: number,
    geometry?: T.BufferGeometry,
  ) => void
  sign: (
    text: string,
    x: number,
    y: number,
    d: number,
    w: number,
    angle?: number,
  ) => void
  wall: T.Material
  light: T.Material
  alloy: T.Material
  simple: T.Material
  tube: T.BufferGeometry
}
const blue = 0x22648a,
  navy = 0x253e52,
  copper = 0xd77632,
  white = 0xe2decd,
  glow = 0xffdea2
const sides = [-1, 1]

// Cool skylight slots and amber pools under the crane rails. Lighting stays
// local to the pump hall even when the sun shadow map is over the lake.
function interior() {
  const mat = new T.MeshBasicMaterial({ fog: false })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 point, facing;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      point=(instanceMatrix*vec4(position,1.)).xyz;
      facing=normalize(mat3(instanceMatrix)*normal);
    `,
      )
    shader.fragmentShader =
      'varying vec3 point, facing;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=vec2(point.x-${door.x.toFixed(1)},${origin.toFixed(1)}-point.z);
      vec3 ray=vec3(6.-mod(p.x,12.),${(house.roof - 4).toFixed(1)}-point.y,mod(p.y,10.)-5.);
      float lamp=(.26+.74*max(0.,dot(normalize(ray),facing)))*68./(dot(ray,ray)+9.);
      vec3 wash=vec3(.088,.15,.23)+vec3(1.,.72,.4)*lamp;
      wash+=beam*exp(-.011*dot(p-vec2(0.,${house.start.toFixed(1)}),p-vec2(0.,${house.start.toFixed(1)})));
      wash+=vec3(.19,.5,.65)*exp(-abs(point.y-${(house.roof - 2).toFixed(1)})*.48);
      float seam=max(abs(fract(p.x*.5)-.5),abs(fract(p.y*.5)-.5));
      if(point.y<${(base + 0.08).toFixed(2)})wash*=1.-.34*smoothstep(.48,.5,seam);
      diffuseColor.rgb*=wash;
    `,
      )
  }
  return mat
}

export function pumpHouse({ box, wall, light, alloy, tube, sign }: Tools) {
  const { left, right, start, roof, wall: w } = house
  const mid = (left + right) / 2,
    width = right - left
  const shade = interior()
  const { x, d, half: r, high } = lift
  box(mid, base - 0.085, start / 2, width, 0.2, -start, 0x71838b, shade)
  box(mid, roof - 0.37, start / 2, width, 0.74, -start, white, wall)
  box(mid, roof - 0.78, start / 2, width, 0.1, -start, navy, shade)
  box(
    door.x,
    (base + door.height + roof) / 2,
    start + w / 2,
    2 * door.half,
    roof - base - door.height,
    w,
    blue,
    wall,
  )
  for (const s of sides) {
    const edge = s > 0 ? right : left
    const leaf = door.x + s * door.half
    box(
      (edge + leaf) / 2,
      (base + roof) / 2,
      start + w / 2,
      Math.abs(edge - leaf),
      roof - base,
      w,
      white,
      wall,
    )
    box(
      edge - (s * w) / 2,
      (base + roof) / 2,
      start / 2,
      w,
      roof - base,
      -start,
      white,
      wall,
    )
    box(
      edge - s * w,
      (base + roof - 0.8) / 2,
      start / 2,
      0.05,
      roof - base - 0.8,
      -start,
      blue,
      shade,
    )
    for (let j = 0; j < 6; j++) {
      const v = start + ((j + 0.5) * -start) / 6
      box(edge, roof - 3.5, v, 0.07, 3, 4, navy)
      box(edge - s * w, roof - 3.5, v, 0.11, 3, 4, 0x92e6ff, light)
      box(edge, roof - 3.5, v, 0.1, 0.18, 4, white)
    }
    box(edge, roof - 0.5, start / 2, 0.26, 0.66, -start, copper)
    const side = x + s * alcove.half
    box(
      (edge + side) / 2,
      (base + roof) / 2,
      0.03,
      Math.abs(edge - side),
      roof - base,
      0.09,
      navy,
      shade,
    )
    box(
      side,
      (base + roof) / 2,
      alcove.end / 2,
      0.1,
      roof - base,
      alcove.end,
      blue,
      shade,
    )
    box(
      x + s * 2.8,
      base + 0.023,
      start / 2,
      0.12,
      0.012,
      -start,
      copper,
      shade,
    )
    for (const dx of [6, 18]) {
      box(
        mid + s * dx,
        roof - 1.65,
        start / 2,
        0.55,
        1.9,
        -start,
        copper,
        shade,
      )
      for (let v = -5; v > start; v -= 10) {
        box(mid + s * dx, roof - 3, v, 0.15, 2, 0.15, navy, shade)
        box(mid + s * dx, roof - 4, v, 1.1, 0.24, 4, glow, light)
      }
    }
    // Doorways open on opposite sides at the two stops.
    box(
      x + s * (r - 0.08),
      (base + high + 4.4) / 2,
      d,
      0.16,
      high + 4.4 - base,
      2 * r,
      blue,
      shade,
    )
    box(
      x + (s * (r + alcove.half)) / 2,
      (base + roof) / 2,
      alcove.end,
      alcove.half - r,
      roof - base,
      0.08,
      navy,
      shade,
    )
    box(x + s * (r - 0.08), base + 2, d - r, 0.13, 4, 0.13, glow, light)
    box(x + s * (r - 0.08), high + 2, d + r, 0.13, 4, 0.13, glow, light)
  }
  box(
    x,
    base - 0.085,
    alcove.end / 2,
    2 * alcove.half,
    0.2,
    alcove.end,
    navy,
    shade,
  )
  box(
    x,
    (roof + base + 4.4) / 2,
    d - r + 0.08,
    2 * r,
    roof - base - 4.4,
    0.16,
    blue,
    shade,
  )
  box(x, (high + base) / 2, d + r - 0.08, 2 * r, high - base, 0.16, navy, shade)
  box(x, (roof + high) / 2, d - r + 0.08, 2 * r, high - roof, 0.16, navy, shade)
  for (let y = base + 4.6; y < high; y += 4) {
    for (const s of sides)
      box(x + s * (r - 0.17), y, d, 0.03, 0.09, 2 * r, glow, light)
  }
  box(x, high + 2.2, d - r + 0.08, 2 * r, 4.4, 0.16, blue)
  box(x, high + 4.45, d, 2 * r, 0.7, 2 * r, navy)
  box(x, high + 4.11, d, 2 * r, 0.07, 2 * r, glow, light)
  sign('PUMP HOUSE', x, high + 4.43, d + r + 0.02, 5, Math.PI)
  sign('CREST   ↑', x, base + 5, d - r - 0.02, 5)
  sign(
    'NORTH   /   09',
    door.x,
    base + door.height + 2,
    start - 0.03,
    2 * door.half,
  )
  pumps.forEach(([u, v, w, l], i) => {
    const h = i === 2 ? 5.4 : 8.6
    box(u, base + 0.42, v, w, 0.84, l, navy, shade)
    for (const s of sides) {
      box(u + s * (w / 2 - 0.14), base + 0.88, v, 0.24, 0.11, l, copper, shade)
      const z = v + s * (l / 2 - w * 0.23)
      box(u, base + 2, z, w * 0.44, 3.2, w * 0.44, blue, shade, 0, 0, tube)
      box(
        u,
        base + 3.34,
        (v + z) / 2,
        w * 0.44,
        Math.abs(v - z),
        w * 0.44,
        blue,
        shade,
        0,
        Math.PI / 2,
        tube,
      )
      for (const offset of [0.16, 0.71])
        box(
          u,
          base + 3.34,
          v + (z - v) * offset,
          w * 0.54,
          0.27,
          w * 0.54,
          copper,
          shade,
          0,
          Math.PI / 2,
          tube,
        )
    }
    for (const [y, size, height, color] of [
      [0.9, 0.91, 0.26, white],
      [2.1, 0.76, 2.2, blue],
      [h / 2 + 1.5, 0.68, h - 3, blue],
      [h, 0.88, 0.54, copper],
      [h + 0.57, 0.7, 0.64, navy],
      [h + 1, 0.8, 0.2, white],
    ])
      box(u, base + y, v, w * size, height, w * size, color, shade, 0, 0, tube)
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8
      box(
        u + Math.cos(a) * w * 0.35,
        base + h / 2 + 1.5,
        v + Math.sin(a) * w * 0.35,
        0.21,
        h - 3,
        0.21,
        0x6e9ca9,
        shade,
      )
    }
    box(
      u,
      base + h - 0.6,
      v,
      w * 0.77,
      0.13,
      w * 0.77,
      0x7befff,
      light,
      0,
      0,
      tube,
    )
    box(u, base + 1.57, v - l / 2 + 0.36, 2.5, 1.52, 0.7, navy, shade)
    sign('P   /   0' + (i + 1), u, base + 1.85, v - l / 2 - 0.01, 2.38)
    for (const s of sides)
      box(
        u + s * 0.61,
        base + 1.3,
        v - l / 2,
        0.85,
        0.13,
        0.05,
        s < 0 ? glow : 0x71ffdb,
        light,
      )
  })
}

export function marina(
  { box, wall, light, alloy, tube, sign, simple }: Tools,
  rand: () => number,
) {
  const y = jettyLevel
  jetty.forEach(([x, d, w, l], i) => {
    const n = Math.ceil((i ? l : w) / 0.46)
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n - 0.5
      box(
        x + (i ? 0 : w * t),
        y - 0.13,
        d + (i ? l * t : 0),
        i ? w : w / n - 0.014,
        0.26,
        i ? l / n - 0.014 : l,
        rand() < 0.45 ? 0x986440 : 0xb27d50,
        simple,
      )
    }
    for (const s of sides) {
      box(
        x + (i ? s * (w / 2 - 0.14) : 0),
        y + 0.008,
        d + (i ? 0 : s * (l / 2 - 0.14)),
        i ? 0.047 : w,
        0.013,
        i ? l : 0.047,
        glow,
        light,
      )
      box(
        x + (i ? s * w * 0.48 : 0),
        y - 0.34,
        d + (i ? 0 : s * l * 0.46),
        i ? 0.24 : w,
        0.34,
        i ? l : 0.24,
        navy,
      )
      for (let j = 0; j < 5; j++) {
        const t = j * 0.22 - 0.44
        box(
          x + w * (i ? s * 0.43 : t),
          y - 3,
          d + l * (i ? t : s * 0.41),
          0.48,
          5.7,
          0.48,
          navy,
          alloy,
          0,
          0,
          tube,
        )
        box(
          x + w * (i ? s * 0.46 : t),
          y - 0.008,
          d + l * (i ? t : s * 0.46),
          0.17,
          0.03,
          0.17,
          glow,
          light,
        )
      }
    }
  })
  // Taper the bows and narrow the hull below the gunwale.
  const hull = new T.CylinderGeometry(0.5, 0.38, 1, 24)
  const pos = hull.getAttribute('position')
  for (let j = 0; j < pos.count; j++)
    pos.setX(j, pos.getX(j) * (1 - 0.74 * Math.max(0, -pos.getZ(j))))
  hull.computeVertexNormals()
  const [x, d, w, l] = jetty[1]
  for (let i = 0; i < 3; i++) {
    const u = x + w / 2 + 1.45,
      v = d + (i - 1) * l * 0.31,
      color = [0xb94323, blue, 0xe9ad36][i]
    box(u, water.level + 0.1, v, 2.22, 0.79, 5.96, color, alloy, 0, 0, hull)
    box(u, water.level + 0.505, v, 2.27, 0.076, 6.02, white, alloy, 0, 0, hull)
    box(u, water.level + 0.54, v, 1.97, 0.04, 5.6, navy, alloy, 0, 0, hull)
    for (const s of sides) {
      box(u, water.level + 0.62, v + s * 1.43, 1.53, 0.12, 0.38, 0xc28951)
      box(
        u - 1.19,
        water.level + 0.77,
        v + s * 0.84,
        0.66,
        0.048,
        0.048,
        0xc9a472,
        alloy,
        -0.7,
      )
    }
    // Furled sails and pennants mark the moorings from the shore.
    const mast = water.level + 3.25
    box(u, mast, v + 0.53, 0.086, 5.65, 0.086, white, alloy, 0, 0, tube)
    box(
      u,
      water.level + 1.65,
      v - 0.78,
      0.32,
      2.78,
      0.32,
      color,
      alloy,
      0,
      Math.PI / 2,
      tube,
    )
    for (let j = 0; j < 4; j++)
      box(
        u,
        water.level + 1.65,
        v - 2 + j * 0.76,
        0.34,
        0.065,
        0.34,
        white,
        alloy,
        0,
        Math.PI / 2,
        tube,
      )
    box(u, water.level + 5.72, v - 0.05, 0.04, 0.51, 1.16, color)
    box(u, water.level + 6.08, v + 0.53, 0.13, 0.14, 0.13, glow, light)
  }
  sheds.forEach(([x, d, w, l], i) => {
    const y = groundHeight(x, d),
      color = i ? blue : 0xa0442c
    box(x, y + 2.9, d, w, 5.8, l, color, wall)
    for (const s of sides) {
      box(
        x,
        y + 6.35,
        d + (s * l) / 4,
        w + 1,
        0.31,
        l * 0.55,
        navy,
        alloy,
        0,
        -s * 0.32,
      )
      box(x, y + 5.54, d + (s * l) / 2, w, 0.4, 0.22, white)
      for (let j = 0; j < 6; j++)
        box(
          x - w * 0.42 + j * w * 0.168,
          y + 3,
          d + (s * l) / 2,
          0.16,
          5.7,
          0.15,
          white,
        )
    }
    box(x, y + 6, d, w, 1.3, l * 0.54, color, wall)
    box(x + w / 2, y + 4.28, d, 0.17, 0.14, l * 0.76, glow, light)
    box(x + w / 2, y + 2.1, d, 0.15, 4.2, l * 0.74, navy)
    for (let j = 0; j < 10; j++)
      box(
        x + w / 2 + 0.08,
        y + 0.2 + j * 0.41,
        d,
        0.08,
        0.37,
        l * 0.71,
        0x98734c,
      )
    sign('BOATS   0' + (i + 1), x + w / 2 + 0.06, y + 4.94, d, 6, Math.PI / 2)
  })
}
