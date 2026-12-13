# Shelf Life

A satisfying supermarket sorting puzzle for the browser. The belt keeps moving, the shelves keep filling, and the shop has to stay open.

**Play:** https://akash991833.github.io/shelf-life/

## What you do

Groceries ride a conveyor toward the shop floor. Each shelf wants one kind of item, and every shelf shows ghosted outlines of exactly what it is waiting for. Drag an item onto its shelf, or tap the item and tap the shelf. Fill a shelf and it pops with a combo, coins and a chime.

- **Wrong shelf** costs your combo, not your run.
- **Anything that rolls off the belt** costs a heart. Three hearts and the shop closes.
- **Items with no shelf on the floor** go in the bin. Leaving them to fall is what ends runs.
- **Frozen items** need a tap to crack the ice before they can be shelved.
- **Combos** build a multiplier up to x5 while you keep shelving without a mistake.

## Content

- 40 hand-tuned levels across five shop themes: Fresh Market, Corner Chemist, Tool Shed, Morning Bake, Paper & Pen.
- A new theme every 10 levels, with its own item set, palette and shelf colours.
- 1-3 stars per level, level unlocks, a daily coin bonus and a permanent upgrade tree (belt speed, extra hearts, extra shelves, shop hand, combo charm).
- Roughly 8-12 minutes for a full 40-level run, with natural break points between levels.

## Built for portals

- Portrait first, and the layout reflows for desktop, tablet and the small iframe sizes portals test (640x360, 836x470, 1031x580).
- Drag and drop or tap-tap: one thumb is enough on a phone.
- No external assets: every sprite is drawn with canvas vectors, every sound is synthesised with WebAudio. The whole game is ~90 KB of HTML, CSS and JS.
- Works with storage blocked (incognito, ad blockers): saves fall back to memory.
- Poki SDK wired through a thin adapter (`js/sdk.js`): `init`, `gameLoadingFinished`, `gameplayStart`/`gameplayStop` around every session, `commercialBreak` only between levels, optional `rewardedBreak`. The CrazyGames implementation sits behind the same interface.

## Run it locally

Any static server works:

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

## Structure

`index.html` is the built game: one file with the CSS and all seven JS modules inlined, so the page loads with zero extra requests. Do not edit it by hand.

```
template.html     page shell: canvas, meta tags, Poki SDK script
build.js          inlines style.css and the modules into index.html
style.css         page chrome, letterboxing
core.js           utilities, storage, synthesised sound
art.js            themes, 30 vector items, drawing helpers
levels.js         level generation and difficulty curve
sdk.js            portal adapter (Poki wired, CrazyGames stubbed)
game.js           belt, shelves, combos, upgrades, rendering
ui.js             menus, level select, shop, overlays
main.js           resize, pointer plumbing, main loop
```

## Build

Edit the source modules, then regenerate the single file:

```bash
node build.js      # writes index.html from template.html + style.css + the modules
```

No dependencies and no network: plain Node. The output is byte-for-byte deterministic, so a rebuild that changes nothing produces no diff.

## Store assets

```
thumbnail-1280x720.png     static store thumbnail
icon-512.png               square icon
thumbnail-animated.gif     3.5s looping animated thumbnail (640x360)
thumbnail-animated.mp4     the same loop as video
trailer-1280x720.mp4       19s gameplay trailer, 1280x720, captured from a real session
```

## Licence

MIT. The art and sound are original and generated in code.
