import * as T from 'three'
import {
  clearing,
  field,
  glasshouses,
  tiers,
  groundHeight,
  hillEnd,
  origin,
  portal,
  tunnel,
} from './hearth'
import { smooth } from './ship'

// Keep the yard and its paths in the grass mesh. Beyond the fence the meadow
// rolls down under the surrounding district, which follows the curved hull.
export function meadow(scene: T.Scene) {
  const edge = 140
  const width = clearing.x[1] - clearing.x[0] + 2 * edge
  const length = clearing.z[1] - clearing.z[0] + 2 * edge
  const land = new T.PlaneGeometry(width, length, width / 5, length / 15)
  land.rotateX(-Math.PI / 2)
  land.translate(0, 0, (clearing.z[0] + clearing.z[1]) / 2)
  const p = land.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    const out = Math.max(
      clearing.x[0] - x,
      x - clearing.x[1],
      clearing.z[0] - z,
      z - clearing.z[1],
    )
    p.setY(i, groundHeight(x) - 24 * smooth(0, edge, out))
  }
  land.computeVertexNormals()
  function texture(name: string) {
    const tex = new T.TextureLoader().load(
      import.meta.env.BASE_URL + 'materials/' + name + '_diff_1k.jpg',
    )
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }
  const mat = new T.MeshLambertMaterial({ map: texture('aerial_grass_rock') })
  const gravel = texture('gravel')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.gravel = { value: gravel }
    shader.uniforms.nurseries = {
      value: glasshouses.map(
        ([x, d, w, l]) => new T.Vector4(x, d, w / 2, l / 2),
      ),
    }
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      'vMapUv=position.xz;',
    )
    shader.fragmentShader =
      `uniform sampler2D gravel;
      uniform vec4 nurseries[${glasshouses.length}];
      ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 q=vec2(vMapUv.x,${origin.toFixed(1)}-vMapUv.y);
      vec3 grass=texture2D(map,q*.084).rgb;
      vec3 grit=texture2D(gravel,q*.24).rgb;
      float furrow=sin(q.x*1.8+sin(q.y*.09)*.6);
      vec3 green=mix(vec3(.18,.31,.065),vec3(.48,.49,.11),.43+.18*furrow+.24*sin(q.x*.13+q.y*.061));
      float verge=max(abs(q.x)-${field.half.toFixed(1)},max(q.y-${field.end.toFixed(1)},${field.aft.toFixed(1)}-q.y));
      float wild=smoothstep(-6.,35.,verge+grass.r*8.);
      green=mix(green,vec3(.13,.29,.083)*(.89+.16*sin(q.x*.19+q.y*.27)),wild);
      float path=min(abs(q.x-(${tunnel.x}))-3.,abs(q.y-${hillEnd.toFixed(1)})-6.);
      float yard=max(abs(q.x-(${portal.x}))-31.,-q.y-69.);
      if(q.y<0.) path=yard;
      path=max(path,max(abs(q.x)-${(field.half - 4).toFixed(1)},q.y-${(field.end - 5).toFixed(1)}));
      float worn=1.-smoothstep(-.8,1.5,min(path,max(abs(q.x-${tiers[tiers.length - 1].ramp.toFixed(1)})-2.,abs(q.y-${hillEnd.toFixed(1)})-8.))+grass.r*1.2);
      diffuseColor.rgb=mix(green*(.28+grass*2.),grit*vec3(1.7,1.58,1.36),worn);
      float nearGlass=1000.;
      for(int i=0;i<${glasshouses.length};i++){
        vec4 house=nurseries[i];
        vec2 delta=abs(q-house.xy)-house.zw;
        nearGlass=min(nearGlass,max(delta.x,delta.y));
      }
      totalEmissiveRadiance+=night*diffuseColor.rgb*vec3(1.,.74,.43)*.57*exp(-.18*max(0.,nearGlass));
    `,
      )
  }
  const mesh = new T.Mesh(land, mat)
  mesh.receiveShadow = true
  scene.add(mesh)
}

// Paint a strip of plants per variety. Crossing short strips keeps the rows
// full when seen along the furrows, without modelling individual leaves.
export function crops(scene: T.Scene, rand: () => number) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const c = canvas.getContext('2d')!
  const positions: number[] = [],
    uv: number[] = [],
    colors: number[] = []
  const color = new T.Color()
  for (let type = 0; type < 4; type++) {
    c.save()
    c.translate(0, 256 * type)
    c.beginPath()
    c.rect(0, 3, 1024, 250)
    c.clip()
    function oval(
      x: number,
      y: number,
      w: number,
      h: number,
      a: number,
      fill: string,
    ) {
      c.fillStyle = fill
      c.beginPath()
      c.ellipse(x, y, w, h, a, 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 105; i++) {
      const x = rand() * 1024,
        y = 28 + rand() * 99
      const grain = type === 1
      const hue = [93, 47, 116, 76][type] + rand() * 19
      const tone = (l: number) => 'hsl(' + hue + ',54%,' + l + '%)'
      c.strokeStyle = tone(30)
      c.lineWidth = grain ? 3 : 5
      c.beginPath()
      c.moveTo(x, 256)
      c.lineTo(x, y)
      c.stroke()
      for (let j = 0; j < 8; j++) {
        const side = j % 2 ? 1 : -1
        const v = 240 - ((240 - y) * j) / 8
        const a = side * (0.35 + rand() * 0.98)
        const w = grain ? 3 : 9 + rand() * 13
        oval(
          x + Math.sin(a) * 25,
          v - 15,
          w,
          37,
          a,
          tone(15 + (256 - v) * 0.14 + rand() * 14),
        )
      }
      if (grain) {
        oval(x, y, 5, 24, 0.09, '#f6c45c')
        oval(x + 2, y - 8, 2, 17, 0.09, '#fff0a1')
      } else if (type === 0 && i % 3 === 0) {
        for (let k = 0; k < 3; k++) {
          const u = x + rand() * 37 - 18,
            v = y + rand() * 50
          oval(u, v, 13, 12, 0, '#b93817')
          oval(u - 2, v - 3, 10, 8, 0, '#fc6126')
          oval(u - 4, v - 6, 3, 2, 0, '#ffce6e')
        }
      } else if (type === 3 && i % 5 === 0) {
        for (let j = 0; j < 11; j++) {
          const a = (j * Math.PI * 2) / 11
          oval(x + Math.sin(a) * 20, y - Math.cos(a) * 20, 8, 15, a, '#ffbd19')
        }
        oval(x, y, 15, 15, 0, '#69340d')
      }
    }
    c.restore()
  }
  function row(
    x: number,
    y: number,
    d: number,
    dx: number,
    dd: number,
    h: number,
    type: number,
  ) {
    const u = rand(),
      v = 1 - type / 4
    const end = u + Math.hypot(dx, dd) / (h * 4)
    color.setScalar(0.68 + rand() * 0.52)
    for (const i of [0, 1, 2, 2, 1, 3]) {
      const top = i > 1,
        right = i % 2
      positions.push(x + dx * right, y + (top ? h : 0), origin - d - dd * right)
      uv.push(right ? end : u, v - (top ? 0.003 : 0.247))
      const f = top ? 1 : 0.34
      colors.push(color.r * f, color.g * f, color.b * f)
    }
  }
  function sow(
    a: number,
    b: number,
    start: number,
    end: number,
    y: number,
    type: number,
  ) {
    const h = [1.08, 1.4, 0.72, 1.63][type]
    for (let x = a + 0.34; x < b - 0.18; x += 0.72)
      row(
        x,
        y,
        start + 0.12,
        0,
        end - start - 0.24,
        h * (0.85 + rand() * 0.22),
        type,
      )
    for (let d = start + 0.31; d < end - 0.16; d += 0.88)
      row(a + 0.14, y, d, b - a - 0.28, 0, h * (0.82 + rand() * 0.21), type)
  }
  function finish() {
    const map = new T.CanvasTexture(canvas)
    map.wrapS = T.RepeatWrapping
    map.colorSpace = T.SRGBColorSpace
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    const mesh = new T.Mesh(
      geo,
      new T.MeshLambertMaterial({
        map,
        side: T.DoubleSide,
        alphaTest: 0.4,
        vertexColors: true,
        emissive: 0x101603,
      }),
    )
    mesh.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
        totalEmissiveRadiance+=night*diffuseColor.rgb*vec3(.48,.36,.17);
      `,
      )
    }
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  return { sow, finish }
}
