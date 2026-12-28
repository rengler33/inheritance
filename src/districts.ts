import { expressZ } from './timetable'
import * as T from 'three'
import { ship, smooth } from './ship'
import { clearance } from './zones'

const R = ship.radius,
  L = ship.length,
  tau = 2 * Math.PI
type Place = (
  angle: number,
  height: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  material?: T.Material,
) => void

function landingDistance(a: number, z: number) {
  // The capital and its parkland stand on level ground beside the bow.
  if (z < -5156) return Math.max(0, Math.abs(a * R) - 290)
  const nearest = Math.round((expressZ(0) - z) / 2400)
  return Math.max(Math.abs(a * R), Math.abs(z - expressZ(nearest)) - 40)
}

// Use periodic functions of angle so both ends of the unwrapped map meet.
function survey(a: number, z: number) {
  const valley =
    Math.sin(7 * a + z * 0.0018) +
    0.58 * Math.sin(a * 12 - z * 0.0037) +
    0.32 * Math.cos(z * 0.008 + 17 * a)
  const town = Math.sin(9 * a - z * 0.0021) + Math.cos(5 * a + z * 0.006)
  const farm = Math.cos(13 * a + z * 0.0028) > 0.12 && valley < 0.8
  const ridge =
    Math.max(0, valley) * (0.66 + 0.34 * Math.sin(a * 38 + z * 0.013))
  const hill =
    3 +
    (3 + ridge * ridge * 49 + 5 * Math.sin(a * 48 + z * 0.024)) *
      smooth(0, 160, z + L / 2)
  const urban = town > 0.81 && valley > -1.03
  const distance = Math.max(Math.abs(a) * R - 270, Math.abs(z) - 1100)
  const height = T.MathUtils.lerp(
    -6,
    urban || farm
      ? 3
      : 3 +
          (hill - 3) *
            smooth(42, 180, Math.min(Math.abs(z + 356), landingDistance(a, z))),
    smooth(0, 140, distance),
  )
  const water = valley < -1.07 && distance > 140 && landingDistance(a, z) > 60
  // The hull curves up through the flat service decks under the capital,
  // so the ground is cut away beneath its podium.
  const sunk = z < -5170 && Math.abs(a) * R < 100
  return {
    height: water ? 0 : sunk ? -2 : height,
    urban,
    farm,
    water,
    distance,
    valley,
    town,
  }
}

export function districts(
  scene: T.Scene,
  place: Place,
  glass: T.Material,
  light: T.Material,
  rand: () => number,
) {
  const [columns, rows] = [320, 384]
  const ground = new T.PlaneGeometry(tau, L, columns, rows)
  const p = ground.getAttribute('position')
  const levels = new Float32Array(p.count)
  const colors = []
  const clay = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i),
      z = -p.getY(i)
    const { height, urban, farm, water, valley, distance } = survey(a, z)
    // Sink below the ground that a cleared zone draws for itself.
    const open = clearance(a, z)
    levels[i] = T.MathUtils.lerp(-6, height, smooth(0, 140, open))
    const r = R - levels[i]
    p.setXYZ(i, r * Math.sin(a), R - r * Math.cos(a), z)
    clay.setHex(
      water
        ? 0x357786
        : distance < 0 || open < 0
          ? 0x626e47
          : urban
            ? 0x69746e
            : farm
              ? 0x989354
              : valley > 0.4
                ? 0x385b38
                : 0x728743,
    )
    colors.push(...clay.multiplyScalar(0.75 + rand() * 0.4).toArray())
  }
  // Height of the ground as drawn, which cuts the sharpest peaks short.
  function drawn(a: number, z: number) {
    const u = T.MathUtils.clamp(a / tau + 0.5, 0, 0.99999) * columns,
      v = T.MathUtils.clamp(z / L + 0.5, 0, 0.99999) * rows
    const i = Math.floor(u) + Math.floor(v) * (columns + 1)
    const near = T.MathUtils.lerp(levels[i], levels[i + 1], u % 1)
    const far = T.MathUtils.lerp(
      levels[i + columns + 1],
      levels[i + columns + 2],
      u % 1,
    )
    return T.MathUtils.lerp(near, far, v % 1)
  }
  ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  ground.computeVertexNormals()
  const land = new T.MeshLambertMaterial({ vertexColors: true })
  land.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 coord;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        'coord=uv*vec2(9425.,12000.);',
      )
    shader.fragmentShader =
      'varying vec2 coord;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      float grain=sin(coord.x*.17+sin(coord.y*.082))*sin(coord.y*.25);
      diffuseColor.rgb*=1.+.14*grain*(1.-smoothstep(3.,14.,fwidth(coord.x)));
    `,
      )
  }
  scene.add(new T.Mesh(ground, land))

  const woods = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial(),
    24000,
  )
  // Soften the far canopy where the low-poly crowns meet the terrain.
  woods.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 grove;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      grove=position;
    `,
      )
    shader.fragmentShader =
      'varying vec3 grove;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      float density=sin(grove.x*37.+grove.y*19.)*cos(grove.z*25.);
      diffuseColor.rgb*=.82+.42*grove.y+.18*density;
    `,
      )
  }
  const obj = new T.Object3D()
  let count = 0,
    standing = 0
  const palette = [0x75969e, 0xc6b9aa, 0x687882, 0xb8bdb1]
  for (let i = -64; i < 64; i++) {
    const a = ((i + 0.5) * tau) / 128
    for (let j = -48; j < 48; j++) {
      const z = (j + 0.5) * 125
      const { height, urban, farm, water, distance, town } = survey(a, z)
      if (
        distance < 120 ||
        water ||
        Math.abs(z + 356) < 88 ||
        landingDistance(a, z) < 85
      )
        continue
      // Scenery in a clearing still takes its random numbers and is then left
      // out, so that adding a zone does not reshuffle the rest of the ship.
      const cleared = clearance(a, z) < 120
      const put: Place = (...item) => {
        if (!cleared) place(...item)
      }
      if (urban) {
        if (rand() < 0.19) continue
        const tint = palette[Math.floor(rand() * palette.length)]
        const h = 14 + (town - 0.8) * rand() ** 2 * 144
        const width = 32 + rand() * 24,
          depth = 48 + rand() * 48
        const base = height + 10
        put(a, height - 2, z, 65, 24, 110, 0x87918a)
        put(a, base + h * 0.5, z, width, h, depth, tint, glass)
        put(a, base + h, z, width + 3, 2, depth + 3, 0xe4ded0)
        if (h > 53) {
          put(
            a,
            base + h * 1.14,
            z,
            width * 0.76,
            h * 0.28,
            depth * 0.74,
            0x7095a6,
            glass,
          )
          put(
            a,
            base + h * 1.28,
            z,
            width * 0.8,
            2,
            depth * 0.78,
            0xedd7b2,
            light,
          )
          put(a, base + h * 0.5, z - depth * 0.5, 6, h + 8, 8, 0xc7c3b6)
        } else put(a, base + h + 2, z, width * 0.6, 4, depth * 0.56, 0x50616a)
      } else if (farm) {
        const crop = [0xc5a24c, 0x99a255, 0x608344, 0x8e6f47][
          (i + 128 + Math.floor(j / 2) + 48) % 4
        ]
        put(a, height - 1, z, 70, 3, 120, crop)
        for (let k = -2; k <= 2; k++)
          put(a + (k * 13) / R, height + 1, z, 8, 1.3, 116, crop)
        if ((i + j) % 9 === 0) {
          for (const offset of [-29, 29]) {
            put(a, height + 4, z + offset, 52, 7, 24, 0xb0d4cc, glass)
            put(a, height + 8, z + offset, 54, 1, 25, 0xd8e8df)
          }
        }
      } else {
        for (let k = 0; k < 7 && count < woods.instanceMatrix.count; k++) {
          const b = a + (rand() - 0.5) * 0.052,
            q = z + (rand() - 0.5) * 125
          const site = survey(b, q)
          if (
            q < -L / 2 + 28 ||
            site.water ||
            site.urban ||
            site.farm ||
            Math.abs(q + 356) < 34 ||
            landingDistance(b, q) < 38
          )
            continue
          const size = 8 + rand() * 16,
            height = Math.min(site.height, drawn(b, q)),
            r = R - height - size * 0.06
          obj.position.set(r * Math.sin(b), R - r * Math.cos(b), q)
          obj.rotation.set(0, rand() * tau, b, 'ZXY')
          obj.scale.set(size, size * (0.46 + rand() * 0.52), size)
          obj.updateMatrix()
          count++
          clay.setHSL(0.22 + rand() * 0.1, 0.32, 0.034 + rand() * 0.085)
          if (cleared) continue
          woods.setMatrixAt(standing, obj.matrix)
          woods.setColorAt(standing++, clay)
        }
      }
    }
  }
  woods.count = standing
  scene.add(woods)
}
