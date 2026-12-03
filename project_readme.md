# Warhammer 40k – 11th Edition 2D Simulator

A lightweight, browser-based tabletop simulator built with React 18, `htm`, vanilla CSS, and modular ES5/IIFE JavaScript. It runs completely offline with zero build steps, featuring a 3-column tactical cockpit, a zoomable/pannable SVG battlefield, an 18-card Chapter Approved 2026–27 Secondary Mission engine, a multi-archetype AI opponent, and a scalable top-down miniature token pipeline.

---

## 1. How to Run the Game

Because all dependencies are loaded via CDN or relative local scripts, **no Node.js, npm, or local web server is required**.

1. **Open the Simulator:**
   * Double-click `index.html` in your file manager, or open it directly in any modern browser (Chrome, Firefox, Edge, Safari) via `file://`.
2. **Match Flow:**
   * **1. Setup:** Choose points tier (`500`, `1000`, or `2000` pts—automatically scaling the board to `44"×30"` or `44"×60"`), Detachment Point (DP) limit, deployment map, and build Player A and Player B rosters (or click **Auto-Build Starter / AI Army**).
   * **2. Roll-off:** Roll 1D6 each to determine who deploys first and takes Turn 1 or Turn 2.
   * **3. Map Builder:** Place or drag Objectives, Ruins, Crumbled Cover Walls, Solid LoS Walls, and Craters (or click **Load default layout**).
   * **4. Load Transports:** Assign Infantry units to start embarked inside eligible Transports.
   * **5. Deployment & Battle:** Place units inside deployment zones, then play through the 6 phases (`Command` → `Movement` → `Shooting` → `Charge` → `Fight` → `End of Turn`) over 5 Battle Rounds.
3. **Controls & Shortcuts:**
   * **Map Zoom & Pan:** Scroll the mouse wheel over the battlefield to zoom (`100%`–`400%`) toward the cursor; middle-click and drag to pan.
   * **Model Selection & Movement:** Click a model to select it, `Shift`-click to toggle individual models, or drag a selection box on empty ground. Drag selected models to move within dashed range rings.
   * **Ruler:** Toggle **Ruler: ON** beneath the map and drag between any two points to measure exact inch distances.
   * **Options ▾ (Top-Right):** Toggle **Unit hover info**, open the **Help / Glossary**, or run the built-in **Self-Test** suite.

---

## 2. Project Directory Map (For Contributors & AI Assistants)

All JavaScript modules attach to the global `window.WH` namespace in deterministic script order inside `index.html`.

```text
WH-2d-main_reducing/
├── index.html                  # Entry point; loads React/htm and all JS modules in dependency order
├── styles.css                  # Light/dark theme tokens, 5-zone Top HUD, 3-column cockpit & board CSS
├── README.md                   # Project documentation (this file)
│
├── js/
│   ├── registry.js             # Initializes window.WH, shared terrain normalizers & faction hooks
│   ├── geometry.js             # 2D math: distances, base shapes, coherency, Line of Sight, pathfinding
│   ├── maps.js                 # Board tiers, deployment zones, objective control & default terrain layouts
│   ├── rules-extensions.js     # 11e core modifiers, Stratagems, Deep Strike, Reserves, 3-stage Charge math
│   ├── combat-rules.js         # Shooting & Melee attack math, weapon keywords, saves & damage sequencing
│   ├── secondaries.js          # All 18 Chapter Approved 2026–27 Secondary Missions, deck draw & VP caps
│   ├── tests.js                # Automated in-browser rule & geometry self-test runner
│   │
│   ├── factions/               # Per-faction datasheets, weapons, detachments, enhancements & rules hooks
│   │   ├── orcs.js             # Orks
│   │   ├── ig.js               # Astra Militarum (Imperial Guard)
│   │   ├── custodes.js         # Adeptus Custodes
│   │   ├── tau.js              # T'au Empire
│   │   ├── deathguard.js       # Death Guard
│   │   ├── drukhari.js         # Drukhari
│   │   ├── greyknights.js      # Grey Knights
│   │   └── tyranids.js         # Tyranids
│   │
│   ├── ai/                     # AI decision engine & faction-specific tactical doctrines
│   │   ├── general.js          # Core AI phase drivers, target scoring, cover staging & pile-in logic
│   │   └── <faction>.js        # Faction AI profiles & hooks (orcs, ig, custodes, tau, etc.)
│   │
│   ├── roster/                 # Army list generation & validation
│   │   ├── auto-builder.js     # Procedural points-capped army builder & squad option clamper
│   │   └── presets.js          # Curated tournament army presets per faction & AI playstyle
│   │
│   └── ui/                     # React / htm view layer
│       ├── modals.js           # Shared UI primitives, Options ▾ menu, hover datasheets & combat/charge modals
│       ├── sprites.js          # Top-down token resolver (large/small/SVG), smart unit badges & terrain art
│       ├── prebattle.js        # Setup, datasheet catalog, Roll-off & Load Transports screens
│       ├── map-builder.js      # Interactive terrain & objective placement editor
│       ├── board.js            # Memoized SVG battlefield, zoom/pan viewport, ruler & tactical overlays
│       ├── battle-panels.js    # 5-zone Top HUD, left Units/CP panels & right "Things You Can Do" workbench
│       └── app.js              # Root React state, phase machine, combat chain & pointer event controller
│
└── assets/
    └── tokens/                 # Tabletop miniature artwork pipeline
        ├── manifest.js         # Auto-generated index mapping faction keys to image file paths
        ├── build_manifest.py   # Cleans white backgrounds in large/, makes small/ thumbnails & updates manifest.js
        ├── slice_sheets.py     # Slices 3×3 faction sprite sheets in sheets/ into transparent small/ WebPs
        ├── sheets/             # Raw 3×3 faction archetype sheets (e.g. deathguard.jpg)
        ├── large/              # Optional HD unique unit tokens (256×256 transparent .webp / .png)
        └── small/              # Lightweight tokens & shared faction archetypes (64×64–128×128 .webp / .png)
```

---

## 3. Creating & Adding Custom Army Sprites

The simulator uses a **4-step fallback pipeline** (`js/ui/sprites.js`) so you can build out unique unit art gradually without broken images or console 404 errors:

1. **`assets/tokens/large/<faction>/<unit-slug>.webp`** — Unique HD token (rendered on the battlefield so models stay crisp at 400% zoom).
2. **`assets/tokens/small/<faction>/<unit-slug>.webp`** — Lightweight unique token (used on the board if `large/` is omitted, and always preferred for the `24×24` thumbnails in the left **Units** roster).
3. **`assets/tokens/small/<faction>/_<archetype>.webp`** — Shared faction role placeholder (used by any unit in that faction without its own unique file).
4. **Built-in Vector Miniatures** — Top-down SVG silhouettes baked into `js/ui/sprites.js` when no image files exist.

### Smart Token Badges
* If **only 1 unit** uses a sprite/archetype, **no text tag** is drawn over the artwork.
* If **2+ units** share a generic archetype with different initials (e.g., `Boyz Mob` and `Gretchin`), a compact 2-letter tag (`Bo`, `Gr`) appears on the bottom rim.
* If **2+ units** share the same 2-letter initials (e.g., two `Boyz Mob` squads), numbered badges (`Bo1`, `Bo2`) are shown on both the map and the left **Units** panel.

---

### Option A: Adding Individual Unique Unit Tokens (Recommended)

1. **Create or export a top-down miniature image:**
   * Draw or render the unit from a **straight top-down (bird's-eye) perspective** facing **upward (north)**.
   * Either export with a **transparent background** (`.png` or `.webp`) or leave it on a **solid white background** (`.jpg` or `.png`—the script will strip the white background automatically).
   * For rectangular vehicles/hulls (`Leman Russ`, `Rhino`, `Battlewagon`, etc.), orient the hull vertically (front pointing straight up) so the board's rotation angle (`0°`, `90°`, etc.) aligns with the front indicator arrow.
2. **Name the file using its lowercase slug** inside `assets/tokens/large/<faction>/`:
   * **Faction folder names:** `orcs`, `ig`, `custodes`, `tau`, `deathguard`, `drukhari`, `greyknights`, `tyranids`
   * **Slug rule:** Lowercase the exact datasheet name, remove apostrophes, and replace spaces/punctuation with `-`.
   * *Examples:*
     * `Ghazghkull Thraka` → `assets/tokens/large/orcs/ghazghkull-thraka.png`
     * `Myphitic Blight-haulers` → `assets/tokens/large/deathguard/myphitic-blight-haulers.jpg`
     * `Leman Russ Battle Tank` → `assets/tokens/large/ig/leman-russ-battle-tank.webp`
3. **Process & Register (One Command):**
   Requires Python 3 and Pillow (`pip install pillow`):
   ```bash
   python3 assets/tokens/build_manifest.py --clean-large --make-small
   ```
   * `--clean-large` strips solid white backgrounds via border flood-fill, crops/centers the miniature, and saves a transparent `256×256` `.webp` in `large/`.
   * `--make-small` generates matching `64×64` transparent `.webp` thumbnails in `small/`.
   * Updates `assets/tokens/manifest.js` so `index.html` picks up the new art immediately on reload.

---

### Option B: Adding Faction Archetype Placeholders (3×3 Sprite Sheets)

To cover an entire faction at once using shared role tokens:

1. Save a square 3×3 grid image (white background) into `assets/tokens/sheets/<faction>.jpg` (e.g., `assets/tokens/sheets/orcs.jpg`).
2. Run:
   ```bash
   python3 assets/tokens/slice_sheets.py
   ```
   This slices the 9 cells, strips the white background, saves transparent `128×128` `.webp` files into `assets/tokens/small/<faction>/`, and updates `assets/tokens/manifest.js`.
3. **Supported Archetype Filenames** (can also be dropped directly into `assets/tokens/small/<faction>/`):
   * `_infantry.webp`
   * `_elite.webp`
   * `_character.webp`
   * `_mounted.webp`
   * `_beast.webp`
   * `_spore.webp`
   * `_monster.webp`
   * `_walker.webp`
   * `_tank.webp`
   * `_transport.webp`
   * `_artillery.webp`
   * `_flyer.webp`
   * `_fortification.webp`