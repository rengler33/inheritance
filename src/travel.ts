import { lines, type Station } from './timetable'
import type { Destination } from './ship'
import { places } from './zones'

export function setupTravel(
  jump: (destination: Destination, angle: number) => void,
  reset: () => void,
  arrive: (station: Station) => void,
) {
  const dialog = document.querySelector<HTMLDialogElement>('#travel')!
  const list = dialog.querySelector('#destinations')!
  const stops = lines.flatMap((route, line) =>
    route.stops.map((name, stop) => ({
      id: 'rail-' + line + '-' + stop,
      name,
      view: route.name + ' · Platform ' + (stop + 1),
      go: () => arrive({ line, stop }),
    })),
  )
  const entries = [
    ...places.map(({ place, angle }) => ({
      ...place,
      go: () => jump(place, angle),
    })),
    ...stops,
  ]
  const choices = entries.map((destination) => {
    const button = document.createElement('button')
    const preview = document.createElement('img')
    preview.alt = ''
    preview.src = import.meta.env.BASE_URL + 'views/' + destination.id + '.jpg'
    preview.onerror = () => (preview.hidden = true)
    const label = document.createElement('span')
    const detail = document.createElement('span')
    detail.textContent = destination.view
    label.append(destination.name, detail)
    button.append(preview, label)
    button.onclick = () => {
      destination.go()
      close()
    }
    list.append(button)
    return button
  })
  const resetButton = dialog.querySelector<HTMLButtonElement>('#reset')!
  resetButton.onclick = () => {
    reset()
    close()
  }
  choices.push(resetButton)
  let captured = false
  const canvas = document.querySelector('canvas')!
  function close() {
    dialog.close()
    if (captured && !document.pointerLockElement)
      canvas.requestPointerLock?.()?.catch(() => {})
  }
  dialog.querySelector<HTMLButtonElement>('.close')!.onclick = close
  dialog.onclick = (e) => {
    if (e.target === dialog) close()
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  dialog.onkeydown = (e) => {
    if (!dialog.open) return
    if (
      e.code === 'KeyR' &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      !e.repeat
    ) {
      resetButton.click()
      return
    }
    if (e.target instanceof Element && e.target.closest('#lighting')) return
    const step = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const i = choices.findIndex((b) => b === document.activeElement)
    choices[(i + step + choices.length) % choices.length].focus()
  }
  return {
    get open() {
      return dialog.open
    },
    toggle(current: string) {
      if (dialog.open) {
        close()
        return
      }
      captured = document.pointerLockElement === canvas
      if (captured) document.exitPointerLock()
      const index = entries.findIndex((d) => d.name === current)
      choices.forEach((button, i) =>
        button.toggleAttribute('data-current', i === index),
      )
      dialog.showModal()
      const selected = choices[Math.max(0, index)]
      selected.focus()
      selected.scrollIntoView({ block: 'nearest' })
    },
  }
}
