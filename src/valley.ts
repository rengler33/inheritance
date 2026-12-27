import * as T from 'three'
import { scatter } from './detail'
import {
  meadow,
  plant,
  shore,
  trailDistance,
  trailWidth,
  trailX,
  valleyHeight,
} from './ship'

// A single surface blends grass, gravel and the wet margin. No separate
// road mesh or decals competing with the ground at shallow viewing angles.
function valleyFloor(scene: T.Scene) {
  const land = new T.PlaneGeometry(600, 780, 300, 390)
  land.rotateX(-Math.PI / 2)
  const position = land.getAttribute('position')
  const weights = []
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      d = 722 - position.getZ(i)
    position.setXYZ(i, x, valleyHeight(x, d), -d)
    weights.push(
      trailDistance(x, d),
      Math.max(shore(x, d), 18 - Math.hypot((x - 28) * 0.8, d - 785)),
    )
  }
  land.computeVertexNormals()
  land.setAttribute('land', new T.Float32BufferAttribute(weights, 2))
  const load = (name: string) => {
    const tex = new T.TextureLoader().load(
      import.meta.env.BASE_URL + 'materials/' + name + '_diff_1k.jpg',
    )
    tex.wrapS = tex.wrapT = T.RepeatWrapping
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }
  const mat = new T.MeshLambertMaterial({ map: load('aerial_grass_rock') })
  const gravel = load('gravel')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.gravel = { value: gravel }
    shader.vertexShader =
      'attribute vec2 land; varying vec2 terrain;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      #include <uv_vertex>
      vMapUv=position.xz;
      terrain=land;
    `,
      )
    shader.fragmentShader =
      'uniform sampler2D gravel; varying vec2 terrain;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 grass=texture2D(map,vMapUv*.091).rgb;
      vec3 grit=texture2D(gravel,vMapUv*.28).rgb;
      float variation=sin(vMapUv.x*.11+vMapUv.y*.16)*cos(vMapUv.y*.079)+grass.g;
      vec3 meadow=mix(vec3(.068,.18,.055),vec3(.33,.46,.13),.42+.32*variation);
      meadow*=.19+grass*2.2;
      meadow*=.8+.22*cos(vMapUv.y*.32+sin(vMapUv.x*.41))+.1*sin(vMapUv.x*.85+vMapUv.y*.55);
      float path=1.-smoothstep(1.75,2.72,terrain.x+grass.r*.9);
      vec3 dirt=grit*vec3(1.73,1.82,1.73);
      vec3 ground=mix(meadow,dirt,path);
      ground=mix(grit*.78,ground,smoothstep(1.,7.,terrain.y+variation));
      diffuseColor.rgb=ground;
    `,
      )
  }
  const mesh = new T.Mesh(land, mat)
  mesh.receiveShadow = true
  scene.add(mesh)
}

function fir(rand: () => number) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 512
  const c = canvas.getContext('2d')!
  {
    c.fillStyle = '#4a3828'
    c.fillRect(125, 25, 6, 487)
    for (let i = 0; i < 230; i++) {
      const y = 447 - i * 1.87,
        w = (0.42 + rand() * 0.53) * y * 0.28 * (i % 2 ? 1 : -1)
      const drop = (rand() * 0.13 - 0.065) * y
      const shade = 22 + rand() * 30
      c.strokeStyle = 'hsl(88,26%,' + shade + '%)'
      c.lineWidth = 1.1
      c.beginPath()
      c.moveTo(128, y)
      c.lineTo(128 + w, y + drop)
      for (let k = 0; k < 33; k++) {
        const t = rand(),
          x = 128 + w * t,
          v = y + drop * t
        c.moveTo(x, v)
        c.lineTo(x + (rand() - 0.45) * 17, v - 3 - rand() * 22)
      }
      c.stroke()
    }
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.32,
    emissive: 0x080f07,
  })
}

// A tuft of tapered, leaning blades with occasional wildflower heads.
function tuft(rand: () => number) {
  const vertices: number[] = [],
    colors: number[] = []
  for (let i = 0; i < 19; i++) {
    const x = rand() - 0.5,
      z = rand() - 0.5,
      h = rand() * 0.68 + 0.32
    const a = rand() * 6.28,
      dx = Math.cos(a) * 0.022,
      dz = Math.sin(a) * 0.022
    const tx = x + z * 0.46,
      tz = z - x * 0.43
    vertices.push(x - dx, -0.18, z - dz, x + dx, -0.18, z + dz, tx, h, tz)
    colors.push(0.04, 0.074, 0.012, 0.08, 0.11, 0.02, 0.62, 0.74, 0.18)
    if (i === 0) {
      vertices.push(
        tx - 0.046,
        h,
        tz,
        tx + 0.045,
        h,
        tz + 0.04,
        tx,
        h + 0.082,
        tz - 0.03,
      )
      colors.push(1, 0.53, 0.04, 1, 0.87, 0.25, 1, 0.91, 0.34)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

export function valley(
  scene: T.Scene,
  rand: () => number,
  tree: (x: number, y: number, z: number, s: number) => void,
) {
  valleyFloor(scene)
  const cards = new T.PlaneGeometry(1, 1)
  // Three crossed cards make a tree. From afar one is enough, so the others
  // are batches of their own that drop out with distance.
  const needles = fir(rand)
  const pines = [0, 1, 2].map((k) => {
    const batch = new T.InstancedMesh(cards, needles, 3667)
    return k ? scatter(batch, 1.8) : batch
  })
  const grass = new T.InstancedMesh(
    tuft(rand),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    14000,
  )
  const stones = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ flatShading: true }),
    1400,
  )
  const obj = new T.Object3D()
  scatter(grass, 1.2)
  scatter(stones, 2)
  for (const batch of [...pines, grass, stones]) {
    batch.count = 0
    batch.receiveShadow = true
    batch.castShadow = batch !== grass
    scene.add(batch)
  }
  function put(
    batch: T.InstancedMesh,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    angle: number,
    tint: number,
  ) {
    if (batch.count >= batch.instanceMatrix.count) return
    obj.position.set(x, y, -d)
    obj.rotation.set(0, angle, 0)
    obj.scale.set(w, h, w * 0.84)
    obj.updateMatrix()
    batch.setMatrixAt(batch.count, obj.matrix)
    batch.setColorAt(batch.count++, new T.Color(tint))
  }
  function pine(x: number, d: number, h: number) {
    const y = valleyHeight(x, d),
      angle = rand() * Math.PI
    const tint = rand() < 0.48 ? 0xc6d5bf : 0x97b9aa
    plant(x, -d, 0.25 + h * 0.01)
    for (let k = 0; k < 3; k++)
      put(
        pines[k],
        x,
        y + h * 0.46,
        d,
        h * 0.51,
        h,
        angle + (k * Math.PI) / 3,
        tint,
      )
  }
  // Clumps of firs on the slopes, with a clear sightline from the ridge.
  for (let i = 0; i < 4900; i++) {
    const x = rand() * 532 - 266,
      d = 368 + rand() * 685
    const gap = trailDistance(x, d) - trailWidth(d)
    if (gap < 2 || shore(x, d) < 7) continue
    if (d > 503 && d < 860 && Math.abs(x) < trailX(d) + 2) continue
    if (Math.sin(x * 0.047) + Math.sin(d * 0.052) < -0.85) continue
    pine(x, d, 9 + rand() * 18)
  }
  for (let i = 0; i < 230; i++) {
    const d = 368 + rand() * 596
    const x = (i % 2 ? 1 : -1) * (trailX(d) + trailWidth(d) + rand() * 13 + 1)
    if (i % 4 < 2) {
      const size = 1.25 + rand() * 1.08
      tree(x, valleyHeight(x, d) - 0.16, -d, size)
      plant(x, -d, 0.3 * size)
    } else pine(x, d, 13 + rand() * 10)
  }
  for (let i = 0; i < 12000; i++) {
    const d = 334 + rand() * 634
    const x =
      (i % 2 ? 1 : -1) *
      (trailX(d) + (rand() < 0.5 ? -1 : 1) * (2.34 + rand() ** 2 * 11))
    if (trailDistance(x, d) < 2.24 || shore(x, d) < 0) continue
    const h = 0.15 + rand() * 0.38,
      y = valleyHeight(x, d) - 0.04
    put(grass, x, y, d, 0.8 + rand() * 0.68, h, rand() * 6.28, 0xf2edc2)
  }
  // A small wooded island and a broken edge of reeds and boulders.
  for (let i = 0; i < 19; i++) {
    const x = 28 + rand() * 22 - 11,
      d = 785 + rand() * 14 - 7
    if (i % 4 === 0) tree(x, valleyHeight(x, d) - 0.4, -d, 1.55)
    else pine(x, d, 7 + rand() * 11)
  }
  for (let i = 0; i < 2100; i++) {
    const a = rand() * Math.PI * 2,
      r = 99 + rand() * 13
    const x = r * Math.sin(a),
      d = 750 + (r * Math.cos(a)) / 0.72
    const y = valleyHeight(x, d)
    if (y < -0.3 || y > 1.5 || trailDistance(x, d) < 4) continue
    put(grass, x, y - 0.08, d, 1.08, 0.58 + rand() * 0.87, a, 0xb6b876)
  }
  for (let i = 0; i < 650; i++) {
    const x = rand() * 130 - 65,
      d = 559 + rand() * 66
    if (trailDistance(x, d) < 3) continue
    put(
      grass,
      x,
      valleyHeight(x, d) - 0.05,
      d,
      1.1,
      0.21 + rand() * 0.38,
      rand() * 6,
      0xe6df93,
    )
  }
  for (let i = 0; i < 92; i++) {
    const a = rand() * 6.28,
      x = 28 + 14 * Math.sin(a),
      d = 785 - 3 * Math.sin(x * 0.15) + 11 * Math.cos(a)
    put(
      stones,
      x,
      valleyHeight(x, d),
      d,
      1 + rand() * 3,
      1 + rand(),
      a,
      0x67665d,
    )
  }
  for (let i = 0; i < 1300; i++) {
    const a = rand() * Math.PI * 2,
      r = 94 + rand() * 20
    const x = r * Math.sin(a),
      d = 750 + (r * Math.cos(a)) / 0.72
    const size = 0.36 + rand() ** 3 * 3.6
    if (trailDistance(x, d) < trailWidth(d) + size) continue
    const y = valleyHeight(x, d),
      tall = size * (0.45 + rand() * 0.56)
    put(stones, x, y, d, size, tall, a, rand() < 0.5 ? 0x847e71 : 0x575950)
    // Boulders are half buried. The low ones can be climbed.
    plant(x, -d, size * 0.72, y + tall * 0.72)
  }
  fence(scene)
}

// A post and rail fence marks where the valley gives way to the districts.
function fence(scene: T.Scene) {
  const { half, south, north } = meadow
  const edge = 0.5
  const line: number[][] = []
  for (let d = south - edge; d < north + edge; d += 3)
    line.push([half + edge, d])
  for (let x = half + edge; x > -half - edge; x -= 3)
    line.push([x, north + edge])
  for (let d = north + edge; d > south - edge; d -= 3)
    line.push([-half - edge, d])
  for (let x = -half - edge; x <= half + edge; x += 3)
    line.push([x, south - edge])
  const rails = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshLambertMaterial({ color: 0x74644f }),
    line.length * 3,
  )
  rails.count = 0
  const obj = new T.Object3D(),
    to = new T.Vector3()
  const place = (w: number, h: number, l: number) => {
    obj.scale.set(w, h, l)
    obj.updateMatrix()
    rails.setMatrixAt(rails.count++, obj.matrix)
  }
  const open = (x: number, d: number) =>
    trailDistance(x, d) < trailWidth(d) + 0.6
  line.forEach(([x, d], i) => {
    const [nx, nd] = line[(i + 1) % line.length]
    if (open(x, d)) return
    const y = valleyHeight(x, d)
    obj.rotation.set(0, 0, 0)
    obj.position.set(x, y + 0.6, -d)
    place(0.16, 1.4, 0.16)
    if (open(nx, nd)) return
    to.set(nx, valleyHeight(nx, nd), -nd)
    for (const h of [0.5, 1.05]) {
      obj.position.set((x + nx) / 2, (y + to.y) / 2 + h, -(d + nd) / 2)
      obj.lookAt(to.x, to.y + h, to.z)
      place(0.07, 0.12, Math.hypot(nx - x, to.y - y, nd - d))
    }
  })
  rails.castShadow = rails.receiveShadow = true
  scene.add(rails)
}
