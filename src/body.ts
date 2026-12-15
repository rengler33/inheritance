// First-person walking physics. It knows nothing of the renderer or the ship:
// the caller supplies the decks under a position. Heights are of the feet.
export const gait = {
  walk: 3.8,
  run: 7.2,
  eye: 1.7,
  height: 1.85,
  // Tallest rise taken in stride. Anything higher has to be jumped.
  step: 0.4,
  // Steepest ground climbed on foot, as rise over run, judged over a short
  // reach ahead so that it does not depend on the frame rate.
  grade: 1,
  reach: 0.5,
  // Deepest drop that can be walked off. Deeper edges are railed.
  ledge: 3,
  // A standing jump clears 1.2 m and lasts three quarters of a second.
  gravity: 17,
  jump: 6.4,
  // Horizontal acceleration on the ground and in the air.
  grip: 42,
  drift: 9,
  // Grace after leaving an edge, and memory of a jump pressed just early.
  coyote: 0.1,
  buffer: 0.12,
}

export type Body = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  grounded: boolean
  // Seconds since the feet left a deck, and since jump was last pressed.
  aloft: number
  asked: number
  // Speed of the landing made during the latest step, otherwise zero.
  impact: number
}
export type Wish = {
  // Direction of travel in the horizontal plane. At most unit length.
  x: number
  z: number
  run: boolean
  // True only on the frame the jump key goes down.
  jump: boolean
}
// Every deck height at a position that a body near the given height could
// stand on. Solid ground with no deck, such as water, returns none.
export type Decks = (x: number, z: number, feet: number) => number[]
export type Soffit = (x: number, z: number, feet: number) => number

export function body(x = 0, y = 0, z = 0): Body {
  return {
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    aloft: 0,
    asked: Infinity,
    impact: 0,
  }
}
// Bring a body to rest on a deck, as after a jump across the ship.
export function settle(b: Body, x: number, y: number, z: number) {
  Object.assign(b, body(x, y, z))
}

// The highest deck at or below a height.
function rest(levels: number[], limit: number) {
  let best: number | null = null
  for (const h of levels)
    if (h <= limit && (best === null || h > best)) best = h
  return best
}

// Turn the horizontal velocity toward the wished one at a limited rate, so
// starts, stops and turns take a moment and a jump keeps its momentum.
export function steer(b: Body, wish: Wish, dt: number) {
  const speed = wish.run ? gait.run : gait.walk
  const dx = wish.x * speed - b.vx,
    dz = wish.z * speed - b.vz
  const gap = Math.hypot(dx, dz)
  const change = (b.grounded ? gait.grip : gait.drift) * dt
  const part = gap > change ? change / gap : 1
  b.vx += dx * part
  b.vz += dz * part
}

// Start a jump when one was asked for and the feet are, or just were, down.
function spring(b: Body, wish: Wish, dt: number) {
  b.impact = 0
  b.asked = wish.jump ? 0 : b.asked + dt
  b.aloft = b.grounded ? 0 : b.aloft + dt
  if (b.asked > gait.buffer || b.aloft > gait.coyote) return
  b.vy = gait.jump
  b.grounded = false
  b.aloft = b.asked = Infinity
}
function fall(b: Body, dt: number, floor: number | null, top: number) {
  const from = b.y
  b.vy -= gait.gravity * dt
  b.y += b.vy * dt
  if (b.y > top) {
    b.y = Math.max(from, top)
    b.vy = Math.min(b.vy, 0)
  }
  if (floor !== null && b.vy <= 0 && b.y <= floor) {
    b.impact = -b.vy
    b.y = floor
    b.vy = 0
    b.grounded = true
  }
}

// Advance a body over decks in a flat frame with Y up.
export function stride(
  b: Body,
  wish: Wish,
  dt: number,
  decks: Decks,
  soffit: Soffit = () => Infinity,
) {
  spring(b, wish, dt)
  steer(b, wish, dt)
  // One axis at a time, so a wall is slid along instead of stopping the body.
  for (const axis of ['x', 'z'] as const) {
    const speed = axis === 'x' ? b.vx : b.vz
    const at = (ahead: number): [number, number] =>
      axis === 'x' ? [b.x + ahead, b.z] : [b.x, b.z + ahead]
    const [x, z] = at(speed * dt)
    const under = rest(decks(x, z, b.y), b.y + (b.grounded ? gait.step : 0.05))
    let blocked =
      under === null ||
      (b.grounded && under < b.y - gait.ledge) ||
      soffit(x, z, b.y) < Math.max(b.y, under) + gait.height
    if (!blocked && b.grounded && under! > b.y + 1e-4) {
      // Going uphill: the ground a pace ahead must not be too steep. A single
      // step passes, because the deck beyond it is no higher.
      const [px, pz] = at(Math.sign(speed) * gait.reach)
      let next = Infinity
      for (const h of decks(px, pz, b.y))
        if (h >= b.y - gait.step && h < next) next = h
      blocked = next !== Infinity && next > b.y + gait.grade * gait.reach
    }
    if (blocked) {
      if (axis === 'x') b.vx = 0
      else b.vz = 0
    } else b[axis] = axis === 'x' ? x : z
  }
  const levels = decks(b.x, b.z, b.y)
  if (b.grounded) {
    // Ramps and stairs are followed up and down without leaving the ground.
    const under = rest(levels, b.y + gait.step)
    if (under !== null && under >= b.y - gait.step) b.y = under
    else if (under !== null) b.grounded = false
  }
  if (!b.grounded)
    fall(b, dt, rest(levels, b.y + 0.05), soffit(b.x, b.z, b.y) - gait.height)
}

// Jumping alone, for decks walked in their own frame such as a platform or
// the curved promenade. Height is measured from that deck.
export function hop(b: Body, wish: Wish, dt: number) {
  spring(b, wish, dt)
  steer(b, wish, dt)
  if (!b.grounded) fall(b, dt, 0, Infinity)
}
