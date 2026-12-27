// Things standing on the crop terraces. Walking and drawing share footprints.
const sizes = {
  cart: [1.24, 2.32],
  crates: [1.02, 1.52],
  shade: [0.8, 3.2],
  bench: [0.72, 2.36],
  tools: [0.62, 2.1],
  tank: [1.14, 1.14],
}
export type Prop = {
  kind: keyof typeof sizes
  tier: number
  x: number
  along: number
  w: number
  l: number
}

export const props: Prop[] = []
function place(tier: number, kind: Prop['kind'], x: number, along: number) {
  const [w, l] = sizes[kind]
  props.push({ tier, kind, x, along, w, l })
}

// Park carts lengthwise against the beds, with boxes ready to load.
function harvest(tier: number, x: number, along: number) {
  place(tier, 'cart', x, along)
  place(tier, 'crates', x, along + 2.23)
}
function wash(tier: number, x: number, along: number) {
  place(tier, 'tank', x, along)
  place(tier, 'tools', x, along + 2.15)
}

harvest(0, -11.06, 6)
wash(0, -5.91, 14)
place(0, 'shade', -11.3, 26)
wash(0, 15, 6)
harvest(0, 25, 14.5)
place(0, 'bench', -31, 15)
harvest(0, -41, 25)
place(0, 'shade', 69, 8)

place(1, 'shade', 15, 7.6)
harvest(1, 25, 6)
harvest(1, -5.95, 14.8)
place(1, 'bench', -11.2, 28)
wash(1, -31, 5.7)
place(1, 'crates', -31, 9.9)
harvest(1, -41, 14.5)
wash(1, -85, 26)

harvest(2, -31, 6)
place(2, 'shade', -41, 8)
wash(2, -11, 6.5)
place(2, 'crates', -11, 15)
harvest(2, -6, 25)
place(2, 'bench', 15, 15.6)
wash(2, 25, 25)
harvest(2, 69, 14.5)

wash(3, 25, 6)
harvest(3, 15, 6)
place(3, 'shade', -5.8, 8)
harvest(3, -11, 14.6)
wash(3, -31, 14.4)
place(3, 'bench', -41, 26)
harvest(3, -85, 25)

place(4, 'shade', -31, 7.6)
harvest(4, -41, 6)
wash(4, -6, 14.3)
harvest(4, -11, 25)
place(4, 'bench', 25, 8)
harvest(4, 15, 14.4)
place(4, 'crates', 25, 26)
wash(4, 69, 25)
