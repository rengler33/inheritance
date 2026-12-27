import * as T from 'three'
import {
  base,
  clearing,
  dam,
  field,
  footbridge,
  groundHeight,
  jetty,
  origin,
  shore,
  stream,
  water,
} from './basin'
import { smooth } from './ship'

// Keep the two banks separate at the vertical face of the dam. Extra samples
// follow the stream cuts and the transition from shallow water to dry land.
export function basinLand(scene: T.Scene) {
  const margin = 120
  const aft = origin - clearing.z[1] - margin,
    end = origin - clearing.z[0] + margin
  const outlet = field.aft - 30
  const edge = clearing.x[1] + margin
  const xyz: number[] = [],
    indices: number[] = [],
    info: number[] = []
  const lo = stream.x - stream.half,
    hi = stream.x + stream.half
  function axis(bounds: number[], steps: number[]) {
    const points: number[] = []
    for (let i = 0; i < steps.length; i++) {
      const span = bounds[i + 1] - bounds[i],
        n = Math.ceil(span / steps[i])
      for (let j = 0; j < n; j++) points.push(bounds[i] + (span * j) / n)
    }
    return [...points, bounds[bounds.length - 1]]
  }
  const xs = axis(
    [
      -edge,
      -field.half,
      -dam.half,
      -water.half,
      lo,
      hi,
      water.half,
      dam.half,
      field.half,
      edge,
    ],
    [14, 6, 2, 4, 4, 4, 2, 6, 14],
  )
  function grid(ds: number[], lake: boolean) {
    for (let j = 0; j < ds.length; j++) {
      const d = ds[j]
      for (let i = 0; i < xs.length; i++) {
        const x = xs[i],
          z = origin - d
        const outside = Math.max(
          Math.abs(x) - field.half,
          field.aft - d,
          d - field.end,
        )
        const h = groundHeight(x, lake ? Math.max(d, dam.depth + 0.001) : d)
        const drop = smooth(1, margin, outside)
        xyz.push(x, h - drop * (h + 24), z)
        const bank = shore(x, d)
        const trail = lake
          ? Math.min(
              Math.abs(bank - 19),
              x < 0
                ? Math.abs(d - jetty[0][1]) + Math.max(0, -x + jetty[0][0] - 55)
                : 100,
            )
          : Math.min(
              Math.abs(d - footbridge[1]) + Math.max(0, Math.abs(x) - 60),
              Math.abs(Math.abs(x) - dam.half - 10),
            )
        info.push(lake ? bank : 100, trail, outside)
        if (!i || !j) continue
        if (!lake && x > lo && x <= hi && d <= 0 && d > outlet) continue
        if (!lake && d > 0 && x > -dam.half && x <= dam.half) continue
        const k = xyz.length / 3 - 1,
          n = xs.length
        indices.push(k - n - 1, k - n, k, k - n - 1, k, k - 1)
      }
    }
  }
  grid(axis([aft, outlet, field.aft, 0, dam.depth], [15, 10, 3, 7]), false)
  grid(
    axis(
      [
        dam.depth,
        water.straight,
        water.straight + water.half + 14,
        field.end,
        end,
      ],
      [5, 3, 6, 15],
    ),
    true,
  )
  const land = new T.BufferGeometry()
  land.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  land.setAttribute('bank', new T.Float32BufferAttribute(info, 3))
  land.setIndex(indices)
  land.computeVertexNormals()
  function texture(name: string) {
    const map = new T.TextureLoader().load(
      import.meta.env.BASE_URL + 'materials/' + name + '_diff_1k.jpg',
    )
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  const material = new T.MeshLambertMaterial({
    map: texture('aerial_grass_rock'),
  })
  const gravel = texture('gravel')
  material.onBeforeCompile = (shader) => {
    shader.uniforms.gravel = { value: gravel }
    shader.vertexShader =
      'attribute vec3 bank; varying vec3 terrain;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      vMapUv=position.xz;
      terrain=bank;
    `,
      )
    shader.fragmentShader =
      'uniform sampler2D gravel; varying vec3 terrain;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 grass=texture2D(map,vMapUv*.097).rgb;
      vec3 rock=texture2D(gravel,vMapUv*.31).rgb;
      float clump=texture2D(weather,vMapUv*.009).r;
      vec3 turf=mix(vec3(.047,.137,.085),vec3(.48,.55,.105),clump+grass.g*.4);
      float sand=1.-smoothstep(1.,8.,terrain.x+grass.g*4.);
      float walk=(1.-smoothstep(1.65,3.75,terrain.y+grass.g))* (1.-smoothstep(0.,8.,terrain.z));
      diffuseColor.rgb=mix(turf*(.32+grass*2.4),rock*vec3(1.86,1.71,1.49),max(walk,sand));
      totalEmissiveRadiance+=night*diffuseColor.rgb*vec3(.095,.13,.16)*(walk+.48*sand);
    `,
      )
  }
  const ground = new T.Mesh(land, material)
  ground.receiveShadow = true
  scene.add(ground)
  return outlet
}

// The lake, tailrace and falling sheet all use the habitat weather clock.
// The terrain occludes the horizontal surface right at the waterline.
export function basinWater(scene: T.Scene, aft: number) {
  const points: number[] = [],
    depth: number[] = [],
    index: number[] = []
  function strip(
    y: number,
    d: number,
    left: number,
    right: number,
    n: number,
    first: boolean,
    lake = false,
  ) {
    for (let i = 0; i <= n; i++) {
      const x = left + ((right - left) * i) / n
      const k = depth.length
      points.push(x, y, origin - d)
      depth.push(
        lake
          ? y - groundHeight(x, Math.max(d, dam.depth + 0.001))
          : base - stream.level,
      )
      if (i && !first) index.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
    }
  }
  const span = water.half + 5
  for (let j = 0; j <= 40; j++)
    strip(
      water.level,
      dam.depth + ((water.straight + span - dam.depth) * j) / 40,
      -span,
      span,
      40,
      j === 0,
      true,
    )
  strip(
    stream.level,
    aft,
    stream.x - stream.half,
    stream.x + stream.half,
    1,
    true,
  )
  strip(
    stream.level,
    0,
    stream.x - stream.half,
    stream.x + stream.half,
    1,
    false,
  )
  for (const [y, d] of [
    [stream.level, -3],
    [base + 3, -0.55],
    [water.level, -0.08],
  ])
    strip(
      y,
      d,
      stream.x - stream.half + 0.6,
      stream.x + stream.half - 0.6,
      1,
      y === stream.level,
    )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('depthBelow', new T.Float32BufferAttribute(depth, 1))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const surface = new T.MeshBasicMaterial({ side: T.DoubleSide })
  surface.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float depthBelow; varying vec4 pool;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      pool=vec4(position,depthBelow);
    `,
      )
    shader.fragmentShader =
      'varying vec4 pool;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec3 eye=normalize(cameraPosition-pool.xyz);
      float d=${origin.toFixed(1)}-pool.z;
      float t=drift*1000.;
      vec2 p=pool.xz;
      bool falling=d<=0. && pool.y>${(stream.level + 0.001).toFixed(3)};
      if(falling)p=vec2(pool.x,pool.y*.04+t*.36);
      else if(d<=0.)p.y-=t*.8;
      vec2 noise=vec2(texture2D(weather,p*vec2(.033,.12)+t*.017).r,
        texture2D(weather,p*vec2(.061,.18)-t*.032).r)-.48;
      vec2 chop=vec2(sin(p.x*7.+p.y*11.+noise.x*36.+t),sin(p.y*15.+noise.y*43.-t*2.));
      noise+=chop*.085/(1.+length(fwidth(p))*3.);
      vec3 n=normalize(vec3(noise.x*.44,1.,noise.y*.82));
      float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),3.);
      float sheen=pow(max(0.,dot(reflect(-eye,n),solar)),170.);
      vec3 deep=mix(vec3(.053,.39,.31),vec3(.008,.097,.155),smoothstep(0.,7.,pool.w));
      vec3 tint=deep*(.13+.87*beam)*(.92+noise.x*.48);
      tint=mix(tint,skyTint*skyTint,.07+.51*fresnel);
      tint+=beam*(sheen*3.+.01);
      tint+=night*vec3(.007,.022,.038)*(.52+noise.y);
      if(falling){
        float streak=texture2D(weather,vec2(p.x*.135,p.y*.17)).r;
        tint=vec3(.038,.21,.31)*(.24+beam);
        noise.x=1.25*streak+.17*sin(p.x*21.+streak*6.)-.68;
      }
      float foam=falling?.53+noise.x:(d<=0.?1.-smoothstep(2.,9.,-d+noise.y*8.):.56*(1.-smoothstep(.01,.23,pool.w+noise.x*.4)));
      diffuseColor.rgb=mix(tint,vec3(.67,.87,.94)*(.11+beam),clamp(foam,0.,1.));
    `,
      )
  }
  scene.add(new T.Mesh(geo, surface))
}
