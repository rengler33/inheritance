import * as T from 'three'
import { air } from './sky'
import {
  approach,
  basins,
  capital,
  halls,
  pews,
  pool,
  risers,
  well,
  worksFloor,
} from './ship'

const Z = (d: number) => approach.start - d
const sides = [-1, 1]
const concrete = 0x6c7173,
  dark = 0x3b4349,
  steel = 0x5d6b74,
  rust = 0x7a5238,
  ochre = 0x9b7a3a,
  green = 0x4f6f66,
  amber = 0xffa24a,
  cyan = 0x7ff0ff,
  red = 0xff3a22
const SPOTS = 16

// The decks see no daylight, so their surfaces ignore the habitat lights.
// Each fragment sums the nearest ceiling fittings of its hall, a few accent
// lamps and whatever daylight reaches down the well or through the pool.
function serviceMaterial(
  pulse: { value: number },
  spotAt: T.Vector4[],
  spotTint: T.Vector3[],
) {
  const mat = new T.MeshBasicMaterial({ fog: false })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      night: air.night,
      beam: air.beam,
      pulse,
      spotAt: { value: spotAt },
      spotTint: { value: spotTint },
    })
    shader.vertexShader =
      'varying vec3 wPos; varying vec3 wNormal;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        mat4 placed = modelMatrix * instanceMatrix;
      #else
        mat4 placed = modelMatrix;
      #endif
      wPos = (placed * vec4(position,1.)).xyz;
      wNormal = mat3(placed) * normal;
    `,
      )
    shader.fragmentShader =
      `varying vec3 wPos; varying vec3 wNormal;
       uniform float pulse; uniform vec3 beam;
       uniform vec4 spotAt[${SPOTS}]; uniform vec3 spotTint[${SPOTS}];
       float cell(vec2 v){ return fract(sin(dot(v,vec2(41.3,289.1)))*43758.5453); }
      ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      {
      vec3 n = normalize(wNormal);
      float d = ${approach.start.toFixed(1)} - wPos.z;
      vec2 grid = vec2(26.,26.), shift = vec2(.5);
      float hang = 19., power = 66., worn = 0., wrap = .12, soften = 40.;
      vec3 tint = vec3(1.,.7,.42);
      if (d > ${halls.tunnel.toFixed(1)}) { grid = vec2(400.,14.); shift = vec2(0.,.5); hang = 5.6; power = 9.; worn = 2.; wrap = .45; soften = 10.; tint = vec3(1.,.8,.55); }
      else if (d > ${halls.riser.toFixed(1)}) { grid = vec2(20.); hang = 11.5; power = 46.; worn = 1.; tint = vec3(.72,.86,.6); }
      else if (d > 412.) { grid = vec2(28.,26.); hang = 24.; power = 84.; tint = vec3(.95,.92,.82); }
      else if (d > 404.) { grid = vec2(400.,8.); shift = vec2(0.,.5); hang = 12.; power = 22.; tint = vec3(.95,.92,.82); }
      else if (d > ${halls.turbine.toFixed(1)}) { grid = vec2(27.,35.); hang = 21.; power = 44.; tint = vec3(.66,.88,1.); }
      vec2 q = vec2(wPos.x,d)/grid - shift;
      vec3 lit = vec3(.006,.008,.011) + vec3(.014,.011,.008)*step(1.5,worn);
      for (int i=0;i<2;i++) for (int j=0;j<2;j++) {
        vec2 id = floor(q) + vec2(float(i),float(j));
        vec2 at = (id + shift)*grid;
        vec3 ray = vec3(at.x - wPos.x, hang - wPos.y, d - at.y);
        float reach = dot(ray,ray);
        // Fittings in the disused decks fail in a fixed pattern. Some flicker.
        float code = mod(id.x*3. + id.y*5., 7.);
        float alive = worn > 1.5 ? step(.5, mod(id.y,3.))*step(at.y, 838.) : worn > .5 ? step(code, 2.5) : 1.;
        if (worn > .5 && code < .5) alive *= step(.3, cell(vec2(floor(pulse*11.), id.y)));
        lit += tint*alive*power*(wrap+(1.-wrap)*max(dot(n,ray*inversesqrt(reach)),0.))/(reach+soften);
      }
      for (int i=0;i<${SPOTS};i++) {
        vec3 ray = spotAt[i].xyz - wPos;
        float reach = dot(ray,ray);
        lit += spotTint[i]*spotAt[i].w*(.25+.75*max(dot(n,ray*inversesqrt(reach)),0.))/(reach+6.);
      }
      // Daylight through the glass floor of the reflecting pool.
      float under = (1.-smoothstep(${(pool.half - 5).toFixed(1)},${(pool.half + 3).toFixed(1)},abs(wPos.x)))
        *smoothstep(${pool.start.toFixed(1)},${(pool.start + 8).toFixed(1)},d)*(1.-smoothstep(${(pool.end - 8).toFixed(1)},${pool.end.toFixed(1)},d));
      vec2 c = wPos.xz*.33;
      float ripple = sin(c.x*1.7+sin(c.y*1.3+pulse*.6))*sin(c.y*1.9+sin(c.x*1.1-pulse*.8));
      lit += beam*vec3(.3,.78,.9)*under*(.2+1.5*pow(.5+.5*ripple,3.))*max(n.y,0.);
      // Starlight reaches the gallery beneath the bow.
      lit += vec3(.08,.12,.2)*smoothstep(${(capital.length - 6).toFixed(1)},${(capital.length + 6).toFixed(1)},d)
        *(.3+.7*max(dot(n,normalize(vec3(0.,.3,-1.))),0.));
      vec3 base = diffuseColor.rgb;
      if (abs(n.y) > .9) {
        vec2 slab = vec2(wPos.x,d)/2.;
        vec2 width = fwidth(slab);
        vec2 seam = smoothstep(.48-width,vec2(.495),abs(fract(slab)-.5));
        float soft = 1.-smoothstep(.15,.6,max(width.x,width.y));
        base *= (1.-.35*max(seam.x,seam.y)*soft)*(.84+.3*cell(floor(slab*.5)));
      } else {
        float run = abs(n.x) > .5 ? d : wPos.x;
        vec2 panel = vec2(run/4.,wPos.y/3.);
        vec2 width = fwidth(panel);
        vec2 seam = smoothstep(.485-width,vec2(.497),abs(fract(panel)-.5));
        float soft = 1.-smoothstep(.15,.6,max(width.x,width.y));
        float drip = smoothstep(.7,1.,cell(vec2(floor(run*1.4),3.)));
        base *= (1.-.3*max(seam.x,seam.y)*soft)*(1.-.4*drip*soft*fract(-wPos.y/3.))*(.8+.32*cell(floor(panel)+7.));
        base *= mix(.72,1.,smoothstep(${worksFloor.toFixed(1)},${(worksFloor + 2.6).toFixed(1)},wPos.y));
      }
      diffuseColor.rgb = base*lit;
      float haze = 1.-exp(-length(wPos-cameraPosition)*(.0042+.003*step(.5,worn)));
      diffuseColor.rgb = mix(diffuseColor.rgb,tint*(.024+.008*worn),haze);
      }
    `,
      )
  }
  return mat
}

function sign(text: string, detail: string, tone: string, bright: number) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#0c151b'
  ctx.fillRect(0, 0, 1024, 256)
  ctx.fillStyle = tone
  ctx.fillRect(0, 0, 1024, 14)
  ctx.fillRect(0, 242, 1024, 14)
  ctx.font = '600 104px system-ui'
  ctx.fillText(text, 40, 138)
  ctx.font = '500 44px monospace'
  ctx.fillStyle = '#c9d6dc'
  ctx.fillText(detail, 44, 208)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.Mesh(
    new T.PlaneGeometry(12, 3),
    new T.MeshBasicMaterial({
      map,
      fog: false,
      color: new T.Color(bright, bright, bright),
    }),
  )
}

export function underworks(scene: T.Scene) {
  const pulse = { value: 0 }
  const spotAt = Array.from(
    { length: SPOTS },
    () => new T.Vector4(0, -500, 0, 0),
  )
  const spotTint = Array.from({ length: SPOTS }, () => new T.Vector3())
  let spots = 0
  function spot(x: number, y: number, d: number, power: number, color: number) {
    const c = new T.Color(color)
    spotAt[spots].set(x, y, Z(d), power)
    spotTint[spots].set(c.r, c.g, c.b)
    return spots++
  }
  const dim = serviceMaterial(pulse, spotAt, spotTint)
  const glow = new T.MeshBasicMaterial({ toneMapped: false, fog: false })
  type Part = { matrix: T.Matrix4; color: number }
  const cubes = new Map<T.Material, Part[]>([
    [dim, []],
    [glow, []],
  ])
  const drums = new Map<T.Material, Part[]>([
    [dim, []],
    [glow, []],
  ])
  const pose = new T.Object3D()
  function place(list: Part[], color: number) {
    pose.updateMatrix()
    list.push({ matrix: pose.matrix.clone(), color })
    pose.rotation.set(0, 0, 0)
  }
  function block(
    x1: number,
    x2: number,
    y1: number,
    y2: number,
    d1: number,
    d2: number,
    color: number,
    material: T.Material = dim,
    rx = 0,
    rz = 0,
  ) {
    pose.position.set((x1 + x2) / 2, (y1 + y2) / 2, Z((d1 + d2) / 2))
    pose.scale.set(Math.abs(x2 - x1), y2 - y1, d2 - d1)
    pose.rotation.set(rx, 0, rz)
    place(cubes.get(material)!, color)
  }
  // A cylinder centred on a point, lying along the ship, across it or upright.
  function pipe(
    x: number,
    y: number,
    d: number,
    radius: number,
    length: number,
    along: 'x' | 'y' | 'd',
    color: number,
    material: T.Material = dim,
  ) {
    pose.position.set(x, y, Z(d))
    pose.scale.set(radius * 2, length, radius * 2)
    pose.rotation.set(
      along === 'd' ? Math.PI / 2 : 0,
      0,
      along === 'x' ? Math.PI / 2 : 0,
    )
    place(drums.get(material)!, color)
  }
  const upright = (
    x: number,
    y1: number,
    y2: number,
    d: number,
    r: number,
    color: number,
    m = dim as T.Material,
  ) => pipe(x, (y1 + y2) / 2, d, r, y2 - y1, 'y', color, m)
  // Two-bar guard rail along the ship or across it.
  function guard(
    x1: number,
    d1: number,
    x2: number,
    d2: number,
    y = worksFloor,
  ) {
    const across = d1 === d2
    for (const h of [0.55, 1.1])
      block(
        across ? x1 : x1 - 0.04,
        across ? x2 : x1 + 0.04,
        y + h - 0.04,
        y + h + 0.04,
        across ? d1 - 0.04 : d1,
        across ? d1 + 0.04 : d2,
        ochre,
      )
    const posts = Math.max(
      1,
      Math.round((across ? Math.abs(x2 - x1) : d2 - d1) / 3),
    )
    for (let i = 0; i <= posts; i++) {
      const x = x1 + ((x2 - x1) * i) / posts,
        d = d1 + ((d2 - d1) * i) / posts
      block(x - 0.05, x + 0.05, y, y + 1.1, d - 0.05, d + 0.05, ochre)
    }
  }
  // A wall across the ship with a doorway on the centreline.
  function partition(
    d1: number,
    d2: number,
    half: number,
    top: number,
    door: number,
    lintel: number,
  ) {
    for (const s of sides) block(s * door, s * half, 3, top, d1, d2, concrete)
    block(-door, door, lintel, top, d1, d2, concrete)
    for (const s of sides)
      block(
        s * door,
        s * (door + 0.5),
        worksFloor,
        lintel + 0.5,
        d1 - 0.15,
        d2 + 0.15,
        ochre,
      )
    block(
      -door - 0.5,
      door + 0.5,
      lintel,
      lintel + 0.5,
      d1 - 0.15,
      d2 + 0.15,
      ochre,
    )
  }
  // Ceiling fittings follow the same grid and failure pattern as the shader.
  function fittings(
    d1: number,
    d2: number,
    half: number,
    gx: number,
    gd: number,
    y: number,
    roof: number,
    color: number,
    worn = 0,
  ) {
    for (let j = Math.ceil(d1 / gd - 0.5); (j + 0.5) * gd < d2; j++)
      for (let i = Math.ceil(-half / gx - 0.5); (i + 0.5) * gx < half; i++) {
        const x = (i + 0.5) * gx,
          d = (j + 0.5) * gd
        const code = (((i * 3 + j * 5) % 7) + 7) % 7
        block(x - 1.6, x + 1.6, y + 0.3, y + 0.75, d - 0.5, d + 0.5, dark)
        block(
          x - 1.4,
          x + 1.4,
          y + 0.18,
          y + 0.3,
          d - 0.34,
          d + 0.34,
          worn && code > 2.5 ? 0x1c2226 : color,
          glow,
        )
        for (const dx of [-1.2, 1.2])
          block(
            x + dx - 0.04,
            x + dx + 0.04,
            y + 0.75,
            roof,
            d - 0.04,
            d + 0.04,
            dark,
          )
      }
  }
  const { turbine, cistern, riser, tunnel } = halls
  const end = capital.length

  // Shell: floors, ceilings and walls of each hall.
  block(-58, 58, 3, 4, 16, turbine, concrete)
  block(-10, 10, 1, 4, turbine, cistern, concrete)
  const bands = [
    [turbine, 188],
    [246, 258],
    [316, 328],
    [386, cistern],
  ]
  for (const [a, b] of bands)
    for (const s of sides) block(s * 10, s * 58, 1, 4, a, b, concrete)
  for (const s of sides) block(s * 52, s * 58, 1, 4, 188, 386, concrete)
  block(-58, 58, 3, 4, cistern, end, concrete)
  block(-20, 20, 3.1, 4, end, 890.6, 0x4a545c)
  const [wl, wr] = [well.left - 0.4, well.right + 0.4]
  block(-58, wl, 30.5, 31.5, 16, turbine, concrete)
  block(wr, 58, 30.5, 31.5, 16, turbine, concrete)
  block(wl, wr, 30.5, 31.5, 16, well.start, concrete)
  block(wl, wr, 30.5, 31.5, well.open, turbine, concrete)
  for (const x of [wl - 0.5, wr])
    block(x, x + 0.5, 30.5, 33, well.start, well.open, dark)
  block(wl, wr, 30.5, 33, well.open, well.open + 0.5, dark)
  block(-58, 58, 36.5, 37.5, turbine, cistern, concrete)
  block(-58, 58, 43.5, 44.5, 412, riser, concrete)
  block(-46, 46, 13, 14, riser, tunnel, 0x6f7774)
  block(-5.6, 5.6, 6.2, 7, tunnel, end, concrete)
  for (const s of sides) {
    block(s * 57, s * 58.5, 3, 31, 16, turbine, concrete)
    block(s * 57, s * 58.5, 3, 37, turbine, cistern, concrete)
    block(s * 57, s * 58.5, 3, 44, cistern, riser, concrete)
    block(s * 44, s * 45.5, 3, 14, riser, tunnel, 0x6f7774)
    block(s * 4.6, s * 5.6, 3, 7, tunnel, end, concrete)
  }
  block(-58, 58, 3, 31, 16, 18, concrete)
  partition(176, 180, 58, 37, 10, 16)
  partition(cistern, 412, 58, 44, 10, 14)
  block(-10, 10, 14, 14.6, cistern, 412, dark)
  partition(558, 562, 58, 44, 6, 9)
  partition(tunnel - 2, tunnel + 2, 46, 14, 4.6, 6.2)
  // The bulkhead under the promenade faces the bow gallery.
  for (const s of sides) block(s * 3.9, s * 63, 3, 49, end - 1.5, end, 0x565f66)
  block(-3.9, 3.9, 6.2, 49, end - 1.5, end, 0x565f66)
  for (const s of sides)
    block(s * 3.9, s * 4.4, worksFloor, 6.7, end - 1.7, end + 0.2, ochre)
  block(-4.4, 4.4, 6.2, 6.7, end - 1.7, end + 0.2, ochre)

  // Turbine hall.
  for (let d = 26; d < turbine - 4; d += 13) {
    const cut = d > well.start - 2 && d < well.open + 2
    block(-57, cut ? wl - 1 : 57, 28, 30.5, d - 0.7, d + 0.7, steel)
    if (cut) block(wr + 1, 57, 28, 30.5, d - 0.7, d + 0.7, steel)
  }
  for (const d of [25, 75, 125])
    for (const x of [-11, 43.6]) {
      block(x - 1.2, x + 1.2, worksFloor, 28, d - 1.2, d + 1.2, concrete)
      block(x - 1.6, x + 1.6, worksFloor, 5.2, d - 1.6, d + 1.6, ochre)
    }
  fittings(18, turbine, 57, 26, 26, 19, 30.5, amber)
  for (const d of [50, 100, 150]) {
    block(-51, -13, worksFloor, 6.2, d - 5.5, d + 5.5, concrete)
    block(-51.4, -12.6, 6.2, 6.5, d - 5.9, d + 5.9, ochre)
    pipe(-40, 12.6, d, 7, 16, 'x', green)
    pipe(-27.5, 12, d, 4.8, 9, 'x', green)
    pipe(-18, 11.4, d, 4.1, 8, 'x', ochre)
    pipe(-32, 12, d, 0.9, 39, 'x', steel)
    for (const x of [-48.2, -31.8]) pipe(x, 12.6, d, 7.5, 0.7, 'x', steel)
    for (const x of [-22.6, -13.6]) pipe(x, 11.6, d, 4.5, 0.5, 'x', steel)
    pipe(-22.3, 12, d, 4.62, 0.12, 'x', amber, glow)
    pipe(-13.3, 11.4, d, 0.5, 0.16, 'x', amber, glow)
    pipe(-13.4, 11.4, d, 1.6, 0.3, 'x', dark)
    block(-45, -35, 19, 30.5, d - 3.2, d + 3.2, steel)
    for (const dz of [-2.4, 2.4]) upright(-27.5, 16, 30.5, d + dz, 1, rust)
    for (let k = 0; k < 6; k++)
      block(-46.5 + k * 2.6, -45.5 + k * 2.6, 18.4, 19, d - 7.3, d + 7.3, steel)
    block(-12.2, -11.2, worksFloor, 5.7, d - 2.4, d + 2.4, dark)
    block(-11.2, -11.12, 4.9, 5.6, d - 2.1, d + 2.1, 0x62e6dc, glow)
    for (let k = -3; k <= 3; k++)
      block(
        -11.2,
        -11.14,
        4.5,
        4.62,
        d + k * 0.6 - 0.1,
        d + k * 0.6 + 0.1,
        k % 2 ? amber : 0x9dff9a,
        glow,
      )
    spot(-21, 13, d, 46, 0xff8a3c)
  }
  // Gantry crane over the generator floor.
  for (const s of [-1, 0.56]) {
    block(s * 56 - 0.6, s * 56 + 0.6, 24, 25.4, 19, turbine - 2, ochre)
    for (let d = 30; d < turbine; d += 26)
      block(s * 56 - 0.5, s * 56 + 0.5, 25.4, 30.5, d - 0.5, d + 0.5, steel)
  }
  block(-56, 31.4, 25.4, 27.8, 131, 135, ochre)
  block(-30, -22, 23, 25.4, 130.4, 135.6, dark)
  upright(-26, 16, 23, 133, 0.12, steel)
  block(-26.6, -25.4, 14.6, 16, 132.4, 133.6, ochre)
  for (const d of [112, 128, 144, 160]) {
    block(45, 55, worksFloor, 10.5, d - 5, d + 5, 0x55626a)
    for (let k = 0; k < 9; k++)
      block(44.4, 45, 5, 10, d - 4.5 + k, d - 4.1 + k, steel)
    for (const dz of [-3, 0, 3]) upright(50, 10.5, 13, d + dz, 0.7, 0xb7b0a0)
    block(
      44.9,
      45,
      9.3,
      9.6,
      d - 3.4,
      d + 3.4,
      d === 128 ? amber : 0x9dff9a,
      glow,
    )
  }
  for (let k = 0; k < 9; k++) {
    const d = 22 + k * 8.6
    block(
      45.5,
      55,
      worksFloor,
      worksFloor + 2.6 + (k % 3) * 2.6,
      d,
      d + 6,
      k % 2 ? 0x4a6072 : rust,
    )
  }

  // Escalators descend the well through the roof of the turbine hall.
  const run = well.end - well.start,
    drop = run / 2
  const pitch = -Math.atan(0.5),
    length = Math.hypot(run, drop)
  const mid = well.start + run / 2,
    half = 33 - drop / 2
  function incline(
    x1: number,
    x2: number,
    lift: number,
    thick: number,
    color: number,
    m: T.Material = dim,
  ) {
    block(
      x1,
      x2,
      half + lift - thick / 2,
      half + lift + thick / 2,
      mid - length / 2,
      mid + length / 2,
      color,
      m,
      pitch,
    )
  }
  incline(wl + 0.1, wr - 0.1, -0.95, 1.2, steel)
  for (const x of [
    well.left + 0.2,
    well.right - 0.2,
    (well.left + well.right) / 2,
  ]) {
    incline(x - 0.14, x + 0.14, 0.45, 1.25, dark)
    incline(x - 0.09, x + 0.09, 1.13, 0.07, 0x7ff0e6, glow)
  }
  for (let i = 0; i < 72; i++) {
    const d = well.start + ((i + 0.5) * run) / 72
    const y = 33 - (d - well.start) / 2
    block(
      well.left + 0.34,
      well.right - 0.34,
      y - 0.5,
      y,
      d - 0.42,
      d + 0.42,
      i % 2 ? 0x596369 : 0x6c777d,
    )
  }
  for (const d of [58, 72, 86])
    for (const x of [wl + 0.6, wr - 0.6])
      block(
        x - 0.5,
        x + 0.5,
        worksFloor,
        33 - (d - well.start) / 2 - 1.4,
        d - 0.5,
        d + 0.5,
        steel,
      )
  const daylight = spot(38, 35, 51, 0, 0xffffff)

  // Cistern hall: six settling basins under the reflecting pool.
  fittings(turbine + 2, cistern, 57, 27, 35, 21, 36.5, 0xbfeaff)
  const water = new T.ShaderMaterial({
    uniforms: { pulse },
    vertexShader: `varying vec3 wPos;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){
        wPos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `varying vec3 wPos; uniform float pulse;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p=wPos.xz*.45;
        float wave=sin(p.x*1.3+pulse*.7+sin(p.y*.9))*sin(p.y*1.7-pulse*.5+sin(p.x*.6));
        vec2 lamp=vec2(abs(wPos.x)-31.,mod(${approach.start.toFixed(1)}-wPos.z-188.,70.)-29.);
        float glow=exp(-dot(lamp,lamp)*.0022);
        gl_FragColor=vec4(vec3(.004,.03,.04)+vec3(.03,.36,.42)*glow*(.55+.3*wave),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  for (const c of basins)
    for (const s of sides) {
      const surface = new T.Mesh(new T.PlaneGeometry(42, 58), water)
      surface.rotation.x = -Math.PI / 2
      surface.position.set(s * 31, 3.3, Z(c))
      scene.add(surface)
      block(s * 10, s * 52, 3.75, 4, c - 1.5, c + 1.5, dark)
      for (const dz of [-1.5, 1.5]) guard(s * 10, c + dz, s * 52, c + dz)
      for (const [a, b] of [
        [c - 29, c - 1.5],
        [c + 1.5, c + 29],
      ])
        for (const x of [9.6, 52.4]) guard(s * x, a, s * x, b)
      for (const dz of [-14.5, 14.5]) {
        upright(s * 31, 1, 36.5, c + dz, 1.5, concrete)
        upright(s * 31, 3.3, 4.6, c + dz, 2.1, ochre)
      }
      upright(s * 45, 6, 36.5, c - 20, 0.9, 0x3f8b92)
      pipe(s * 45, 6, c - 17.6, 0.9, 5, 'd', 0x3f8b92)
      spot(s * 31, 1.2, c, 60, 0x35d6e6)
    }
  for (const s of sides) {
    pipe(
      s * 55.4,
      13,
      (turbine + cistern) / 2,
      1.5,
      cistern - turbine - 6,
      'd',
      0x3f8b92,
    )
    pipe(
      s * 55.8,
      17.5,
      (turbine + cistern) / 2,
      0.9,
      cistern - turbine - 6,
      'd',
      rust,
    )
    for (const [a, b] of bands) {
      const d = (a + b) / 2
      upright(s * 57.1, worksFloor, 36.5, d, 0.9, 0x3f8b92)
      pipe(s * 57.1, 9, d, 1.5, 0.4, 'y', red)
      block(s * 56.7, s * 57, 5, 7.4, d + 2, d + 4.4, dark)
      block(s * 56.62, s * 56.7, 6.6, 6.9, d + 2.3, d + 4.1, 0x9dff9a, glow)
    }
  }
  // The pool's glass floor is the ceiling over the central aisle.
  const skylight = new T.Mesh(
    new T.PlaneGeometry(pool.half * 2 - 4, pool.end - pool.start - 8),
    new T.ShaderMaterial({
      uniforms: { pulse, beam: air.beam },
      vertexShader: `varying vec3 wPos;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main(){
        wPos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
        #include <logdepthbuf_vertex>
      }`,
      fragmentShader: `varying vec3 wPos; uniform float pulse; uniform vec3 beam;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      void main(){
        #include <logdepthbuf_fragment>
        vec2 c=wPos.xz*.33;
        float ripple=sin(c.x*1.7+sin(c.y*1.3+pulse*.6))*sin(c.y*1.9+sin(c.x*1.1-pulse*.8));
        float fine=sin(c.x*5.3-pulse*.4+sin(c.y*4.1))*sin(c.y*6.1+pulse*.5);
        vec3 glass=beam*vec3(.07,.3,.36)*(.3+1.1*pow(.5+.5*ripple,3.)+.16*fine);
        gl_FragColor=vec4(vec3(.004,.008,.011)+glass,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  skylight.rotation.x = Math.PI / 2
  skylight.position.set(0, 36.42, Z((pool.start + pool.end) / 2))
  scene.add(skylight)
  for (let d = pool.start + 4; d <= pool.end - 4; d += 12)
    block(
      -pool.half + 1.6,
      pool.half - 1.6,
      36.1,
      36.46,
      d - 0.3,
      d + 0.3,
      steel,
    )
  for (const s of sides)
    block(
      s * (pool.half - 2.2),
      s * (pool.half - 1.6),
      36,
      36.5,
      pool.start + 3.6,
      pool.end - 3.6,
      steel,
    )

  // Riser gallery: service trunks climb to the districts above.
  fittings(414, riser - 2, 57, 28, 26, 24, 43.5, 0xfff0d2)
  for (const [x, d] of risers) {
    upright(x, worksFloor, 43.5, d, 5, 0x5a6770)
    upright(x, worksFloor, 5.1, d, 7.3, ochre)
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3 + 0.4
      upright(
        x + 6.2 * Math.sin(a),
        worksFloor,
        43.5,
        d + 6.2 * Math.cos(a),
        0.8,
        k % 2 ? 0x3f8b92 : rust,
      )
    }
    for (let y = 11; y < 42; y += 9) {
      upright(x, y, y + 0.5, d, 7.2, steel)
      upright(x, y - 0.3, y - 0.1, d, 5.15, cyan, glow)
    }
    spot(x, 18, d, 26, 0x5fd8e8)
  }
  for (const d of [445, 515]) {
    block(-24, 24, 34, 37, d - 2, d + 2, steel)
    block(-24, 24, 28, 29.2, d - 1.2, d + 1.2, rust)
  }
  pipe(24, 30, 480, 1.4, 70, 'd', 0x3f8b92)
  pipe(-24, 31.5, 480, 1.8, 70, 'd', steel)
  for (const s of sides)
    for (let d = 424; d < 556; d += 22) {
      upright(s * 51, worksFloor, 13.5, d, 3.2, d % 44 ? 0x6b7f88 : 0x8a8f7c)
      upright(s * 51, 13.5, 14.3, d, 2.4, steel)
      upright(s * 51, 14.3, 43.5, d, 0.5, rust)
      block(s * 47.3, s * 47.4, 6, 6.4, d - 1, d + 1, 0x9dff9a, glow)
    }

  // Sector Nine: stripped machine bays under a sagging false ceiling.
  fittings(riser + 2, tunnel - 2, 44, 20, 20, 11.5, 13, 0xc6e2a4, 1)
  let seed = 9009
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (const d of [570, 620, 670, 690])
    for (const s of sides)
      block(s * 6.2, s * 7.3, worksFloor, 13, d - 0.55, d + 0.55, 0x6f7774)
  const clear = (x: number, d: number, w: number, l: number) =>
    Math.abs(x) - w / 2 < 6.4 ||
    (x < 0 && d + l / 2 > 588 && d - l / 2 < 608) ||
    (x > 0 && d + l / 2 > 638 && d - l / 2 < 658)
  for (let i = 0; i < 150; i++) {
    const x = (rand() < 0.5 ? -1 : 1) * (8 + rand() * 33),
      d = 566 + rand() * 128
    const w = 2 + rand() * 5,
      l = 2 + rand() * 6,
      h = 1 + rand() ** 2 * 6
    if (clear(x, d, w, l)) continue
    const kind = rand()
    if (kind < 0.25) {
      upright(x, worksFloor, worksFloor + 1.1, d, 0.42, rust)
      upright(x + 1, worksFloor, worksFloor + 1.1, d + 0.4, 0.42, 0x44535a)
    } else if (kind < 0.4)
      block(
        x - w / 2,
        x + w / 2,
        worksFloor + 0.2,
        worksFloor + 0.9,
        d - l / 2,
        d + l / 2,
        0x5e665c,
        dim,
        0,
        0.16 * (rand() - 0.5) + 0.1,
      )
    else
      block(
        x - w / 2,
        x + w / 2,
        worksFloor,
        worksFloor + h,
        d - l / 2,
        d + l / 2,
        [rust, 0x4c4a3c, 0x44535a, 0x5b5449][i % 4],
      )
  }
  // Ceiling panels hang loose and a fallen beam lies across one bay.
  for (let i = 0; i < 16; i++) {
    const x = (i % 2 ? -1 : 1) * (9 + rand() * 30),
      d = 568 + rand() * 124
    block(
      x - 2,
      x + 2,
      11.4,
      11.5,
      d - 1,
      d + 1,
      0x70786f,
      dim,
      0.3 + rand() * 0.5,
      rand() - 0.5,
    )
    block(x - 0.02, x + 0.02, 8 + rand() * 2, 13, d + 1.2, d + 1.24, 0x22282c)
  }
  block(10, 34, 5.4, 6.2, 676, 677, rust, dim, 0, -0.2)
  // A lift door stuck part-way open, with hazard bands and a beacon.
  for (let k = 0; k < 8; k++)
    block(
      -6 + k * 1.5,
      -4.5 + k * 1.5,
      7.2,
      9,
      559.6,
      560.4,
      k % 2 ? 0x1c1f20 : 0xd9a520,
    )
  block(-1, 1, 9.6, 10.3, 562, 562.5, 0x2a1512)
  block(-0.6, 0.6, 9.75, 10.15, 562.5, 562.56, red, glow)
  const beacon = spot(0, 9.6, 565, 0, 0xff2a16)

  // Service tunnel to the bow.
  for (let d = tunnel + 7; d < end; d += 7) {
    for (const s of sides)
      block(s * 4.25, s * 4.6, worksFloor, 6.2, d - 0.25, d + 0.25, steel)
    block(-4.6, 4.6, 5.9, 6.2, d - 0.25, d + 0.25, steel)
  }
  for (let j = Math.ceil(tunnel / 14 - 0.5); (j + 0.5) * 14 < end; j++) {
    const d = (j + 0.5) * 14
    block(-0.5, 0.5, 5.96, 6.2, d - 0.25, d + 0.25, dark)
    block(
      -0.36,
      0.36,
      5.9,
      5.96,
      d - 0.16,
      d + 0.16,
      ((j % 3) + 3) % 3 ? 0xffd9a0 : 0x1c2226,
      glow,
    )
  }
  const mouth = (tunnel + end) / 2
  for (const s of sides) {
    pipe(s * 4.2, 5.3, mouth, 0.2, end - tunnel - 4, 'd', rust)
    pipe(s * 4.25, 4.85, mouth, 0.13, end - tunnel - 4, 'd', 0x3f8b92)
    block(s * 3.7, s * 4.5, 5.55, 5.62, tunnel + 2, end - 2, dark)
  }
  block(-1.3, 1.3, 4, 4.02, tunnel + 2, end - 2, 0x4c555b)

  // Keel gallery: benches and a telescope face the glass under the bow.
  for (const s of sides) guard(s * 19.6, end + 0.4, s * 19.6, 890)
  guard(-19.6, 890, 19.6, 890)
  for (const x of pews.at) {
    block(x - 2, x + 2, worksFloor, 4.42, pews.d - 0.3, pews.d + 0.5, 0x5d5548)
    block(x - 2, x + 2, 4.42, 5, pews.d - 0.44, pews.d - 0.3, 0x5d5548)
  }
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3
    block(
      Math.sin(a) * 0.5 - 0.04,
      Math.sin(a) * 0.5 + 0.04,
      worksFloor,
      5.5,
      886 + Math.cos(a) * 0.5 - 0.04,
      886 + Math.cos(a) * 0.5 + 0.04,
      steel,
    )
  }
  pose.position.set(0, 5.75, Z(886.4))
  pose.scale.set(0.32, 2.4, 0.32)
  pose.rotation.set(Math.PI / 2 + 0.42, 0, 0)
  place(drums.get(dim)!, 0x8a6a44)
  block(-2.6, 2.6, 7.3, 7.55, end + 0.2, end + 0.5, dark)
  block(-2.3, 2.3, 7.24, 7.3, end + 0.26, end + 0.44, 0xffc98a, glow)
  spot(0, 7, end + 2.5, 22, 0xffb872)

  const notices: [string, string, string, number, number, number, number][] = [
    ['CISTERN HALL', 'DECK 07  ·  WATER TREATMENT', '#6fe3f0', 0, 20, 175.8, 1],
    [
      'RISER GALLERY',
      'DECK 07  ·  SERVICE TRUNKS A–D',
      '#ffd9a0',
      0,
      18,
      cistern - 0.2,
      1,
    ],
    [
      'SECTOR NINE',
      'CLOSED PENDING STRUCTURAL SURVEY',
      '#ff5a3c',
      0,
      12.6,
      557.8,
      0.5,
    ],
    [
      'KEEL GALLERY',
      'OPEN TO ALL RESIDENTS',
      '#8fa3b4',
      0,
      9,
      tunnel - 2.2,
      0.16,
    ],
  ]
  for (const [title, detail, tone, x, y, d, bright] of notices) {
    const board = sign(title, detail, tone, bright)
    board.position.set(x, y, Z(d))
    scene.add(board)
  }
  const entry = sign('TURBINE HALL', 'DECK 07  ·  GENERATORS 1–3', '#ffa24a', 1)
  entry.position.set(38, 27.4, Z(well.end + 14))
  scene.add(entry)
  for (const x of [33, 43])
    block(
      x - 0.06,
      x + 0.06,
      28.9,
      30.5,
      well.end + 13.94,
      well.end + 14.06,
      dark,
    )

  const cube = new T.BoxGeometry(),
    cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 24)
  for (const [geometry, groups] of [
    [cube, cubes],
    [cylinder, drums],
  ] as const)
    for (const [material, parts] of groups) {
      const mesh = new T.InstancedMesh(geometry, material, parts.length)
      const color = new T.Color()
      parts.forEach((p, i) => {
        mesh.setMatrixAt(i, p.matrix)
        mesh.setColorAt(i, color.setHex(p.color))
      })
      // One batch spans every hall, so it is always in view.
      mesh.frustumCulled = false
      scene.add(mesh)
    }
  return (time: number) => {
    pulse.value = time
    const day = air.beam.value
    spotAt[daylight].w = 44
    spotTint[daylight].set(day.r, day.g, day.b)
    spotAt[beacon].w = 26 + 60 * Math.max(0, Math.sin(time * 2.6)) ** 6
  }
}
