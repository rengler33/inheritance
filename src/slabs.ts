import type { Zone } from './zones'

// Slabs at a position from the top down, each with the deck on it. A deck is
// null where something stands on the slab or it is water. That blocks the way
// there without opening the way to whatever lies beneath.
export type Slabs = [slab: number, deck: number | null][]

// Floors for a zone whose decks overlap, from the slabs at each position.
export function stacked(
  slabs: (x: number, z: number) => Slabs,
): Required<Pick<Zone, 'surface' | 'under' | 'decks' | 'landing'>> {
  const reach = (x: number, z: number, height: number) =>
    slabs(x, z).find(([slab]) => height > slab - 2)?.[1] ?? null
  const all = (x: number, z: number) =>
    slabs(x, z).flatMap(([, deck]) => deck ?? [])
  return {
    surface: (x, z) => all(x, z)[0] ?? null,
    under: (x, z) => all(x, z).slice(1),
    decks: (x, z, feet) => {
      const deck = reach(x, z, feet)
      return deck === null ? [] : [deck]
    },
    landing: reach,
  }
}
