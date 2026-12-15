import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bow, capital, rim, rimRadius, ship } from './ship'
import { starfield } from './stars'

export function forwardDome(scene: T.Scene) {
  const R = ship.radius,
    tau = Math.PI * 2
  const sky = new T.Group()
  scene.add(sky)
  const drift = starfield(sky)
  const frame = new T.Group()
  frame.position.set(0, R, bow)
  scene.add(frame)
  // The sightline through the habitat grows hazier with distance from the bow.
  // Draw after the sky particles, with nearer opaque terrain still occluding it.
  const haze = new T.Mesh(
    new T.CircleGeometry(R, 192),
    new T.MeshBasicMaterial({
      fog: false,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  haze.renderOrder = 20
  frame.add(haze)
  const glass = new T.Mesh(
    new T.SphereGeometry(R, 160, 80, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(
      -Math.PI / 2,
    ),
    new T.ShaderMaterial({
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec3 normalEye,eye;
        #include <common>
        #include <logdepthbuf_pars_vertex>
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          eye=mv.xyz;
          normalEye=normalMatrix*normal;
          gl_Position=projectionMatrix*mv;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `
        varying vec3 normalEye,eye;
        #include <logdepthbuf_pars_fragment>
        void main(){
          #include <logdepthbuf_fragment>
          float edge=1.-abs(dot(normalize(normalEye),normalize(eye)));
          gl_FragColor=vec4(.19,.44,.61,.012+.21*pow(edge,3.));
        }`,
    }),
  )
  glass.renderOrder = 10
  frame.add(glass)
  const dark = new T.MeshBasicMaterial({
    color: 0x192735,
    fog: false,
    toneMapped: false,
  })
  const steel = new T.MeshStandardMaterial({
    color: 0x567285,
    emissive: 0x060e15,
    metalness: 0.36,
    roughness: 0.48,
    fog: false,
  })
  const light = new T.MeshBasicMaterial({
    color: 0xa6eaff,
    fog: false,
    toneMapped: false,
  })
  const gold = new T.MeshBasicMaterial({
    color: 0xffbd7f,
    fog: false,
    toneMapped: false,
  })
  const groups = new Map<T.Material, T.BufferGeometry[]>()
  function add(m: T.Material, g: T.BufferGeometry) {
    if (!groups.has(m)) groups.set(m, [])
    groups.get(m)!.push(g)
  }
  // Meridians stop at an unobstructed circular crown above the axis.
  const crown = 1.418
  for (let i = 0; i < 32; i++) {
    const a = (tau * (i + 0.5)) / 32
    function rib(r: number, t: number, m: T.Material) {
      add(
        m,
        new T.TorusGeometry(r, t, 6, 72, crown)
          .rotateX(-Math.PI / 2)
          .rotateZ(a),
      )
    }
    rib(R, 2.6, steel)
    rib(R - 2.6, 0.39, i % 4 === 0 ? gold : light)
  }
  for (const a of [0, 0.255, 0.55, 0.86, 1.16, crown]) {
    const r = R * Math.cos(a),
      z = -R * Math.sin(a)
    add(dark, new T.TorusGeometry(r, 3.5, 8, 320).translate(0, 0, z))
    add(
      a === crown ? gold : light,
      new T.TorusGeometry(r - 3.2, 0.58, 6, 320).translate(0, 0, z + 1),
    )
  }
  // Wrap the deck, fascia and guide strips around the same profile used for walking.
  function band(
    z1: number,
    z2: number,
    h1: number,
    h2: number,
    m: T.Material,
    gap = 0,
  ) {
    const g = new T.PlaneGeometry(1, 1, 640, 1)
    const p = g.attributes.position
    for (let j = 0; j < p.count; j++) {
      const a = gap + ((tau - gap * 2) * (j % 641)) / 640
      const r = rimRadius(a) - (j < 641 ? h1 : h2)
      p.setXYZ(j, Math.sin(a) * r, -Math.cos(a) * r, (j < 641 ? z1 : z2) - bow)
    }
    g.computeVertexNormals()
    add(m, g)
  }
  const { front, rear } = rim
  const deck = new T.MeshStandardMaterial({
    color: 0x536978,
    emissive: 0x0a141d,
    roughness: 0.69,
    fog: false,
  })
  deck.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 course;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\ncourse=uv*vec2(1800.,10.);',
      )
    shader.fragmentShader =
      'varying vec2 course;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 seam=abs(fract(course+.5)-.5);
      vec2 panel=smoothstep(vec2(.003),.006+fwidth(course),seam);
      diffuseColor.rgb*=.48+.52*min(panel.x,panel.y);
    `,
      )
  }
  band(front, rear, 0, 0, deck)
  band(front, front, 0, -9, steel)
  band(rear, rear, 0, -9, steel)
  band(rear, front, -9, -9, dark)
  // The courts meet the promenade through a gap in the rear skirt and railing.
  const opening = (capital.half + 3) / (R - rim.height)
  band(rear, bow + 1, -9, -62, dark, opening)
  band(bow + 1, bow + 1, -62, -45, dark, opening)
  for (const z of [front + 3, rear - 3, (front + rear) / 2]) {
    band(z - 0.24, z + 0.24, 0.012, 0.012, dark)
    band(z - 0.045, z + 0.045, 0.025, 0.025, z === front + 3 ? gold : light)
  }
  for (const z of [front, rear]) {
    const gap = z === front ? 0.042 : opening
    band(z, z, 0.03, 0.89, dark, gap)
    band(z - 0.14, z + 0.14, 0.89, 0.89, steel, gap)
    band(z - 0.081, z + 0.081, 0.915, 0.915, z === front ? gold : light, gap)
    band(z, z, -2, -2.5, light)
  }
  for (let i = 0; i < 192; i++) {
    const a = (tau * (i + 0.5)) / 192
    const r = rimRadius(a)
    add(
      steel,
      new T.BoxGeometry(3, 3, 74)
        .rotateX(0.69)
        .translate(0, -r - 31, -29)
        .rotateZ(a),
    )
    if (Math.min(i, 191 - i) < 2) continue
    add(
      steel,
      new T.BoxGeometry(0.28, 4, 0.36).translate(0, -r + 2, -46).rotateZ(a),
    )
    add(
      light,
      new T.BoxGeometry(0.32, 1.8, 0.39).translate(0, -r + 3, -46).rotateZ(a),
    )
  }
  // Plates close the sides of the opening for the courts and service tunnel.
  for (const side of [-1, 1])
    add(
      dark,
      new T.BoxGeometry(0.6, 55, rear - bow + 3).translate(
        side * (capital.half + 3),
        rim.height - 34 - R,
        (rear - bow) / 2,
      ),
    )
  for (const [material, geos] of groups) {
    material.side = T.DoubleSide
    frame.add(new T.Mesh(mergeGeometries(geos), material))
  }
  return (time: number, z: number) => {
    drift(time)
    const path = Math.max(0, z - bow - 300)
    haze.visible = path > 0
    haze.material.color.copy(scene.background as T.Color)
    haze.material.opacity = 1 - Math.exp(-path * (0.00026 + 0.000000032 * path))
  }
}
