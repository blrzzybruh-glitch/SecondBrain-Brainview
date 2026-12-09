# Changelog

## 1.1.0

- **Universe view:** View → Appearance → Style switches between the brain and a universe where each folder is a glowing, twinkling cloud of notes.
- **Folder focus:** click a cloud or a sidebar folder to fly into a graph of that folder's notes, with titles and links. "← Whole universe" or Esc goes back.
- **New sidebar:** icon rows, a Pinned section, and every folder with its colour and note count.
- **Journal:** a month calendar of your daily notes. Click a day to open its note, or create it (using your Daily notes settings) if there isn't one.
- **Calendar:** a month grid of the notes you wrote each day.
- **New skeleton:** opens on the brain with every note inside it; zoom out and the notes flow into a glowing body with a spine, ribs and nerves.
- **Trackpad:** two fingers pan, pinch zooms towards the cursor, drag rotates. Double-click or Esc resets.
- **Neural look:** a new default Neural palette (burnt orange, amber, gold, red, coral, pink, with rare green and white sparks). Dots vary in size and brightness, with ambient activity: hotspots, a pulse down a nerve, travelling sparks and gentle breathing. After 15 seconds idle the body drifts apart into a floating cloud and reforms when you move; the Disperse / Reform button does it by hand. Reduced-motion settings turn all of this off.
- **Palette:** existing installs keep their palette; pick Neural in View → Appearance → Data colours.
- **Sidebar art:** View → Appearance → Sidebar art switches the animated network (default) and the hands picture. The sidebar is narrower and darker, and a small readout in the corner shows nodes, connections, activity and state.
- **Collapsible sidebar.**
- **Record:** the ● Record button saves a video of the view.
- **Ask Claude:** ask questions about your notes. Needs your own Anthropic API key (View → Claude). When you send a question, it and excerpts of up to 8 matching notes go to Anthropic; each answer lists them.
- **Fixed:** Table builder Show/hide tick boxes now work.

## 1.0.3

- **Switches fixed:** on/off switches are now real switch buttons, so Obsidian's own checkbox styling no longer interferes. Click the switch, its label or anywhere on its row.
- **Accent colour:** switches, slider knobs, the selected menu item, legend row and palette, active buttons, focus outlines and the Claude mark in the sidebar now take the lead colour of your Data colours palette (Lava is orange, Ocean blue, and so on).

## 1.0.2

- **New name:** the plugin is now called **SecondBrain/Brainview** (commands show as "SecondBrain/Brainview: …"). Its ID is still `brain-view`, so settings and hotkeys carry over.

## 1.0.1

- **Colour by:** a new View setting colours notes by any field (status, timeframe, court, year, or any property used by 5 or more notes) while they stay in their folder's part of the brain. Dates and numbers get a low-to-high gradient, shown as one bar in the legend. Hovering a note shows its value.
- **Sliders fixed:** dragging Anatomy ↔ Layout no longer stops after one step, and the two Anatomy ↔ Layout sliders (View and Table builder) stay in sync.
- **Slider values:** every slider now shows its value, and the Speed label updates as you drag.

## 1.0.0

First public release.

- **Brain view:** every note is a particle in a rotating 3D brain. Each top-level folder owns a hemisphere or region, and as a folder grows its notes spill down its own stretch of the spinal cord and nerves.
- **Brain map:** a small 3D copy of the body, coloured by folder. Hover lights the region in the main view, and clicking flies there.
- **Fly to a folder:** double-click any part of the body to fly to that folder and open it in the Navigator. Esc flies back.
- **Navigator:** a folder tree and searchable note cards.
- **Timeline:** monthly activity, labels over time, activity by area and days written. Drag across a chart to light those notes in the brain.
- **Table builder:** 7 layouts (Grid, Ribbon, Wheel, Spheres, Shells, Clusters, Folders) and 9 charts (Stream, Flow, Chord, Clock, Calendar, Returns, Lifelines, Balance, Waves). Also merge and fold, saved tables, and CSV and PNG export.
- **Looks:** 6 colour themes and 7 data palettes, with a frosted-glass interface.
- **Commands:** Open brain, Search the brain and Toggle brain map, each ready for your own hotkey.
- **Speed:** stays fast with 10,000+ notes, and the view stops redrawing when nothing is moving.
