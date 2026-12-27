import * as T from 'three'
import {
  clearing,
  field,
  groundHeight,
  origin,
  vessel,
  catwalk,
  shopDoors,
} from './aft'
import { smooth } from './ship'

// Concrete expansion joints, painted exclusion lines and work light spill
// share the same surface, so the markings stay put at grazing angles.
export function yard(scene: T.Scene) {
  const margin = 130
  const width = clearing.x[1] - clearing.x[0] + 2 * margin
  const length = clearing.z[1] - clearing.z[0] + 2 * margin
  const geo = new T.PlaneGeometry(width, length, width / 6, 35)
  geo.rotateX(-Math.PI / 2)
  geo.translate(0, 0, (clearing.z[0] + clearing.z[1]) / 2)
  const p = geo.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    const out = Math.max(
      0,
      Math.abs(x) - clearing.x[1],
      clearing.z[0] - z,
      z - clearing.z[1],
    )
    p.setY(i, groundHeight(x) - 32 * smooth(0, margin, out))
  }
  geo.computeVertexNormals()
  const map = new T.TextureLoader().load(
    import.meta.env.BASE_URL + 'materials/concrete_pavement_diff_1k.jpg',
  )
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  const mat = new T.MeshLambertMaterial({ map })
  const [, d, w, l] = vessel
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      'vMapUv=position.xz;',
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 p=vec2(vMapUv.x,${origin.toFixed(1)}-vMapUv.y);
      vec3 concrete=texture2D(map,p*.21).rgb;
      float grain=texture2D(weather,p*.018).r;
      vec2 cell=abs(fract(p/5.)-.5);
      float seam=max(cell.x,cell.y);
      float wear=(1.-smoothstep(.04,.24,fwidth(seam)));
      float outside=max(abs(p.x)-${field.half.toFixed(1)},max(${field.aft.toFixed(1)}-p.y,p.y-${field.end.toFixed(1)}));
      vec3 slab=concrete*mix(vec3(.61,.63,.7),vec3(1.15,.92,.78),grain);
      slab*=1.-.5*wear*smoothstep(.493-fwidth(seam),.5,seam);
      vec2 dock=abs(p-vec2(0.,${d.toFixed(1)}))-vec2(${(w / 2).toFixed(1)},${(l / 2).toFixed(1)});
      float edge=max(dock.x,dock.y);
      float stripe=1.-smoothstep(.12,.15+fwidth(edge),abs(edge-2.));
      float lane=min(abs(abs(p.x)-${catwalk.x.toFixed(1)}),abs(p.y-${shopDoors.dock.d.toFixed(1)}));
      float paint=1.-smoothstep(.085,.1+fwidth(lane),abs(lane-4.));
      float hatch=step(.5,fract((p.x+p.y)*.78))*step(.4,edge)*step(edge,1.6);
      slab=mix(slab,vec3(.92,.51,.06),max(hatch,max(paint,stripe))*wear);
      diffuseColor.rgb=mix(slab,concrete*vec3(.4,.55,.28),smoothstep(-20.,30.,outside+grain*15.));
      float pool=exp(-.009*edge*edge)*(.48+.4*cos(p.y*.78));
      totalEmissiveRadiance+=night*slab*(pool*vec3(.32,.62,1.)+vec3(.8,.34,.08)*exp(-.065*lane*lane)+.08);
    `,
    )
  }
  const mesh = new T.Mesh(geo, mat)
  mesh.receiveShadow = true
  scene.add(mesh)
}
