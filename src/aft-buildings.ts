import * as T from 'three'
import {
  base,
  homes,
  lower,
  machines,
  origin,
  planters,
  quarters,
  shop,
  shopDoors,
  upper,
} from './aft'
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

// The shop has its own light grid, with daylight admitted through the doors.
function shopLight() {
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
      vec2 p=vec2(point.x,${origin.toFixed(1)}-point.z);
      vec2 cell=mod(p-vec2(${shop.left.toFixed(1)},${shop.start.toFixed(1)}),vec2(17.,20.));
      vec3 ray=vec3(8.5-cell.x,${(shop.roof - 4).toFixed(1)}-point.y,cell.y-10.);
      float lit=(.22+.78*max(0.,dot(facing,normalize(ray))))*76./(dot(ray,ray)+8.);
      float exterior=min(distance(p,vec2(${shop.left.toFixed(1)},${shopDoors.dock.d.toFixed(1)})),distance(p,vec2(${shopDoors.yard.x.toFixed(1)},${shop.start.toFixed(1)})));
      vec3 wash=vec3(.11,.1,.16)+lit*vec3(.66,.88,1.)+beam*exp(-exterior*.11);
      if(point.y<${(base + 0.08).toFixed(2)}){
        vec2 grid=abs(fract(p*.4)-.5);
        wash*=1.-.36*smoothstep(.486,.5,max(grid.x,grid.y));
      }
      diffuseColor.rgb*=wash;
    `,
      )
  }
  return mat
}

export function machineShop({ box, wall, light, sign, cylinder }: Tools) {
  const { left, right, start, end, roof, wall: w } = shop
  const { yard, dock } = shopDoors
  const mid = (left + right) / 2,
    along = (start + end) / 2
  const shade = shopLight()
  box(mid, base - 0.08, along, right - left, 0.19, end - start, zinc, shade)
  box(mid, roof - 0.42, along, right - left, 0.84, end - start, iron, wall)
  box(mid, roof - 0.9, along, right - left, 0.16, end - start, iron, shade)
  function side(
    a: number,
    b: number,
    at: number,
    across: boolean,
    opening = 0,
  ) {
    const y = (base + opening + roof) / 2
    const u = across ? (a + b) / 2 : at,
      v = across ? at : (a + b) / 2
    box(
      u,
      y,
      v,
      across ? b - a : w,
      roof - base - opening,
      across ? w : b - a,
      red,
      wall,
    )
    const s = across ? (v < along ? 1 : -1) : u < mid ? 1 : -1
    box(
      u + (across ? 0 : (s * w) / 2),
      y,
      v + (across ? (s * w) / 2 : 0),
      across ? b - a : 0.04,
      roof - base - opening,
      across ? 0.04 : b - a,
      zinc,
      shade,
    )
  }
  side(start, end, right - w / 2, false)
  side(left, right, end - w / 2, true)
  side(start, dock.d - dock.half, left + w / 2, false)
  side(dock.d + dock.half, end, left + w / 2, false)
  side(dock.d - dock.half, dock.d + dock.half, left + w / 2, false, dock.height)
  side(left, yard.x - yard.half, start + w / 2, true)
  side(yard.x + yard.half, right, start + w / 2, true)
  side(yard.x - yard.half, yard.x + yard.half, start + w / 2, true, yard.height)
  sign(
    'MACHINE   SHOP',
    left - 0.05,
    base + dock.height + 1.6,
    dock.d,
    10,
    -Math.PI / 2,
  )
  sign('FABRICATION', yard.x, base + yard.height + 1.5, start - 0.04, 9)
  for (const s of sides) {
    box(
      left + 0.2,
      base + dock.height / 2,
      dock.d + s * (dock.half + 0.18),
      0.44,
      dock.height,
      0.35,
      warm,
      light,
    )
    box(
      yard.x + s * (yard.half + 0.18),
      base + yard.height / 2,
      start + 0.2,
      0.35,
      yard.height,
      0.44,
      warm,
      light,
    )
    if (s > 0)
      for (let j = 0; j < 5; j++) {
        const v = start + 10 + j * 20
        box(mid, roof - 1.36, v, right - left, 0.85, 0.5, iron, shade)
        box(mid, roof + 0.42, v, right - left - 4, 0.88, 4, zinc)
        box(mid, roof + 0.88, v, right - left - 6, 0.1, 3, 0x97cee9)
      }
    box(mid, base + 0.03, dock.d + s * 4, right - left, 0.02, 0.15, gold, shade)
    for (let j = 0; j < 10; j++) {
      const v = start + 5 + j * 10
      const edge = s < 0 ? left : right
      if (s < 0 && Math.abs(v - dock.d) < 9) continue
      box(edge, roof - 3, v, 0.09, 2, 8, iron)
      box(edge, roof - 3, v, 0.11, 1.5, 7.5, warm, light)
      box(edge, roof - 3, v, 0.15, 0.12, 8, iron)
      const inside = edge - s * w
      box(inside, roof - 3, v, 0.13, 2, 8, iron, shade)
      box(inside, roof - 3, v, 0.16, 1.68, 7.63, 0xffdfab, light)
      box(inside, roof - 3, v, 0.2, 0.11, 8, iron, shade)
      box(inside, base + 4.25, v, 0.14, 0.37, 10, red, shade)
      box(inside, base + 5.53, v + 4.85, 0.15, 11, 0.23, iron, shade)
    }
  }
  for (let i = 0; i < 8; i++) {
    const u = left + ((i + 0.5) * (right - left)) / 8
    for (const v of [start, end]) {
      if (v === start && Math.abs(u - yard.x) < yard.half + 4) continue
      box(u, roof - 3, v, 7, 2, 0.06, iron)
      box(u, roof - 3, v, 6.6, 1.72, 0.08, warm, light)
      box(u, roof - 3, v, 6.8, 0.12, 0.14, iron)
      const inside = v === start ? v + w : v - w
      box(u, roof - 3, inside, 7, 2, 0.12, iron, shade)
      box(u, roof - 3, inside, 6.64, 1.71, 0.16, 0xffdfab, light)
      box(u, roof - 3, inside, 6.8, 0.12, 0.18, iron, shade)
      box(u, base + 4.2, inside, 8.5, 0.4, 0.13, red, shade)
    }
  }
  for (let i = 0; i < 4; i++) {
    const u = left + 8.5 + i * 17
    box(u, roof - 1.65, along, 0.53, 1.4, end - start, red, shade)
    for (let v = start + 10; v < end; v += 20) {
      box(u, roof - 3, v, 0.13, 2, 0.13, iron, shade)
      box(u, roof - 3.84, v, 6, 0.4, 1.9, iron, shade)
      box(u, roof - 4.1, v, 5.7, 0.19, 1.6, arc, light)
    }
  }
  sign(
    '←   REPAIR DOCK',
    left + w + 0.08,
    base + dock.height + 1.65,
    dock.d,
    10,
    Math.PI / 2,
  )
  sign(
    'YARD   ↑',
    yard.x,
    base + yard.height + 1.82,
    start + w + 0.08,
    8,
    Math.PI,
  )
  machines.forEach(([x, d, w, l], i) => {
    const paint = i < 2 ? 0x398281 : red
    box(x, base + 0.8, d, w, 1.6, l, iron, shade)
    box(x, base + 1.68, d, w - 0.2, 0.18, l - 0.2, gold, shade)
    for (const t of sides) {
      box(
        x + t * (w / 2 - 0.15),
        base + 2.97,
        d + l / 2 - 0.25,
        0.16,
        2.66,
        0.16,
        iron,
        shade,
      )
      for (let j = 0; j < 3; j++)
        box(
          x + t * (w / 2 - 0.15),
          base + 4.32 + j * 0.29,
          d + l / 2 - 0.25,
          0.25,
          0.22,
          0.25,
          [0x55f3ac, 0xffab34, 0xff553d][j],
          light,
        )
    }
    for (const s of sides) {
      box(x + s * (w / 2 - 0.46), base + 1.97, d, 0.64, 0.5, l, paint, shade)
      for (let j = 0; j < 6; j++)
        box(
          x + s * (w / 2 - 0.07),
          base + 0.84,
          d + ((j - 2.5) * l) / 6,
          0.16,
          1,
          l / 7,
          zinc,
          shade,
        )
    }
    // Belt guards, inspection covers and local controls on the aisle side.
    for (const s of sides) {
      const u = x + s * (w / 2 - 0.17)
      box(u, base + 3.65, d, 0.28, 2.77, 3.32, iron, shade)
      box(u + s * 0.14, base + 4.18, d, 0.04, 1.16, 2.64, 0x4ecdda, light)
      for (let j = 0; j < 5; j++) {
        box(
          u + s * 0.14,
          base + 3.09,
          d + j * 0.51 - 1,
          0.055,
          0.21,
          0.26,
          j === 0 ? 0xff5132 : warm,
          light,
        )
        if (i >= 2)
          box(u, base + 5.6 + j * 0.28, d, 0.35, 0.12, l * 0.36, iron, shade)
      }
      if (i < 2) {
        for (const t of sides) {
          const v = d + t * (l / 2 - 1.6)
          box(
            u - s * 0.2,
            base + 3.7,
            v,
            2.35,
            0.56,
            2.35,
            iron,
            shade,
            Math.PI / 2,
            0,
            cylinder,
          )
          box(
            u + s * 0.07,
            base + 3.7,
            v,
            1.65,
            0.12,
            1.65,
            gold,
            shade,
            Math.PI / 2,
            0,
            cylinder,
          )
          box(
            u + s * 0.09,
            base + 3.7,
            v,
            0.85,
            0.14,
            0.85,
            zinc,
            shade,
            Math.PI / 2,
            0,
            cylinder,
          )
        }
      } else {
        for (const t of sides) {
          const v = d + t * l * 0.31
          box(
            x + s * (w / 2 - 1),
            base + 4.16,
            v,
            0.63,
            5,
            0.63,
            cream,
            shade,
            0,
            0,
            cylinder,
          )
          box(
            x + s * (w / 2 - 1),
            base + 5.94,
            v,
            0.93,
            1.83,
            0.93,
            iron,
            shade,
            0,
            0,
            cylinder,
          )
        }
      }
    }
    if (i < 2) {
      for (const s of sides) {
        box(x, base + 3.6, d + s * (l / 2 - 1.6), w - 1, 4, 3, paint, shade)
        box(
          x,
          base + 4,
          d + s * (l / 2 - 3.25),
          3.7,
          0.45,
          3.7,
          iron,
          shade,
          0,
          Math.PI / 2,
          cylinder,
        )
      }
      box(
        x,
        base + 4,
        d,
        1.54,
        l - 6,
        1.54,
        cream,
        shade,
        0,
        Math.PI / 2,
        cylinder,
      )
      for (let j = -3; j <= 3; j++)
        box(
          x,
          base + 4,
          d + j * 0.65,
          2.6,
          0.37,
          2.6,
          j === 1 ? gold : zinc,
          shade,
          0,
          Math.PI / 2,
          cylinder,
        )
    } else {
      const h = i === 4 ? 6.3 : 9
      for (const s of sides) {
        box(
          x + s * (w / 2 - 0.86),
          base + h / 2,
          d,
          1.26,
          h,
          l * 0.55,
          paint,
          shade,
        )
        box(
          x + s * (w / 2 - 0.86),
          base + h - 0.6,
          d,
          1.38,
          0.15,
          l * 0.59,
          warm,
          light,
        )
      }
      box(x, base + h, d, w, 1.6, l * 0.58, paint, shade)
      box(
        x,
        base + h - 1.5,
        d,
        w * 0.44,
        2.5,
        w * 0.44,
        zinc,
        shade,
        0,
        0,
        cylinder,
      )
      box(x, base + h - 2.8, d, w * 0.49, 0.25, w * 0.49, arc, light)
      box(x, base + 2.3, d, w - 3, 1, l * 0.62, cream, shade)
    }
    box(x, base + 2.5, d - l / 2 + 0.37, 3.5, 1.75, 0.74, iron, shade)
    sign(
      ['LATHE  01', 'LATHE  02', 'PRESS  03', 'PRESS  04', 'MILL  05'][i],
      x,
      base + 2.9,
      d - l / 2 - 0.02,
      3.42,
    )
    for (let j = -2; j <= 2; j++)
      box(
        x + j * 0.55,
        base + 2.16,
        d - l / 2,
        0.35,
        0.22,
        0.03,
        j === 1 ? 0xff5934 : arc,
        light,
      )
  })
}

export function housing(
  { box, wall, metal, light, sign, simple }: Tools,
  rand: () => number,
) {
  const leaf = new T.IcosahedronGeometry(1)
  const palette = [0xcd6046, 0x56897d, 0xe4ab5a, 0x6383a3, 0x914b5b]
  const pick = () => palette[Math.floor(rand() * palette.length)]
  function window(x: number, y: number, d: number, w: number) {
    box(x, y, d, 0.095, 2.1, w, iron)
    const lit = rand() < 0.76
    box(
      x + 0.05,
      y,
      d,
      0.07,
      1.83,
      w - 0.28,
      lit ? (rand() < 0.5 ? 0xffc777 : 0xffecb2) : 0x484b58,
      lit ? light : metal,
    )
    box(x + 0.11, y, d, 0.085, 1.94, 0.1, iron)
    box(x + 0.13, y - 0.97, d, 0.28, 0.14, w + 0.19, red)
  }
  function plant(x: number, y: number, d: number, r: number) {
    box(
      x,
      y,
      d,
      r,
      r * (0.8 + rand()),
      r,
      [0x61844c, 0x9ba848, 0x42694a][Math.floor(rand() * 3)],
      simple,
      rand(),
      0,
      leaf,
    )
  }
  function door(x: number, y: number, d: number, color: number) {
    box(x, y + 1.36, d, 0.1, 2.72, 1.64, color)
    box(x + 0.06, y + 1.88, d, 0.055, 0.63, 0.98, warm, light)
    box(x + 0.09, y + 1.12, d + 0.55, 0.17, 0.08, 0.24, iron)
    box(x + 0.47, y + 2.96, d, 1.14, 0.14, 2.38, color)
  }
  for (const [set, h] of [
    [homes.upper, upper],
    [homes.lower, lower],
  ] as const) {
    set.forEach(([x, d, w, l], i) => {
      const edge = x + w / 2,
        paint = pick()
      box(x, h + 4, d, w, 8, l, cream, wall)
      box(x, h + 7.95, d, w + 0.85, 0.46, l + 0.9, paint)
      box(x, h + 3.96, d, w + 0.48, 0.33, l + 0.44, iron)
      for (const s of sides) {
        const v = d + s * l * 0.245
        door(edge, h, v - 2.7, paint)
        window(edge, h + 1.87, v + 1.35, 4.2)
        window(edge, h + 5.86, v - 1.2, 5.4)
        box(x, h + 4, d + (s * l) / 2, w * 0.8, 7.8, 0.12, paint)
        for (const y of [1.9, 5.9]) {
          box(
            x,
            h + y,
            d + s * (l / 2 + 0.1),
            w * 0.64,
            1.87,
            0.09,
            warm,
            light,
          )
          box(x, h + y, d + s * (l / 2 + 0.17), 0.13, 2, 0.13, iron)
        }
        box(edge + 0.3, h + 4.4, v, 1.1, 0.68, 3.7, red)
        for (let j = -2; j <= 2; j++)
          plant(edge + 0.33, h + 4.86, v + j * 0.69, 0.84)
      }
      // Warm festoon lights run from each house to a post in the rail.
      const post = (h === upper ? quarters.mid : quarters.right) - 0.25
      const line = d - 3
      box(post, h + 2.95, line, 0.13, 5.9, 0.13, iron)
      for (const s of sides) {
        const run = (post - edge) / 2
        box(
          edge + run + (s * run) / 2,
          h + 5.25,
          line,
          Math.hypot(run, 1.16),
          0.046,
          0.046,
          iron,
          metal,
          s * Math.atan2(1.16, run),
        )
        for (let j = 1; j <= 6; j++) {
          const t = j / 6
          box(
            edge + run + s * t * run,
            h + 4.59 + t * 1.16,
            line,
            0.19,
            0.23,
            0.19,
            j % 3 ? warm : 0xff9266,
            light,
          )
        }
      }
      for (const s of sides) {
        box(
          edge + 0.09,
          h + 2.74,
          d + s * l * 0.245,
          0.22,
          0.12,
          4.5,
          warm,
          light,
        )
        box(
          edge + 0.05,
          h + 1.84,
          d + s * l * 0.245 + 1.35,
          0.27,
          0.1,
          4.45,
          iron,
        )
        box(x, h + 8.53, d + s * 4, 4, 1.2, 2, zinc)
      }
      // Washing hangs above head height from the upper gallery.
      box(edge + 1.65, h + 6.3, d, 0.052, 0.052, l - 0.6, iron)
      for (const s of sides)
        box(
          edge + 0.82,
          h + 6.3,
          d + s * (l / 2 - 0.3),
          1.74,
          0.075,
          0.075,
          iron,
        )
      for (let j = 0; j < 9; j++) {
        const size = 0.78 + rand() * 0.81
        box(
          edge + 1.65,
          h + 6.3 - size / 2,
          d + (j - 4) * 1.43,
          0.08,
          size,
          0.8 + rand() * 0.52,
          rand() < 0.4 ? cream : pick(),
          metal,
          rand() * 0.27 - 0.13,
        )
      }
      sign(
        (h === upper ? 'C' : 'B') + '   /   0' + (i + 1),
        x,
        h + 3.92,
        d - l / 2 - 0.25,
        4,
      )
    })
  }
  for (const [x, d, w, l] of planters) {
    box(x, lower + 0.49, d, w, 0.98, l, red, wall)
    box(x, lower + 1, d, w, 0.11, l, warm, light)
    for (let j = 0; j < 32; j++)
      plant(
        x + rand() * 2 - 1,
        lower + 1.45,
        d + (rand() - 0.5) * (l - 2),
        1.4 + rand() * 0.87,
      )
  }
  for (let i = 0; i < 15; i++) {
    const v = quarters.start + 7 + i * 10.8
    if (v < 38 || v > 80) {
      door(quarters.right, base, v - 2, pick())
      window(quarters.right, base + 1.84, v + 1.9, 4.2)
      window(quarters.right, base + 6.43, v, 6.5)
      window(quarters.right, base + 10, v, 6.5)
    }
    if (v > 106 && v < 132) window(quarters.mid, lower + 5, v, 6.4)
  }
}
