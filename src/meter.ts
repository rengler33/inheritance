import type { WebGLRenderer } from 'three'

// A readout of frame rate and drawing cost, toggled with P. The slowest frame
// matters more than the average, because it is the one that is felt.
export function meter(renderer: WebGLRenderer) {
  const panel = document.createElement('output')
  panel.id = 'meter'
  panel.hidden = true
  document.body.append(panel)
  // Count reflections and shadows along with the main view.
  renderer.info.autoReset = false
  let frames: number[] = [],
    shown = 0
  return {
    toggle() {
      panel.hidden = !panel.hidden
      frames = []
    },
    begin() {
      renderer.info.reset()
    },
    end(now: number, elapsed: number) {
      if (panel.hidden) return
      frames.push(elapsed * 1000)
      if (now - shown < 500) return
      shown = now
      const mean = frames.reduce((sum, ms) => sum + ms, 0) / frames.length
      const { calls, triangles } = renderer.info.render
      panel.textContent = [
        Math.round(1000 / mean) + ' fps',
        'slowest ' + Math.max(...frames).toFixed(1) + ' ms',
        calls + ' draws',
        (triangles / 1e6).toFixed(2) + 'M triangles',
      ].join('  ·  ')
      frames = []
    },
  }
}
