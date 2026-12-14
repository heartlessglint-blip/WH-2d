# Warhammer 40k (11e) Simulator — Master Audit & Dataslate Tracker

> **Purpose:** Single source of truth for auditing the codebase for bugs, broken cross-file links, 10th-to-11th Edition rules drift, and **quarterly Balance Dataslate / Munitorum Field Manual (MFM) updates**. Keep this file in `docs/11e_simulator_audit_tracker.md` and upload it with `batch0-audit.zip` whenever a future Balance Dataslate or MFM drops.

---

## 1. Active Update Cycle & Dataslate Registry

| Cycle ID | Status | Core Rules / Chapter Approved | Balance Dataslate & MFM Target | Scope Notes |
| :--- | :--- | :--- | :--- | :--- |
| **CYCLE-2026-Q4-ENH** | `COMPLETED & VERIFIED` | 11th Edition Core (`15.02`, `18.01`, `20.01`, `25.03-25.04`) + MFM v1.7 | **All-33-Army Enhancements, Declare Battle Formations, Click-to-Roll Random Attacks & Visual Wound/Transport HUD** | Batches `E1`-`E6` audited, built, self-tested & packaged |
| **CYCLE-2026-Q4** | `COMPLETED & VERIFIED` | 11th Edition Core + Universal Updates v1.1 + 9 Dec 2026 Core Errata + CA 2026–27 (Event Companion v1.4) | **9 Dec 2026 Balance Dataslate (Faction Packs v1.2–v1.5) & MFM v1.7** | All Batches `0`–`7` audited, patched, rebalanced across all 33 armies, and packaged |
| *(Template)* | `PLANNED` | *11e Core + latest CA* | *YYYY-MM Balance Dataslate & MFM* | *Copy this row to start any future update cycle* |

---

## 2. Repeatable 4-Step Dataslate Loop (Reusable Anytime)

1. **Start a New Cycle:** Add a new `ACTIVE` row in Section 1 (mark the previous cycle `ARCHIVED`) and reset the `Audit Status` / `Dataslate` columns in Section 3 to `PENDING` for affected factions.
2. **Run Batch 0 (Automated Scan):** Zip `index.html`, `styles.css`, `project_readme.md`, `js/`, `docs/`, and `assets/tokens/manifest.js` and upload it with this tracker.
3. **Audit Bottom-Up in Plain English:** Walk through Batches 1–6 without printing JavaScript in chat, queuing verified code bugs (`AUD-xxx`) and official dataslate/points updates (`DSL-xxx`).
4. **Build & Lock in Batch 7:** Generate all updated files together in one drop-in `.zip`, move resolved items to Section 5, and lock permanent checks into `js/tests.js`.

---

## 3. Master Batch Roadmap (`CYCLE-2026-Q4` — All Complete)

| Batch | Scope | Files / Factions | Audit Status | Build & Self-Test |
| :--- | :--- | :--- | :--- | :--- |
| **Batch 0 / 0b** | Full-Repo Automated Audit | All project files (`index.html`, `styles.css`, `js/**`, `docs/**`, `manifest.js`) | `VERIFIED` | `PASS` |
| **Batch 1a** | Core Combat & Stratagems | `registry.js`, `rules-extensions.js`, `combat-rules.js`, `combat-strats.js` | `VERIFIED` | `PASS` |
| **Batch 1b** | Maps, Secondaries & Transports | `geometry.js`, `maps.js`, `secondaries.js`, `docs/11th-ed-spec.md` | `VERIFIED` | `PASS` |
| **Batch 2** | Menus, Roster, Dice Tray & Cleanup | `index.html`, `styles.css`, `js/ui/*`, `auto-builder.js`, `manifest.js`, `project_readme.md` | `VERIFIED` | `PASS` |
| **Batch 3a** | Imperium Part 1 | `custodes`, `greyknights`, `ig` (+ AI + `presets.js`) | `VERIFIED` | `PASS` |
| **Batch 3b** | Imperium Part 2 | `imperialknights`, `sororitas`, `admech` (+ AI + `presets.js`) | `VERIFIED` | `PASS` |
| **Batch 4a** | Space Marines Shared Core | `sm_core.js`, 7 shared pool files, `sm_ai_core.js` | `VERIFIED` | `PASS` |
| **Batch 4b** | Space Marines Chapters 1–6 | `spacemarines`, `ultramarines`, `whitescars`, `imperialfists`, `ironhands`, `salamanders` | `VERIFIED` | `PASS` |
| **Batch 4c** | Space Marines Chapters 7–12 | `ravenguard`, `bloodangels`, `darkangels`, `spacewolves`, `blacktemplars`, `deathwatch` | `VERIFIED` | `PASS` |
| **Batch 5a** | Chaos Part 1 | `chaoscombined.js`, `demonscombined.js`, `chaosspacemarines`, `chaosdaemons`, `chaosknights` | `VERIFIED` | `PASS` |
| **Batch 5b** | Chaos Part 2 (Cult Legions) | `deathguard`, `emperorschildren`, `thousandsons`, `worldeaters`, `rules-worldeaters.js` | `VERIFIED` | `PASS` |
| **Batch 6a** | Xenos Part 1 | `aeldari`, `drukhari`, `gsc`, `necrons` (+ AI + `presets.js`) | `VERIFIED` | `PASS` |
| **Batch 6b** | Xenos Part 2 | `orks`, `tau`, `tyranids`, `votann` (+ AI + `presets.js`) | `VERIFIED` | `PASS` |
| **Batch 7** | Regression Self-Tests & Drop-In Zip | `js/tests.js` + full lexer & 33-army preset cap verification | `VERIFIED` | `PASS` |

---

## 4. Active Issues Backlog

*(0 open issues remaining for `CYCLE-2026-Q4`.)*

---

## 5. Completed & Verified Fixes Log (`CYCLE-2026-Q4`)

| ID | Batch | Resolved Date | Files Updated | Plain-English Summary of Fix |
| :--- | :--- | :--- | :--- | :--- |
| **`AUD-001`** | Batch 2 / 6a | 2026-12-11 | `index.html`, `js/ai/necrons.js` | Connected the 4-playstyle Necrons AI brain in `index.html`. |
| **`AUD-002`** | Batch 2 / 5b | 2026-12-11 | `js/ai/emperorschildren.js` + 6 duplicates removed | Promoted the full 16-hook Emperor's Children AI brain and removed 6 orphaned duplicate files from the build. |
| **`AUD-003`** | Batch 2 | 2026-12-11 | `assets/tokens/manifest.js` | Fixed `"choasdemon"` → `"chaosdaemons"`, removed stray raw sheet folder, indexed `"admech"` and plural `"myphitic-blight-haulers"` + 17 unique Death Guard tokens. |
| **`AUD-004`** | Batches 4–6 | 2026-12-11 | `js/roster/presets.js` | Rebalanced all over-cap 500 / 1,000 / 2,000-point preset tiers across Aeldari, CSM, Orks, Sororitas, and Space Marine Chapters under MFM v1.7 points. |
| **`AUD-005`** | Batches 3–7 | 2026-12-11 | `js/roster/presets.js`, `js/tests.js` | Added all missing presets (`admech` 5, `sororitas` 3, `imperialknights` 3, `chaosknights` 3, `worldeaters` 4, `necrons` 4, `votann` 3) for 100% AI-to-preset parity across all 33 armies. |
| **`AUD-006`** | Batch 1a / 2 | 2026-12-11 | `rules-extensions.js`, `combat-rules.js`, `app.js`, `battle-panels.js` | Added 11e *Overrun Fight (`12.06`)* eligibility, UI buttons, and `[Blast X]` / `[Cleave X]` weapon keyword multipliers. |
| **`AUD-007`** | Batch 1b / 7 | 2026-12-11 | `docs/11th-ed-spec.md`, `js/tests.js` | Synced `44"×30"` / `44"×60"` board dimensions in `11th-ed-spec.md` and updated coherency test label to `2" Link & 9" Spread`. |
| **`AUD-008`** | Batch 2 / 7 | 2026-12-11 | `project_readme.md`, `prebattle.js`, `dice-tray.js`, `modals.js`, `styles.css`, `tests.js` | Updated `project_readme.md` paths, expanded setup chaff filter, bundled Full-Screen 2D Physics Dice Tray (`NEW (TRAY)` vs `OLD (CLASSIC)` switch), and expanded `tests.js`. |
| **`AUD-009`** | Batch 1a | 2026-12-11 | `js/combat-rules.js` | Blocked unengaged shooters from firing into engaged non-Monster/Vehicle units (`04.02`/`17.03`) and updated Monster/Vehicle (`17.01`) & *Super-heavy Walker* (`24.35`) movement blockers. |
| **`DSL-001`** | Batches 1–6 | 2026-12-11 | `registry.js`, `combat-rules.js`, `combat-strats.js`, `app.js`, `prebattle.js`, `auto-builder.js` | Implemented universal *Strategic Commander* (`+1 CP` round-start Warlord check + Warlord selector) and *Tactical Leader* (`-1 CP` Core Stratagem once per battle round per army). |
| **`DSL-002`** | Batch 1b | 2026-12-11 | `js/secondaries.js`, `js/ui/app.js` | Updated *Determined Acquisition* (Event Companion v1.4) and disembark Hazard hooks. |
| **`DSL-003`** | Batch 3a & 3b | 2026-12-11 | `custodes.js`, `greyknights.js`, `ig.js`, `imperialknights.js`, `sororitas.js`, `admech.js` | Applied Imperium Dec 2026 Faction Pack v1.3–v1.5 rules (IG Battle-shock clears Orders, Sororitas round-start Miracle Dice, IK weapon/Dominus FNP upgrades, AdMech 5 weapon fixes) & MFM v1.7 points. |
| **`DSL-004`** | Batch 4a–4c | 2026-12-11 | `js/factions/sm/*.js`, `js/roster/presets.js` | Applied Codex & Chapter Space Marine MFM v1.7 points updates, Warlord *Transhuman Strategist*, and Eliminator/Combi-Lt *Stealth*. |
| **`DSL-005`** | Batch 5a | 2026-12-11 | `chaoscombined.js`, `demonscombined.js`, `chaosspacemarines.js`, `chaosdaemons.js`, `chaosknights.js` | Applied CSM/Daemons MFM v1.7 points, Kairos *Tactical Leader*, and Chaos Knights v1.3 Rounds 1/2/4 Dread schedule, full R1 *Paragons of Terror*, *Bastions of Tyranny* `+1 Hit` & weapon upgrades. |
| **`DSL-006`** | Batch 5b | 2026-12-11 | `deathguard.js`, `emperorschildren.js`, `thousandsons.js`, `worldeaters.js` | Fixed DG Defiler (`190` pts / 14W), added *Shambling Wall* & 20-man Poxwalkers, TS Forgefiend/Terminator Sorcerer aliases & *Hexwarp* Psychic check, EC *Catalytic Stimulus*, and WE `8"` reactive Rhino Rapid Disembark. |
| **`DSL-007`** | Batch 6a | 2026-12-11 | `aeldari.js`, `drukhari.js`, `gsc.js`, `necrons.js`, `modals.js`, `app.js` | Added Aeldari *Aspect Shrine Tokens* & MFM drops; Drukhari 2 starting Pain Tokens, *Aerialist Reactions*, `+2 T` Cronos/Talos in *Tools of Torment* & MFM drops; GSC R1 Cult Ambush & *Hypermorphic Fury*; Necrons conditional *Nekrosor Ammentar* Warlord CP & true Stealth. |
| **`DSL-008`** | Batch 6b | 2026-12-11 | `orks.js`, `tau.js`, `tyranids.js`, `votann.js`, `combat-strats.js` | Upgraded Orks/T'au/Tyranids to true `-1 BS` Stealth; added T'au *Experimental Modifications* (`+1 S, +1 AP`); Tyranids `>12"` Venomthropes Stealth, `[Blast 2]` Stranglethorn, Heavy Venom Cannon, Old One Eye Strike/Sweep & *Subdermal Cysts*; Votann Sagitaur Artillery exclusion & *Hearthfyre* v1.3. |
| **`DSL-009`** | Batch 1a | 2026-12-11 | `registry.js`, `rules-extensions.js`, `combat-rules.js`, `combat-strats.js` | Implemented 9 Dec 2026 Core Errata (`24.18` `[Ignores Cover]` has no effect against `24.33` *Stealth*). |

---

## 6. Completed Enhancements & Tabletop UX Overhaul (`CYCLE-2026-Q4-ENH`)

| ID | Batch | Resolved Date | Files Updated | Plain-English Summary of Fix |
| :--- | :--- | :--- | :--- | :--- |
| **`ENH-001`** | Batch E1 / E6 | 2026-12-13 | `js/ui/app.js`, `js/combat-strats.js`, `js/ui/modals.js` | Interactive **Click-to-Roll Random Attacks** (`D6`, `D3`, `2D6`, `D6+3`, `D6+6`) with Dice Tray tumble and single-die `1 CP` Command Re-Roll (`15.02`) before rolling Hits or Torrent Wounds. |
| **`ENH-002`** | Batch E1 / E6 | 2026-12-13 | `js/ui/prebattle.js`, `js/ui/app.js`, `js/ai/general.js`, `js/ui/battle-panels.js` | Always-on **Step 4: Declare Battle Formations** screen locking in Strategic Reserves (`50%` cap, mandatory Aircraft) and Transports *before* Deployment (`18.01`, `20.01`). |
| **`ENH-003`** | Batches E1-E5 | 2026-12-13 | `js/enhancements.js` *(new)*, `index.html`, `js/roster/auto-builder.js`, `js/ui/prebattle.js` | Complete 11e `25.04` **Enhancements Engine** across all 33 armies (1/2/4 caps, Epic Hero block, keyword locks, `[UPGRADE]` squad items, `exemptFromCap`, extra Leader attachments, Auto-Builder integration & live combat/stat/mobility hooks). |
| **`ENH-004`** | Batch E1-E5 | 2026-12-13 | `js/enhancements.js`, `js/roster/auto-builder.js`, `js/ui/prebattle.js` | 1,000-point (*Incursion*) **Solo `3 DP` Detachment** exception (`25.03`) and all `[Unique]` Detachment Tag mutual-exclusion locks. |
| **`ENH-005`** | Batch E6 | 2026-12-13 | `js/ui/modals.js`, `js/ui/sprites.js`, `js/ui/board.js` | **Transport Passenger Manifest** on vehicle hover cards (`Embarked Inside X/Y` + loaded hull pip) and **Always-Visible On-Board Wound Bars & Remaining `W` Pills** (`SMART / ALL / DAMAGED` switch in Options). |
