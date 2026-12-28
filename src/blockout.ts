import * as T from 'three'
import type { Deck, Edges } from './courts'

// Plain shapes for trying out a layout before it is modelled.
export function blockout(
  garden: T.Group,
  courts: Deck[],
  heightAt: (x: number, s: number) => number | null,
) {
  const materials = new Map<number, T.MeshLambertMaterial>()
  function add(geo: T.BufferGeometry, color: number) {
    if (!materials.has(color))
      materials.set(color, new T.MeshLambertMaterial({ color }))
    const mesh = new T.Mesh(geo, materials.get(color)!)
    mesh.castShadow = mesh.receiveShadow = true
    garden.add(mesh)
    return mesh
  }
  // Something standing on the deck beneath it.
  function stand([a, b, c, d]: Edges, tall: number, color: number) {
    const x = (a + b) / 2,
      s = (c + d) / 2
    const mesh = add(new T.BoxGeometry(b - a, tall, d - c), color)
    mesh.position.set(x, heightAt(x, s)! + tall / 2, s)
    return mesh
  }
  function decks(color: number, legs: number) {
    for (const { at, from, to = from, along } of courts) {
      const [a, b, c, d] = at
      const geo = new T.BoxGeometry(b - a, 1, d - c)
      const p = geo.getAttribute('position')
      for (let i = 0; i < p.count; i++) {
        const t =
          along === 's' ? p.getZ(i) / (d - c) + 0.5 : p.getX(i) / (b - a) + 0.5
        p.setY(i, p.getY(i) - 0.5 + from + (to - from) * t)
      }
      geo.computeVertexNormals()
      add(geo, color).position.set((a + b) / 2, 0, (c + d) / 2)
      const across = Math.ceil((b - a) / 30),
        deep = Math.ceil((d - c) / 30)
      for (let i = 0; i < across; i++)
        for (let j = 0; j < deep; j++) {
          const x = a + ((b - a) * (i + 0.5)) / across,
            s = c + ((d - c) * (j + 0.5)) / deep
          const top = heightAt(x, s)! - 1
          const leg = add(new T.BoxGeometry(1.2, top + 8, 1.2), legs)
          leg.position.set(x, (top - 8) / 2, s)
        }
    }
  }
  return { add, stand, decks }
}
