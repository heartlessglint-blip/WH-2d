# Warhammer 40,000 (11th Edition) — Locked Simulator Rules & Constants Spec

> **Status:** Locked reference (`1 Unit = 1"`). Enforced by `js/geometry.js`, `js/combat-rules.js`, `js/ai-engine.js`, and `js/tests.js` against the 11th Edition Core Rules and Universal Rules Updates v1.1.

---

## 1. Battlefield Scale, Match Tiers & Turn Economy

| Tier | Board (`W × H`) | DP Limit | Dawn of War (`dow`) Depth | Hammer & Anvil (`han`) Depth |
| :--- | :--- | :--- | :--- | :--- |
| **500 pts** | `30" × 44"` | `1 DP` | `11"` (`Y > 33` / `Y < 11`) | `8"` (`X > 22` / `X < 8`) |
| **1000 pts** | `44" × 44"` | `2 DP` | `11"` (`Y > 33` / `Y < 11`) | `11"` (`X > 33` / `X < 11`) |
| **2000 pts** | `44" × 60"` | `3 DP` | `15"` (`Y > 45` / `Y < 15`) | `11"` (`X > 33` / `X < 11`) |

* **Battle Length (`07.01–07.03`):** `5` Battle Rounds (`round <= 5`). Turn order: `Command` → `Movement` → `Shooting` → `Charge` → `Fight` → `End of Turn`.
* **Command Points (`08.02`):** Both players gain `+1 CP` at the start of every Command Phase (`+1 CP` extra if controlling Lord Solar Leontus or Trajann Valoris on the battlefield).
* **Primary VP (`endCommand`):** `0 VP` in Battle Round 1. In Rounds 2–5: `15 VP` if holding strictly more objectives than opponent (`a > b`), `10 VP` if holding `>= 2` objectives (`a >= 2`), `5 VP` if holding `1` objective (`a === 1`), `0 VP` otherwise.

---

## 2. Geometry, Engagement, Coherency & Movement

* **Engagement Range (`03.04`, `ENGAGEMENT_RANGE = 2.0`):** `2.0"` horizontal edge-to-edge distance (`5"` vertically in 3D). A model is engaged when `shapeD(a, b) <= 2.0`.
* **Melee Eligibility (`04.02`, `eligM`):** Any model within `2.0"` horizontal Engagement Range of an enemy model is eligible to fight that enemy unit.
* **Free Rotation (`03.01`, `17.02`):** Rotating circular bases or rectangular `FRAME` hulls (`0°–360°`) around their center costs **`0"`** of movement (`rotSweep` checks `5°` steps for wall, board-edge, Ruin, and model collisions). Any linear displacement or non-zero rotation disqualifies **Remain Stationary (`09.04`)**.
* **Unit Coherency (`03.03`, `coh`):** Every model in a multi-model unit (`n > 1`) must satisfy both conditions:
  1. **2" Link:** Within `2.0"` horizontal edge-to-edge of **at least 1** other model in its unit (no 7+ model 2-link Swarm rule).
  2. **9" Spread:** Within `9.0"` horizontal edge-to-edge of **every** other model in its unit.
* **End-of-Turn Coherency Culling (`03.03`):** Models are **not** culled for coherency mid-phase during casualty allocation. At the **End of Turn** step, out-of-coherency units remove models one at a time until coherent; models removed this way are destroyed **without triggering on-death rules**.
* **Move Types (`09.04–09.07`, `21.03`, `24.17`):**
  * **Normal Move (`09.05`):** Up to `M"`, must start and end unengaged (`> 2.0"` from enemies).
  * **Advance Move (`09.06`):** Up to `M + 1D6"` (plus modifiers), must start and end unengaged; cannot shoot (except `[ASSAULT]`) or declare charges unless exempt.
  * **Fall-Back Move (`09.07`):** Up to `M"`, must start engaged and end unengaged; cannot shoot or charge unless exempt.
    * *Ordered Retreat:* Only if not Battle-shocked; cannot pass through enemy models.
    * *Desperate Escape:* Mandatory if Battle-shocked (optional otherwise); allows moving through enemy models; requires **1 Hazard roll (`06.03`) per model** before moving and a **Battle-shock roll (`01.07`)** after moving if not already Battle-shocked.
  * **Taking to the Skies (`21.03`, `24.17`):** `FLY` units subtract **`2"`** from maximum move distance (`0"` penalty if `HOVER`), ignore walls and enemy models while moving, and may end inside Ruins.
* **Damaged Vehicles (`brk`):** `VEHICLE`/`TITANIC` units with starting `W >= 10` at or below `ceil(W / 3)` remaining wounds suffer **`-2"` Move** and **`-1` to Hit rolls**.

---

## 3. Terrain, Line of Sight, Hidden & Cover

| Rule / Category | Ref | Simulator Enforcement & Numeric Threshold |
| :--- | :--- | :--- |
| **Exposed Terrain (Craters)** | `13.03` | `0"` movement/charge penalty (`crPen = 0`). Grants Benefit of Cover (`-1 BS`) to `INFANTRY` / `BEASTS` / `SWARM` inside. |
| **Dense Terrain Movement** | `13.06` | `INFANTRY` / `BEASTS` / `SWARM` / `MOBILE` cross dense walls horizontally at **`0"` penalty** (cannot end inside a wall). Other non-`FLY` circular models pay **`+6"`** per unique wall group crossed. Rectangular `FRAME` Vehicles cannot cross walls or end inside Ruins. |
| **Solid Terrain** | `13.11` | Dense walls (`<= 3"` height) block **all** Line of Sight (`ptLos` fails on any intersection) and cannot be ended inside. |
| **Per-Ruin Obscuring** | `13.10` | Each Ruin group independently blocks sightlines crossing it **unless** the observing or target model is inside that specific Ruin group. |
| **Hidden** | `13.09` | `INFANTRY` / `BEASTS` / `SWARM` inside a Ruin whose unit did **not** shoot this turn or last turn (`curTurn - lastShotTurn > 1`) can only be seen within **`15"`** edge-to-edge detection range. |
| **Benefit of Cover** | `13.08` | Applies if every placed target model is either `INFANTRY` / `BEASTS` / `SWARM` inside a Ruin/Crater **or** not fully visible along directional sightlines. **Worsens attacker's BS by `1`** (`effBS = BS + 1`), stacking with `-1` Hit modifiers. |
| **Stealth & Ignores Cover** | `24.33`, `24.18` | `STEALTH` grants Benefit of Cover (`-1 BS`) against ranged attacks. `[IGNORES COVER]` negates Benefit of Cover from all sources (terrain, Stealth, and Indirect Fire). |

---

## 4. Attack Sequence, Indirect Fire & Damage Rules

* **Core Roll Formulas (`05.01–05.04`):**
  * Net Hit modifier (`hm`) and Wound modifier (`wm`) are each clamped to **`[-1, +1]`**. Unmodified `1` always fails; unmodified `6` is a Critical Hit / Critical Wound.
  * **Wound Roll (`05.02`):** `S >= 2*T` → `2+`; `S > T` → `3+`; `S == T` → `4+`; `S <= T/2` → `6+`; `S < T` → `5+`.
  * **Save Roll (`05.04`):** Target save `sn = min(Sv + |AP|, InSv)`. `AP` never modifies `InSv`.
* **3-Mode Indirect Fire (`10.07`, `24.19`):**
  1. **Direct** (target visible): Normal BS, no forced Cover, Hit re-rolls permitted.
  2. **Spotted** (target out of LoS, firer **remained stationary**, AND a friendly placed unit has LoS): Target gets Benefit of Cover (`-1 BS`), **no Hit re-rolls**, unmodified **`1–3` fail** (`4+` minimum).
  3. **Blind** (target out of LoS and firer moved or no friendly spotter): Target gets Benefit of Cover (`-1 BS`), **no Hit re-rolls**, unmodified **`1–5` fail** (hits only on unmodified **`6`**).
* **Close-Quarters / Pistol (`10.06`, `17.03`, `24.07`, `24.27`):**
  * `[PISTOL]` and `[CLOSE-QUARTERS]` are identical (`PIS`).
  * Unengaged non-`MONSTER`/non-`VEHICLE` models select **either** `[CLOSE-QUARTERS]` weapons **or** other ranged weapons (`24.07`); when engaged, they may only fire `[CLOSE-QUARTERS]` weapons at engaged enemies (`10.06`).
  * Engaged `MONSTER`/`VEHICLE` units shoot at **`-1` to Hit** (except `[CLOSE-QUARTERS]` into engaged foes) and are shot at from outside at **`-1` to Hit** (`17.03`). `[BLAST]` weapons (`24.05`, `+1` Attack per `5` target models) cannot target engaged units unless explicitly exempt.
* **Key Weapon Abilities (`24.03–24.38`):**
  * `[HEAVY]` (`24.16`): `+1` to Hit if unengaged, not set up this turn, and every model moved `<= 3"` this turn.
  * `[RAPID FIRE X]` (`24.30`) / `[MELTA X]` (`24.25`): `+X` Attacks / `+X` Damage when target is within half range (`d <= R / 2`).
  * `[LETHAL HITS]` (`24.23`): Critical Hit (`6`) may auto-wound (player may decline when `[DEVASTATING WOUNDS]` is also active to roll for Critical Wounds).
  * `[ANTI-X Y+]` (`24.03`): Unmodified Wound roll of `Y+` against keyword `X` is a Critical Wound.
  * `[DEVASTATING WOUNDS]` (`24.10`): Critical Wound inflicts `D` Mortal Wounds (no saves), resolved **after** normal damage (`06.02`) as discrete per-attack packets damaging **at most 1 model per Critical Wound** (excess damage never spills over).
  * `[PRECISION]` (`24.28`): Attacker may allocate attacks to a visible `CHARACTER` allocation group (`05.03`).
* **Hazard Rolls (`06.03`, `24.15`):** Roll `1D6` per selected `[HAZARDOUS]` weapon after attacking: on **`1–2`**, suffer **`3` Mortal Wounds** if every model in the unit is `MONSTER`/`VEHICLE`, else **`1` Mortal Wound**.
* **Feel No Pain (`24.12`):** Roll `1D6` per wound/Mortal Wound that would be lost; each `X+` ignores `1` wound.

---

## 5. Reserves, Aircraft, Transports & Disembarkation

* **Infiltrators (`24.20`):** Deploy anywhere **`> 8"`** horizontally from the opponent's deployment zone and **`> 8"`** horizontally from all enemy models.
* **Scouts (`24.31–24.32`):** Pre-battle move up to `X"` (`Scout Sentinel: 9"`, `Pathfinders / Hand of the Archon: 7"`, `Kasrkin / Witchseekers: 6"`), ending **`> 8"`** horizontally from enemies.
* **Strategic Reserves (`20.01–20.04`, `24.09`):**
  * **Cap:** Max **`50%`** of battle points limit (including units embarked inside Transports in Strategic Reserves).
  * **Arrival (`>= Round 2`):** Standard Strategic Reserves arrive via **Ingress Move (`20.04`)** wholly within **`6"`** of a battlefield edge, **`> 8"`** horizontally from all enemies, and outside the opponent's deployment zone before Round 3. **Deep Strike (`24.09`)** arrives anywhere **`> 8"`** horizontally from all enemies.
  * **Round 3 Cutoff (`20.04`):** Non-repositioned units still in Strategic Reserves at the **end of Battle Round 3** are **destroyed**.
* **Aircraft (`23.01–23.04`):** Must deploy in Strategic Reserves (`23.01`), arrive only via Ingress Move, and **return to Strategic Reserves at the end of the opponent's turn** (`23.02`). Cannot charge; only `FLY` units can charge or fight `AIRCRAFT` (`23.04`).
* **Transports & Disembark Modes (`18.01–18.07`, Universal Rules Updates v1.1):**
  * **Embarking (`18.02`):** Every model within **`3"`** edge-to-edge of the Transport at the end of a Normal, Advance, or Fall-Back move.
  * **Tactical Disembark (`18.04`):** From a stationary Transport, wholly within **`3"`** and `> 2"` from enemies; may make a Normal/Advance move, shoot, and charge.
  * **Rapid Disembark (`18.04`):** After a Transport Normal/Ingress move, wholly within **`3"`** and `> 2"` from enemies; may shoot, **cannot** move further or charge.
  * **Assault Disembark (`18.06`, v1.1) / Shock Disembark (`18.07`, v1.1):** Special rules permitting charges after a Normal move use **Assault Disembark (`18.06`)** (`3"` set-up, may shoot and charge, no further Movement Phase move); rules permitting disembarking after an Advance use **Shock Disembark (`18.07`)**.
  * **Combat Disembark (`18.04`):** Wholly within **`6"`** of a stationary Transport (may engage enemy units the Transport is already engaged with); requires **1 Hazard roll (`06.03`) per model**, unit is **Battle-shocked**, and cannot charge.
* **Transport Destruction Order (`18.05` & `24.08`):**
  1. **Step 1 — Emergency Disembark (`18.05`):** Set up embarked units wholly within **`6"`**, apply **Battle-shock**, and resolve **1 Hazard roll (`06.03`) per model** (`1–2` fails).
  2. **Step 2 — Deadly Demise (`24.08`):** Roll `1D6`; on a **`6`**, every unit within **`6"`** (including newly disembarked passengers) suffers **`D3` Mortal Wounds** (or datasheet `X`).
  3. **Step 3 — Removal:** Remove the destroyed Transport from play.

---

## 6. Charge, Fight Phase, Objectives & Stratagem Caps

* **Charge (`11.02–11.04`):** Eligible if unengaged, within **`12"`** of an enemy, and did not Advance/Fall Back (unless exempt). Roll **`2D6`**; must end within `2.0"` Engagement Range of all declared targets and outside `2.0"` of undeclared enemies. Chargers gain **Fights First (`24.13`)** until end of turn.
* **Pile In (`12.02–12.03`) & Consolidate (`12.07–12.08`):** Move up to **`3"`**. Models in base-to-base contact with an enemy **cannot move**. Moving models must end closer to their closest target. Consolidate modes (mandatory priority): *Ongoing* (engaged) → *Engaging* (within `3"` of enemy; newly engaged unactivated enemies become eligible to fight) → *Objective* (within `3"` of an objective).
* **Fight Alternation (`12.04`) & Overrun Fights (`12.06`):** Alternate Fights First units (starting with active turn player), then alternate remaining eligible units. Units that charged or became unengaged during the Fight step may make an **Overrun Fight (`12.06`)** (additional `3"` Pile In + melee attacks).
* **Battle-shock (`01.07`, `08.03`):** Checked in Command Phase when at or below **Half-Strength** (`models * 2 <= startModels`, or `wounds * 2 <= startWounds` for 1-model units) or already Battle-shocked. Pass on **`2D6 >= Ld`**. While Battle-shocked: `OC = 0` (`"-"`) and ineligible for Stratagems or Actions.
* **Objectives (`14.01–14.03`, Appendix):** Terrain Objectives use the enclosing Ruin/Crater area (`14.01`); standalone markers use a **`40 mm` (`0.7874"` radius)** circle with **`3.0"`** horizontal control range. Secured (Sticky) objectives stay controlled until opponent `OC` exceeds yours at the end of a phase (`14.03`).
* **Stratagem Caps & v1.1 Updates (`15.01–15.12`, v1.1):**
  * **Max 1 use per Stratagem per phase** per player AND **max 1 Stratagem per unit per phase** (`15.01`). Battle-shocked units are ineligible (`01.07`).
  * **Command Re-Roll (`15.02`, `1 CP`):** Re-rolls 1 die, except **Charge rolls must re-roll both `2D6` in full**.
  * **Explosives (`15.05`, `1 CP`):** Shooting phase, unengaged `INFANTRY` within **`8"`** and LoS: roll **`6D6`**, each **`4+`** inflicts `1` MW.
  * **Crushing Impact (`15.06`, `1 CP`):** Charge phase, post-Charge `MONSTER`/`VEHICLE`: roll `T` `D6`; each **`5+`** = `1` MW to target (max `6`), each **`1`** = `1` MW to self (max `6`).
  * **Fire Overwatch (`15.08–15.09`, `1 CP`):** End of opponent's Movement phase only, unengaged non-`TITANIC` within **`24"`**; **Snap Shooting** hits only on unmodified **`6`** with **no Hit re-rolls**.
  * **Counter-Offensive (`15.12`, `2 CP`):** Fight phase after an enemy unit fights; selected eligible unit gains Fights First and fights next.
  * **Universal Rules Updates v1.1:** Unnamed "`0 CP`" abilities reduce cost by **`1 CP`**; multi-use / once-per-battle override rules require naming the Stratagem; `12"` ranged-untargetable Stratagems become **`18"`**; unit-replacement Stratagems are **once per battle**.
```[cite: 1, 3, 4]