import * as T from 'three'
import { ship } from './ship'

// Wooded slopes at the south end of the canal.
export function gardens(scene: T.Scene, random: () => number) {
  const canopy = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial(),
    2200,
  )
  const transform = new T.Object3D()
  let count = 0

  const terrain = new T.PlaneGeometry(575, 780, 96, 120)
  terrain.rotateX(-Math.PI / 2)
  const positions = terrain.getAttribute('position')
  function height(x: number, z: number) {
    const bend = ship.radius - Math.sqrt(ship.radius ** 2 - x ** 2)
    const ridge =
      36 +
      18 * Math.sin(z * 0.019 + x * 0.008) +
      13 * Math.sin(x * 0.036 + z * 0.024) +
      8 * Math.cos(x * 0.044 - z * 0.052)
    return (
      bend -
      5 +
      ridge *
        Math.sin((Math.PI * z) / 780) ** 0.7 *
        Math.cos((Math.PI * x) / 575) ** 0.65
    )
  }
  const colors = []
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i),
      z = positions.getZ(i) + 390
    const y = height(x, z) + random() * 1.8
    positions.setXYZ(i, x, y, z + 321)
    colors.push(
      ...new T.Color(0x668345).multiplyScalar(0.6 + random() * 0.66).toArray(),
    )
  }
  terrain.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  terrain.computeVertexNormals()
  scene.add(
    new T.Mesh(
      terrain,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  )
  for (let i = 0; i < 2200; i++) {
    const x = (random() - 0.5) * 528,
      z = 10 + random() ** 1.7 * 727
    const y = height(x, z)
    if (z < 52 && z > 17) continue
    const size = 3 + random() * 5
    transform.position.set(x, y + size * 0.42, 321 + z)
    transform.rotation.set(0, random() * 6, 0.22 * random())
    transform.scale.set(size, size * (0.8 + random() * 0.98), size)
    transform.updateMatrix()
    canopy.setMatrixAt(count, transform.matrix)
    canopy.setColorAt(
      count++,
      new T.Color().setHSL(
        0.19 + random() * 0.08,
        0.27 + random() * 0.18,
        0.048 + random() * 0.116,
      ),
    )
  }
  canopy.count = count
  scene.add(canopy)
}

export function distantCity() {
  const mat = new T.MeshLambertMaterial()
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 grid;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      grid=uv*vec2(abs(normal.x)>.5?size.z:size.x,size.y)/vec2(3.,4.);
      if(abs(normal.y)>.5)grid=vec2(0.);
    `,
      )
    shader.fragmentShader =
      'varying vec2 grid;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 f=fract(grid);
      float panes=step(.2,f.x)*step(.33,f.y);
      float aa=smoothstep(.28,.86,max(fwidth(grid.x),fwidth(grid.y)));
      diffuseColor.rgb*=1.-mix(panes,.5,aa)*.69;
      float lit=step(.89-.39*night,fract(sin(dot(floor(grid),vec2(38.1,33.7)))*4157.));
      // Group subpixel windows into larger, softly filtered patches.
      float block=texture2D(weather,(grid+airRay.xy*.012+cameraPosition.xy*.012)/1024.).r;
      float clusters=.016+.21*smoothstep(.47,.72,block);
      totalEmissiveRadiance+=vec3(.42,.21,.08)*mix(lit*panes,night*clusters,aa);
    `,
      )
  }
  return mat
}
