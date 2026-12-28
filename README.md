# Inheritance

A browser-based generation ship explorer. The first playable area is **Aster Quay**, a residential waterfront inside a rotating habitat. The original [interactive atlas](habitat.html) illustrates four proposed ship sections.

Play it at <https://rengler33.github.io/inheritance/>. Every push to `main` runs the tests and redeploys the site with GitHub Pages.

## Play locally

Use Node.js 24 or newer. Run `npm ci` and `npm run dev`, then open <http://localhost:20800> in a desktop browser with WebGL 2. Use `npm test` for walking route and movement checks and `npm run build` for type checking and a production build.

Click the scene to capture the mouse. Escape releases it. Arrow keys also turn the camera. Walk with WASD, hold Shift to run, press Space to jump and press H to hide the display. P shows the frame rate, the slowest recent frame and how much is being drawn.

Walking has momentum. You take a moment to reach full pace and to stop, and a running jump carries about five metres. A jump clears 1.2 metres, enough for a step too high to walk up. Stairs, ramps and rises under 0.4 metres are taken in stride. You can walk off a drop of up to three metres. Deeper edges, water, planting and railings stop you. Jumping works on the platforms and the curved promenade too. The service tunnel is too low for a full jump. Ground steeper than 45 degrees cannot be climbed, though you can come down it or cross it.

Follow the railing down the ramp and cross the arched footbridge. Turn right along the far bank and take the second bridge back. For the lake loop, continue straight past the first bridge instead. Go under the elevated tracks and follow the gravel trail through Cedar Rise. The paths on either side of Meridian Lake meet at the far end and lead back to opposite banks of the quay. Each has a short spur to the water.

The trails are only the easy way. The whole valley floor is open: leave the gravel anywhere north of the quay and walk through the woods, over the ridges and down to the shore. Trees are solid. Low boulders around the lake can be jumped onto and the tall ones block the way. You can wade into the lake to knee depth. A post and rail fence marks the edge of the valley, 250 metres either side of the lake and 80 metres beyond the far trail. The districts past it are still scenery.

Press J to open the jump menu. Click a destination or use the up and down arrows and Enter. Choose Reset to Aster Quay or press R while the menu is open to return to the starting balcony. J or Escape closes the menu without moving. The habitat overview and Forward Dome start in flight. Other destinations start on foot.

The habitat starts at 09:00. In the J menu, drag the Habitat time slider or choose Sunrise, Midday, Sunset or Midnight to hold the lighting there. Check Auto cycle to resume when you close the menu. At the default 60× speed, a full day takes 24 minutes. The menu pauses travel and the clock while you preview the lighting. Train and elevator speeds are independent of the daylight cycle.

Walking physics live in `src/body.ts`, which knows nothing about the ship. `decks` in `src/zones.ts` tells it which floors are in reach at a position and `soffit` gives the ceiling. To make something climbable, return its top from its zone's `surface`. Trees and boulders register themselves with `plant` as the scene places them.

### Adding a zone

A zone is a walkable stretch of the ship. Describe it with the `Zone` type in `src/zones.ts` and add it to the list at the end of that file. The quay, valley and forward zones in `src/ship.ts` are examples.

- `bounds` is its footprint, which must not overlap another zone. `surface` gives the top deck at a position and `under` any decks below it.
- `destinations` are its stops in the jump menu, each with a position, view angles and the area it names. Put a preview in `public/views/<id>.jpg`.
- `gates` open an end of an Express terrace so players can walk off it. End 1 faces the bow and -1 the stern. The floor there must be 33 metres up, level with the terrace. The railing at that end is left out.
- Where decks overlap, build `surface`, `under`, `decks` and `landing` with `stacked` in `src/slabs.ts`.
- `lifts` join two landings inside the zone. Keep the shaft solid and draw it. The cabin and the ride are supplied.
- `clearing` removes the distant scenery and sinks its ground so the zone can draw its own. Other scenery stays where it was.

Draw the zone from `build` in `src/world.ts`. Restore `seed` afterwards, as the capital does, to leave the quay unchanged. Down is -Y in these zones, so keep them within about 250 metres of the quay's centre line.

A zone at one of the Ring's other stops is laid out as though the ship had been turned to bring that stop to the bottom, so it uses the same coordinates and walking code. List it in `around` in `src/zones.ts` with its angle, and draw it in a group turned by the same angle. `ringGates` opens the back rail of the platform. The light falls from the spine overhead wherever the player is; see `overhead`.

Press F for free flight. Steer with the mouse, use Q to descend toward the hull and E to rise toward the spine. Hold Shift for long distances. F returns to the surface when above a walking route or the valley floor, and resets to the balcony elsewhere. Flight passes through buildings. It eases in and out of its speed and keeps your momentum when you take off at a run.

## Forward Dome and Command Center

The cylinder opens into a transparent hemisphere at the forward end. Fly through the end of the habitat or choose Forward Dome in J. F lands on the circular promenade or the command deck directly below. Walk either way around the rim to see space from different sides of the ship. The three command terraces occupy a 120 by 80 metre section on the Aster side of the rim.

From Forward Terminal, take the elevator down with E. Walk off the forward end of the lower terrace into the capital and climb its three courts to the promenade. Walk between the consoles to the bow rail. For a quick transfer, press G on the upper Express platform or choose Command Center in J. G on the terraces returns to Forward Terminal.

Press E on foot or L in flight to dim the command lights. H hides the HUD. F lets you fly from the terraces into the dome and back through the ship. Use E to climb, Q to descend and Shift to accelerate.

Click the daylight graph on the left console to set the habitat clock. Hold Time and Auto Cycle toggle the same control as the J menu. With the mouse captured, aim the center dot and click. The right console shows live train positions and seconds until departure or arrival. The starfield moves independently of the habitat clock.

## The capital

The last 840 metres of the habitat before the dome are the civic centre of the ship. Three courts step up from the Forward Terminal landing to the promenade, 25 metres higher. Choose Mirror Court, Assembly Plaza or Star Terrace in J, or walk forward from the terminal.

- **Terminal Court** has the fountain and the escalator down to the service decks.
- **Mirror Court** runs beside a 200 metre reflecting pool between two colonnades. Covered bridges cross at each end.
- **Assembly Plaza** faces the twin civic halls across an armillary monument. Jump up its three round steps to stand at the foot of the column. The Helm stair beyond the plaza climbs to the terrace.
- **Star Terrace** has glass lounges, railed dining terraces and a compass rose under the dome. It joins the promenade at the rim.

Pools, planting beds, dining terraces and the monument column block walking. You can stand on the pool's stone rim. Garden terraces and towers behind the halls follow the curve of the hull. They are scenery for now.

## The service decks

Take the escalator under the glass canopy in Terminal Court, or choose a hall in J. One floor runs beneath all three courts, a metre above the hull plating.

- **Turbine Hall** holds three generator sets under a gantry crane.
- **Cistern Hall** has six treatment basins crossed by catwalks. Daylight comes down through the glass floor of the reflecting pool.
- The **riser gallery** carries four trunk mains up to the courts.
- **Sector Nine** is disused. Most of its lamps have failed.
- A service tunnel leads to the **Keel Gallery**, a forgotten window beneath the promenade with benches facing the stars.

F lands on the deck below you. Above a court, it never drops you through a pool or bed into the halls. Flight is free under the promenade and the command deck.

## Hearth Fields

Take the elevator down from the Hearth Fields Express platform and walk off the forward end of the terrace, or choose a place in J.

- **Crop Terraces** step down the hillside in five tiers. Each has one ramp, on alternate sides.
- **Packing Hall** is inside the hill. Enter it from the yard under the station or through the tunnel from the lower fields.
- **Fieldwatch** is a balcony above the terraces. Press E beside the lift in the hall to ride up, and again to finish the ride early.
- **Lower Fields** has the glasshouses and open ground out to the edge of the zone.

## North Basin

The Express terrace at North Basin meets the crest of a dam. Take the elevator down from the platform and walk off its forward end, or choose a place in J.

- **North Dam** has the reservoir on one side and a stream valley on the other. A bridge leads out to the valve tower.
- **Boat Sheds** stand on the western shore beside a jetty. A walk on open ground circles the whole reservoir.
- **Pump House** is at the foot of the dam. Press E beside the lift to ride between it and the crest.
- **Spillway Valley** can also be reached on foot down either side of the dam. One footbridge crosses the stream.

## Aft Works

The working end of the ship, below Aft Terminal. Take the elevator down from the Express platform and walk off the forward end of the terrace, or choose a place in J.

- **Dock Gantry** runs around the repair dock on catwalks, with a bridge over the vessel. A long ramp drops from its far end to the dock floor.
- **Repair Dock** is the floor below. Press E beside the lift to ride between it and the gantry.
- **Machine Shop** has one door to the dock and another to the yard under the station.
- **Crew Quarters** are two terraces of homes. Ramps lead from the gantry down through both to the dock.

## Zenith Gardens

A loop of courts beside the Ring platform on the far side of the ship, directly above the quay. Take the Ring to Zenith Gardens and go through the Amber Gate in the back rail, or press J. The Sky Walk climbs to the Quay Eye, where E looks through a telescope trained on Aster Quay. Look around with the mouse or arrow keys, and press E or walk to step back. From there the path descends to the Moon Grove and the Violet Court, and returns to the gate.

The layout is in `src/zenith.ts`. `src/zenith-scene.ts` draws it, with the planting, telescope and shared materials in the other `src/zenith-*.ts` files. `src/spine.ts` adds the surface detail that shows on the spine only through the telescope. The concept is in `docs/zenith-gardens`.

## Orchard Arc

A neighbourhood on the side of the ship that shares one apple press. Take the Ring to Orchard Arc and go through the Scale Gate, or press J. The Balance Walk looks up the curve of the hull to Aster Quay one way and Zenith Gardens the other. After dark an outline marks Zenith from this distance; it is drawn by `src/beacon.ts` and fades on approach. Two ramps lead down to the orchards. Press E in front of the press to turn the screw.

The layout is in `src/orchard.ts`. Both Ring zones share `src/courts.ts`, which turns a list of decks and ramps into floors with guarded edges. Machines worked with E are listed under `jobs` in a zone and timed in `src/machine.ts`. `src/orchard-scene.ts` draws it, with the press and sail in `src/orchard-press.ts` and the planting in `src/orchard-trees.ts`. The concept is in `docs/orchard-arc`.

## Riding the trains

Walk north from either bank toward Cedar Rise and press T at the lift beneath Aster Junction. Alternatively press J and select any station. The four-stop Ring circles the hull. The five-stop Express runs lengthwise on a suspended guideway about 100 m below the surface of the luminous spine. The station list in `src/timetable.ts` feeds the jump menu and the departure displays.

- **T** boards the next train, advancing the shared timetable to its arrival if needed. Look around from the observation seat with the mouse or arrow keys.
- **T** during travel requests or cancels an exit at the next stop. While stopped, T steps straight onto the platform.
- **E** rides the glass elevator between Aster Junction and Aster Central. At other Express stations it connects the platform to an observation terrace near the hull. The long ride takes 19 seconds. Look down through the glass floor or press E again to finish the current ride.
- **G** takes the elevator back to the quay trail from either Aster platform, changing at the Ring if necessary. The short ride takes five seconds. Press F to leave a cabin or platform in free flight.
- **J** pauses movement and the timetable while the menu is open.

## Prototype scope

The 12 km by 3 km cylinder is modeled in the rotating reference frame, with a design capacity of 300,000. Aster Quay, the Meridian valley, the capital courts, the service decks beneath them, Hearth Fields, North Basin, Aft Works, Zenith Gardens, Orchard Arc and station platforms have walkable surfaces. Other districts, woodlands, reservoirs and farms are simplified scenery for flight. Light and reflections are approximations. Buildings have no interiors yet. Characters and interactions are deferred.

## Drawing cost

`src/detail.ts` leaves out anything too small to make out at its distance, and drops small things from reflections sooner. It needs no setup for ordinary meshes. A batch of many small things over a wide area should be passed to `scatter` with the radius of one of them. The canal and lake reflection draws the scene a second time, so beyond 500 metres it is refreshed only every thirtieth frame. Materials are compiled while loading, so a new one does not stall the first frame it appears in.

## Environment assets

The quay uses locally stored 1K diffuse, OpenGL normal and roughness maps from Poly Haven. [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) by Charlotte Baglioni and [Concrete](https://polyhaven.com/a/concrete) by Rob Tuytel are CC0. The valley blends CC0 [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock) and [Gravel](https://polyhaven.com/a/gravel) maps from the same library. Terrain, tree branches, architectural details and lighting are generated in the browser. The canal and Meridian Lake share a planar reflection. The reflecting pool in the capital has its own reflection pass, drawn only within 800 metres. Window reflections use a simplified skyline to avoid rendering the scene again for every facade. The service decks are lit analytically in one shader from their lamp grid, so failed fittings cost nothing.

## Original design brief

A first-person game about living aboard a generation ship. The player is a resident with a home, neighbors and time to explore. Piloting is outside the scope.

The ship should feel like several distinct places sharing one infrastructure. Garden districts, busy residential neighborhoods, industrial workplaces and forgotten decks all connect. The bridge and command center are places the player can visit in person.

## Cylindrical habitat

[Explore four example cross sections](habitat.html). The layouts are illustrative. Districts can overlap and change shape along the ship.

- **Forward to aft** gives each stretch of the ship a recognizable character. An axial rail line connects the districts.
- **Around the circumference** uses independently sized sectors. A farm can share a cross section with processing halls, homes and a market. A tram follows the curve between them.
- **Toward the core** is up. Floors form terraces and partial decks. A lift can take a worker from a packing hall to a home above it. In a rotating habitat, apparent gravity decreases toward the axis.
- **Daylight** comes from a proposed luminous spine along the axis. Open fields face the spine directly. Gaps between decks admit light to lower streets. Covered rooms need local lighting. Reserve a transit passage inside the spine and put the light on its exterior.

Prototype the transition from sunlit fields to a shaded processing hall, then ride up to a balcony and locate the same fields across the cylinder. Check that upper decks cast believable shadows and the route to the bridge stays clear.

## Proposed Mac setup

Target the M3 Max MacBook Pro with 48 GB unified memory. Inventory existing apps and free space before installing anything.

- Use Three.js and TypeScript with Vite for a game that players can open from a shared link. Check Node.js and npm on the Mac first.
- Prototype first-person movement with gravity directed away from the cylinder axis. Evaluate Rapier for collisions, Web Workers for resident schedules and IndexedDB for local saves.
- Use [Blender for Apple Silicon](https://www.blender.org/download/) for modular architecture, props and collision geometry. Export a test module as GLB.
- Check Git and add Git LFS before committing large binary art or audio sources.
- Check the [ArtCraft suite](https://www.getartcraft.com/) before adding other creative tools. Test available apps on one elevator. Try MaterialCraft for wall panels, TextureCraft for wear, VectorCraft for floor signs, FigCraft for controls and SoundCraft for the arrival chime. Verify scale, color, readability, audio looping and reimport in the engine. Keep editable originals.

## Playable milestones

1. Build the route in simple geometry. Walk from the apartment through a plaza, take a lift to the spine, enter the bridge and command center, then return home. Check scale, sightlines, travel time and navigation without quest markers.
2. Finish one morning. Open the blinds to see the habitat curving overhead, follow a neighbor to breakfast and see the same commuter train from the apartment and platform. Test lighting, materials and spatial audio here.
3. Connect the simulation. Give residents homes, jobs and schedules. Have the command center show actual train status and power demand. Save and reload mid-commute, then verify that people and displays agree.
4. Expand district by district. Stream detailed spaces near the player, simplify distant views and advance offscreen residents by schedule. Keep a map of landmarks and routes to their entrances.
5. Test each browser build in Safari and Chrome on the Mac on the same walk. Start with a provisional 60 fps target at 1920 by 1080. Record frame times, memory, loading pauses and save integrity, especially at the busiest plaza and widest bridge view. Adjust density before replicating a district.
