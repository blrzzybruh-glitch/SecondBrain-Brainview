# Publishing checklist

This file is for you, the author. You can delete it; nothing depends on it.

## Done

- ✅ **Username:** `blrzzybruh-glitch` is filled in to `README.md`, `manifest.json` and `LICENSE`.
- ✅ **Repository:** **https://github.com/blrzzybruh-glitch/SecondBrain-Brainview** has been created as public, and the code is pushed.
- ✅ **Release:** `1.0.0` is published, with `main.js`, `manifest.json` and `styles.css` attached, so BRAT and manual installs work.

## Releasing an update

1. Make your changes, and set the new version (e.g. `1.1.0`) in `manifest.json` and add it to `versions.json`.
2. Add a line to `CHANGELOG.md`.
   Never commit `data.json` or attach it to a release.
3. Commit and push, then create the release. Run these one at a time:

```bash
cd ~/Documents/obsidian-brain-view && git add -A && git commit -m "SecondBrain/Brainview 1.1.0" && git push
```

```bash
~/.local/bin/gh release create 1.1.0 main.js manifest.json styles.css --title 1.1.0 --notes "What changed"
```

The release name must match the version in `manifest.json` exactly. Obsidian and BRAT use it to find updates.

## Social preview (optional, one click)

On GitHub, open the repository's **Settings → General → Social preview → Edit → Upload an image** and choose `assets/banner.png`. Links to the repository will then show the banner.

## List it in Obsidian's Community plugins (optional)

1. Read Obsidian's plugin guidelines and submission requirements in their developer docs.
2. Fork **obsidianmd/obsidian-releases**, add this entry to the end of `community-plugins.json`, and open a pull request:

```json
{
  "id": "brain-view",
  "name": "SecondBrain/Brainview",
  "author": "blrzzybruh-glitch",
  "description": "Explore your vault as a 3D brain and nervous system. Every note is a glowing particle and every folder a region you can fly to.",
  "repo": "blrzzybruh-glitch/SecondBrain-Brainview"
}
```

3. A bot checks the release, then the Obsidian team reviews the code. Expect questions, especially about these two:
   - **Settings shortcut:** the **Set in Hotkeys** button uses Obsidian's internal `app.setting` (it falls back to a notice if that's ever missing).
   - **Inline styles:** a few elements set styles inline.

## What's in the repository (and what isn't)

| Included | Why |
|---|---|
| `main.js`, `styles.css`, `manifest.json` | The plugin itself |
| `versions.json` | Tells Obsidian which app version each release needs |
| `README.md`, `CHANGELOG.md`, `LICENSE` | The GitHub page, release notes and licence |
| `assets/banner.png`, `assets/banner.svg` | The banner graphic, drawn from generated sample data |
| `tests/selftest.html` | Checks the layout engine; uses generated sample data only |

**Not included:** your notes, your vault, your plugin settings (`data.json`, also blocked by `.gitignore`) and the test export of your vault made while building this.
