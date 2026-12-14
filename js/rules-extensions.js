// js/rules-extensions.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.rules = WH.rules || {};

  function geo() { return WH.geometry || {}; }

  function regTerrain(id, def) {
    return WH.registerTerrainType
      ? WH.registerTerrainType(id, def)
      : ((WH.terrainTypes = WH.terrainTypes || {})[id] = Object.assign({ id: id }, def));
  }

  function regKw(code, def) {
    return WH.registerKeyword
      ? WH.registerKeyword(code, def)
      : ((WH.keywords = WH.keywords || {})[code] = Object.assign({ code: code }, def));
  }

  /* ---- 11th Edition Glossary ---- */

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

  if (WH.data) WH.data.GL = GL;

  function addGlossaryEntry(category, term, description) {
    if (!category || !term) return;
    if (WH.data && !WH.data.GL) WH.data.GL = GL;
    var bucket = GL.find(function (e) { return e[0] === category; });
    if (!bucket) { bucket = [category, []]; GL.push(bucket); }
    var existing = bucket[1].find(function (item) { return item[0] === term; });
    if (existing) existing[1] = description;
    else bucket[1].push([term, description]);
  }

  /* ---- Pluggable Terrain Types (11th Edition Section 13) ---- */

  var IBS_RE = /Infantry|Beast|Swarm/i;
  var DENSE_PASS_RE = /Infantry|Beast|Swarm|Mobile/i;

  function ibsInShapes(targetModel, targetUnit, shapes) {
    if (!IBS_RE.test((targetUnit && targetUnit.kw) || '') || !shapes) return false;
    var G = geo(), list = Array.isArray(shapes) ? shapes : [shapes];
    return list.some(function (r) { return r && G.inRect && G.inRect(targetModel, r); });
  }

  regTerrain('ruin', {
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
    contains: function (p, rect) { return !!(geo().inRect && geo().inRect(p, rect)); },
    canEndInside: function (kw, opts) { return (opts && opts.sky) || !/Vehicle/i.test(kw || ''); },
    blocksLos: function (a, b, mA, mB, group) {
      var G = geo(), shapes = group !== undefined ? group : (mB === undefined ? mA : null);
      if (!shapes || !G.segBox || !G.inRect) return false;
      var rects = Array.isArray(shapes) ? shapes : [shapes];
      if (!rects.some(function (r) { return r && G.segBox(a, b, r); })) return false;
      var pA = group !== undefined ? (mA || a) : a, pB = group !== undefined ? (mB || b) : b;
      return !rects.some(function (r) { return r && (G.inRect(pA, r) || G.inRect(pB, r)); });
    },
    isHiddenFrom: function (observerModel, targetModel, targetUnit, curTurn, ruins) {
      var G = geo();
      var lastShot = targetUnit && targetUnit.lastShotTurn != null ? targetUnit.lastShotTurn : -99;
      if (((curTurn != null ? curTurn : 0) - lastShot) <= 1) return false;
      if (!ibsInShapes(targetModel, targetUnit, ruins)) return false;
      var detR = (targetUnit && targetUnit.detectRange) || this.hiddenDetectionRange;
      return !!(G.ed && G.ed(observerModel, targetModel) > detR + 1e-9);
    },
    grantsCoverInside: ibsInShapes
  });

  regTerrain('wall', {
    name: 'Solid Wall',
    category: 'Dense',
    obscuring: true,
    solid: true,
    solidHeight: 3,
    grantsCover: true,
    crossPenaltyNonInfantry: 6,
    terrainObjectiveEligible: false,
    blocksLos: function (a, b, wallOrMA, mB, group) {
      var G = geo(), shapes = group !== undefined ? group : wallOrMA;
      if (!shapes || !G.wDist) return false;
      return (Array.isArray(shapes) ? shapes : [shapes]).some(function (w) { return w && G.wDist(a, b, w) < 1e-9; });
    },
    movePenalty: function (kw, crossedGroups) {
      var k = kw || '';
      if (/Fly/i.test(k) || DENSE_PASS_RE.test(k)) return 0;
      return (crossedGroups != null ? crossedGroups : 1) * this.crossPenaltyNonInfantry;
    },
    chargePenalty: function (kw, crossedGroups) { return this.movePenalty(kw, crossedGroups); },
    canCross: function (model, kw) { return !(geo().isR && geo().isR(model)) || /Fly/i.test(kw || ''); },
    canEndInside: function () { return false; }
  });

  regTerrain('crater', {
    name: 'Crater',
    category: 'Exposed',
    obscuring: false,
    solid: false,
    grantsCover: true,
    terrainObjectiveEligible: true,
    movePenalty: function () { return 0; },
    chargePenalty: function () { return 0; },
    contains: function (p, rect) { return !!(geo().inRect && geo().inRect(p, rect)); },
    canEndInside: function () { return true; },
    blocksLos: function () { return false; },
    grantsCoverInside: ibsInShapes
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
      var s = u.mv.start && u.mv.start[m.id];
      return s ? Math.hypot((m.x || 0) - (s.x || 0), (m.y || 0) - (s.y || 0)) : (u.mv.moved ? 99 : 0);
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

  regKw('SH D3', {
    label: 'Sustained Hits D3',
    pattern: /\b(?:SH|[Ss]ustained [Hh]its)\s*D3\b/g,
    shortPattern: /\bSH\s*D3\b/g,
    priority: 100,
    onHitMods: function (state) { state.shd = true; }
  });

  [[2, 95], [1, 90]].forEach(function (pair) {
    var n = pair[0];
    regKw('SH' + n, {
      label: 'Sustained Hits ' + n,
      pattern: new RegExp('\\b(?:SH' + n + '|[Ss]ustained [Hh]its\\s+' + n + ')\\b', 'g'),
      shortPattern: new RegExp('\\bSH' + n + '\\b', 'g'),
      priority: pair[1],
      onHitMods: function (state) { state.sh = Math.max(state.sh || 0, n); }
    });
  });

  [['AT2', 2, 90], ['AT', 3, 85], ['AS', 4, 80]].forEach(function (spec) {
    regKw(spec[0], {
      label: 'Anti-Infantry ' + spec[1] + '+',
      pattern: new RegExp('\\b' + spec[0] + '\\b', 'g'),
      priority: spec[2],
      onWoundMods: function (state, ctx) {
        if (ctx && ctx.t && /Infantry/i.test(ctx.t.kw || '')) {
          state.anti = state.anti ? Math.min(state.anti, spec[1]) : spec[1];
        }
      }
    });
  });

  regKw('Anti-X', {
    label: 'Anti-X',
    pattern: /\bAnti-([A-Za-z][A-Za-z -]*?)\s+(\d)\+/gi,
    priority: 85,
    onWoundMods: function (state, ctx) {
      var kwStr = (ctx && (ctx.kwStr != null ? ctx.kwStr : (ctx.w && ctx.w.kw))) || '';
      var tgtKw = (ctx && ctx.t && ctx.t.kw) || '';
      if (!kwStr || !tgtKw) return;
      var re = /\bAnti-([A-Za-z][A-Za-z -]*?)\s+(\d)\+/gi, m;
      while ((m = re.exec(kwStr)) !== null) {
        var tag = m[1].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (tag && new RegExp('\\b' + tag + '\\b', 'i').test(tgtKw)) {
          state.anti = state.anti ? Math.min(state.anti, +m[2]) : +m[2];
        }
      }
    }
  });

  regKw('RF', {
    label: 'Rapid Fire',
    pattern: /\b(?:RF|[Rr]apid [Ff]ire)(?:\s*(\d+))?\b/g,
    shortPattern: /\bRF(?:\s*(\d+))?\b/g,
    format: function (match, n) { return n ? 'Rapid Fire ' + n : 'Rapid Fire'; },
    priority: 70,
    parseValue: function (kwStr) {
      var m = /\b(?:RF|[Rr]apid [Ff]ire)(?:\s*(\d+))?\b/.exec(kwStr || '');
      return m ? (m[1] ? +m[1] : 1) : 0;
    },
    onAttackMods: function (state, ctx) {
      var w = ctx && ctx.w, u = ctx && ctx.u;
      if (!w || !state.models) return;
      var rfVal = this.parseValue((ctx.kwStr != null ? ctx.kwStr : w.kw) || '') || 1;
      var frOrder = hasOrder(u, 'fr') ? 1 : 0;
      state.models = state.models.map(function (e) {
        return Object.assign({}, e, { b: (e.b || 0) + (w.R > 0 && e.d <= w.R / 2 + 1e-9 ? rfVal : 0) + frOrder });
      });
    }
  });

  regKw('BL', {
    label: 'Blast',
    pattern: /\b(?:BL|[Bb]last)(?:\s+(\d+))?\b/g,
    shortPattern: /\bBL(?:\s+(\d+))?\b/g,
    format: function (match, n) { return n ? 'Blast ' + n : 'Blast'; },
    priority: 70,
    blocksEngagedTargets: true,
    parseValue: function (kwStr) {
      var m = /\b(?:BL|[Bb]last)(?:\s+(\d+))?\b/.exec(kwStr || '');
      return m ? (m[1] ? +m[1] : 1) : 0;
    },
    onAttackMods: function (state, ctx) {
      var mult = this.parseValue((ctx && (ctx.kwStr != null ? ctx.kwStr : (ctx.w && ctx.w.kw))) || '') || 1;
      var bonus = mult * Math.floor((ctx && ctx.tm != null ? ctx.tm : (state.tm || 0)) / 5);
      if (bonus && state.models) {
        state.models = state.models.map(function (e) { return Object.assign({}, e, { b: (e.b || 0) + bonus }); });
      }
    }
  });

  regKw('Cleave', {
    label: 'Cleave',
    pattern: /\bCleave(?:\s+(\d+))?\b/gi,
    format: function (match, n) { return n ? 'Cleave ' + n : 'Cleave'; },
    priority: 70,
    parseValue: function (kwStr) {
      var m = /\bCleave(?:\s+(\d+))?\b/i.exec(kwStr || '');
      return m ? (m[1] ? +m[1] : 1) : 0;
    },
    onAttackMods: function (state, ctx) {
      if (!ctx || !ctx.c || ctx.c.kind !== 'melee' || ctx.c.splitTargets || !state.models) return;
      var x = this.parseValue((ctx.kwStr != null ? ctx.kwStr : (ctx.w && ctx.w.kw)) || '');
      var bonus = x * Math.floor((ctx.tm != null ? ctx.tm : (state.tm || 0)) / 5);
      if (bonus > 0) {
        state.models = state.models.map(function (e) { return Object.assign({}, e, { b: (e.b || 0) + bonus }); });
      }
    }
  });

  regKw('HV', {
    label: 'Heavy',
    pattern: /\b(?:HV|[Hh]eavy)\b/g,
    shortPattern: /\bHV\b/g,
    priority: 70,
    onHitMods: function (state, ctx) {
      var u = ctx && ctx.c && ctx.c.kind === 'shoot' ? ctx.u : null;
      if (!u) return;
      var isEngaged = typeof ctx.isEngaged === 'function' ? ctx.isEngaged(u) : !!ctx.engaged;
      var arrived = !!(u.arrivedThisTurn || (u.mv && /Deep Strike|Ingress|Disembark|Reserves/i.test(u.mv.type || '')));
      var stayedUnder3 = (u.models || []).filter(function (m) { return m.placed !== false; })
        .every(function (m) { return modelMoveDist(u, m) <= 3 + 1e-9; });
      if (!isEngaged && !arrived && stayedUnder3) {
        state.hm = (state.hm || 0) + 1;
        state.heavyOk = true;
      }
    }
  });

  regKw('PIS', {
    label: 'Close-Quarters / Pistol',
    pattern: /\b(?:PIS|[Pp]istol|[Cc]lose-[Qq]uarters)\b/g,
    shortPattern: /\bPIS\b/g,
    priority: 70,
    closeQuarters: true,
    exemptFromEngagedHitPenalty: true
  });

  regKw('NB', {
    label: 'can target units in Engagement Range',
    pattern: /\bNB\b/g,
    priority: 70,
    exemptBlastEngaged: true
  });

  regKw('HZ', {
    label: 'Hazardous',
    pattern: /\b(?:HZ|[Hh]azardous)\b/g,
    shortPattern: /\bHZ\b/g,
    priority: 70,
    onDamageMods: function (state, ctx) {
      if (!ctx || !ctx.c || (ctx.c.kind !== 'shoot' && ctx.c.kind !== 'melee')) return;
      state.hz = isAllMonsterVehicle(ctx.u) ? 3 : 1;
      state.hzt = 2;
    }
  });

  regKw('LH', {
    label: 'Lethal Hits',
    pattern: /\b(?:LH|[Ll]ethal [Hh]its)\b/g,
    shortPattern: /\bLH\b/g,
    priority: 70,
    onHitMods: function (state) { state.lh = true; }
  });

  regKw('DW', {
    label: 'Devastating Wounds',
    pattern: /\b(?:DW|[Dd]evastating [Ww]ounds)\b/g,
    shortPattern: /\bDW\b/g,
    priority: 70,
    onWoundMods: function (state) { state.dw = true; },
    onDamageMods: function (state) { state.dw = true; state.dwNonSpilling = true; }
  });

  regKw('IND', {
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

  regKw('PREC', {
    label: 'Precision',
    pattern: /\b(?:PREC|[Pp]recision)\b/g,
    shortPattern: /\bPREC\b/g,
    priority: 70,
    onWoundMods: function (state, ctx) {
      state.precision = true;
      if (ctx && ctx.t) {
        state.lp = !!(ctx.t.ldr && (ctx.t.models || []).some(function (m) { return m.placed !== false && m.ld; }));
      }
    }
  });

  regKw('Torrent', {
    label: 'Torrent',
    pattern: /\bTorrent\b/gi,
    priority: 70,
    onHitMods: function (state) { state.tor = true; }
  });

  regKw('Assault', {
    label: 'Assault',
    pattern: /\bAssault\b/gi,
    priority: 70,
    allowAfterAdvance: true
  });

  regKw('Ignores Cover', {
    label: 'Ignores Cover',
    pattern: /\bIgnores Cover\b/gi,
    priority: 75,
    onHitMods: function (state) {
      state.ignoresCover = true;
      if (!state.hasStealth) { state.cv = 0; state.trueCv = 0; }
    }
  });

  regKw('Melta', {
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
        state.models = state.models.map(function (e) {
          return Object.assign({}, e, { mt: w.R > 0 && e.d <= w.R / 2 + 1e-9 ? Math.max(e.mt || 0, mtX) : (e.mt || 0) });
        });
        state.mtn = state.models.filter(function (e) { return e.mt > 0; }).length;
      }
    },
    onDamageMods: function (state, ctx) {
      var mtX = this.parseValue((ctx && (ctx.kwStr != null ? ctx.kwStr : (ctx.w && ctx.w.kw))) || '');
      if (mtX) state.mtX = Math.max(state.mtX || 0, mtX);
    }
  });

  /* ---- Keyword Formatting & Hook Runners ---- */

  function sortedKeywords() {
    var map = WH.keywords || {};
    return Object.keys(map).map(function (code) { return map[code]; })
      .sort(function (a, b) { return (b.priority || 0) - (a.priority || 0) || b.code.length - a.code.length; });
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
    return def ? matchPattern(def, kwStr) : String(kwStr || '').indexOf(code) >= 0;
  }

  function parseWeaponKeywords(kwStr) {
    var s = String(kwStr || '');
    return s ? sortedKeywords().filter(function (def) { return matchPattern(def, s); }) : [];
  }

  function kwx(s) {
    var out = String(s || '');
    if (!out) return '';
    sortedKeywords().forEach(function (def) {
      if (!def.label || def.label === def.code) return;
      if (/^(Melta|Torrent|Assault|Ignores Cover)$/.test(def.code)) return;
      var pat = def.shortPattern instanceof RegExp ? def.shortPattern : def.pattern;
      if (pat instanceof RegExp) {
        pat.lastIndex = 0;
        out = out.replace(pat, typeof def.format === 'function' ? def.format : def.label);
      }
    });
    return out.replace(/\bSH(\d+)\b/g, 'Sustained Hits $1');
  }

  function fmtWeapon(w, compact) {
    if (!w) return '';
    var kw = w.kw || '', sp = compact ? '' : ' ';
    var skill = hasKeyword(kw, 'Torrent')
      ? 'auto-hit'
      : (w.t === 'r' ? 'BS' : 'WS') + sp + ((w.k != null && !isNaN(w.k)) ? w.k : '?') + '+';
    return (w.t === 'r' ? 'R' + w.R + ' ' : '') +
      'A' + sp + w.A + ' ' + skill +
      ' S' + w.S + ' AP' + w.AP + ' D' + w.D +
      (kw ? ' [' + (compact ? kw : kwx(kw)) + ']' : '');
  }

  function wfmt(w) { return fmtWeapon(w, false); }
  function pf(x) { return fmtWeapon(typeof x === 'string' && WH.PW ? WH.PW(x) : x, true); }

  function runKeywordHook(hookName, state, ctx) {
    var kwStr = (ctx && ctx.kwStr != null)
      ? ctx.kwStr
      : (state && state.kx != null ? state.kx : (ctx && ctx.w && ctx.w.kw) || '');
    parseWeaponKeywords(kwStr).forEach(function (def) {
      if (typeof def[hookName] === 'function') def[hookName](state, ctx);
    });
    if (hookName === 'onHitMods' && kwStr) {
      var shRe = /\b(?:SH|[Ss]ustained [Hh]its)\s*(\d+)\b/g, m;
      while ((m = shRe.exec(kwStr)) !== null) state.sh = Math.max(state.sh || 0, +m[1]);
    }
    return state;
  }

  Object.assign(WH.rules, {
    GL: GL,
    addGlossaryEntry: addGlossaryEntry,
    isAllMonsterVehicle: isAllMonsterVehicle,
    hasKeyword: hasKeyword,
    parseWeaponKeywords: parseWeaponKeywords,
    kwx: kwx,
    wfmt: wfmt,
    pf: pf,
    applyKeywordAttackMods: function (s, c) { return runKeywordHook('onAttackMods', s, c); },
    applyKeywordHitMods: function (s, c) { return runKeywordHook('onHitMods', s, c); },
    applyKeywordWoundMods: function (s, c) { return runKeywordHook('onWoundMods', s, c); },
    applyKeywordDamageMods: function (s, c) { return runKeywordHook('onDamageMods', s, c); }
  });

  WH.rulesExtensions = WH.rulesExtensions || WH.rules;
})(typeof globalThis !== 'undefined' ? globalThis : window);
