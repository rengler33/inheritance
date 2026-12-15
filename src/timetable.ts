export const lines = [
  {
    name: 'Ring',
    color: 0xf3a340,
    stops: ['Aster Junction', 'Orchard Arc', 'Zenith Gardens', 'West Reach'],
    cycle: [0, 1, 2, 3],
  },
  {
    name: 'Express',
    color: 0x46d6da,
    stops: [
      'Aft Terminal',
      'Hearth Fields',
      'Aster Central',
      'North Basin',
      'Forward Terminal',
    ],
    cycle: [0, 1, 2, 3, 4, 3, 2, 1],
  },
]
export type Station = { line: number; stop: number }
export const dwell = 7,
  run = 38,
  interval = dwell + run
export const trains = [
  ...lines[0].cycle.map((_, i) => ({ line: 0, offset: i * interval })),
  { line: 1, offset: 2 * interval },
]
// Each leg has a constant-speed middle and equal acceleration and braking ramps.
export function schedule(train: number, time: number) {
  const { line, offset } = trains[train]
  const cycle = lines[line].cycle
  const clock = time + offset
  const leg = Math.floor(clock / interval) % cycle.length
  const stop = cycle[leg],
    next = cycle[(leg + 1) % cycle.length]
  const direction = line === 0 || next > stop ? 1 : -1
  const t = (clock % interval) - dwell
  const ramp = 9
  const progress =
    t <= 0
      ? 0
      : t < ramp
        ? (t * t) / (2 * ramp * (run - ramp))
        : t <= run - ramp
          ? (t - ramp / 2) / (run - ramp)
          : 1 - (run - t) ** 2 / (2 * ramp * (run - ramp))
  return {
    line,
    stop,
    next,
    direction,
    position: stop + direction * progress,
    parked: t <= 0,
    remaining: t <= 0 ? -t : run - t,
  }
}
export function nextTrain(at: Station, time: number) {
  let wait = Infinity,
    train = -1
  trains.forEach(({ line, offset }, i) => {
    if (line !== at.line) return
    const { cycle } = lines[line]
    const period = interval * cycle.length
    cycle.forEach((stop, j) => {
      if (stop !== at.stop) return
      const until =
        (j * interval - ((time + offset) % period) + period) % period
      const delay = until > period - dwell ? 0 : until
      if (delay < wait) {
        wait = delay
        train = i
      }
    })
  })
  return { train, wait }
}

// Express and lower landings share a longitudinal coordinate. Cabin heights
// refer to the floor, measured up from the bottom of the cylindrical habitat.
export const expressZ = (stop: number) => 4444 - stop * 2400
export const junction = 2
export const ringFloor = 33
export const liftSeconds = (long: boolean) => (long ? 19 : 5)
export function liftHeight(start: number, end: number, progress: number) {
  const t = Math.min(1, Math.max(0, progress))
  const ramp = 0.22
  const coast = (t - ramp / 2) / (1 - ramp)
  const ease = (s: number) => (s * s) / (2 * ramp * (1 - ramp))
  const fraction = t < ramp ? ease(t) : t > 1 - ramp ? 1 - ease(1 - t) : coast
  return start + (end - start) * fraction
}
