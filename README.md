<p align="center">
  <img src="assets/banner.png" alt="SecondBrain/Brainview: your Obsidian vault as a living brain and nervous system" width="100%">
</p>

<p align="center">
  <a href="https://github.com/blrzzybruh-glitch/SecondBrain-Brainview/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/blrzzybruh-glitch/SecondBrain-Brainview?style=flat-square&color=7bdff2&label=release"></a>
  <a href="https://github.com/blrzzybruh-glitch/SecondBrain-Brainview/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/blrzzybruh-glitch/SecondBrain-Brainview/total?style=flat-square&color=c77dff"></a>
  <img alt="Obsidian 1.0+" src="https://img.shields.io/badge/Obsidian-1.0%2B-8b6cef?style=flat-square">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-f7aef8?style=flat-square"></a>
</p>

# SecondBrain/Brainview

**See your vault as a living brain.** Every note becomes a glowing particle in a 3D brain and nervous system. Each folder gets its own region, and as a folder grows its notes flow down its own stretch of the spine and out along its nerves. Spin it, zoom into it, double-click a region to fly into that folder, or switch to graphs, layouts and charts of everything you've written.

It runs inside Obsidian with no account or server. Your notes stay on your computer unless you use the optional **Ask Claude** (see [Privacy](#privacy)).

---

## Contents

- [Features](#features)
- [Installation](#installation)
- [Getting started](#getting-started)
- [Mouse and trackpad controls](#mouse-and-trackpad-controls)
- [Keyboard shortcuts in the view](#keyboard-shortcuts-in-the-view)
- [Commands and hotkeys](#commands-and-hotkeys)
- [Settings](#settings)
- [How your notes are placed](#how-your-notes-are-placed)
- [Privacy](#privacy)
- [Troubleshooting](#troubleshooting)
- [Development](#development)
- [Credits](#credits)

---

## Features

| | |
|---|---|
| 🧠 **Brain and nervous system** | Notes are particles in a rotating 3D brain, spinal cord and nerves. Each top-level folder owns a region; two folders get a hemisphere each. The most-linked notes stay in the brain, and the rest spill down that folder's own stretch of the nervous system. |
| 🗺️ **Brain map** | A small 3D copy of the body, coloured by folder. Hover a folder to light it up in the main view, and click it to fly there. You can open it with a hotkey from anywhere in Obsidian. |
| ✈️ **Fly to a folder** | Double-click any part of the body to fly to that folder. Its notes light up and the folder opens in the Navigator. Esc flies you back. |
| 🔍 **Zoom and pan like a map** | Pinch or the mouse wheel zooms toward the pointer, and two-finger trackpad scrolling or Shift-drag pans. Zoomed in, every note sits inside the brain; zoom out and they flow into the body. |
| 🗂️ **Navigator** | A folder tree with counts, recent notes, and searchable, sortable note cards with previews. |
| 📈 **Timeline** | Activity by month, labels over time, activity by area, and days you wrote. Drag across any chart to light those notes in the brain. |
| 🧮 **Table builder** | Arrange notes by any two fields in 7 layouts (Grid, Ribbon, Wheel, Spheres, Shells, Clusters, Folders), or answer questions with 9 charts (Stream, Flow, Chord, Clock, Calendar, Returns, Lifelines, Balance, Waves). You can also merge and fold values, save tables, and export CSV or PNG. |
| 🎨 **Themes** | 6 interface themes (Original, Midnight, Graphite, Pine, Plum, Ember) and 7 data palettes, with a frosted-glass interface. |
| 🌌 **Universe style** | View → Appearance → **Style** swaps the body for a 3D universe where each folder is a glowing cloud of notes. Click a cloud, or a sidebar folder, to fly into a graph of its notes with their titles. |
| 📓 **Journal** | A month calendar of your daily notes. Click a day to open its note, or create it from your Daily notes folder, format and template. |
| 📅 **Calendar** | A month grid showing how many notes you wrote each day. Click a day to list them. |
| 💬 **Ask Claude** | Ask questions about your notes with your own Anthropic API key. Each answer lists the notes it used. |
| ⏺️ **Record** | Saves a video of the view. |
| 📌 **Sidebar** | Pinned notes, every folder with its colour and count, and a button to collapse it to icons. |
| ⚡ **Light on resources** | Drawing is batched and precomputed. The brain's ambient motion is capped at about 30 frames a second, and it stops when the view is hidden or when your system asks for reduced motion. |
| ♿ **Accessible** | Everything works from the keyboard, regions are announced to screen readers, and reduced-motion settings are respected. |

---

## Installation

> SecondBrain/Brainview works on **desktop** Obsidian 1.0 or newer (macOS, Windows, Linux).

### Option 1: Community plugins (once it's listed)

1. Open **Settings → Community plugins** and turn off **Restricted mode** if it's on.
2. Click **Browse** and search for **SecondBrain/Brainview**.
3. Click **Install**, then **Enable**.

### Option 2: BRAT (beta installs and automatic updates)

1. Install and enable **BRAT** (Obsidian42 - BRAT) from Community plugins.
2. Run the command **BRAT: Add a beta plugin for testing**.
3. Paste `blrzzybruh-glitch/SecondBrain-Brainview` and confirm.
4. Enable **SecondBrain/Brainview** under **Settings → Community plugins**.

### Option 3: Manual

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/blrzzybruh-glitch/SecondBrain-Brainview/releases/latest).
2. In your vault, create the folder `.obsidian/plugins/brain-view/`. The `.obsidian` folder is hidden: on macOS press `Cmd+Shift+.` in Finder to show it, and on Windows turn on **View → Hidden items**.
3. Put the three files in that folder.
4. In Obsidian, open **Settings → Community plugins**, click the refresh icon, and turn on **SecondBrain/Brainview**.

---

## Getting started

1. Click the **brain icon** in the left ribbon, or run **SecondBrain/Brainview: Open brain** from the command palette (`Cmd/Ctrl+P`).
2. The view opens in a new tab with your vault as a brain and nervous system, slowly turning.
3. Hover a dot to see the note, and click it for details. Double-click any part of the body to fly into that folder.
4. Open **View settings** (the sliders button, top right) to change colours, grouping, motion and more.
5. Optional: set a hotkey for the brain map (see [Commands and hotkeys](#commands-and-hotkeys)).

The sidebar's **Brain, Navigator, Calendar, Journal, Timeline, Table builder** and **Ask Claude** buttons switch between the main tools. The button at its top collapses it to icons.

---

## Mouse and trackpad controls

| Action | What it does |
|---|---|
| **Drag** | Turns the brain |
| **Shift + drag**, **right-drag** or **middle-drag** | Pans the view |
| **Pinch** or **mouse wheel** | Zooms toward the pointer (0.5× to 25×) |
| **Two-finger scroll** (trackpad) | Pans the view |
| **Hover a dot** | Shows the note's name, type, date and folder |
| **Hover the body** | Highlights that folder's region and shows its note count |
| **Click a dot** | Opens the note's detail panel, lights the links three hops out, and offers **Focus in the brain** |
| **⌘ + click** (Mac) or **Ctrl + click** (Windows/Linux) a dot | Opens the note in Obsidian |
| **Double-click the body** | Flies to that folder, lights its notes and opens it in the Navigator |
| **Double-click empty space** | Flies back out of a folder, or resets the view |
| **Click a Universe cloud** | Flies into that folder's note graph |
| **Click a legend row** | Lights that group and shows a summary of it |
| **Drag across a Timeline chart** | Lights the notes from that period |

**Brain map:** drag to turn it, hover a folder to light it in the main view, and click a folder to fly there.

---

## Keyboard shortcuts in the view

These work while the SecondBrain/Brainview tab has focus. Click anywhere in the view first.

| Key | What it does |
|---|---|
| `⌘K` / `Ctrl+K` | Jump to search |
| `Enter` in search | Open the first match's detail panel |
| `Enter` with a note's detail panel open | Open that note in Obsidian |
| `0` | Reset the view (angle, zoom and pan) |
| `Esc` | Close the top-most thing, in this order: brain map → walkthrough → search results → Universe folder → flown-in folder → detail panel → side panel → view settings → selection |
| `Enter` on a legend row | Fly to that folder |
| `←` `→` `↑` `↓` in the brain map | Step between folders; the map turns to face each one |
| `Enter` in the brain map | Fly to the highlighted folder |
| `Tab` | Moves through every control, as everywhere in Obsidian |

---

## Commands and hotkeys

SecondBrain/Brainview adds three commands. **None has a hotkey by default**, so it never clashes with your setup, and you can give each one any key you like.

| Command | What it does |
|---|---|
| **SecondBrain/Brainview: Open brain** | Opens the SecondBrain/Brainview tab, or switches to it |
| **SecondBrain/Brainview: Search the brain** | Opens the view and puts the cursor in its search box |
| **SecondBrain/Brainview: Toggle brain map** | Opens or closes the brain map, from anywhere in Obsidian |

### Setting your own hotkeys

1. Open **Settings → Hotkeys**.
2. Type **SecondBrain/Brainview** in the search box to filter the list to these three commands.
3. Click the **⊕** (plus) next to a command.
4. Press the key combination you want, e.g. `Cmd+Shift+B` for the brain map.
5. Done. It saves straight away. If Obsidian shows a red conflict warning, the keys are already used by another command: pick another combination, or remove the other one.

**Shortcut:** in SecondBrain/Brainview, open **View settings → Controls → Set in Hotkeys**. It opens the Hotkeys page already filtered to SecondBrain/Brainview.

**Suggested hotkeys.** Obsidian warns you if one is already taken in your setup:

| Command | macOS | Windows / Linux |
|---|---|---|
| Open brain | `Cmd+Shift+B` | `Ctrl+Shift+B` |
| Toggle brain map | `Cmd+Shift+M` | `Ctrl+Shift+M` |
| Search the brain | `Cmd+Shift+K` | `Ctrl+Shift+K` |

To remove a hotkey, click the **×** next to it in the same place.

---

## Settings

Open **View settings** with the sliders button in the top right of the view. Your choices are saved automatically.

| Section | Setting | What it does |
|---|---|---|
| **Appearance** | Colour theme | Original, Midnight, Graphite, Pine, Plum or Ember |
| | Data colours | Neural (the default), Default, Lava, Ocean, Forest, Aurora, Mono or Sunset |
| | Style | **Brain** (the body) or **Universe** (folder clouds) |
| | Sidebar art | **Network** (a small animated node network, the default) or **Hands** |
| **Form** | Anatomy ↔ Layout | Slides the notes smoothly from the brain into the chosen layout |
| | Table builder | Opens the Table builder |
| | Notes | Shows or hides the note particles |
| **Groups** | Group by | **Folder** (top-level folder, the default), **Subfolder**, any date, type, status, tag, or any frontmatter field used by 5 or more notes |
| | Colour by | **Same as group** (the default) or any field. Notes keep their place but take that field's colour. Dates and numbers fade low to high, so try the Lava or Ocean palette. |
| | ↳ Layout | Graph, Spheres or Clusters |
| | Split | Pushes groups further apart |
| | Labels | What is lit, All or None |
| | Hide unsorted | Hides notes that have no value for the grouping |
| | Legend | Shows or collapses the legend (you can also click its title) |
| **Motion** | Turning, Speed | Auto-rotation and how fast it turns |
| | Disperse / Reform | The button at the bottom right lets the dots drift apart into a cloud or pulls them back. This also happens by itself after 15 seconds with no input (never while a panel such as the Journal, Calendar or Navigator is open, or while you are flying to a folder, recording or dragging), and any input reforms the body. Reduced-motion settings turn it off, along with the ambient hotspots, sparks, wobble and breathing. |
| **Claude** | API key | Your Anthropic key for Ask Claude, stored in `data.json`. **Clear key** removes it. |
| | Model | Sonnet (default), Haiku (cheapest) or Opus |
| **Controls** | Brain map hotkey | Opens Obsidian's Hotkeys page filtered to SecondBrain/Brainview |
| **Drawn** | Links, Brain outline, Point size | What's drawn and how big |
| **Footer** | Fewer / More options, Walkthrough, Show a demo brain, Reset | A guided tour, a 3,000-note sample vault, and back to defaults |

---

## How your notes are placed

- **Folders become regions.** Each top-level folder owns a patch of the brain, a band of the spinal cord and the nerves that leave it. With two folders, each gets a hemisphere.
- **The brain fills first.** The brain holds about 400 notes (more in big vaults). Each folder's most-linked notes stay in its brain region, and the rest flow down its spine band and out along its nerves.
- **Frontmatter is used if present.** None of it is required:

| Field | Used for |
|---|---|
| `type` or `kind` | "What it is" (idea, decision, question, concept…) |
| `status` | Project status |
| `date` or `created` | When the note was written (otherwise the file's creation date) |
| `speaker`, `source`, `project`, `area`, `hub`, `mode` | Extra grouping options |
| `tags` and inline `#tags` | The Tag grouping |
| any other field used by 5+ notes | Appears automatically as a grouping option |

---

## Privacy

- SecondBrain/Brainview **makes no network requests** (no analytics, no telemetry) **except Ask Claude**. Only when you send a question, it sends that question and excerpts of up to 8 matching notes to Anthropic's API using your own key. Each answer lists the notes that were sent.
- It **reads** your notes through Obsidian's own API to draw them, and never changes or deletes them. The one exception: clicking an empty day in the Journal creates that day's journal note (using your Daily notes folder, format and template).
- It writes its own settings file, `.obsidian/plugins/brain-view/data.json`, any video you save with Record, and journal notes you create by clicking an empty day in the Journal (plus their folder if it is missing).
- `data.json` holds your Claude key in plain text, and Obsidian Sync or any other vault sync copies it to your other devices. Don't share or sync it if that matters to you.

---

## Troubleshooting

**I see a flat graph, not a brain.**
Open **View settings** and drag **Anatomy ↔ Layout** all the way left.

**My hotkey doesn't do anything.**
Check **Settings → Hotkeys** for a red conflict warning on that key, and pick a different combination if there is one.

**The Timeline is one big spike.**
Notes without a `date:` field use their file's creation date. If you imported many notes at once, they share a date. Add `date: 2025-03-14` to a note's frontmatter to place it correctly.

**It's slow on a huge vault.**
Turn off **Links** or **Turning** in View settings. Above 5,000 notes SecondBrain/Brainview already draws a lighter body, and above 20,000 links it draws a fixed sample.

**Something else?**
[Open an issue](https://github.com/blrzzybruh-glitch/SecondBrain-Brainview/issues) with your Obsidian version and what you saw.

---

## Development

There's no build step: `main.js` is the plugin.

1. Clone this repository into a test vault's `.obsidian/plugins/brain-view/`.
2. Edit `main.js` or `styles.css`, then in Obsidian run **Reload app without saving**.
3. Run the self-test: start a local web server in the repository folder, e.g. `python3 -m http.server`, and open `http://localhost:8000/tests/selftest.html`. It should say **ALL PASS**.

**Releasing:** set the new version in `manifest.json` and `versions.json`, commit and push. Then, with the [GitHub CLI](https://cli.github.com), create a release named after that exact version number, with the three install files attached: `gh release create 1.1.0 main.js manifest.json styles.css --title 1.1.0 --notes "What changed"`.

---

## Credits

- The sidebar art traces the hands from Michelangelo's *The Creation of Adam* (Sistine Chapel, c. 1512), which is in the public domain, drawn in text characters.
- The starburst between the fingertips is a tribute to Claude. **SecondBrain/Brainview is an independent project and is not affiliated with or endorsed by Anthropic or Obsidian.**

## Licence

[MIT](LICENSE). Free to use, change and share.
