import * as T from 'three'
import { blockout } from './blockout'
import { middle } from './courts'
import { pressing } from './machine'
import {
  orchardBeds,
  orchardCourts,
  orchardHeight,
  pressAt,
  quarterTurn,
  sailPosts,
} from './orchard'
import { ship } from './ship'

// A plain blockout of Orchard Arc, to test the walk, the views and the press.
// It is drawn upright and the whole group is then turned to its place.
export function orchardArc(scene: T.Scene, rand: () => number) {
  const garden = new T.Group()
  garden.rotation.z = quarterTurn
  garden.position.set(
    ship.radius * Math.sin(quarterTurn),
    ship.radius * (1 - Math.cos(quarterTurn)),
    middle,
  )
  const { add, stand, decks } = blockout(garden, orchardCourts, orchardHeight)
  const timber = 0x8a5638,
    red = 0xa23a2c,
    leaf = 0x6d8048
  decks(0xb08a68, 0x4a3228)
  for (const bed of orchardBeds) {
    const [a, b, c, d] = bed
    stand(bed, 0.6, 0x59402d)
    const s = (c + d) / 2
    for (let x = a + 4; x < b - 2; x += 6) {
      const floor = orchardHeight(x, s)!
      const trunk = add(new T.CylinderGeometry(0.2, 0.3, 4, 7), 0xd9d2c4)
      trunk.position.set(x, floor + 2, s)
      const crown = add(new T.IcosahedronGeometry(3, 1), leaf)
      crown.position.set(x, floor + 5.6, s)
      crown.scale.y = 0.75
      crown.rotation.y = rand() * Math.PI
    }
  }
  // The gate, with its weighing pan clear of anyone passing beneath.
  for (const x of [1.2, 6.8]) stand([x - 0.2, x + 0.2, 5.5, 6], 6, red)
  add(new T.BoxGeometry(6, 0.4, 0.5), red).position.set(4, 39, 5.75)
  add(new T.CylinderGeometry(1.1, 0.8, 0.3, 20), 0xc18c46).position.set(
    4,
    37.4,
    5.75,
  )
  // The press.
  const [a, b, c, d] = pressAt
  const x = (a + b) / 2,
    s = (c + d) / 2,
    floor = orchardHeight(x, s)!
  for (const post of sailPosts) stand(post, 7, timber)
  const sail = add(new T.BoxGeometry(37, 0.15, 25), 0xd9793c)
  sail.position.set(4, floor + 7, 180)
  stand([a, b, c + 0.6, d], 0.5, timber)
  for (const side of [x - 2, x + 2])
    stand([side - 0.25, side + 0.25, s - 0.3, s + 0.3], 4.6, timber)
  add(new T.BoxGeometry(5, 0.5, 0.8), timber).position.set(x, floor + 4.6, s)
  const basket = add(new T.CylinderGeometry(1.4, 1.4, 1.5, 20), 0xc98a4c)
  basket.position.set(x, floor + 1.25, s)
  const screw = new T.Group()
  const turn = (geo: T.BufferGeometry, color: number, y: number) => {
    const mesh = add(geo, color)
    mesh.position.y = y
    screw.add(mesh)
  }
  turn(new T.CylinderGeometry(0.16, 0.16, 3, 10), 0x3a3230, 1.5)
  turn(new T.BoxGeometry(3.4, 0.14, 0.14), 0xc18c46, 2.9)
  turn(new T.CylinderGeometry(1.3, 1.3, 0.25, 20), 0x3a3230, 0)
  garden.add(screw)
  // Juice falls from a spout at the front into a cup hinged by the barrel.
  const juice = add(new T.CylinderGeometry(0.05, 0.05, 0.6, 8), 0xf0a52c)
  juice.position.set(x, floor + 1.15, c + 1)
  const cup = new T.Group()
  cup.position.set(x + 0.5, floor + 0.7, c + 1)
  const bowl = add(new T.CylinderGeometry(0.32, 0.22, 0.35, 14), 0xc18c46)
  bowl.position.x = -0.5
  const level = add(new T.CylinderGeometry(0.27, 0.2, 0.3, 14), 0xf0a52c)
  level.position.x = -0.5
  cup.add(bowl, level)
  garden.add(cup)
  const barrel = add(new T.CylinderGeometry(0.55, 0.5, 0.9, 16), timber)
  barrel.position.set(x + 1.5, floor + 0.45, c + 1)
  scene.add(garden)
  return (time: number) => {
    const { screw: down, pour, fill, tip } = pressing(time)
    screw.position.set(x, floor + 2.9 - down * 0.9, s)
    screw.rotation.y = down * Math.PI * 4
    juice.visible = pour > 0.01
    juice.scale.set(pour, 1, pour)
    level.scale.setScalar(Math.max(0.01, fill))
    level.position.y = 0.05 * fill
    cup.rotation.z = -tip * 1.9
  }
}
