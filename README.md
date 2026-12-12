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

`index.html` is the built game: one file with the CSS and all seven JS modules inlined, so the page loads with zero extra requests. The modules are kept as separate commented sections inside it, in this order:

```
core.js    utilities, storage, synthesised sound
art.js     themes, 30 vector items, drawing helpers
levels.js  level generation and difficulty curve
sdk.js     portal adapter (Poki wired, CrazyGames stubbed)
game.js    belt, shelves, combos, upgrades, rendering
ui.js      menus, level select, shop, overlays
main.js    resize, pointer plumbing, main loop
```

The page also loads the Poki SDK from Poki's CDN, which is the only external request and is required for the portal build.

## Licence

MIT. The art and sound are original and generated in code.
