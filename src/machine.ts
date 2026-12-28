// Something the player can set going. It runs once and resets by itself.
export type Machine = { seconds: number; began: number }

export const press: Machine = { seconds: 4, began: -Infinity }

export const running = ({ began, seconds }: Machine, time: number) =>
  time >= began && time < began + seconds
export function start(machine: Machine, time: number) {
  if (!running(machine, time)) machine.began = time
}

const ramp = (low: number, high: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - low) / (high - low)))
  return x * x * (3 - 2 * x)
}
// One pressing: the screw goes down, juice runs into the cup, the cup tips
// into the barrel, and everything returns. Each value goes from 0 to 1.
export function pressing(time: number) {
  const t = running(press, time) ? (time - press.began) / press.seconds : 0
  return {
    screw: ramp(0, 0.35, t) * (1 - ramp(0.75, 1, t)),
    pour: ramp(0.25, 0.32, t) * (1 - ramp(0.55, 0.62, t)),
    fill: ramp(0.28, 0.6, t) * (1 - ramp(0.68, 0.76, t)),
    tip: ramp(0.64, 0.74, t) * (1 - ramp(0.84, 0.96, t)),
  }
}
