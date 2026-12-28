// Raised courts beside a Ring platform. A layout is a list of flat decks and
// straight ramps in the frame of its own part of the ship: x runs along the
// Ring, s aft from the middle of the platform deck, and heights are above the
// hull. See `standing` in zones.ts for how the ship is turned to match.
import { stacked, type Slabs } from './slabs.ts'
import { expressZ, junction, ringFloor } from './timetable.ts'

// Metres aft of the middle of the platform deck, which lies beside the track.
export const middle = expressZ(junction) + 7.45
export const aft = (z: number) => z - middle
export const rail = 0.5

// Edges as [x1, x2, s1, s2].
export type Edges = [number, number, number, number]
// A ramp climbs or falls evenly from `from` to `to` along the axis named.
export type Deck = {
  name: string
  at: Edges
  from: number
  to?: number
  along?: 'x' | 's'
}
export const inside = (x: number, s: number, [a, b, c, d]: Edges) =>
  x >= a && x <= b && s >= c && s <= d
// Every pairing of the spans in x with the spans in s.
export const pairs = (xs: number[][], ss: number[][]) =>
  xs.flatMap(([a, b]) => ss.map(([c, d]): Edges => [a, b, c, d]))

function height(deck: Deck, x: number, s: number) {
  const { at, from, to = from, along } = deck
  const [a, b, c, d] = at
  const t = along === 's' ? (s - c) / (d - c) : (x - a) / (b - a)
  return from + (to - from) * t
}

// Floors for a layout. Walkers are held inside every edge that does not carry
// on to another deck, except at the platform gate, and out of whatever is
// taken up by beds and other solid things.
export function courtyard(
  courts: Deck[],
  gate: { from: number; to: number },
  taken: (x: number, s: number) => boolean,
) {
  // The platform is not walked here, but the gate is open where it joins.
  const station: Deck = {
    name: 'station',
    at: [gate.from, gate.to, 2, 5.25],
    from: ringFloor,
  }
  const joined = [...courts, station]
  function courtHeight(x: number, s: number) {
    const deck = courts.find((d) => inside(x, s, d.at))
    return deck ? height(deck, x, s) : null
  }
  const joins = (x: number, s: number, level: number) =>
    joined.some(
      (d) => inside(x, s, d.at) && Math.abs(height(d, x, s) - level) < 0.5,
    )
  function slabs(x: number, z: number): Slabs {
    const s = aft(z)
    const level = courtHeight(x, s)
    if (level === null) return []
    const open =
      joins(x - rail, s, level) &&
      joins(x + rail, s, level) &&
      joins(x, s - rail, level) &&
      joins(x, s + rail, level)
    return [[level, open && !taken(x, s) ? level : null]]
  }
  // Whether a place is over or just beside the named deck.
  function area(name: string) {
    const [a, b, c, d] = courts.find((deck) => deck.name === name)!.at
    return (x: number, y: number, z: number) =>
      inside(x, aft(z), [a - 1, b + 1, c - 1, d + 1]) && y < 110
  }
  return { courtHeight, area, ...stacked(slabs) }
}
