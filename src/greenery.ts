// A branch atlas shared by trees, balcony vines and low planting.
export function drawBranch(c: CanvasRenderingContext2D, random: () => number) {
  function twig(x: number, y: number, a: number, l: number, depth: number) {
    const u = x + Math.sin(a) * l,
      v = y - Math.cos(a) * l
    c.strokeStyle = depth > 1 ? '#786c4f' : '#a2a77c'
    c.lineWidth = depth * 0.7 + 1
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
    if (depth > 0) {
      for (const sign of [-1, 0, 1]) {
        const t = sign === 0 ? 1 : 0.48 + random() * 0.5
        twig(
          x + (u - x) * t,
          y + (v - y) * t,
          a + sign * (0.4 + random() * 0.68) + (random() - 0.5) * 0.32,
          l * (0.56 + random() * 0.22),
          depth - 1,
        )
      }
    } else {
      for (let i = 0; i < 13; i++) {
        const r = random() * 18,
          theta = random() * Math.PI * 2
        const b = 48 + random() * 49
        c.fillStyle = 'hsl(70,18%,' + b + '%)'
        c.beginPath()
        c.ellipse(
          u + Math.cos(theta) * r,
          v + Math.sin(theta) * r,
          3 + random() * 4,
          6 + random() * 9,
          theta + 1.57,
          0,
          Math.PI * 2,
        )
        c.fill()
      }
    }
  }
  for (const sign of [-1, 0, 1]) twig(256, 503, sign * 0.65, 143, 4)
}
