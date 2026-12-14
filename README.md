# Generation ship life simulator

A first-person game about living aboard a generation ship. The player is a resident with a home, neighbors and time to explore. Piloting is outside the scope.

The ship should feel like several distinct places sharing one infrastructure. Garden districts, busy residential neighborhoods, industrial workplaces and forgotten decks all connect. The bridge and command center are places the player can visit in person.

## Proposed Mac setup

Target the M3 Max MacBook Pro with 48 GB unified memory. Inventory existing apps and free space before installing anything.

- Start with [Godot 4.8 standard for Apple Silicon](https://godotengine.org/download/macos/) and GDScript for rapid iteration. Add matching export templates for standalone builds.
- Use [Blender for Apple Silicon](https://www.blender.org/download/) for modular architecture, props and collision geometry. Export a test module as GLB.
- Check Git and add Git LFS before committing large binary art or audio sources.
- Check the [ArtCraft suite](https://www.getartcraft.com/) before adding other creative tools. Test available apps on one elevator. Try MaterialCraft for wall panels, TextureCraft for wear, VectorCraft for floor signs, FigCraft for controls and SoundCraft for the arrival chime. Verify scale, color, readability, audio looping and reimport in the engine. Keep editable originals.

## Playable milestones

1. Build the route in simple geometry. Walk from the apartment through a plaza, take a lift to the spine, enter the bridge and command center, then return home. Check scale, sightlines, travel time and navigation without quest markers.
2. Finish one morning. Open the blinds to see the habitat curving overhead, follow a neighbor to breakfast and see the same commuter train from the apartment and platform. Test lighting, materials and spatial audio here.
3. Connect the simulation. Give residents homes, jobs and schedules. Have the command center show actual train status and power demand. Save and reload mid-commute, then verify that people and displays agree.
4. Expand district by district. Stream detailed spaces near the player, simplify distant views and advance offscreen residents by schedule. Keep a map of landmarks and routes to their entrances.
5. Test each standalone Mac build on the same walk. Start with a provisional 60 fps target at 1920 by 1080. Record frame times, memory, loading pauses and save integrity, especially at the busiest plaza and widest bridge view. Adjust density before replicating a district.
