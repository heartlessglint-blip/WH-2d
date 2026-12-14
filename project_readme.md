# Warhammer 40,000 (11th Edition) — 2D Browser Tabletop Simulator

A zero-build, 100% client-side 2D tabletop simulator and tactical AI engine for **Warhammer 40,000 (11th Edition / Chapter Approved 2026–27)**. Designed to run directly from `file:///.../index.html` or any static web host with no bundler, Node server, or build step required.

---

## 1. Quick Start (For Humans)

1. Open `index.html` directly in any modern browser (Chrome, Vivaldi, Firefox, Edge, Safari).
2. **Step 1 — Setup:** Pick points tier (`500` / `1000` / `2000` pts), Deployment Map, Chapter Approved Terrain Layout (`A`, `B`, or `C`), and Player A / Player B factions.
   * Armies are grouped by Super-Faction (**Chaos**, **Imperium**, **Xenos**), with all 12 Adeptus Astartes armies nested inside **Imperium ▸ Space Marines**.
   * Use **Auto-Build Starter Army** / **Auto-Build AI Army** for curated tournament presets, or customize squads, wargear, detachments, and Leader attachments manually.
3. **Step 2 — Map Builder:** Inspect or customize Ruins, Craters, Walls, and Objective Markers.
4. **Step 3 — Deployment Roll-Off & Load Transports:** Roll 1D6 off for deployment order and assign Infantry to Transports.
5. **Step 4 — Alternating Deployment & Turn 1 Roll-Off:** Place units or hold Strategic Reserves (up to 50% points), then roll off for First Turn.
6. **Step 5 — 5-Round Battle:** Play through `Command ▸ Movement ▸ Shooting ▸ Charge ▸ Fight ▸ End of Turn` with full 11e rules enforcement, interactive dice modals, Primary/Secondary scoring, and an automated Player B AI opponent.

---

## 2. Core Architectural Principles (CRITICAL FOR AI & DEVELOPERS)

* **Zero-Build Global Namespace (`window.WH`):** Every JavaScript file is wrapped in an ES5/ES6 IIFE `(function (global) { 'use strict'; ... })(typeof globalThis !== 'undefined' ? globalThis : window);` and attaches its API to `window.WH`. **Do not** use ES module `import`/`export` statements because `file://` protocol blocks CORS module loading.
* **React + HTM (No JSX Compiler):** UI components use `var html = global.htm.bind(global.React.createElement);` template literals instead of JSX.
* **No Filename Version Suffixes in Production:** All files inside `js/` must use clean canonical names (e.g., `js/combat-rules.js`, `js/factions/sm/deathwatch.js` — never `-v2.js` or `-v8.js`).
* **Faction-Agnostic Core Engine:** Core rules (`js/combat-rules.js`), UI (`js/ui/*`), and general AI (`js/ai/general.js`) must remain data-driven via faction hooks (`WH.registerFaction`, `WH.registerFactionAI`, `WH.roster.registerPreset`) rather than hardcoding unit-by-unit exceptions across core files.
* **Space Marines Shared Pool Architecture (`WH.smCombined`):** All 12 Adeptus Astartes armies pull 81 shared Codex datasheets, weapons, wargear, and Combat Doctrines from `js/factions/sm/sm_core.js` + 7 shared pool files, merged with Chapter-unique units, exclusions, and detachments via `WH.smCombined.applyTo(...)`.

---

## 3. Complete Repository Directory Map

```text
WH-2d-main_reducing/
├── index.html                  # App entry point & strict <script> load sequence
├── styles.css                  # Cockpit UI layout, board HUD, modal & faction styling
├── project_readme.md           # This human + AI architectural reference
├── build_release.py            # Packaging / release helper script
├── assets/                     # Top-down unit sprites, icons, and visual assets
├── docs/                       # 11e rules notes & faction development reference docs
└── js/
    ├── registry.js             # WH namespace bootstrap, WH.P datasheet parser, WH.factionUtils, WH.registerFaction
    ├── geometry.js             # 2D base/hull math, Line of Sight, 15" Ruins Hidden, walls, pathfinding & coherency
    ├── maps.js                 # Board tiers (44x30 / 44x60), deployment zones, objective control & Terrain Layouts A/B/C
    ├── rules-extensions.js     # 11e weapon keyword engine (Blast, Melta, Rapid Fire, Heavy, Lance, Twin-Linked, etc.)
    ├── combat-rules.js         # Core 11e phase rules, attack math pipeline, Overwatch, 3-stage Charge, Transports, Stratagems
    ├── missions.js             # Primary scoring & all 18 Chapter Approved 2026-27 Tactical/Fixed Secondary cards
    ├── sprites.js              # Procedural SVG & sprite token renderer + unit badge generator
    ├── app.js                  # Root React state container, turn/phase state machine & board SVG interaction loop
    │
    ├── factions/               # Playable Faction Packs (Datasheets, Weapons, Detachments, Army Rule Hooks)
    │   ├── custodes.js         # Imperium: Adeptus Custodes
    │   ├── greyknights.js      # Imperium: Grey Knights
    │   ├── ig.js               # Imperium: Astra Militarum (Imperial Guard)
    │   ├── imperialknights.js  # Imperium: Imperial Knights
    │   ├── sororitas.js        # Imperium: Adepta Sororitas (if present / standard Imperium slot)
    │   ├── admech.js           # Imperium: Adeptus Mechanicus (if present / standard Imperium slot)
    │   ├── imperialagents.js   # Imperium: Imperial Agents (if present / standard Imperium slot)
    │   ├── chaosdaemons.js     # Chaos: Chaos Daemons
    │   ├── chaosknights.js     # Chaos: Chaos Knights
    │   ├── chaosspacemarines.js# Chaos: Chaos Space Marines
    │   ├── deathguard.js       # Chaos: Death Guard
    │   ├── emperorschildren.js # Chaos: Emperor's Children (if present)
    │   ├── thousandsons.js     # Chaos: Thousand Sons (if present)
    │   ├── worldeaters.js      # Chaos: World Eaters
    │   ├── aeldari.js          # Xenos: Aeldari (Craftworlds, Harlequins, Ynnari, Corsairs)
    │   ├── drukhari.js         # Xenos: Drukhari
    │   ├── gsc.js              # Xenos: Genestealer Cults
    │   ├── necrons.js          # Xenos: Necrons (if present)
    │   ├── orcs.js             # Xenos: Orks
    │   ├── tau.js              # Xenos: T'au Empire
    │   ├── tyranids.js         # Xenos: Tyranids
    │   ├── votann.js           # Xenos: Leagues of Votann
    │   └── sm/                 # Nested Adeptus Astartes Architecture (81 shared units + 12 playable armies)
    │       ├── sm_core.js              # Core engine: WH.smCombined, Combat Doctrines, Oath of Moment, Librarius, applyTo()
    │       ├── characters.js           # Shared Pool 1/7: Captains, Lieutenants, Librarians, Chaplains, Techmarine, etc.
    │       ├── infantry.js             # Shared Pool 2/7: Intercessors, Infiltrators, Incursors, Hellblasters, Scouts, etc.
    │       ├── elite.js                # Shared Pool 3/7: Terminators, Bladeguard, Sternguard, Aggressors, Eradicators, Centurions
    │       ├── mounted_jump.js         # Shared Pool 4/7: Outriders, Invader ATV, Jump Intercessors, Vanguard Vets, Inceptors
    │       ├── walkers.js              # Shared Pool 5/7: Redemptor, Brutalis, Ballistus, Dreadnought, Invictor Warsuit
    │       ├── tanks_transports.js     # Shared Pool 6/7: Gladiators, Repulsors, Land Raiders, Impulsor, Predators, Vindicator
    │       ├── aircraft_fortifications.js # Shared Pool 7/7: Stormraven, Stormhawk, Stormtalon, Hammerfall, Firestrike
    │       ├── spacemarines.js         # Army 1/12: Space Marines (Codex) — 81 units
    │       ├── blacktemplars.js        # Army 2/12: Black Templars — 88 units (excludes Psykers; adds Vows, Crusaders, BT tanks)
    │       ├── bloodangels.js          # Army 3/12: Blood Angels — 95 units (Sanguinary Guard, Death Company, Dante, Mephiston)
    │       ├── darkangels.js           # Army 4/12: Dark Angels — 97 units (Lion, Azrael, Deathwing Knights, Ravenwing)
    │       ├── deathwatch.js           # Army 5/12: Deathwatch — 89 units (Black Spear, SIA, 6 Kill Teams, Corvus Blackstar)
    │       ├── imperialfists.js        # Army 6/12: Imperial Fists — 84 units (Lysander, Tor Garadon, Pedro Kantor)
    │       ├── ironhands.js            # Army 7/12: Iron Hands — 83 units (Iron Father Feirros, Caanok Var)
    │       ├── ravenguard.js           # Army 8/12: Raven Guard — 83 units (Aethon Shaan, Kayvaan Shrike, Shadowmark Talon)
    │       ├── salamanders.js          # Army 9/12: Salamanders — 83 units (Vulkan He'stan, Adrax Agatone, Forgefather's Seekers)
    │       ├── spacewolves.js          # Army 10/12: Space Wolves — 95 units (Logan, Ragnar, Bjorn, Thunderwolves, Headtakers)
    │       ├── ultramarines.js         # Army 11/12: Ultramarines — 90 units (Guilliman, Calgar, Ventris, Tigurius, Victrix)
    │       └── whitescars.js           # Army 12/12: White Scars — 83 units (Suboden Khan, Kor'sarro Khan, Spearpoint)
    │
    ├── ai/                     # Tactical AI Decision Engine & Per-Faction Playstyle Profiles
    │   ├── general.js          # Core AI brain (deployment, movement, target priority, charging, stratagems, WH.registerFactionAI)
    │   ├── custodes.js         # AI profiles & hooks per faction...
    │   ├── ...                 # (1 matching AI script per non-SM faction)
    │   └── sm/
    │       ├── sm_ai_core.js   # Shared Space Marine AI brain (Doctrine scheduling, Oath target, Librarius, Techmarine, Markers)
    │       ├── spacemarines.js # 5 AI playstyles per Chapter + Chapter-specific tactical hooks...
    │       ├── ...             # (12 Chapter AI scripts matching js/factions/sm/*)
    │       └── deathwatch.js
    │
    ├── roster/                 # Procedural & Curated Army List Builder
    │   ├── auto-builder.js     # Faction-agnostic army list generator (500 / 1000 / 2000 pts, DP limits, Leaders, Transports)
    │   └── presets.js          # Declarative faction rules & curated tournament presets for every faction & SM Chapter
    │
    └── ui/                     # React + HTM User Interface Modules
        ├── shared.js           # Shared UI helpers, header bar, options menu, datasheet hover cards, transport embark check
        ├── prebattle.js        # Setup screen, nested Alliance/Space Marines FactionPicker, Map/Layout config, Roll-off, Load Transports
        ├── battle-panels.js    # Top HUD bar, Left Units & CP/Stratagem panels, Right Phase Action & Faction Army Rule trackers
        └── modals.js           # Interactive Combat Math Modal, 11e Charge Roll Modal, Casualties, AI Report & Secondary Prompts
```

---

## 4. Strict `index.html` Script Load Order

Because there is no bundler, scripts **must** load in dependency order inside `index.html`:

1. **Vendor Libraries:** React (`react.production.min.js`), ReactDOM (`react-dom.production.min.js`), and `htm.js`.
2. **Core Foundation:**
   * `js/registry.js` *(must be first — initializes `window.WH`, `WH.data`, `WH.factionUtils`, `WH.P`)*
   * `js/geometry.js`
   * `js/maps.js`
   * `js/rules-extensions.js`
   * `js/combat-rules.js`
   * `js/secondaries.js`
   * `js/ui/sprites.js`
3. **Factions (Non-Space Marine):** Any order after `registry.js` (`js/factions/*.js`).
4. **Factions (Space Marines — Order Matters):**
   * `js/factions/sm/sm_core.js` *(initializes `WH.smCombined`)*
   * All **7 shared pool scripts**: `characters.js`, `infantry.js`, `elite.js`, `mounted_jump.js`, `walkers.js`, `tanks_transports.js`, `aircraft_fortifications.js`
   * All **12 playable Space Marine armies**: `spacemarines.js`, `ultramarines.js`, `whitescars.js`, `imperialfists.js`, `ironhands.js`, `salamanders.js`, `ravenguard.js`, `bloodangels.js`, `darkangels.js`, `spacewolves.js`, `blacktemplars.js`, `deathwatch.js`
   * *(Note: `sm_core.js` includes `refreshAppliedChapters()` self-healing if a pool file loads late, and `prebattle.js` displays an inline diagnostic banner if any of the 7 pool scripts are missing.)*
5. **AI Engine:**
   * `js/ai/general.js` *(must load before any faction AI script)*
   * Non-SM faction AI files (`js/ai/*.js`)
   * `js/ai/sm/sm_ai_core.js` *(must load before Chapter AI scripts)*
   * All 12 SM Chapter AI files (`js/ai/sm/*.js`)
6. **Roster Builder:**
   * `js/roster/auto-builder.js`
   * `js/roster/presets.js` *(depends on `auto-builder.js`)*
7. **UI Components & App Bootstrap:**
   * `js/ui/modals.js`
   * `js/ui/modals.js`
   * `js/ui/prebattle.js`
   * `js/ui/battle-panels.js`
   * `js/ui/app.js` *(must be last — mounts `<App />` to `#root`)*

---

## 5. Global `window.WH` Runtime Reference (For AI Agents)

| Global Object | Defined In | Purpose |
| :--- | :--- | :--- |
| `WH.factions[fid]` | `js/registry.js` | Registered faction definitions (`id`, `name`, `units`, `dets`, `hooks`, `armyRule`, `EPIC`). |
| `WH.weapons[unitName]` | `js/registry.js` | Parsed array of ranged (`t: 'r'`) and melee (`t: 'm'`) weapon objects per datasheet. |
| `WH.data` | `js/registry.js` | Unified lookup tables: `INVL`, `AB`, `ALT`, `MAXM`, `SZ`, `CAP`, `FDECK`, `V_DIM`, `EPIC`, `DPC`, `DET`, `DB`, `ARMYRULE`, `DEEP_STRIKE_11E`, `INFILTRATORS_11E`, `SCOUTS_11E`. |
| `WH.factionUtils` | `js/registry.js` | Pure helper functions for faction hooks (`hasDet`, `hasUnitOrLeader`, `unitDist`, `unitOnObj`, `isBelowHalf`, `cloneAttackState`, `finalizeAttackState`, `stripCover`, `addBonusAttacks`). |
| `WH.smCombined` | `js/factions/sm/sm_core.js` | Shared Space Marines pool (`POOL`), `DOCTRINES`, `LIBRARIUS_POWERS`, `addPack()`, `applyTo()`, `transportSlotsFor()`, `canEmbarkAstartes()`. |
| `WH.geometry` | `js/geometry.js` | `ed()` edge-to-edge distance, `inER()` (2" Engagement Range), `los()` / `mSeeU()` (15" Hidden in Ruins), `findPath()`, `coh()` coherency. |
| `WH.mapsAPI` | `js/maps.js` | `boardForPoints()`, `inZone()`, `distToZone()`, `objIn()`, `computeObjectiveControl()`, `listTerrainLayouts()`. |
| `WH.rules` | `js/combat-rules.js` + `js/secondaries.js` | Core 11e rules engine (`calcAtk`, `expDmg`, `applyDamagePackets11e`, `buildOverwatchChain11e`, `canDeclareCharge11e`, `transportSlots11e`, `stratCost11e`, `secRows`). |
| `WH.ai` | `js/ai/general.js` | AI controller (`getActiveProfile`, `listProfiles`, `aiAssign`, phase runners) + `WH.aiProfiles[fid]`. |
| `WH.roster` | `js/roster/auto-builder.js` | `registerFactionRules()`, `registerPreset()`, `buildArmy()`, `ptsOfSquads()`, `dpOfDets()`. |
| `WH.ui` | `js/ui/*.js` | `WH.ui.shared`, `WH.ui.prebattle`, `WH.ui.panels`, `WH.ui.modals`. |

---

## 6. Key 11th Edition Rules Mechanics Implemented

* **Board & Detachment Point (DP) Tiers:**
  * `500 pts` Combat Patrol: `44" × 30"` board, `1 DP`
  * `1000 pts` Incursion: `44" × 60"` board, `2 DP`
  * `2000 pts` Strike Force: `44" × 60"` board, `3 DP` (3-DP flagship detachments like *Gladius Task Force* or *Black Spear Task Force* run solo; 1-DP detachments mix and match up to the DP cap).
* **Engagement Range & Coherency:** `2"` horizontal Engagement Range (`WH.geometry.ENGAGEMENT_RANGE = 2.0`), `2"` unit coherency links with `9"` max span check.
* **Ruins & Directional Cover (13.08):** Units wholly inside Ruins are **Hidden** beyond `15"`; directional sightlines/terrain grant Benefit of Cover (`+1` to BS target / save calculation, ignored by `[Ignores Cover]`).
* **Simultaneous Shooting & Snap-Fire Overwatch (15.08–15.09):** Ranged targets are declared across weapons before rolling; Fire Overwatch fires all eligible own ranged weapons within `24"` on unmodified `6+` (no Critical Hit effects, no Hit re-rolls, no Firing Deck).
* **Streamlined 3-Stage Charge Engine (11.02–11.04):**
  1. Binary `12"` eligibility check & **Roll 2D6** first (supports *Taking to the Skies* for `FLY` at `-2"`, or `0"` with `Hover`).
  2. **Select Charge Targets** post-roll within Maximum Distance (optional Command Re-Roll or free datasheet/aura Charge re-roll).
  3. **Model-by-Model Charge Move** enforcing `<1"` contact band if reachable, `<2"` Engagement Range otherwise, coherency, and `>2"` clearance from non-targets.
* **Damage Allocation & Feel No Pain (24.10 & 24.12):** Normal attacks and `[Devastating Wounds]` cap at 1 model per attack packet (no spillover); regular Mortal Wounds spill over model-by-model. Per-model `Feel No Pain` never leaks from an attached Leader onto Bodyguards or vice versa.
* **Multi-Slot Transports & Disembark Modes (18.04–18.08):** Terminators/Gravis (`2` slots), Centurions/Wulfen (`3` slots), Corvus Blackstar (`1` slot per Deathwatch Infantry model up to 12); supports *Tactical*, *Rapid*, *Assault* (Land Raiders/Stormraven), *Shock* (Impulsor), and *Combat Disembark* (`6"` with Hazard rolls).
* **Chapter Approved 2026–27 Missions:** 5-round scoring (`45` Primary VP + `45` Secondary VP cap, `15` Secondary VP/round cap) with all 18 Tactical/Fixed Secondary cards, *New Orders* (1 CP redraw), and End-of-Turn `+1 CP` Tactical discard.

---

## 7. Data Formats & How to Add or Modify Content

### A. Datasheet & Weapon Schema
* **Datasheet Pipe String (`WH.P`):**
  ```js
  'Unit Name|BaseCost|BaseModels|Comma, Separated, Keywords|M6 T4 Sv3+ W2 Ld6+ OC2'
  ```
  *(Multi-wound mixed squads can list per-model wounds in `stats`, e.g. `W4 W3 W2...`)*
* **Weapon Object (`WEAPONS[unitName]`):**
  ```js
  { n: 'Bolt rifle', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, HV' }
  // t: 'r' (ranged) or 'm' (melee, R: 0); k: BS/WS target (null for Torrent)
  ```
* **Wargear Customization (`ALT[unitName]`):**
  * `sq`: Whole-squad weapon swaps (`[{ n: 'Option Label', rep: ['Old Weapon'], w: ['NewName|r|24|2|3|5|-1|2|KW'], dW: 1, ninv: false }]`).
  * `md`: Per-model or squad-flag upgrades (`[{ g: 'Group Label', cap: 2, o: [{ n: 'Upgrade Name', slot: 'r'|'m'|'x', w: [...] }] }]`). Use `slot: 'x'` for non-weapon wargear flags like `Helix Gauntlet` or `Cult Icon`.

### B. Faction Hook Contract (`spec.hooks`)
`js/combat-rules.js` automatically invokes these optional methods on `WH.factions[fid].hooks`:
* **Attack & Stat Hooks:** `onAttackMod(R0, u, t, c, w, ctx)`, `onToughnessMod`, `onSaveMod`, `onLdMod`, `onOcMod`, `onTargetToughnessMod`, `onTargetLdMod`, `onTargetOcMod`, `onFnpMod(u, isMW, ctx, opts)`.
* **Movement & Eligibility Hooks:** `onMoveMod`, `onAdvanceMod`, `onChargeMod`, `canAdvanceReroll`, `canChargeReroll`, `canShootAfterAdvance`, `canShootAfterFallBack`, `canChargeAfterAdvance`, `canChargeAfterFallBack`, `canAssaultDisembark`, `canShockDisembark`, `cannotFallBack`, `forcesDesperateEscape`, `onPileLimit`.
* **Targeting, Reserves & Transports:** `onTargetRangeCap(att, defU, w, ctx)`, `hasDeepStrike(u, ctx)`, `deepStrikeMinDist`, `onEnemyDeepStrikeDeny`, `transportSlots(u, transport, ctx)`, `canEmbark(u, transport, ctx)`.
* **Command, Actions & Objectives:** `hasFightsFirst`, `onStickyObjective(u)`, `onStratCost(u, stratId, baseCost, ctx)`, `onEnemyStratCost`, `hasTranshumanStrategistCp`, `countsStationaryForHeavy`, `keepsHiddenOnShoot`, `canPerformActionWhileEngagedOrShocked`, `canPerformActionAfterAdvanceOrFallBack`.

### C. Adding or Editing a Faction (Checklist for AI / Developers)
1. **Faction Pack (`js/factions/<id>.js` or `js/factions/sm/<chapter>.js`):**
   * Standard factions call `WH.registerFaction('<id>', spec)`.
   * Space Marine Chapters wrap their spec in `WH.smCombined.applyTo(spec, opts)` before calling `WH.registerFaction('<chapter>', spec)` — they will automatically appear inside the nested **Imperium ▸ Space Marines** drawer in `js/ui/prebattle.js`.
2. **AI Pack (`js/ai/<id>.js` or `js/ai/sm/<chapter>.js`):**
   * Register 4–5 distinct playstyle profiles + tactical hooks via `WH.registerFactionAI('<id>', { profiles, hooks })` (using `WH.smAICore.buildHooks(...)` for Space Marine Chapters).
3. **Tournament Presets (`js/roster/presets.js`):**
   * Add `R.registerFactionRules('<id>', ...)` and matching `500` / `1000` / `2000` pt tiers for every AI profile ID via `registerFactionPresets('<id>', defaultKey, map)`.
4. **Interactive UI Panel (`js/ui/battle-panels.js`):**
   * If the faction has interactive Command/Movement/Shooting/Fight abilities or Top HUD chips, wire them into `topHudBar`, `cmdPanel`/`smPanel`, and `combatPanel`/`smCombat`.
5. **Register `<script>` tags in `index.html`:**
   * Add the faction `<script>` and AI `<script>` tags in their proper sections (see Section 4).

---

## 8. Troubleshooting Common Issues

* **Space Marines show `0 units` (or only 2–17 Chapter-unique units):**
  One or more of the 7 shared pool files (`characters.js`, `infantry.js`, `elite.js`, `mounted_jump.js`, `walkers.js`, `tanks_transports.js`, `aircraft_fortifications.js`) are missing from `index.html` or still have a `-v2.js` suffix on disk. Open **Imperium ▸ Space Marines** on the Setup screen to see the built-in missing-script diagnostic banner.
* **"No faction packs registered!" banner on Setup screen:**
  Open Browser DevTools (`F12 ▸ Console`). Check that `js/registry.js` loads first and that no `<script src="...">` path in `index.html` points to a missing or renamed file.
* **Army shows invalid on Setup screen:**
  Ensure total points are `> 0` and `<=` the Points Limit, at least `1` Detachment is checked without exceeding the `DP` cap (`1 DP` at 500, `2 DP` at 1000, `3 DP` at 2000), and `2` Fixed Missions are checked if Mission Mode is set to *Fixed*.