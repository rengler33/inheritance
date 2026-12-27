import * as T from 'three'
import type { Kit } from './capital'
import {
  base,
  cab,
  catwalk,
  endDeck,
  field,
  gantry,
  groundHeight,
  landing,
  lift,
  longRamp,
  longRampHeight,
  lower,
  origin,
  posts,
  quarters,
  rail,
  rampHeight,
  ramps,
  span,
  upper,
} from './aft'
import { terrace } from './zones'
import {
  arc,
  cream,
  gold,
  iron,
  red,
  sides,
  warm,
  workshop,
  zinc,
} from './aft-kit'
import { yard } from './aft-yard'
import { repairDock } from './aft-vessel'
import { housing, machineShop } from './aft-buildings'

export function aftWorks(scene: T.Scene, kit: Kit, rand: () => number) {
  yard(scene)
  const tools = workshop(scene, kit)
  const { box, metal, light, wall, sign, simple } = tools
  const inset = rail / 2
  function fence(
    x: number,
    d: number,
    u: number,
    v: number,
    y = gantry,
    rise = 0,
    outer = false,
  ) {
    const across = d === v,
      len = Math.hypot(x - u, d - v, rise)
    const tilt = Math.atan2(rise, Math.hypot(x - u, d - v))
    const n = Math.ceil(len / (outer ? 12 : 4.5))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      box(
        x + (u - x) * t,
        y + rise * t + 0.55,
        d + (v - d) * t,
        0.105,
        1.1,
        0.105,
        iron,
        simple,
      )
    }
    for (const h of outer ? [1] : [0.48, 1, 1.1]) {
      const size = h === 1.1 ? 0.115 : 0.055
      box(
        (x + u) / 2,
        y + rise / 2 + h,
        (d + v) / 2,
        across ? len : size,
        size,
        across ? size : len,
        outer ? iron : h === 1 ? warm : h === 1.1 ? gold : iron,
        h === 1 && !outer ? light : metal,
        across ? tilt : 0,
        across ? 0 : tilt,
      )
    }
  }
  function slab(a: number, b: number, start: number, end: number) {
    box(
      (a + b) / 2,
      gantry - 0.225,
      (start + end) / 2,
      b - a,
      0.45,
      end - start,
      zinc,
    )
  }
  const [lx, ld, lw, ll] = landing,
    [ex, ed, ew, el] = endDeck
  const left = lx - lw / 2,
    right = lx + lw / 2,
    join = ld + ll / 2
  const [sx, sd, sw, sl] = span
  const { x, d, half: r, high, low } = lift
  slab(left, x - r, 0, join)
  slab(x + r, right, 0, join)
  slab(x - r, x + r, 0, d - r)
  slab(x - r, x + r, d + r, join)
  slab(ex - ew / 2, ex + ew / 2, ed - el / 2, ed + el / 2)
  slab(sx - sw / 2, sx + sw / 2, sd - sl / 2, sd + sl / 2)
  fence(left + inset, inset, terrace.x - terrace.half, inset)
  fence(terrace.x + terrace.half, inset, right - inset, inset)
  fence(left + inset, inset, left + inset, join - inset)
  fence(right - inset, inset, right - inset, join - inset)
  const inner = catwalk.x - catwalk.half + inset,
    outer = catwalk.x + catwalk.half - inset
  const first = ramps[0]
  for (const [a, b] of [
    [left + inset, first.x - first.half + inset],
    [first.x + first.half - inset, -outer],
    [-inner, inner],
    [outer, right - inset],
  ])
    fence(a, join - inset, b, join - inset)
  fence(-inner, catwalk.end + inset, inner, catwalk.end + inset)
  fence(
    ex - ew / 2 + inset,
    ed + el / 2 - inset,
    ex + ew / 2 - inset,
    ed + el / 2 - inset,
  )
  for (const s of sides) {
    const u = ex + s * (ew / 2 - inset)
    fence(u, catwalk.end, u, ed + el / 2 - inset)
    const cx = s * catwalk.x
    slab(cx - catwalk.half, cx + catwalk.half, join, catwalk.end)
    fence(s * outer, join - inset, s * outer, catwalk.end + inset)
    fence(s * inner, join - inset, s * inner, sd - sl / 2 + inset)
    fence(s * inner, sd + sl / 2 - inset, s * inner, catwalk.end + inset)
    const v = sd + s * (sl / 2 - inset)
    fence(-inner, v, inner, v)
    box(sx, gantry - 0.92, v, sw, 1.14, 0.34, red)
    for (const t of sides) {
      const beam = cx + t * (catwalk.half - 0.17)
      box(
        beam,
        gantry - 0.94,
        (join + catwalk.end) / 2,
        0.34,
        1.18,
        catwalk.end - join,
        red,
      )
      box(
        beam,
        gantry - 1.53,
        (join + catwalk.end) / 2,
        0.48,
        0.14,
        catwalk.end - join,
        iron,
      )
    }
    for (let j = join + 4; j < catwalk.end; j += 9) {
      box(cx, gantry - 0.54, j, catwalk.half * 2, 0.21, 0.54, iron)
      box(cx, gantry - 0.67, j, 4, 0.07, 0.32, warm, light)
      box(cx, gantry + 0.009, j, catwalk.half * 2 - 0.8, 0.015, 0.089, iron)
    }
    for (const [u, v, w] of [
      [lx, ld + s * (ll / 2 - 0.25), lw],
      [ex, ed + s * (el / 2 - 0.25), ew],
    ])
      box(u, gantry - 0.84, v, w, 1, 0.48, red)
  }
  for (const [u, v, w, l] of posts) {
    box(u, (base + gantry) / 2, v, w, gantry - base, l, iron)
    for (const s of sides) {
      box(
        u + s * (w / 2 - 0.14),
        (base + gantry) / 2,
        v,
        0.28,
        gantry - base,
        l + 0.02,
        red,
      )
      box(u, base + 2.2, v + (s * l) / 2, w, 0.4, 0.04, gold)
    }
    box(u, base + 1, v, w + 0.02, 2, l + 0.02, zinc)
    box(u, gantry - 1.3, v, 4, 1.8, 3, iron)
  }
  // Triangular bracing above the lower circulation space.
  for (const s of sides) {
    const u = s * (catwalk.x + catwalk.half - 0.23)
    const count = 32
    const step = (catwalk.end - join) / count
    box(
      u,
      gantry - 3.38,
      (join + catwalk.end) / 2,
      0.28,
      0.25,
      catwalk.end - join,
      iron,
    )
    for (let i = 0; i < count; i++)
      box(
        u,
        gantry - 2.27,
        join + (i + 0.5) * step,
        0.23,
        0.23,
        Math.hypot(step, 2.2),
        red,
        metal,
        0,
        (i % 2 ? 1 : -1) * Math.atan2(2.2, step),
      )
  }
  // Both landing doors face the station. All guides sit outside the cabin.
  for (const s of sides) {
    box(
      x,
      (high + low + 4.5) / 2,
      d + s * (r - 0.08),
      2 * r,
      high + 4.5 - low,
      0.16,
      iron,
    )
    for (const t of sides)
      box(
        x + t * (r - 0.08),
        (high + low + 4.5) / 2,
        d + s * (r - 0.08),
        0.16,
        high + 4.5 - low,
        0.18,
        gold,
      )
  }
  box(
    x + r - 0.08,
    (high + low + 4.5) / 2,
    d,
    0.16,
    high + 4.5 - low,
    2 * r,
    red,
  )
  box(x - r + 0.08, (low + 4 + high) / 2, d, 0.16, high - low - 4, 2 * r, iron)
  box(x, high + 4.43, d, 2 * r, 0.7, 2 * r, red)
  for (const y of [low, high]) {
    box(x - r + 0.08, y + 4.07, d, 0.16, 0.08, 2 * r, arc, light)
    for (const s of sides)
      box(x - r, y + 2, d + s * (r - 0.09), 0.08, 4, 0.14, arc, light)
    sign(
      y === low ? 'GANTRY   ↑' : 'DOCK   ↓',
      x - r - 0.06,
      y + 4.45,
      d,
      4.9,
      -Math.PI / 2,
    )
  }
  const [bx, bd, bw, bl] = cab
  box(bx, gantry + 2.4, bd, bw, 4.8, bl, red)
  box(bx, gantry + 2.78, bd, bw + 0.02, 1.77, bl + 0.02, warm, light)
  for (let i = -3; i <= 3; i++)
    box(bx + i * 1.44, gantry + 2.78, bd, 0.11, 2, bl + 0.09, iron)
  box(bx, gantry + 4.63, bd, bw + 1, 0.49, bl + 1, iron)
  sign('DOCK CONTROL', bx, gantry + 1, bd - bl / 2 - 0.03, bw - 0.6)
  sign('←   CREW', lx - 20, gantry + 0.63, join - rail, 4)
  sign('LIFT   →', catwalk.x + 6, gantry + 0.63, join - rail, 4)
  for (const s of sides) {
    // Main longitudinal trusses and suspended maintenance luminaires.
    const v = sd + s * (sl / 2 - 0.18)
    box(sx, gantry - 2.33, v, sw, 0.24, 0.21, iron)
    for (let j = 0; j < 16; j++) {
      const width = sw / 16
      box(
        sx - sw / 2 + (j + 0.5) * width,
        gantry - 1.64,
        v,
        Math.hypot(width, 1.58),
        0.16,
        0.18,
        gold,
        metal,
        (j % 2 ? 1 : -1) * Math.atan2(1.58, width),
      )
    }
    for (const [u, v, w] of [
      [lx, ld + s * 3, lw],
      [ex, ed + s * 3, ew],
    ]) {
      for (let j = 0; j < Math.floor(w / 9); j++) {
        const pos = u - w / 2 + j * 9 + 5
        if (Math.abs(pos - x) < r + 2 && Math.abs(v - d) < r + 1) continue
        box(pos, gantry - 0.58, v, 4, 0.2, 0.66, iron)
        box(pos, gantry - 0.72, v, 3.75, 0.09, 0.48, warm, light)
      }
    }
  }
  sign('RAMP   →', ex + 20, gantry + 0.64, catwalk.end + rail, 4, Math.PI)
  const { x: rx, foot, top, half } = longRamp
  const run = top - foot,
    rise = gantry - longRampHeight(rx, foot)!
  const angle = Math.atan2(rise, run)
  box(
    rx,
    base + rise / 2 - 0.12 / Math.cos(angle),
    (foot + top) / 2,
    2 * half,
    0.24,
    Math.hypot(run, rise),
    zinc,
    metal,
    0,
    angle,
  )
  for (let j = 1; j < run; j += 2) {
    const v = foot + j
    box(
      rx,
      longRampHeight(rx, v)! + 0.011,
      v,
      2 * half - 1.4,
      0.017,
      0.08,
      iron,
      metal,
      0,
      angle,
    )
  }
  for (const s of sides) {
    fence(
      rx + s * (half - inset),
      foot,
      rx + s * (half - inset),
      top,
      base,
      rise,
    )
    box(
      rx + s * (half - 0.57),
      base + rise / 2 + 0.014,
      (foot + top) / 2,
      0.14,
      0.02,
      Math.hypot(run, rise),
      gold,
      metal,
      0,
      angle,
    )
  }
  // Solid housing ramps use triangular sides. No sloping slab underside
  // shows through at the foot or blocks a landing at the high end.
  const wedges: number[] = []
  for (const r of ramps) {
    const { x, half, start, end, from, to, landing } = r
    const drop = rampHeight(r, x, start)! - rampHeight(r, x, end)!
    const dz = end - start
    if (landing) {
      box(
        x,
        (from + to) / 2,
        start - landing / 2,
        half * 2,
        drop,
        landing,
        cream,
        wall,
      )
      fence(
        x - half,
        start - landing + inset,
        x + half - inset,
        start - landing + inset,
        from,
      )
      fence(
        x + half - inset,
        start - landing + inset,
        x + half - inset,
        start,
        from,
      )
    } else
      box(x, (from + to) / 2, start + 0.06, half * 2, drop, 0.12, cream, wall)
    for (const s of sides) {
      const u = x + s * half
      wedges.push(
        u,
        from,
        origin - start,
        u,
        to,
        origin - start,
        u,
        to,
        origin - end,
      )
      fence(u - s * inset, start, u - s * inset, end, from, -drop)
    }
    for (let j = 1; j < dz; j += 2) {
      const v = start + j
      box(
        x,
        rampHeight(r, x, v)! + 0.012,
        v,
        2 * half - 1.1,
        0.017,
        0.074,
        red,
        metal,
        0,
        -Math.atan2(drop, dz),
      )
    }
    const tilt = -Math.atan2(drop, dz)
    box(
      x,
      (from + to) / 2 - 0.06 / Math.cos(tilt),
      (start + end) / 2,
      2 * half,
      0.12,
      Math.hypot(dz, drop),
      cream,
      metal,
      0,
      tilt,
    )
  }
  const sidesGeo = new T.BufferGeometry()
  sidesGeo.setAttribute('position', new T.Float32BufferAttribute(wedges, 3))
  sidesGeo.computeVertexNormals()
  scene.add(
    new T.Mesh(
      sidesGeo,
      new T.MeshLambertMaterial({ color: red, side: T.DoubleSide }),
    ),
  )
  const q = quarters
  // Glazed quarry tiles with brass borders and pools from the strings above.
  const tiles = new T.MeshLambertMaterial()
  tiles.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 paving;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      paving=(instanceMatrix*vec4(position,1.)).xyz;
    `,
      )
    shader.fragmentShader =
      'varying vec3 paving;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      vec2 p=vec2(paving.x,${origin.toFixed(1)}-paving.z);
      float side=paving.y>${(lower + 1).toFixed(1)}?${q.mid.toFixed(1)}:${q.right.toFixed(1)};
      float edge=side-p.x;
      vec2 cell=p/1.5;
      vec2 joint=abs(fract(cell)-.5);
      float line=max(joint.x,joint.y);
      float variation=fract(sin(dot(floor(cell),vec2(51.2,81.6)))*4719.);
      float grout=smoothstep(.488-fwidth(line),.5,line)*(1.-smoothstep(.05,.22,fwidth(line)));
      diffuseColor.rgb*=.81+.22*variation-.35*grout;
      float rim=min(abs(edge-2.),abs(edge-15.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35,.105,.059),1.-smoothstep(.19,.24+fwidth(rim),rim));
      float slot=paving.y>${(lower + 1).toFixed(1)}?mod(p.y-45.,28.)-14.:mod(p.y-24.,26.)-13.;
      float stringLight=exp(-.035*slot*slot)+exp(-.055*(edge-16.)*(edge-16.));
      totalEmissiveRadiance+=night*diffuseColor.rgb*vec3(.97,.49,.17)*(.14+.52*stringLight);
    `,
      )
  }
  for (const [a, b, h, opening] of [
    [q.left, q.mid, upper, ramps[1]],
    [q.mid, q.right, lower, ramps[2]],
  ] as const) {
    box(
      (a + b) / 2,
      (base + h) / 2,
      (q.start + q.end) / 2,
      b - a,
      h - base,
      q.end - q.start,
      cream,
      wall,
    )
    box(
      (a + b) / 2,
      h - 0.014,
      (q.start + q.end) / 2,
      b - a,
      0.045,
      q.end - q.start,
      0xbca994,
      tiles,
    )
    fence(a + inset, q.start + inset, b - inset, q.start + inset, h)
    fence(a + inset, q.end - inset, b - inset, q.end - inset, h)
    fence(
      b - inset,
      q.start + inset,
      b - inset,
      opening.start - opening.landing + inset,
      h,
    )
    fence(b - inset, opening.start, b - inset, q.end - inset, h)
  }
  fence(q.left + inset, q.start, q.left + inset, q.end, upper)
  for (const s of sides) {
    const u = s * field.half,
      v = s < 0 ? field.aft : field.end
    fence(u, field.aft, u, field.end, groundHeight(u), 0, true)
    for (let j = -field.half; j < field.half; j += 10)
      fence(
        j,
        v,
        j + 10,
        v,
        groundHeight(j),
        groundHeight(j + 10) - groundHeight(j),
        true,
      )
  }
  // Beacons pick out the yard boundary at night.
  for (const s of sides) {
    for (let i = 0; i < 19; i++) {
      const v = field.aft + 10 + i * 20,
        u = s * field.half
      box(u, groundHeight(u) + 1.8, v, 0.16, 3.6, 0.16, iron)
      box(u, groundHeight(u) + 3.75, v, 0.28, 0.56, 0.28, warm, light)
    }
  }
  repairDock(scene, tools, rand)
  machineShop(tools)
  housing(tools, rand)
  tools.finish()
}
