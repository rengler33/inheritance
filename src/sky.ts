import { turn } from './zones'
import * as T from 'three'
import { daylight } from './clock'
import type { build } from './world'

// Periodic cloud density shared by the visible clouds and the shafts below them.
function weatherMap() {
  const size = 256,
    pixels = new Uint8Array(size * size)
  let seed = 97
  for (let n = 4; n <= 128; n *= 2) {
    const grid = Float32Array.from(
      { length: n * n },
      () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    )
    const sample = (x: number, y: number) => grid[(y % n) * n + (x % n)]
    for (let i = 0; i < pixels.length; i++) {
      const u = ((i % size) * n) / size,
        v = (Math.floor(i / size) * n) / size
      const x = Math.floor(u),
        y = Math.floor(v)
      const tx = T.MathUtils.smoothstep(u - x, 0, 1),
        ty = T.MathUtils.smoothstep(v - y, 0, 1)
      const row = (j: number) =>
        T.MathUtils.lerp(sample(x, j), sample(x + 1, j), tx)
      pixels[i] += Math.round(
        116 * (4 / n) ** 0.9 * T.MathUtils.lerp(row(y), row(y + 1), ty),
      )
    }
  }
  const map = new T.DataTexture(pixels, size, size, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export const air = {
  night: { value: 0 },
  mist: { value: 0 },
  drift: { value: 0 },
  // Thinned while looking through a telescope.
  haze: { value: 1 },
  skyTint: { value: new T.Color() },
  beam: { value: new T.Color() },
  solar: { value: new T.Vector3() },
  weather: { value: weatherMap() },
}
export function illumination(world: ReturnType<typeof build>) {
  const { water, mirror, sun, fill, core, halo, fog, background } = world
  const color = new T.Color()
  const lastDirection = new T.Vector3()
  const here = new T.Vector3(),
    aimed = new T.Vector3()
  const forward = new T.Vector3(0, 0, 1)
  // The angle is that of the part of the ship to be lit from above.
  return (minutes: number, seconds: number, pos: T.Vector3, angle: number) => {
    const { day, night, warmth, elevation, east, mist } = daylight(minutes)
    air.night.value = night
    air.mist.value = mist
    air.drift.value = seconds * 0.002
    const dir = air.solar.value
      .set(104 * east, 25 + 89 * elevation, -87)
      .normalize()
      .applyAxisAngle(forward, angle)
    fill.position.set(0, 1, 0).applyAxisAngle(forward, angle)
    sun.color.setHex(0xffefd2).lerp(color.setHex(0xff994c), warmth)
    sun.intensity = day * (2.7 + 1.5 * elevation)
    fill.color.setHex(0x89b4ff).lerp(color.setHex(0xe2f4ff), day)
    fill.groundColor.setHex(0x536da4).lerp(color.setHex(0x9baabb), day)
    fill.intensity = 0.38 + day * 0.9
    core.color
      .setHex(0x577ea1)
      .lerp(color.setHex(0xfffae2), day)
      .lerp(color.setHex(0xffad58), warmth * 0.87)
      // The telescope that thins the haze has a filter for the spine.
      .multiplyScalar(air.haze.value)
    halo.material.uniforms.radiance.value
      .copy(core.color)
      .convertLinearToSRGB()
      .multiplyScalar(0.15 + 0.85 * day)
    background
      .setHex(0x101e38)
      .lerp(color.setHex(0x4861a3), Math.sin(day * Math.PI))
      .lerp(color.setHex(0x96b9d6), day ** 2)
      .lerp(color.setHex(0xbd8581), warmth * 0.52)
    fog.color.copy(background)
    air.skyTint.value.copy(background).convertLinearToSRGB()
    air.beam.value.copy(sun.color).convertLinearToSRGB().multiplyScalar(day)
    const u = water.material.uniforms
    u.sunDirection.value.copy(dir)
    u.sunColor.value.copy(sun.color).multiplyScalar(day)
    u.waterColor.value.setHex(0x116974).multiplyScalar(0.06 + 0.94 * day)
    const still = mirror.material.uniforms
    still.sunDirection.value.copy(dir)
    still.sunColor.value.copy(u.sunColor.value)
    still.waterColor.value.setHex(0x0f4a55).multiplyScalar(0.1 + 0.9 * day)
    const at = turn(here.copy(pos), -angle)
    if (
      lastDirection.distanceToSquared(dir) > 0.000001 ||
      Math.abs(sun.target.position.z - pos.z) > 36 ||
      Math.abs(at.x - turn(aimed.copy(sun.target.position), -angle).x) > 36
    ) {
      lastDirection.copy(dir)
      at.y = Math.min(at.y, 35)
      sun.target.position.copy(turn(at, angle))
      sun.position.copy(sun.target.position).addScaledVector(dir, 145)
      return true
    }
    return false
  }
}
