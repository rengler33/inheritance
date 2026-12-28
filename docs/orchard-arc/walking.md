# Orchard Arc · blockout

Use the Ring 01 frame. X follows the train, S points aft, H is height above hull. Platform centre is (0,0,33). World XYZ = (1500−H, 1500+X, middle+S), with middle = expressZ(junction)+7.45 = −348.55. Use angle π/2. In the plan +X is right. In the aft-facing panorama it is left.

## Decks in metres

| Deck | [x1, x2, s1, s2] | H from → to along +S |
|---|---|---|
| Scale Gate | [1,7,5.25,22] | 33 |
| Climb | [1,7,22,60] | 33 → 45 |
| Balance Walk | [-88,96,60,80] | 45 |
| Russet chute | [-84,-72,80,164] | 45 → 15 |
| Basket incline | [80,92,80,164] | 45 → 15 |
| Russet Run | [-108,-20,164,196] | 15 |
| First Press | [-20,28,164,196] | 15 |
| Crabapple Row | [28,116,164,196] | 15 |

One gate at x 1…7, s 5.25, between posts 0 and 8. Split the barrier at rail z 12.1. Use Zenith’s handoff and 0.5 m guard inset on exposed edges only. Leave matching seams open. Gate pan underside H 37. Keep the whole crosswalk open. Painted skyline plates sit on end rails.

## Solids

Cross each X interval below with **both** S intervals [166,174] and [186,194]. Block those rectangles from the floor. Keep boughs ≥3 m above paths.

- Russet beds X [-106,-88], [-68,-48], [-42,-24].
- Crabapple beds X [32,50], [56,76], [96,114].
- Crates and nets stay in beds. Run chute and basket line outside ramp rails. Grow additional non-walkable trees below them, ending before the foot seams.
- Press, cup and barrel share [0,8,178,184]. Sail posts occupy [-14,-13] and [21,22] crossed with [168,169] and [191,192]. Sail underside H ≥21. No other floor solids.
- E hotspot (4,177,15), within 2 m on the near side, facing +S. One local four-second animation, ignore repeats while running. Keep movement free. No inventory or persistent state. A moving cup makes the cue visible even with sound off.

## J menu

Coordinates X, S, H at feet. Yaw and pitch in radians. Add middle to S.

| Place | X | S | H | yaw | pitch |
|---|---:|---:|---:|---:|---:|
| Scale Gate | 4 | 12 | 33 | π | .24 |
| Balance Walk | 4 | 70 | 45 | π/2 | .73 |
| Russet Run | -78 | 180 | 15 | -π/2 | .02 |
| First Press | 4 | 175.5 | 15 | π | .06 |
| Crabapple Row | 86 | 180 | 15 | π/2 | .02 |

## Checks and terrain

Climb grade 12/38 ≈ .316. Both descents 30/84 ≈ .357. The climb meets the gate at S 22 and the beam at 60. At S 80 both ramp heads share H 45, at 164 both feet share H 15. Walk via (−78,70), (−78,180), (−16,180), (−16,176), (16,176), (16,180), (86,180), (86,70) and back to (4,70). The press also has a clear bypass at S 188. Only the station approach is shared in both directions.

Clear X [−134,142], Z [middle−10,middle+218]. Replace the grey building pads in that patch with curved meadow beneath the decks. Feather it into the surrounding terrain. Preserve the wooded shoulder on −X, the blue bend toward +X and the channel farther aft. Retain the Ring columns. Watch for building footprints crossing the clearing from outside it. The farther two landmarks may be tiny in haze. Test both from the ends of the beam before final art, especially the effect of distance culling on Zenith. No lift, stacked floors or new camera mode.
