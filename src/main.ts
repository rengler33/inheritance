import { forwardDome } from './dome'
import { commandDeck } from './command'
import { underworks } from './underworks'
import { setupClock } from './clock'
import { running, start } from './machine'
import { body, gait, hop, settle, stride, type Wish } from './body'
import { air, illumination } from './sky'
import {
  railFrame,
  railway,
  elevators,
  expressFloor,
  landingFrame,
} from './rail'
import {
  lines,
  nextTrain,
  schedule,
  type Station,
  liftHeight,
  liftSeconds,
  ringFloor,
  junction,
  expressZ,
} from './timetable'
import * as T from 'three'
import { detail } from './detail'
import { meter } from './meter'
import { build } from './world'
import { setupTravel } from './travel'
import {
  command,
  constrainFlight,
  landAtBow,
  rim,
  onRim,
  rimRadius,
  inRim,
  bridge,
  bow,
  ship,
  type Destination,
} from './ship'
import {
  chartAt,
  destinations,
  entering,
  floor,
  gateAt,
  gates,
  gateZ,
  liftAt,
  lifts,
  overhead,
  ringGateAt,
  standing,
  terrace,
  turn,
  type Landing,
  type Scope,
} from './zones'
const canvas = document.querySelector('canvas')!
// Resolve centimetre-scale gaps between pavement and supports even from the spine.
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  logarithmicDepthBuffer: true,
})
renderer.shadowMap.enabled = true
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.needsUpdate = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
const exposure = 1.05
renderer.toneMappingExposure = exposure
const camera = new T.PerspectiveCamera(68, 1, 0.12, 14000)
let renderedTime = -1
function resize() {
  renderedTime = -1
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.5,
      Math.sqrt(3000000 / (innerWidth * innerHeight)),
    ),
  )
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)
const scene = new T.Scene()

let observing = false
const onDeck = () => command.contains(pos.x, pos.y, pos.z, flying)
const ringZ = expressZ(junction)
const forward = { line: 1, stop: lines[1].stops.length - 1 }
const world = build(scene)
const deck = commandDeck(scene)
const stars = forwardDome(scene)
const service = underworks(scene)
const mirrorAt = new T.Vector3().copy(world.mirror.position)
const { water, halo } = world
const illuminate = illumination(world)
const clock = setupClock()
const animateRail = railway(scene)
let time = 0
const cabins = elevators(scene)
const cull = detail(scene, camera)
const gauge = meter(renderer)
// Compile every material now, for the screen and for reflections, instead of
// stalling the first time each one comes into view.
const offscreen = new T.WebGLRenderTarget(1, 1)
for (const target of [offscreen, null]) {
  renderer.setRenderTarget(target)
  renderer.compile(scene, camera)
}
offscreen.dispose()
type Platform = Station & { lower?: boolean }
let platform: Platform | null = null
type Ride = {
  cabin: number
  start: number
  end: number
  began: number
  seconds: number
  target: Platform | null
  through?: boolean
  // Set for a lift within a zone, which ends on foot.
  exit?: Landing
}
let ride: Ride | null = null
let quaySide = -1
let aboard: number | null = null
let exitRequested = false,
  carOffset = 0,
  seatOffset = 0
const local = new T.Vector3()
const el = (id: string) => document.getElementById(id)!
const keys = new Set<string>()
let yaw = 0,
  pitch = 0,
  flying = false,
  drag = false
const pos = camera.position
function mode(fly: boolean) {
  flying = fly
  el('mode').textContent = ride
    ? 'Elevator'
    : aboard !== null
      ? 'Riding'
      : fly
        ? 'Flight'
        : 'Walking'
  el('motion').hidden = el('run').hidden = aboard !== null || !!ride
  el('leap').hidden = fly || aboard !== null || !!ride
  el('lift').hidden = !fly
  el('flight-action').textContent = fly ? 'Land' : 'Fly'
  el('dimmer-key').textContent = fly ? 'L' : 'E'

  el('lamps').textContent = observing ? 'Restore lights' : 'Dim lights'
  updatePlace()
}
function updatePlace() {
  const showControls = onDeck()
  if (el('dimmer').hidden === showControls)
    el('dimmer').hidden = el('transfer').hidden = !showControls
  if (railInfo()) return
  const { quarter, at } = standing(pos)
  const area =
    quarter.chart.areaAt(at.x, at.y, at.z, flying) ??
    destinations.find((d) => d.contains(pos.x, pos.y, pos.z, flying))
  if (!area) return
  if (el('place').textContent !== area.name) el('place').textContent = area.name
  const district = flying ? 'Free camera' : area.district
  if (el('district').textContent !== district)
    el('district').textContent = district
}
function jump(dest: Destination, angle = 0) {
  lower()
  observing = false
  ride = null
  platform = null
  aboard = null
  exitRequested = false
  const ground = chartAt(angle).floor(dest.x, dest.z, dest.near)
  if (dest.altitude === undefined && ground === null)
    throw new Error('No path at ' + dest.name)
  turn(pos.set(dest.x, dest.altitude ?? ground! + 1.7, dest.z), angle)
  yaw = dest.yaw
  pitch = dest.pitch
  mode(dest.altitude !== undefined)
}
function arrive(at: Platform) {
  lower()
  ride = null
  platform = at
  aboard = null
  exitRequested = false
  local.set(-16, 2.7, 9)
  pos
    .copy(local)
    .applyMatrix4(
      at.lower ? landingFrame(at.stop) : railFrame(at.line, at.stop),
    )
  yaw = -0.91
  pitch = 0.012
  mode(false)
}
function atLift() {
  return (
    !ride &&
    !flying &&
    !platform &&
    aboard === null &&
    Math.abs(pos.z + 345) < 14 &&
    Math.abs(Math.abs(pos.x) - 51) < 9
  )
}
function liftName(at: Platform | null) {
  if (!at) return 'Aster Quay'
  return lines[at.line].stops[at.stop] + (at.lower ? ' Terrace' : '')
}
// The machine within reach, if the player is on foot beside one.
function besideJob() {
  if (ride || flying || platform || aboard !== null) return
  const { quarter, at } = standing(pos)
  return quarter.chart.jobAt(at.x, at.y - gait.eye, at.z)
}
function work() {
  const job = besideJob()
  if (job) start(job.machine, time)
}
// Looking through a telescope holds the player still until they step back.
let scoping: { scope: Scope; angle: number; from: T.Vector3 } | null = null
const wide = camera.fov
function raise() {
  if (ride || flying || platform || aboard !== null) return
  const { quarter, at } = standing(pos)
  const scope = quarter.chart.scopeAt(at.x, at.y - gait.eye, at.z)
  if (!scope) return
  scoping = { scope, angle: quarter.angle, from: pos.clone() }
  yaw = scope.yaw
  pitch = scope.pitch
  camera.fov = 13
  camera.updateProjectionMatrix()
  air.haze.value = 0.25
  el('scope').hidden = false
}
function lower() {
  if (!scoping) return
  pos.copy(scoping.from)
  stood.copy(pos)
  pitch = 0.5
  scoping = null
  camera.fov = wide
  camera.updateProjectionMatrix()
  air.haze.value = 1
  el('scope').hidden = true
}
// The zone lift within reach, if the player is on foot beside one.
function besideLift() {
  if (ride || flying || platform || aboard !== null) return
  return liftAt(pos.x, pos.y - gait.eye, pos.z)
}
function rideZoneLift() {
  const beside = besideLift()
  if (!beside) return
  const { index, lift, up } = beside
  const [from, exit] = up ? [lift.low, lift.high] : [lift.high, lift.low]
  ride = {
    cabin: cabins.length - lifts.length + index,
    start: from.y,
    end: exit.y,
    began: time,
    seconds: lift.seconds,
    target: null,
    exit,
  }
  yaw = 0
  pitch = -0.1
  mode(false)
}
function startLift(cabin: number, up: boolean, target: Platform | null) {
  const long = cabin < lines[1].stops.length
  const low = long ? ringFloor : 2,
    high = long ? expressFloor : ringFloor
  ride = {
    cabin,
    start: up ? low : high,
    end: up ? high : low,
    began: time,
    seconds: liftSeconds(long),
    target,
  }
  platform = null
  yaw = up ? Math.PI : 0
  pitch = long ? -0.22 : -0.16
  mode(false)
}
function rideExpress(at: Platform, through = false) {
  const up = at.line === 0 || !!at.lower
  const stop = at.line === 0 ? junction : at.stop
  const lower =
    stop === junction ? { line: 0, stop: 0 } : { line: 1, stop, lower: true }
  startLift(stop, up, up ? { line: 1, stop } : lower)
  if (ride) ride.through = through
}
function rideLocal(up: boolean) {
  if (up) quaySide = Math.sign(pos.x)
  startLift(
    lines[1].stops.length + (quaySide > 0 ? 1 : 0),
    up,
    up ? { line: 0, stop: 0 } : null,
  )
}
function finishLift() {
  if (!ride) return
  const { target, end, cabin, through, exit } = ride
  cabins[cabin].position.y = end
  ride = null
  if (exit) {
    pos.set(exit.x, exit.y + gait.eye, exit.z)
    yaw = exit.yaw
    pitch = -0.08
    mode(false)
    return
  }
  if (through) {
    rideLocal(false)
    return
  }
  if (target) {
    arrive(target)
    if (target.line === 1) local.set(-16, 2.7, 10)
    else local.set(cabin === junction ? 0 : quaySide * 37, 2.7, 10)
  } else {
    pos.set(quaySide * 51, 3.7, -341)
    yaw = Math.PI
    pitch = 0
    mode(false)
  }
}
function railInfo() {
  const info = el('rail-status')
  const set = (target: Element, value: string) => {
    if (target.textContent !== value) target.textContent = value
  }
  const show = (title: string, actions: string) => {
    info.hidden = false
    set(info.querySelector('b')!, title)
    set(info.querySelector('span')!, actions)
  }
  if (ride) {
    const up = ride.end > ride.start
    set(
      el('place'),
      ride.exit?.name ?? (ride.through ? 'Aster Quay' : liftName(ride.target)),
    )
    set(el('district'), up ? 'Ascending' : 'Descending')
    show(
      (up ? '↑  ' : '↓  ') +
        Math.round(cabins[ride.cabin].position.y) +
        ' m above hull  ·  ' +
        Math.max(0, Math.ceil(ride.began + ride.seconds - time)) +
        ' s',
      'E  Finish ride',
    )
    return true
  }
  if (platform?.lower) {
    const { stop } = platform
    const exit = gates.find((g) => g.stop === stop)
    set(el('place'), liftName(platform))
    set(el('district'), 'Observation deck')
    show(
      exit ? exit.label + ' · Walk beyond platform end' : 'Express elevator',
      'E  Ascend to ' + lines[1].stops[platform.stop],
    )
    return true
  }
  if (aboard !== null) {
    const state = schedule(aboard, time)
    const route = lines[state.line]
    set(el('place'), route.name + ' Line')
    set(el('district'), 'Transit · 03')
    const next = route.stops[state.next]
    show(
      (state.parked
        ? route.stops[state.stop] + ' · Departing for '
        : 'Next stop · ') +
        next +
        ' · ' +
        Math.ceil(state.remaining) +
        ' s',
      state.parked
        ? 'T  Step off'
        : exitRequested
          ? 'Stop requested · T  Cancel'
          : 'T  Exit at next stop',
    )
    return true
  }
  if (platform) {
    const { line, stop } = platform
    const route = lines[line]
    const { train, wait } = nextTrain(platform, time)
    const to = route.stops[schedule(train, time + wait + 0.001).next]
    set(el('place'), route.stops[stop])
    set(el('district'), route.name + ' Line · 0' + (stop + 1))
    show(
      'To ' + to + '  ·  ' + (wait ? Math.ceil(wait) + ' s' : 'Boarding'),
      (wait ? 'T  Skip wait & board' : 'T  Board') +
        (line === 1
          ? ' · E  Elevator to ' +
            (stop === junction
              ? 'Ring · G  Quay'
              : stop === forward.stop
                ? 'terrace · G  Command Center'
                : 'terrace')
          : stop === 0
            ? ' · E  Elevator to Express · G  Quay lift'
            : ''),
    )
    return true
  }
  if (onDeck()) {
    info.hidden = true
    return false
  }
  if (scoping) {
    show(scoping.scope.name, 'Look around · E  Step back')
    return false
  }
  const { quarter, at } = standing(pos)
  if (!flying && quarter.chart.scopeAt(at.x, at.y - gait.eye, at.z)) {
    show('Telescope', 'E  Look through')
    return false
  }
  const job = besideJob()
  if (job) {
    const busy = running(job.machine, time)
    show(job.name, busy ? 'Pressing' : 'E  ' + job.verb)
    return false
  }
  const beside = besideLift()
  if (atLift()) show('Aster Junction', 'T  Take lift to platform')
  else if (beside) {
    const { lift, up } = beside
    const to = up ? lift.high : lift.low
    show('Lift', 'E  ' + (up ? 'Ascend' : 'Descend') + ' to ' + to.name)
  } else info.hidden = true
  return false
}
function board() {
  if (platform?.lower) return
  if (platform) {
    const { train, wait } = nextTrain(platform, time)
    if (wait > 0) time += wait + 0.001
    platform = null
    aboard = train
    const dir = schedule(train, time).direction
    carOffset = dir * 38.8
    seatOffset = dir * 7
    yaw = -dir * 1.17
    pitch = -0.09
    mode(false)
  } else if (aboard !== null) {
    const state = schedule(aboard, time)
    if (state.parked) arrive({ line: state.line, stop: state.stop })
    else exitRequested = !exitRequested
  } else if (atLift()) rideLocal(true)
}
const travel = setupTravel(jump, reset, arrive)
function reset() {
  jump(destinations[0])
}
reset()
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (e.code === 'KeyJ') {
    if (!e.repeat) {
      keys.clear()
      drag = false
      travel.toggle(el('place').textContent!)
    }
    return
  }
  if (travel.open) return
  // Keep Space from scrolling the page or pressing a focused control.
  if (e.code === 'Space') e.preventDefault()
  if (e.repeat) return
  keys.add(e.code)
  if (scoping) {
    if (/^(Key[EFWASD]|Space)$/.test(e.code)) {
      lower()
      keys.delete(e.code)
    }
    return
  }
  if (e.code === 'Space') leap = true
  if (e.code === 'KeyH') el('hud').hidden = !el('hud').hidden
  if (e.code === 'KeyP') gauge.toggle()
  if (ride) {
    if (e.code === 'KeyE') finishLift()
    if (e.code !== 'KeyF') return
  }
  if (onDeck()) {
    if (e.code === 'KeyG') arrive(forward)
    if (e.code === 'KeyF') {
      if (flying) landAtBow(pos)
      mode(!flying)
    }
    if (e.code === (flying ? 'KeyL' : 'KeyE')) {
      observing = !observing
      mode(flying)
    }
    return
  }
  if (e.code === 'KeyT') board()
  if (e.code === 'KeyE') {
    rideZoneLift()
    raise()
    work()
  }
  if (platform && (platform.line === 1 || platform.stop === 0)) {
    if (e.code === 'KeyE') rideExpress(platform)
    else if (e.code === 'KeyG') {
      if (platform.line === 0) rideLocal(false)
      else if (platform.stop === forward.stop && !platform.lower) jump(command)
      else if (platform.stop === junction) {
        rideExpress(platform, true)
      }
    }
  }
  if (e.code === 'KeyF') {
    if (platform || aboard !== null || ride) {
      ride = null
      // Preserve the viewing direction when leaving a local rail frame.
      const upAngle = Math.atan2(pos.x, ship.radius - pos.y)
      const direction = camera
        .getWorldDirection(new T.Vector3())
        .applyAxisAngle(new T.Vector3(0, 0, 1), -upAngle)
      yaw = Math.atan2(-direction.x, -direction.z)
      pitch = Math.asin(T.MathUtils.clamp(direction.y, -1, 1))
      platform = null
      aboard = null
      exitRequested = false
      mode(true)
      return
    }
    if (!flying) mode(true)
    else {
      // Forward of the courts, only the gallery under the bow is a plain floor.
      const { quarter, at } = standing(pos)
      const y = quarter.chart.landing(at.x, at.z, at.y)
      if (quarter.angle && y !== null) {
        at.y = y + gait.eye
        pos.copy(turn(at, quarter.angle))
        mode(false)
        return
      }
      if (pos.z <= bow && (y === null || (y > 30 && pos.z <= rim.rear))) {
        landAtBow(pos)
        mode(false)
      } else if (y === null) reset()
      else {
        pos.y = y + 1.7
        mode(false)
      }
    }
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.onblur = () => {
  keys.clear()
  drag = false
}
canvas.onpointerdown = (e) => {
  drag = true
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointerup = () => {
  drag = false
}
canvas.onclick = (event) => {
  if (onDeck()) {
    const pointer = document.pointerLockElement
      ? new T.Vector2()
      : new T.Vector2(
          (2 * event.clientX) / innerWidth - 1,
          1 - (2 * event.clientY) / innerHeight,
        )
    if (deck.interact(camera, pointer, clock)) return
  }
  if (!document.pointerLockElement)
    canvas.requestPointerLock?.()?.catch(() => {})
}
document.onpointerlockchange = () => {
  el('dot').hidden = !document.pointerLockElement
  el('look').textContent = document.pointerLockElement
    ? 'Esc to release'
    : 'Click to look'
  drag = false
}
function look(dx: number, dy: number) {
  if (scoping) {
    // Small movements, held to the part of the sky the mount can reach.
    const { scope } = scoping
    const swing = 0.12 / Math.cos(scope.pitch)
    yaw = T.MathUtils.clamp(yaw - dx, scope.yaw - swing, scope.yaw + swing)
    pitch = T.MathUtils.clamp(
      pitch - dy * 0.2,
      scope.pitch - 0.1,
      Math.min(1.55, scope.pitch + 0.1),
    )
    return
  }
  yaw -= dx
  pitch = T.MathUtils.clamp(pitch - dy, -1.55, 1.55)
}
document.onmousemove = (e) => {
  if (!travel.open && (document.pointerLockElement || drag))
    look(e.movementX * 0.002, e.movementY * 0.002)
}
const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
const velocity = new T.Vector3()
// The walker. On a platform or the curved promenade its position is kept in
// that deck's own frame and only its height above the deck is simulated.
const me = body()
type Frame = 'world' | 'rim' | 'platform' | 'turned'
let frame: Frame = 'world'
type Point = { x: number; y: number; z: number }
// Where walking and flight last left the camera. Anything else that moves
// it, such as the jump menu or a lift, brings the walker to rest.
const stood = new T.Vector3(NaN, NaN, NaN),
  flew = new T.Vector3(NaN, NaN, NaN)
const flown = new T.Vector3()
let leap = false
function enter(kind: Frame, at: Point = pos) {
  const moved = !pos.equals(stood)
  if (!moved && frame === kind) return
  const { vx, vz } = me
  if (kind === 'world' || kind === 'turned')
    settle(me, at.x, at.y - gait.eye, at.z)
  else settle(me, 0, 0, 0)
  // Stepping between the terrace and the promenade keeps its pace.
  if (!moved && kind !== 'platform' && frame !== 'platform') {
    me.vx = vx
    me.vz = vz
  }
  frame = kind
}
// Cross between a platform and the court beside it without breaking stride.
// Their frames are a quarter turn apart, so the caller turns the velocity.
function carry(kind: Frame, vx: number, vz: number, at: Point = pos) {
  if (kind === 'world' || kind === 'turned')
    settle(me, at.x, at.y - gait.eye, at.z)
  else settle(me, 0, 0, 0)
  me.vx = vx
  me.vz = vz
  frame = kind
  stood.copy(pos)
}
// Where a Ring platform ends and the deck beyond its gate begins.
const brink = 12.7
function move(dt: number) {
  look(
    axis('ArrowRight', 'ArrowLeft') * dt * 1.6,
    axis('ArrowDown', 'ArrowUp') * dt * 1.6,
  )
  const jumped = leap
  leap = false
  if (scoping) {
    const { scope, angle } = scoping
    turn(pos.set(scope.x, scope.y + scope.eye, scope.z), angle)
    camera.rotation.set(pitch, yaw, angle, 'ZYX')
    return
  }
  if (ride) {
    const t = (time - ride.began) / ride.seconds
    if (t >= 1) {
      finishLift()
      return
    } else {
      const cabin = cabins[ride.cabin]
      cabin.position.y = liftHeight(ride.start, ride.end, t)
      pos.copy(cabin.position)
      pos.y += 1.7
      camera.rotation.set(pitch, yaw, 0, 'YXZ')
      return
    }
  }
  const fast = keys.has('ShiftLeft') || keys.has('ShiftRight')
  if (aboard !== null) {
    const state = schedule(aboard, time)
    if (exitRequested && state.parked)
      arrive({ line: state.line, stop: state.stop })
    else {
      // The observation seat stays in the same physical car on reversals.
      const frame = railFrame(state.line, state.position, carOffset)
      pos.set(seatOffset, 2.56, 0).applyMatrix4(frame)
      camera.quaternion
        .setFromRotationMatrix(frame)
        .multiply(
          new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')),
        )
      return
    }
  }
  const v = velocity.set(axis('KeyD', 'KeyA'), 0, axis('KeyS', 'KeyW'))
  // Direction of travel on foot, level with the deck.
  const heading = (): Wish => {
    v.normalize().applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
    return { x: v.x, z: v.z, run: fast, jump: jumped }
  }
  if (platform) {
    const deck = platform.lower
      ? landingFrame(platform.stop)
      : railFrame(platform.line, platform.stop)
    enter('platform')
    hop(me, heading(), dt)
    local.x += me.vx * dt
    local.z += me.vz * dt
    local.y = 1 + gait.eye + me.y
    // A terrace may be open at either end onto the zone beside it.
    const gate = (end: number) =>
      platform?.lower ? gateAt(platform.stop, end) : undefined
    const exit = gate(Math.sign(local.x))
    if (exit && Math.abs(local.x) >= terrace.reach) {
      pos.set(
        T.MathUtils.clamp(local.z - 16, -13, -4),
        ringFloor + gait.eye + me.y,
        gateZ(exit),
      )
      platform = null
      yaw += Math.PI / 2
      mode(false)
      carry('world', me.vz, -me.vx)
      return
    }
    const along = T.MathUtils.clamp(
      local.x,
      gate(-1) ? -terrace.reach : -39,
      gate(1) ? terrace.reach : 39,
    )
    // A Ring platform may have a gate in its back rail, onto the zone beside
    // it. Both share an orientation, so the walker's velocity carries over.
    const way = platform.line === 0 ? ringGateAt(platform.stop) : undefined
    const inWay = way && local.x > way.from + 0.5 && local.x < way.to - 0.5
    if (inWay && local.z >= brink) {
      const angle = (platform.stop * Math.PI) / 2
      pos.copy(local).applyMatrix4(deck)
      platform = null
      mode(false)
      carry('turned', me.vx, me.vz, turn(pos.clone(), -angle))
      return
    }
    // Between the gateposts there is no stepping sideways.
    if (way && local.z > 11)
      local.x = T.MathUtils.clamp(local.x, way.from + 0.6, way.to - 0.6)
    const across = T.MathUtils.clamp(local.z, 2.7, inWay ? brink : 11)
    if (along !== local.x) me.vx = 0
    if (across !== local.z) me.vz = 0
    local.x = along
    local.z = across
    pos.copy(local).applyMatrix4(deck)
    stood.copy(pos)
    camera.quaternion
      .setFromRotationMatrix(deck)
      .multiply(
        new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')),
      )
    return
  }
  const angle = Math.atan2(pos.x, ship.radius - pos.y)
  // The gallery under the bow shares the promenade's span of the ship.
  const promenade =
    inRim(pos.z) && Math.hypot(pos.x, pos.y - ship.radius) < ship.radius - 30
  const { quarter, at } = standing(pos)
  const roll = flying || promenade ? angle : quarter.angle
  camera.rotation.set(pitch, yaw, roll, 'ZYX')
  if (flying) {
    // Taking off keeps the walker's momentum. Flight then eases toward the
    // speed asked for, so starts and stops are not abrupt.
    if (!pos.equals(flew)) {
      if (frame === 'world' && pos.equals(stood)) flown.set(me.vx, me.vy, me.vz)
      else flown.set(0, 0, 0)
    }
    v.applyQuaternion(camera.quaternion)
    v.addScaledVector(
      new T.Vector3(-Math.sin(roll), Math.cos(roll), 0),
      axis('KeyE', 'KeyQ'),
    )
    const speed = onDeck() && !fast ? 12 : fast ? 220 : 28
    flown.lerp(v.normalize().multiplyScalar(speed), 1 - Math.exp(-dt * 7))
    pos.addScaledVector(flown, dt)
    constrainFlight(pos)
    flew.copy(pos)
    return
  }
  if (promenade) {
    enter('rim')
    hop(me, heading(), dt)
    const a = angle + (me.vx * dt) / rimRadius(angle)
    const r = rimRadius(a) - gait.eye - me.y
    pos.x = r * Math.sin(a)
    pos.y = ship.radius - r * Math.cos(a)
    const z = pos.z + me.vz * dt
    if (inRim(z)) pos.z = z
    else {
      // Off either edge of the promenade, onto a terrace at the same height.
      const feet = pos.y - gait.eye - me.y
      const h = pos.y < 100 ? floor(pos.x, z, feet) : null
      if (h !== null && Math.abs(h - feet) < 0.25)
        pos.set(pos.x, h + gait.eye + me.y, z)
      else me.vz = 0
    }
    stood.copy(pos)
    return
  }
  if (quarter.angle) {
    // Laid out as though this were the bottom of the ship. See standing().
    enter('turned', at)
    const wish = heading()
    const z = me.z + me.vz * dt - ringZ
    const stop = Math.round(quarter.angle / (Math.PI / 2))
    const way = ringGateAt(stop)
    const feet = me.y - ringFloor
    if (
      way &&
      z < brink &&
      me.vz < 0 &&
      me.x > way.from &&
      me.x < way.to &&
      feet > -0.5 &&
      feet < 2
    ) {
      const { x, vx, vz } = me,
        view = [yaw, pitch]
      arrive({ line: 0, stop })
      local.set(x, 1 + gait.eye, brink - 0.05)
      ;[yaw, pitch] = view
      pos.copy(local).applyMatrix4(railFrame(0, stop))
      carry('platform', vx, vz)
      return
    }
    stride(me, wish, dt, quarter.chart.decks, quarter.chart.soffit)
    turn(pos.set(me.x, me.y + gait.eye, me.z), quarter.angle)
    stood.copy(pos)
    return
  }
  enter('world')
  const entry = entering(pos.x, pos.y, pos.z, pos.z + me.vz * dt)
  if (entry) {
    const x = pos.x,
      { vx, vz } = me,
      view = [yaw - Math.PI / 2, pitch]
    arrive({ line: 1, stop: entry.stop, lower: true })
    local.set(entry.end * (terrace.reach - 0.05), 1 + gait.eye, x + 16)
    ;[yaw, pitch] = view
    pos.copy(local).applyMatrix4(landingFrame(entry.stop))
    carry('platform', -vz, vx)
    return
  }
  stride(me, heading(), dt, quarter.chart.decks, quarter.chart.soffit)
  pos.set(me.x, me.y + gait.eye, me.z)
  stood.copy(pos)
}
let last = performance.now()
renderer.setAnimationLoop((now) => {
  const elapsed = Math.max(0, (now - last) / 1000)
  const dt = Math.min(0.05, elapsed)
  last = now
  if (!travel.open) {
    time += Math.min(0.5, elapsed)
    animateRail(time)
    move(dt)
    updatePlace()
    water.material.uniforms.time.value += dt * 0.6
    halo.rotation.z = Math.atan2(pos.x, ship.radius - pos.y)
  }
  const minutes = clock.tick(travel.open ? 0 : Math.min(0.5, elapsed))
  if (travel.open && minutes === renderedTime) return
  renderedTime = minutes
  deck.update(
    time,
    minutes,
    observing,
    clock.running,
    Math.hypot(pos.x, pos.y - bridge.height, pos.z - bridge.z),
  )
  // At the eyepiece the light falls on the quay, and more of it is gathered
  // after dark.
  const angle = scoping ? 0 : overhead(pos.x, pos.y)
  renderer.toneMappingExposure =
    exposure * (scoping ? 1 + 1.6 * air.night.value : 1)
  if (illuminate(minutes, time, pos, angle))
    renderer.shadowMap.needsUpdate = true
  stars(time, pos.z)
  service(time)
  world.orchard(time)
  // The pool's reflection pass is only worth its cost from the capital.
  world.mirror.visible = pos.distanceToSquared(mirrorAt) < 640000
  cull()
  gauge.begin()
  renderer.render(scene, camera)
  gauge.end(now, elapsed)
})
