import * as T from 'three'
import { base, hall, hillEnd, origin, packing, portal, tunnel } from './hearth'

const pitch = 14,
  hang = base + 6
const iron = 0x344656,
  green = 0x21867e,
  amber = 0xf7ad43,
  milk = 0xe8e3cf

// The nearest pendant paints a pool on the floor and the sides of the
// machinery. Only daylight through the two mouths changes with the clock.
export function workLight() {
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
      {
        float d=${origin.toFixed(1)}-point.z;
        vec2 p=vec2(point.x,d);
        bool tube=d>=${hall.end.toFixed(1)};
        vec2 cell=vec2(${portal.x},${(hall.start + pitch / 2).toFixed(1)});
        vec2 ray=cell+round((p-cell)/${pitch.toFixed(1)})*${pitch.toFixed(1)}-p;
        if(tube) ray=vec2(${tunnel.x}-p.x,4.-mod(d-${hall.end.toFixed(1)},8.));
        vec3 lamp=vec3(ray.x,(tube?${(base + tunnel.height - 0.25).toFixed(2)}:${hang.toFixed(1)})-point.y,-ray.y);
        float cone=.21+.79*max(0.,dot(facing,normalize(lamp)));
        float pool=cone*(tube?9.:31.)/(dot(lamp,lamp)+5.);
        vec3 light=vec3(.064,.097,.13)+pool*(tube?vec3(.44,.84,.92):vec3(1.,.69,.37));
        vec2 gate=tube?vec2(${tunnel.x},${hillEnd.toFixed(1)}):vec2(${portal.x},0.);
        float spill=length((p-gate)/(tube?6.:13.));
        light+=beam*1.3*exp(-spill*spill);
        if(facing.y>.9 && point.y<${(base + 0.1).toFixed(1)}){
          vec2 grid=abs(fract(p*.5)-.5);
          float seam=max(grid.x,grid.y);
          light*=1.-.25*smoothstep(.48,.5,seam)*(1.-smoothstep(.02,.15,fwidth(seam)));
          light*=.93+.09*sin(p.x*3.1+sin(p.y*2.7));
        }
        diffuseColor.rgb*=light;
      }
    `,
      )
  }
  return mat
}

type Block = (
  a: number,
  b: number,
  low: number,
  high: number,
  start: number,
  end: number,
  color: number,
  material?: T.Material,
) => void
type Sign = (
  label: string,
  x: number,
  y: number,
  d: number,
  width: number,
  angle?: number,
) => void

export function packingHall(
  block: Block,
  sign: Sign,
  mat: T.Material,
  light: T.Material,
  rand: () => number,
) {
  const { left, right, start, end, ceiling } = hall
  const wall = 0x85969c
  function box(
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    l: number,
    color: number,
    material = mat,
  ) {
    block(
      x - w / 2,
      x + w / 2,
      y - h / 2,
      y + h / 2,
      d - l / 2,
      d + l / 2,
      color,
      material,
    )
  }
  block(left, right, base - 0.13, base + 0.012, start, end, wall, mat)
  for (const x of [left - 0.25, right + 0.25]) {
    box(
      x,
      (base + ceiling) / 2,
      (start + end) / 2,
      0.5,
      ceiling - base,
      end - start,
      wall,
    )
    box(x, base + 1.5, (start + end) / 2, 0.55, 3, end - start, green)
  }
  for (const mouth of [portal, tunnel]) {
    const front = mouth === tunnel
    const { x, half, height } = mouth
    const a = front ? end : 0,
      b = front ? hillEnd : start
    const lo = x - half,
      hi = x + half
    const d = front ? a + 0.3 : b - 0.3
    box(
      (left + lo) / 2,
      (base + ceiling) / 2,
      d,
      lo - left,
      ceiling - base,
      0.6,
      wall,
    )
    box(
      (right + hi) / 2,
      (base + ceiling) / 2,
      d,
      right - hi,
      ceiling - base,
      0.6,
      wall,
    )
    box(
      x,
      (base + height + ceiling) / 2,
      d,
      2 * half,
      ceiling - base - height,
      0.6,
      green,
    )
    block(lo, hi, base - 0.1, base + 0.012, a, b, wall, mat)
    block(lo, hi, base + height, base + height + 0.3, a, b, iron, mat)
    for (const s of [-1, 1]) {
      const side = x + s * (half + 0.16)
      box(side, base + height / 2, (a + b) / 2, 0.32, height, b - a, wall)
      box(side, base + 0.81, (a + b) / 2, 0.34, 0.18, b - a, green)
      box(
        x + s * (half - 0.46),
        base + 0.024,
        (a + b) / 2,
        0.1,
        0.016,
        b - a,
        amber,
      )
    }
    for (let k = a + 4; k < b; k += 8) {
      box(x, base + height - 0.12, k, half * 2, 0.24, 0.4, iron)
      box(x, base + height - 0.25, k, half * 0.73, 0.06, 0.23, 0xbaffff, light)
    }
  }
  sign('LOWER FIELDS   ↑', tunnel.x, base + tunnel.height + 1.6, end - 0.05, 11)
  sign(
    'MARKET   ↑',
    portal.x,
    base + portal.height + 1.6,
    start + 0.05,
    11,
    Math.PI,
  )
  for (let d = start + pitch / 2; d < end; d += pitch) {
    box((left + right) / 2, ceiling - 0.55, d, right - left, 1.1, 0.47, iron)
    box((left + right) / 2, ceiling - 1.08, d, right - left, 0.14, 0.78, amber)
    for (let i = -2; i <= 2; i++) {
      const x = portal.x + i * pitch
      box(x, (ceiling + hang) / 2, d, 0.08, ceiling - hang, 0.08, iron)
      box(x, hang + 0.28, d, 2.8, 0.48, 0.86, green)
      box(x, hang, d, 2.54, 0.1, 0.69, 0xffdd98, light)
    }
  }
  for (const s of [-1, 1]) {
    const x = portal.x + s * 6
    box(x, base + 0.023, (start + end) / 2, 0.14, 0.016, end - start, amber)
    for (let d = start + 2; d < end; d += 4)
      box(x + s * 0.38, base + 0.023, d, 0.14, 0.016, 1.5, milk)
    box(x, ceiling - 1.6, (start + end) / 2, 0.54, 0.48, end - start, green)
  }
  packing.forEach(([x, d, w, l], i) => {
    const a = d - l / 2,
      b = d + l / 2
    box(x, base + 0.47, d, w, 0.94, l, iron)
    box(x, base + 1, d, w - 0.44, 0.16, l, 0x657774)
    for (const s of [-1, 1]) {
      box(x + s * (w / 2 - 0.12), base + 1, d, 0.24, 0.41, l, amber)
      box(x + s * (w / 2 - 0.03), base + 0.48, d, 0.06, 0.56, l, green)
    }
    for (let k = a + 4; k < b; k += pitch) {
      for (const s of [-1, 1]) {
        box(x + s * (w / 2 - 0.31), base + 2.6, k, 0.62, 3.2, 1.9, milk)
        box(x + s * (w / 2 - 0.31), base + 2.3, k - 1, 0.43, 0.7, 0.13, iron)
        box(
          x + s * (w / 2 - 0.31),
          base + 2.4,
          k - 1.07,
          0.3,
          0.22,
          0.04,
          0x63ffe1,
          light,
        )
      }
      box(x, base + 4.2, k, w, 1.05, 2.15, green)
      box(x, base + 3.66, k, w - 0.8, 0.05, 0.62, 0xbffff0, light)
    }
    sign(
      ['01   •   GRAIN', '02   •   VINE', '03   •   LEAF', '04   •   SEED'][i],
      x,
      base + 4.2,
      a + 2.9,
      w - 0.23,
    )
    for (let k = a + 1; k < b - 0.8; k += 2.65) {
      if (rand() < 0.2) continue
      const u = x + rand() - 0.5
      box(u, base + 1.37, k, 2.4, 0.58, 1.62, 0xbf814b)
      box(u, base + 1.62, k, 2.5, 0.14, 1.7, 0xf6bc77)
      box(u, base + 1.38, k - 0.82, 0.68, 0.21, 0.03, milk)
      for (let j = -2; j <= 2; j++)
        box(
          u + j * 0.44,
          base + 1.68,
          k,
          0.41,
          0.15 + rand() * 0.4,
          1.33,
          [amber, 0xef5621, 0x83be3d, 0xd8ad67][i],
        )
    }
  })
}
