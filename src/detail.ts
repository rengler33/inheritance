import * as T from 'three'

// The ship is seen from end to end, so frustum culling alone still draws every
// sign and railing in it. This leaves out whatever is too small to make out.
// Large things stay however deep in the haze they are, because they cover what
// is behind them. It works through layers, which leaves `visible` to the code
// that owns each mesh.
const everywhere = 0,
  direct = 1,
  hidden = 31
// Radius over distance. The first is about four pixels across on a large
// display. The second is coarser, for blurred and rippled reflections.
export const cutoff = { direct: 0.002, reflected: 0.012 }

// The layer for a mesh of a given radius at a distance from the camera.
export function layerFor(radius: number, distance: number) {
  if (distance <= radius) return everywhere
  if (radius / distance < cutoff.direct) return hidden
  return radius / distance < cutoff.reflected ? direct : everywhere
}

// A batch of many small things covers a wide area, so its own radius says
// little. This judges it by the radius of one of them instead.
export function scatter<M extends T.Object3D>(batch: M, grain: number) {
  batch.userData.grain = grain
  return batch
}

// Reflections render with cameras of their own, which see only layer 0.
export const reflected = (camera: T.Camera) => !camera.layers.isEnabled(direct)

export function detail(scene: T.Scene, camera: T.PerspectiveCamera) {
  camera.layers.enable(direct)
  scene.updateMatrixWorld()
  const meshes: { mesh: T.Mesh; sphere: T.Sphere }[] = []
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || !mesh.frustumCulled) return
    const owner = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry
    if (!owner.boundingSphere) owner.computeBoundingSphere()
    meshes.push({ mesh, sphere: owner.boundingSphere! })
  })
  const world = new T.Sphere()
  const widest = Math.tan(T.MathUtils.degToRad(camera.fov / 2))
  return () => {
    // A telescope brings everything closer.
    const zoom = Math.tan(T.MathUtils.degToRad(camera.fov / 2)) / widest
    for (const { mesh, sphere } of meshes) {
      world.copy(sphere).applyMatrix4(mesh.matrixWorld)
      const distance = Math.max(
        world.center.distanceTo(camera.position) * zoom,
        world.containsPoint(camera.position) ? 0 : world.radius * 1.001,
      )
      const { grain } = mesh.userData
      const layer = layerFor(world.radius, distance)
      const each = grain
        ? layerFor(
            grain,
            (world.center.distanceTo(camera.position) - world.radius) * zoom,
          )
        : everywhere
      mesh.layers.set(Math.max(layer, each))
    }
  }
}
