export function advance(minutes: number, seconds: number, rate: number) {
  return (minutes + (seconds * rate) / 60) % 1440
}

export function displayTime(minutes: number) {
  return [Math.floor(minutes / 60), Math.floor(minutes % 60)]
    .map((v) => String(v).padStart(2, '0'))
    .join(':')
}

function smooth(low: number, high: number, value: number) {
  const x = Math.min(1, Math.max(0, (value - low) / (high - low)))
  return x * x * (3 - 2 * x)
}

export function daylight(minutes: number) {
  const hour = minutes / 60
  const altitude = Math.cos(((hour - 12) * Math.PI) / 12)
  const day = smooth(-0.24, 0.33, altitude)
  const warmth =
    smooth(-0.18, 0.04, altitude) * (1 - smooth(0.04, 0.68, altitude))
  return {
    day,
    warmth,
    night: 1 - smooth(-0.2, 0.27, altitude),
    mist: smooth(4, 6, hour) * (1 - smooth(6, 9, hour)),
    elevation: Math.max(0, altitude),
    east: Math.sin(((12 - hour) * Math.PI) / 12),
  }
}

export function setupClock() {
  const slider = document.querySelector<HTMLInputElement>('#hour')!
  const auto = document.querySelector<HTMLInputElement>('#cycle')!
  const speed = document.querySelector<HTMLSelectElement>('#rate')!
  const output = document.querySelector('output')!
  const hud = document.querySelector('#clock')!
  const presets = document.querySelectorAll<HTMLButtonElement>('[data-minute]')
  let minutes = 540
  function sync() {
    slider.value = String(Math.floor(minutes))
    hud.textContent = output.value = displayTime(minutes)
    slider.setAttribute('aria-valuetext', output.value)
    presets.forEach((b) =>
      b.setAttribute(
        'aria-pressed',
        String(+b.dataset.minute! === Math.floor(minutes)),
      ),
    )
  }
  function set(value: number) {
    minutes = value
    auto.checked = false
    sync()
  }
  slider.oninput = () => set(slider.valueAsNumber)
  presets.forEach((b) => (b.onclick = () => set(+b.dataset.minute!)))
  sync()
  function tick(seconds: number) {
    const prev = Math.floor(minutes)
    if (auto.checked) minutes = advance(minutes, seconds, +speed.value)
    if (prev !== Math.floor(minutes)) sync()
    return minutes
  }

  return {
    tick,
    set,
    get running() {
      return auto.checked
    },
    toggle() {
      auto.checked = !auto.checked
    },
  }
}
