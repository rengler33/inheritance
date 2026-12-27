# Walking brief · Ring 02

**Use a single tangent frame.** Coordinates are (X, S, H), with X along the Ring, S aft along the ship and H toward the axis. The origin is the nominal platform deck centre, not the track. Apply `railFrame(0, 2)` to (X, H + 1, S + 7.45). Equivalently world (x, y, z) = (−X, 2967 − H, −348.55 + S). The existing slab top is 1 cm below nominal. World z = −356 is the track centre. Keep the garden flat in this frame. Only the scenery below it follows the hull.

## Walkable rectangles

Ranges are edges in metres. Ramps interpolate H linearly in the indicated direction. The union of these rectangles forms one loop with no stacked walkable floors.

| Part | X | S | H |
|---|---:|---:|---:|
| Existing station | −44…44 | −5.25…5.25 | 0 |
| Amber Gate link | 33…39 | 5.25…24 | 0 |
| Sky Walk apron | 20…100 | 24…40 | 0 |
| East rise | 100…148 | 24…40 | 0 → 12 along +X |
| Quay Eye | 148…196 | 14…50 | 12 |
| Grove descent | 168…180 | 50…104 | 12 → −6 along +S |
| Moon Grove | 116…196 | 104…162 | −6 |
| Saddle | 92…116 | 120…128 | −14 → −6 along +X |
| Violet Court | 20…92 | 82…162 | −14 |
| Gate return | 32…40 | 40…82 | 0 → −14 along +S |

- Cut the stop 2 back barrier at rail-local z = 12.1 from X 33 to 39. Keep posts at 32 and 40 and the end caps. Hand off at S = 5.25 in both directions. Preserve boarding, travel pause and camera roll. No lift. Nothing crosses the train envelope at S = −7.45.
- Inset continuous 0.5 m guard strips **only on exposed edges**. Split them at each joining interval. Include the full level surface on seams. Ramp grades are 1:4 and 1:3. Put no transverse rail at the foot or head.
- Block entire planted rectangles. Violet Court has X 24…30, 44…60 and 68…88, each paired with S 86…115 and 133…158. Moon Grove has X 120…140, 148…164 and 182…192, each paired with S 108…116 and 132…158. Quay Eye corner beds are X 150…160 and 184…194 paired with S 16…24 and 40…48. Root the hoop supports there. A 24 m diameter hoop centred at (174, 32, 22) leaves 10 m overhead. Keep the space below the decks scenic and inaccessible.
- **Hard part 1 — orientation.** Transform feet, velocity and gaze into this frame before testing slabs. On flight landing, test the local vertical and restore the correct roll. Reversing world Y alone mirrors the controls. Verify both gate directions, diagonal ramp seams, rail jumps and flight returns.
- **Hard part 2 — visibility.** From eye (174, 32, 13.7), aim at the starting balcony (45.3, 344.55, 2958). Elevation is 83.5°, bearing 22.4° toward −X from +S. At axis height H = 1467 the ray passes X ≈ 110, outside the 45 m tube. The Express guideway is nearer X = 16. Check the translucent halo, atmospheric scatter, clouds, backfaces and distant detail from this inverted view before committing to the vista. The balcony itself is tiny. The mood plate enlarges the canal district for legibility. Use a voluntary look-up prompt or a jump pose, never force a tilt while walking.
- **Hard part 3 — terrain.** Existing clearings are drawn near Aster. Reserve this patch at hull angle π, keep the Ring geometry and pillars, and cull distant buildings locally. At X = 196 the hull is near H = −20.1. The lowest deck there is at −6. Keep the undercroft inaccessible and maintain 2.3 m clearance over all paths.
