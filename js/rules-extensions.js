(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});

  WH.rules = WH.rules || {};

  /* ---- Live Geometry & Registry Helpers (Load-Order Safe) ---- */

  function geo() {
    return WH.geometry || {};
  }

  function registerTerrainSafe(id, def) {
    if (typeof WH.registerTerrainType === 'function') {
      return WH.registerTerrainType(id, def);
    }
    WH.terrainTypes = WH.terrainTypes || {};
    WH.terrainTypes[id] = Object.assign({ id: id }, def);
    return WH.terrainTypes[id];
  }

  function registerKeywordSafe(code, def) {
    if (typeof WH.registerKeyword === 'function') {
      return WH.registerKeyword(code, def);
    }
    WH.keywords = WH.keywords || {};
    WH.keywords[code] = Object.assign({ code: code }, def);
    return WH.keywords[code];
  }

  /* ---- 11th Edition Glossary (extensible via WH.rules.addGlossaryEntry) ---- */

  var GL = [
    ['Core & Weapon Stats', [
      ['M (Movement)', 'Max distance in inches (Units) a model can move. Rotating a model around its base/central axis does not count toward movement distance (03.01, 17.02).'],
      ['T (Toughness)', 'The physical resilience of the target.'],
      ['S (Strength)', 'The power of an attack (S >= 2xT: 2+, S > T: 3+, S = T: 4+, S < T: 5+, S <= T/2: 6+).'],
      ['Sv (Armor Save)', 'The dice roll required to block damage, modified by AP.'],
      ['InSv (Invulnerable Save)', 'A special save that ignores AP. Always use the better of modified Armor Save or Invulnerable Save.'],
      ['W (Wounds)', 'How much damage a model takes before being destroyed.'],
      ['Ld (Leadership)', 'Roll 2D6; if the total equals or beats Ld, the Leadership / Battle-shock roll succeeds (01.06\u201301.07).'],
      ['OC (Objective Control)', 'How much weight each model contributes toward controlling an objective (14.02). Battle-shocked units have OC "-".'],
      ['R (Range)', 'Max ranged attack distance in inches, measured from closest part of firing model/frame to closest part of target.'],
      ['A (Attacks)', 'Number of attack dice gathered for this weapon.'],
      ['BS (Ballistic Skill)', 'The D6 roll needed for a ranged attack to hit. Benefit of Cover worsens BS by 1 (13.08). Unmodified 6 is a Critical Hit; unmodified 1 always fails (05.01).'],
      ['WS (Weapon Skill)', 'The D6 roll needed for a melee attack to hit.'],
      ['AP (Armour Penetration)', 'Modifies the defender\u2019s Armor Save roll (never affects Invulnerable Saves).'],
      ['D (Damage)', 'Wounds lost per failed save. Excess damage beyond a model\u2019s remaining wounds is lost (05.04).'],
      ['FNP (Feel No Pain X+)', 'Roll 1D6 per wound that would be lost (including Mortal Wounds); each X+ prevents that wound (24.12).']
    ]],
    ['Weapon Keywords (11th Edition)', [
      ['Lethal Hits (LH)', 'Critical Hit (unmodified 6) may automatically wound the target, skipping the Wound roll (24.23).'],
      ['Anti-X Y+ (AT2 / AT / AS)', 'AT2 = 2+, AT = 3+, AS = 4+. Against matching keyword targets, unmodified Y+ is a Critical Wound and triggers Devastating Wounds (24.03).'],
      ['Sustained Hits X (SH1 / SH2 / SH D3)', 'Each Critical Hit generates X additional hits (24.36).'],
      ['Devastating Wounds (DW)', 'Each Critical Wound inflicts Mortal Wounds equal to Damage (no saves), damaging at most 1 model per Critical Wound; excess Mortal Wounds do not spill over (24.10).'],
      ['Hazardous (HZ)', 'After attacking, make 1 Hazard roll (06.03) per selected Hazardous weapon: on 1\u20132, suffer 1 Mortal Wound (or 3 MW if every model in the unit is Monster/Vehicle, 24.15).'],
      ['Blast (BL)', 'Add +1 Attack per 5 target models (rounded down); cannot target engaged units unless explicitly exempt (24.05, 10.06).'],
      ['Rapid Fire (RF)', 'Adds extra attacks when the target is within half range (24.30).'],
      ['Heavy (HV)', '+1 to Hit if unengaged, not set up this turn, and no model in the unit moved more than 3" this turn (24.16).'],
      ['Melta X', 'Adds +X to Damage when the target is within half range (24.25).'],
      ['Close-Quarters / Pistol (PIS)', '[PISTOL] and [CLOSE-QUARTERS] are identical (24.07, 24.27). Allows Close-Quarters Shooting while engaged (10.06).'],
      ['Assault', 'Allows Assault Shooting after making an Advance move (10.05, 24.04).'],
      ['Ignores Cover', 'Target cannot have the Benefit of Cover against this weapon, including from Stealth or Indirect Fire (24.18).'],
      ['Indirect Fire (IND)', '3 modes (10.07): visible targets fire normally (Direct); out-of-sight targets gain Benefit of Cover and prohibit Hit re-rolls \u2014 unmodified 1\u20133 fail if stationary AND visible to a friendly unit (Spotted), or unmodified 1\u20135 fail otherwise (Blind).'],
      ['Precision (PREC)', 'Allows allocating attacks to an eligible visible Character allocation group (24.28).'],
      ['Torrent', 'Automatically hits without a Hit roll (24.37).']
    ]],
    ['Combat, Terrain & Morale (11th Edition)', [
      ['Engagement Range (03.04)', 'Within 2" horizontally (and 5" vertically) edge-to-edge of an enemy model. Any model within 2" horizontally of an enemy unit is eligible to fight it in melee (04.02).'],
      ['Benefit of Cover (13.08)', 'Worsens the attacking weapon\u2019s BS characteristic by 1 (stacks with Hit roll modifiers). Applies if every model in the target unit is Infantry/Beast/Swarm inside a terrain area OR is not fully visible along directional sightlines.'],
      ['Hidden (13.09)', 'Infantry/Beast/Swarm models inside a Dense terrain area (Ruins) whose unit did not shoot this turn or last turn can only be seen within 15" detection range.'],
      ['Obscuring & Solid Terrain (13.10\u201313.11)', 'Solid walls (3" or less) block all Line of Sight. Each Ruin footprint blocks sightlines independently unless the observing or target model is inside that specific Ruin group.'],
      ['Pile In & Consolidate (12.03, 12.08)', 'Move up to 3". Models in base contact cannot move. Consolidate modes: Ongoing, Engaging (may bring unengaged enemies into combat), or Objective Consolidation.'],
      ['Close-Quarters Shooting (10.06 & 17.03)', 'Engaged Monsters/Vehicles shoot at -1 to Hit (except Close-Quarters weapons into engaged foes) and may be shot at from outside at -1 to Hit. Blast weapons still cannot target engaged units.'],
      ['Fights First & Overrun Fights (12.04\u201312.06)', 'Charging and Fights First units alternate first, then remaining combats. Units that charged or became unengaged during Fight may make Overrun Fights.'],
      ['Battle-shock (01.07 & 08.03)', 'Units at or below Half-Strength or already Battle-shocked roll 2D6 vs Ld in the Command Phase. Failed units have OC "-", cannot be targeted by Stratagems, and cannot perform Actions.'],
      ['Power From Pain', 'Drukhari gain Pain Tokens at battle start, Command Phase, enemy unit destruction, failed Battle-shock, and Wracks destruction; spend 1 token to Empower a unit for the phase.']
    ]],
    ['Movement, Reserves, Objectives & Rules Updates v1.1', [
      ['Unit Coherency (03.03)', 'Every model must be within 2" edge-to-edge of at least 1 other model in its unit AND within 9" edge-to-edge of every other model in its unit (no 7+ model 2-link Swarm rule).'],
      ['Terrain Categories (13.03\u201313.06)', 'Exposed terrain (Craters) has 0 movement/charge penalty. Infantry/Beast/Swarm/Mobile move horizontally through Dense terrain walls at 0 penalty (cannot end inside a wall).'],
      ['Terrain Objectives & 40mm Markers (14.01\u201314.03)', 'Objectives coinciding with a Ruin or Crater use that terrain area as their footprint. Other objectives use a 40mm (0.7874" radius) circular marker with 3" horizontal control range. Secured (Sticky) objectives stay controlled until opponent OC exceeds yours at end of a phase.'],
      ['Strategic Reserves & Deep Strike (20.01\u201320.04, 24.09)', 'Up to 50% of points limit. Arrive from Battle Round 2 via Ingress Move wholly within 6" of a board edge (or anywhere with Deep Strike) and more than 8" horizontally from enemy units.'],
      ['Disembark Moves & Universal Rules Updates v1.1 (18.04\u201318.07)', 'Rapid/Tactical Disembark (3"), Combat/Emergency Disembark (6", Hazard roll per model, Battle-shocked). Per Universal Rules Updates v1.1: charge-after-Normal-move disembarks are Assault Disembark (18.06), Advance disembarks are Shock Disembark (18.07), unnamed 0CP abilities reduce Stratagem cost by 1CP, multi-use Stratagems require the Stratagem name, 12" untargetable Stratagems become 18", and unit-replacement Stratagems are once per battle.']
    ]]
  ];

  // Attach GL onto WH.data only if WH.data already exists so we never clobber registry.js initialization
  if (WH.data) {
    WH.data.GL = GL;
  }

  function addGlossaryEntry(category, term, description) {
    if (!category || !term) return;
    if (WH.data && !WH.data.GL) WH.data.GL = GL;
    var bucket = GL.find(function (entry) { return entry[0] === category; });
    if (!bucket) {
      bucket = [category, []];
      GL.push(bucket);
    }
    var existing = bucket[1].find(function (item) { return item[0] === term; });
    if (existing) {
      existing[1] = description;
    } else {
      bucket[1].push([term, description]);
    }
  }

  /* ---- Pluggable Terrain Types (11th Edition Section 13) ---- */

  var IBS_RE = /Infantry|Beast|Swarm/i;
  var DENSE_PASS_RE = /Infantry|Beast|Swarm|Mobile/i;

  function inRectSafe(p, r) {
    var G = geo();
    if (G.inRect) return G.inRect(p, r);
    if (!p || !r) return false;
    return p.x >= r.x0 - 1e-9 && p.x <= r.x1 + 1e-9 && p.y >= r.y0 - 1e-9 && p.y <= r.y1 + 1e-9;
  }

  function segBoxSafe(a, b, r) {
    var G = geo();
    if (G.segBox) return G.segBox(a, b, r);
    return false;
  }

  function wDistSafe(a, b, w) {
    var G = geo();
    if (G.wDist) return G.wDist(a, b, w);
    return 1e9;
  }

  function edSafe(a, b) {
    var G = geo();
    if (G.ed) return G.ed(a, b);
    var ra = (a && a.r) || 0;
    var rb = (b && b.r) || 0;
    return Math.max(0, Math.hypot(a.x - b.x, a.y - b.y) - ra - rb);
  }

  registerTerrainSafe('ruin', {
    name: 'Ruins',
    category: 'Dense',
    obscuring: true,
    solid: false,
    grantsCover: true,
    hiddenDetectionRange: 15,
    blocksVehicleEnd: true,
    terrainObjectiveEligible: true,
    movePenalty: function () { return 0; },
    chargePenalty: function () { return 0; },
    contains: function (p, rect) {
      return inRectSafe(p, rect);
    },
    canEndInside: function (kw, opts) {
      if (opts && opts.sky) return true;
      return !/Vehicle/i.test(kw || '');
    },
    /* Per-Ruin Obscuring (13.10): supports both 5-arg (a, b, mA, mB, group) and 3-arg (a, b, group). */
    blocksLos: function (a, b, mA, mB, group) {
      var shapes = group !== undefined ? group : (mB === undefined ? mA : null);
      if (!shapes) return false;
      var rects = Array.isArray(shapes) ? shapes : [shapes];
      if (!rects.some(function (r) { return r && segBoxSafe(a, b, r); })) return false;
      var pA = group !== undefined ? (mA || a) : a;
      var pB = group !== undefined ? (mB || b) : b;
      var aIn = rects.some(function (r) { return r && inRectSafe(pA, r); });
      var bIn = rects.some(function (r) { return r && inRectSafe(pB, r); });
      return !aIn && !bIn;
    },
    /* 15" Hidden (13.09): silent Infantry/Beast/Swarm inside a Ruin only visible within detection range. */
    isHiddenFrom: function (observerModel, targetModel, targetUnit, curTurn, ruins) {
      if (!IBS_RE.test((targetUnit && targetUnit.kw) || '')) return false;
      var lastShot = targetUnit && targetUnit.lastShotTurn != null ? targetUnit.lastShotTurn : -99;
      var silent = ((curTurn != null ? curTurn : 0) - lastShot) > 1;
      if (!silent) return false;
      var list = Array.isArray(ruins) ? ruins : [ruins];
      if (!list.some(function (r) { return r && inRectSafe(targetModel, r); })) return false;
      var detR = (targetUnit && targetUnit.detectRange) || this.hiddenDetectionRange;
      return edSafe(observerModel, targetModel) > detR + 1e-9;
    },
    /* Benefit of Cover (13.08): Infantry/Beast/Swarm inside Ruin gets -1 BS cover. */
    grantsCoverInside: function (targetModel, targetUnit, ruins) {
      if (!IBS_RE.test((targetUnit && targetUnit.kw) || '')) return false;
      var list = Array.isArray(ruins) ? ruins : [ruins];
      return list.some(function (r) { return r && inRectSafe(targetModel, r); });
    }
  });

  registerTerrainSafe('wall', {
    name: 'Solid Wall',
    category: 'Dense',
    obscuring: true,
    solid: true,
    solidHeight: 3,
    grantsCover: true,
    crossPenaltyNonInfantry: 6,
    terrainObjectiveEligible: false,
    /* Solid (13.11): supports both 5-arg (a, b, mA, mB, wall) and 3-arg (a, b, wall). */
    blocksLos: function (a, b, wallOrMA, mB, group) {
      var shapes = group !== undefined ? group : wallOrMA;
      if (!shapes) return false;
      var list = Array.isArray(shapes) ? shapes : [shapes];
      return list.some(function (w) { return w && wDistSafe(a, b, w) < 1e-9; });
    },
    /* Dense wall traversal (13.06): 0" for Infantry/Beast/Swarm/Mobile/Fly; +6" per wall group for others. */
    movePenalty: function (kw, crossedGroups) {
      var k = kw || '';
      if (/Fly/i.test(k) || DENSE_PASS_RE.test(k)) return 0;
      var n = crossedGroups != null ? crossedGroups : 1;
      return n * this.crossPenaltyNonInfantry;
    },
    chargePenalty: function (kw, crossedGroups) {
      return this.movePenalty(kw, crossedGroups);
    },
    canCross: function (model, kw) {
      var G = geo();
      if (G.isR && G.isR(model)) return /Fly/i.test(kw || '');
      return true;
    },
    canEndInside: function () {
      return false;
    }
  });

  registerTerrainSafe('crater', {
    name: 'Crater',
    category: 'Exposed',
    obscuring: false,
    solid: false,
    grantsCover: true,
    terrainObjectiveEligible: true,
    /* Exposed terrain (13.03): 0" movement and charge penalty. */
    movePenalty: function () { return 0; },
    chargePenalty: function () { return 0; },
    contains: function (p, rect) {
      return inRectSafe(p, rect);
    },
    canEndInside: function () {
      return true;
    },
    blocksLos: function () {
      return false;
    },
    grantsCoverInside: function (targetModel, targetUnit, craters) {
      if (!IBS_RE.test((targetUnit && targetUnit.kw) || '')) return false;
      var list = Array.isArray(craters) ? craters : [craters];
      return list.some(function (r) { return r && inRectSafe(targetModel, r); });
    }
  });

  /* ---- Pluggable Weapon Keywords (11th Edition Section 24) ---- */

  function hasOrder(u, code) {
    return !!(u && !u.bs && (u.ords || []).some(function (o) { return o.k === code; }));
  }

  function modelMoveDist(u, m) {
    if (!m) return 0;
    if (u && u.mv) {
      if (u.mv.moved === false) return 0;
      if (m.distMoved != null) return m.distMoved;
      if (u.mv.start && u.mv.start[m.id]) {
        var s = u.mv.start[m.id];
        return Math.hypot((m.x || 0) - (s.x || 0), (m.y || 0) - (s.y || 0));
      }
      return u.mv.moved ? 99 : 0;
    }
    return m.distMoved || 0;
  }

  function isAllMonsterVehicle(u) {
    var kw = (u && u.kw) || '';
    if (u && Array.isArray(u.models) && u.models.length) {
      return u.models.every(function (m) {
        return /Monster|Vehicle/i.test(m.ld ? (u.ldk || kw) : (u.bgk || kw));
      });
    }
    return /Monster|Vehicle/i.test(kw) && !/Infantry|Beast|Swarm|Mounted/i.test(kw);
  }

  registerKeywordSafe('SH D3', {
    label: 'Sustained Hits D3',
    pattern: /\b(?:SH|[Ss]ustained [Hh]its)\s*D3\b/g,
    shortPattern: /\bSH\s*D3\b/g,
    priority: 100,
    onHitMods: function (state) {
      state.shd = true;
    }
  });

  registerKeywordSafe('SH2', {
    label: 'Sustained Hits 2',
    pattern: /\b(?:SH2|[Ss]ustained [Hh]its\s+2)\b/g,
    shortPattern: /\bSH2\b/g,
    priority: 95,
    onHitMods: function (state) {
      state.sh = Math.max(state.sh || 0, 2);
    }
  });

  registerKeywordSafe('SH1', {
    label: 'Sustained Hits 1',
    pattern: /\b(?:SH1|[Ss]ustained [Hh]its\s+1)\b/g,
    shortPattern: /\bSH1\b/g,
    priority: 90,
    onHitMods: function (state) {
      state.sh = Math.max(state.sh || 0, 1);
    }
  });

  registerKeywordSafe('AT2', {
    label: 'Anti-Infantry 2+',
    pattern: /\bAT2\b/g,
    priority: 90,
    onWoundMods: function (state, ctx) {
      if (ctx && ctx.t && /Infantry/i.test(ctx.t.kw || '')) {
        state.anti = state.anti ? Math.min(state.anti, 2) : 2;
      }
    }
  });

  registerKeywordSafe('AT', {
    label: 'Anti-Infantry 3+',
    pattern: /\bAT\b/g,
    priority: 85,
    onWoundMods: function (state, ctx) {
      if (ctx && ctx.t && /Infantry/i.test(ctx.t.kw || '')) {
        state.anti = state.anti ? Math.min(state.anti, 3) : 3;
      }
    }
  });

  registerKeywordSafe('AS', {
    label: 'Anti-Infantry 4+',
    pattern: /\bAS\b/g,
    priority: 80,
    onWoundMods: function (state, ctx) {
      if (ctx && ctx.t && /Infantry/i.test(ctx.t.kw || '')) {
        state.anti = state.anti ? Math.min(state.anti, 4) : 4;
      }
    }
  });

  registerKeywordSafe('Anti-X', {
    label: 'Anti-X',
    pattern: /\bAnti-([A-Za-z][A-Za-z -]*?)\s+(\d)\+/gi,
    priority: 85,
    onWoundMods: function (state, ctx) {
      var kwStr = (ctx && (ctx.kwStr != null ? ctx.kwStr : (ctx.w && ctx.w.kw))) || '';
      var tgtKw = (ctx && ctx.t && ctx.t.kw) || '';
      if (!kwStr || !tgtKw) return;
      var re = /\bAnti-([A-Za-z][A-Za-z -]*?)\s+(\d)\+/gi;
      var m;
      while ((m = re.exec(kwStr)) !== null) {
        var tag = m[1].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        var val = +m[2];
        if (tag && new RegExp('\\b' + tag + '\\b', 'i').test(tgtKw)) {
          state.anti = state.anti ? Math.min(state.anti, val) : val;
        }
      }
    }
  });

  registerKeywordSafe('RF', {
    label: 'Rapid Fire',
    pattern: /\b(?:RF|[Rr]apid [Ff]ire)(?:\s*(\d+))?\b/g,
    shortPattern: /\bRF(?:\s*(\d+))?\b/g,
    format: function (match, n) {
      return n ? 'Rapid Fire ' + n : 'Rapid Fire';
    },
    priority: 70,
    parseValue: function (kwStr) {
      var m = /\b(?:RF|[Rr]apid [Ff]ire)(?:\s*(\d+))?\b/.exec(kwStr || '');
      if (!m) return 0;
      return m[1] ? +m[1] : 1;
    },
    onAttackMods: function (state, ctx) {
      var w = ctx && ctx.w;
      var u = ctx && ctx.u;
      if (!w || !state.models) return;
      var kwStr = (ctx.kwStr != null ? ctx.kwStr : w.kw) || '';
      var rfVal = this.parseValue(kwStr) || 1;
      var frOrder = hasOrder(u, 'fr') ? 1 : 0;
      state.models = state.models.map(function (entry) {
        var halfRange = w.R > 0 && entry.d <= w.R / 2 + 1e-9 ? rfVal : 0;
        return Object.assign({}, entry, { b: (entry.b || 0) + halfRange + frOrder });
      });
    }
  });

  registerKeywordSafe('BL', {
    label: 'Blast',
    pattern: /\b(?:BL|[Bb]last)\b/g,
    shortPattern: /\bBL\b/g,
    priority: 70,
    blocksEngagedTargets: true,
    onAttackMods: function (state, ctx) {
      var tm = ctx && ctx.tm != null ? ctx.tm : (state.tm || 0);
      var bonus = Math.floor(tm / 5);
      if (!bonus || !state.models) return;
      state.models = state.models.map(function (entry) {
        return Object.assign({}, entry, { b: (entry.b || 0) + bonus });
      });
    }
  });

  registerKeywordSafe('HV', {
    label: 'Heavy',
    pattern: /\b(?:HV|[Hh]eavy)\b/g,
    shortPattern: /\bHV\b/g,
    priority: 70,
    onHitMods: function (state, ctx) {
      if (!ctx || !ctx.c || ctx.c.kind !== 'shoot') return;
      var u = ctx.u;
      if (!u) return;
      var isEngaged = typeof ctx.isEngaged === 'function' ? ctx.isEngaged(u) : !!ctx.engaged;
      var arrived = !!(
        u.arrivedThisTurn ||
        (u.mv && /Deep Strike|Ingress|Disembark|Reserves/i.test(u.mv.type || ''))
      );
      var placedModels = (u.models || []).filter(function (m) { return m.placed !== false; });
      var stayedUnder3 = placedModels.every(function (m) {
        return modelMoveDist(u, m) <= 3 + 1e-9;
      });
      if (!isEngaged && !arrived && stayedUnder3) {
        state.hm = (state.hm || 0) + 1;
        state.heavyOk = true;
      }
    }
  });

  registerKeywordSafe('PIS', {
    label: 'Close-Quarters / Pistol',
    pattern: /\b(?:PIS|[Pp]istol|[Cc]lose-[Qq]uarters)\b/g,
    shortPattern: /\bPIS\b/g,
    priority: 70,
    closeQuarters: true,
    exemptFromEngagedHitPenalty: true
  });

  registerKeywordSafe('NB', {
    label: 'can target units in Engagement Range',
    pattern: /\bNB\b/g,
    priority: 70,
    exemptBlastEngaged: true
  });

  registerKeywordSafe('HZ', {
    label: 'Hazardous',
    pattern: /\b(?:HZ|[Hh]azardous)\b/g,
    shortPattern: /\bHZ\b/g,
    priority: 70,
    /* 24.15 & 06.03: Applies to both Shooting and Melee; 3 MW only if every model is Monster/Vehicle. */
    onDamageMods: function (state, ctx) {
      if (!ctx || !ctx.c || (ctx.c.kind !== 'shoot' && ctx.c.kind !== 'melee')) return;
      state.hz = isAllMonsterVehicle(ctx.u) ? 3 : 1;
      state.hzt = 2;
    }
  });

  registerKeywordSafe('LH', {
    label: 'Lethal Hits',
    pattern: /\b(?:LH|[Ll]ethal [Hh]its)\b/g,
    shortPattern: /\bLH\b/g,
    priority: 70,
    onHitMods: function (state) {
      state.lh = true;
    }
  });

  registerKeywordSafe('DW', {
    label: 'Devastating Wounds',
    pattern: /\b(?:DW|[Dd]evastating [Ww]ounds)\b/g,
    shortPattern: /\bDW\b/g,
    priority: 70,
    onWoundMods: function (state) {
      state.dw = true;
    },
    onDamageMods: function (state) {
      state.dw = true;
      state.dwNonSpilling = true;
    }
  });

  registerKeywordSafe('IND', {
    label: 'Indirect Fire',
    pattern: /\b(?:IND|[Ii]ndirect [Ff]ire)\b/g,
    shortPattern: /\bIND\b/g,
    priority: 70,
    onHitMods: function (state, ctx) {
      if (!ctx || !ctx.c || ctx.c.kind !== 'shoot') return;
      var lb = !!ctx.lb;
      var spotted = !!(ctx.indSpotted || state.indSpotted || (ctx.c && ctx.c.indSpotted));
      var mode = ctx.indMode || state.indMode || (!lb ? 'direct' : (spotted ? 'spotted' : 'blind'));
      var indirectActive = mode === 'spotted' || mode === 'blind';
      state.indMode = mode;
      state.indBlind = indirectActive;
      state.indFailMax = mode === 'blind' ? 5 : (mode === 'spotted' ? 3 : 1);
      if (indirectActive) {
        if (!state.ignoresCover) state.cv = 1;
        state.r1 = false;
        state.rha = false;
      }
    }
  });

  registerKeywordSafe('PREC', {
    label: 'Precision',
    pattern: /\b(?:PREC|[Pp]recision)\b/g,
    shortPattern: /\bPREC\b/g,
    priority: 70,
    onWoundMods: function (state, ctx) {
      state.precision = true;
      if (ctx && ctx.t) {
        state.lp = !!(ctx.t.ldr && (ctx.t.models || []).some(function (m) {
          return m.placed !== false && m.ld;
        }));
      }
    }
  });

  registerKeywordSafe('Torrent', {
    label: 'Torrent',
    pattern: /\bTorrent\b/gi,
    priority: 70,
    onHitMods: function (state) {
      state.tor = true;
    }
  });

  registerKeywordSafe('Assault', {
    label: 'Assault',
    pattern: /\bAssault\b/gi,
    priority: 70,
    allowAfterAdvance: true
  });

  registerKeywordSafe('Ignores Cover', {
    label: 'Ignores Cover',
    pattern: /\bIgnores Cover\b/gi,
    priority: 75,
    onHitMods: function (state) {
      state.ignoresCover = true;
      state.cv = 0;
      state.trueCv = 0;
    }
  });

  registerKeywordSafe('Melta', {
    label: 'Melta',
    pattern: /\bMelta(?:\s+(\d+))?\b/gi,
    priority: 70,
    parseValue: function (kwStr) {
      var m = /\bMelta\s+(\d+)\b/i.exec(kwStr || '');
      return m ? +m[1] : 0;
    },
    onAttackMods: function (state, ctx) {
      var w = ctx && ctx.w;
      if (!w) return;
      var mtX = this.parseValue(ctx.kwStr != null ? ctx.kwStr : w.kw);
      if (!mtX) return;
      state.mtX = Math.max(state.mtX || 0, mtX);
      if (state.models) {
        state.models = state.models.map(function (entry) {
          var inHalf = w.R > 0 && entry.d <= w.R / 2 + 1e-9;
          return Object.assign({}, entry, { mt: inHalf ? Math.max(entry.mt || 0, mtX) : (entry.mt || 0) });
        });
        state.mtn = state.models.filter(function (entry) { return entry.mt > 0; }).length;
      }
    },
    onDamageMods: function (state, ctx) {
      var kwStr = (ctx && (ctx.kwStr != null ? ctx.kwStr : (ctx.w && ctx.w.kw))) || '';
      var mtX = this.parseValue(kwStr);
      if (mtX) state.mtX = Math.max(state.mtX || 0, mtX);
    }
  });

  /* ---- Keyword Formatting & Pluggable Hook Runners ---- */

  function sortedKeywords() {
    var map = WH.keywords || {};
    return Object.keys(map)
      .map(function (code) { return map[code]; })
      .sort(function (a, b) {
        return (b.priority || 0) - (a.priority || 0) || b.code.length - a.code.length;
      });
  }

  function matchPattern(def, kwStr) {
    if (!kwStr || !def) return false;
    if (def.pattern instanceof RegExp) {
      def.pattern.lastIndex = 0;
      return def.pattern.test(kwStr);
    }
    return new RegExp('\\b' + def.code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b').test(kwStr);
  }

  function hasKeyword(kwStr, code) {
    var def = WH.keywords && WH.keywords[code];
    if (def) return matchPattern(def, kwStr);
    return String(kwStr || '').indexOf(code) >= 0;
  }

  function parseWeaponKeywords(kwStr) {
    var s = String(kwStr || '');
    if (!s) return [];
    return sortedKeywords().filter(function (def) {
      return matchPattern(def, s);
    });
  }

  function kwx(s) {
    var out = String(s || '');
    if (!out) return '';
    sortedKeywords().forEach(function (def) {
      if (!def.label || def.label === def.code) return;
      if (def.code === 'Melta' || def.code === 'Torrent' || def.code === 'Assault' || def.code === 'Ignores Cover') return;
      var pat = def.shortPattern instanceof RegExp ? def.shortPattern : def.pattern;
      if (pat instanceof RegExp) {
        pat.lastIndex = 0;
        out = out.replace(pat, typeof def.format === 'function' ? def.format : def.label);
      }
    });
    out = out.replace(/\bSH(\d+)\b/g, 'Sustained Hits $1');
    return out;
  }

  function formatSkill(k) {
    return (k != null && !isNaN(k)) ? k : '?';
  }

  function wfmt(w) {
    if (!w) return '';
    var kw = w.kw || '';
    var isTorrent = hasKeyword(kw, 'Torrent');
    return (
      (w.t === 'r' ? 'R' + w.R + ' ' : '') +
      'A ' + w.A + ' ' +
      (isTorrent ? 'auto-hit' : (w.t === 'r' ? 'BS ' : 'WS ') + formatSkill(w.k) + '+') +
      ' S' + w.S + ' AP' + w.AP + ' D' + w.D +
      (kw ? ' [' + kwx(kw) + ']' : '')
    );
  }

  function pf(x) {
    var w = typeof x === 'string' && WH.PW ? WH.PW(x) : x;
    if (!w) return '';
    var kw = w.kw || '';
    var isTorrent = hasKeyword(kw, 'Torrent');
    return (
      (w.t === 'r' ? 'R' + w.R + ' ' : '') +
      'A' + w.A + ' ' +
      (isTorrent ? 'auto-hit' : (w.t === 'r' ? 'BS' : 'WS') + formatSkill(w.k) + '+') +
      ' S' + w.S + ' AP' + w.AP + ' D' + w.D +
      (kw ? ' [' + kw + ']' : '')
    );
  }

  function runKeywordHook(hookName, state, ctx) {
    var kwStr = (ctx && ctx.kwStr != null)
      ? ctx.kwStr
      : (state && state.kx != null)
        ? state.kx
        : (ctx && ctx.w && ctx.w.kw) || '';
    var matched = parseWeaponKeywords(kwStr);
    matched.forEach(function (def) {
      if (typeof def[hookName] === 'function') {
        def[hookName](state, ctx);
      }
    });
    // Support arbitrary numeric SH<n> / Sustained Hits <n> tokens (e.g., SH3) in hit hook
    if (hookName === 'onHitMods' && kwStr) {
      var shRe = /\b(?:SH|[Ss]ustained [Hh]its)\s*(\d+)\b/g;
      var shMatch;
      while ((shMatch = shRe.exec(kwStr)) !== null) {
        state.sh = Math.max(state.sh || 0, +shMatch[1]);
      }
    }
    return state;
  }

  function applyKeywordAttackMods(state, ctx) {
    return runKeywordHook('onAttackMods', state, ctx);
  }

  function applyKeywordHitMods(state, ctx) {
    return runKeywordHook('onHitMods', state, ctx);
  }

  function applyKeywordWoundMods(state, ctx) {
    return runKeywordHook('onWoundMods', state, ctx);
  }

  function applyKeywordDamageMods(state, ctx) {
    return runKeywordHook('onDamageMods', state, ctx);
  }

  WH.rules = Object.assign(WH.rules, {
    GL: GL,
    addGlossaryEntry: addGlossaryEntry,
    hasKeyword: hasKeyword,
    parseWeaponKeywords: parseWeaponKeywords,
    kwx: kwx,
    wfmt: wfmt,
    pf: pf,
    applyKeywordAttackMods: applyKeywordAttackMods,
    applyKeywordHitMods: applyKeywordHitMods,
    applyKeywordWoundMods: applyKeywordWoundMods,
    applyKeywordDamageMods: applyKeywordDamageMods
  });

  if (!WH.rulesExtensions) {
    WH.rulesExtensions = WH.rules;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
