// js/ai/deathguard.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  /* ============================================================================
   * 1. DEATH GUARD COMPETITIVE UNIT BUCKETS
   * Role tables are registered centrally by js/factions/deathguard.js.
   * ============================================================================ */

  var CONTAGION_VECTOR_RE = /^(Foetid Bloat-drone|Myphitic Blight-haulers|Daemon Prince of Nurgle with Wings|Mortarion|Plague Drones|Chaos Spawn|Nurglings)$/;
  var HEAVY_HAMMER_RE = /^(Mortarion|Deathshroud Terminators|Blightlord Terminators|Typhus|Lord of Contagion|Daemon Prince of Nurgle|Daemon Prince of Nurgle with Wings|Defiler|Rotigus|Great Unclean One)$/;
  var AFFLICTION_TAGGER_RE = /^(Plague Marines|Helbrute)$/;
  var AFFLICTION_PAYOFF_RE = /^(Deathshroud Terminators|Blightlord Terminators|Plagueburst Crawler|Foetid Bloat-drone with Heavy Blight Launcher|Myphitic Blight-haulers|Chaos Predator Annihilator|Chaos Predator Destructor|Defiler|Mortarion|Rotigus)$/;
  var ANTI_TANK_SHOOT_RE = /^(Myphitic Blight-haulers|Chaos Predator Annihilator|Chaos Land Raider|Plagueburst Crawler|Helbrute|Defiler)$/;
  var EPIC_CHALLENGE_CHAR_RE = /^(Mortarion|Typhus|Lord of Contagion|Daemon Prince of Nurgle|Daemon Prince of Nurgle with Wings|Great Unclean One)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 9 DETACHMENTS COVERED)
   * ============================================================================ */

  var plagueTideProfile = {
    label: 'Plague Tide (Virulent Vectorium / Flyblown / Shamblerot)',
    preferredDetachments: ['Virulent Vectorium', 'Flyblown Host', 'Shamblerot Vectorium'],
    roleWeights: { hybrid: 1.45, melee: 1.32, screen: 1.3, transport: 1.28, artillery: 1.15, gunline: 1.08, aircraft: 0.9 },
    advanceBias: 1.15,
    stageInCover: 1.15,
    objectiveBias: 1.45,
    deploy: {
      forwardUnits: ['Plague Marines', 'Chaos Rhino', 'Foetid Bloat-drone', 'Typhus', 'Mortarion', 'Daemon Prince of Nurgle', 'Chaos Spawn', 'Myphitic Blight-haulers'],
      backlineUnits: ['Plagueburst Crawler', 'Foetid Bloat-drone with Heavy Blight Launcher', 'Chaos Predator Destructor', 'Death Guard Cultists', 'Miasmic Malignifier'],
      screenUnits: ['Poxwalkers', 'Nurglings', 'Death Guard Cultists'],
      reservesUnits: ['Deathshroud Terminators', 'Blightlord Terminators'],
      preferRuinsFor: ['Plague Marines', 'Blightlord Terminators', 'Tallyman'],
      transportPairs: {
        'Chaos Rhino': ['Plague Marines', 'Biologus Putrifier', 'Foul Blightspawn', 'Malignant Plaguecaster', 'Plague Surgeon', 'Lord of Poxes', 'Icon Bearer', 'Noxious Blightbringer'],
        'Chaos Land Raider': ['Deathshroud Terminators', 'Blightlord Terminators', 'Plague Marines']
      }
    },
    command: { useSevenFoldChant: true, useTaintedNarthecium: true },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteArtilleryBelowDist: 11, kiteGunlineBelowDist: 9, coverAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, clearScreensMultiplier: 1.35, targetPriority: ['Infantry', 'Battleline', 'Character', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Foul Blightspawn', 'Mortarion', 'Typhus', 'Lord of Contagion', 'Deathshroud Terminators', 'Daemon Prince of Nurgle', 'Foetid Bloat-drone', 'Plague Marines', 'Chaos Spawn', 'Poxwalkers']
    }
  };

  var mortarionsHammerProfile = {
    label: "Mortarion's Hammer (Daemon Engines, Blast & Artillery)",
    preferredDetachments: ["Mortarion's Hammer", 'Contagion Engines'],
    roleWeights: { gunline: 1.5, artillery: 1.48, hybrid: 1.35, melee: 1.18, transport: 1.1, screen: 1.12, aircraft: 0.9 },
    advanceBias: 0.9,
    stageInCover: 1.15,
    objectiveBias: 1.15,
    deploy: {
      forwardUnits: ['Myphitic Blight-haulers', 'Foetid Bloat-drone', 'Defiler', 'Helbrute', 'Daemon Prince of Nurgle', 'Mortarion', 'Lord of Virulence', 'Chaos Rhino', 'Plague Marines'],
      backlineUnits: ['Plagueburst Crawler', 'Foetid Bloat-drone with Heavy Blight Launcher', 'Chaos Predator Annihilator', 'Chaos Predator Destructor', 'Tallyman', 'Death Guard Cultists'],
      screenUnits: ['Poxwalkers', 'Death Guard Cultists', 'Nurglings'],
      reservesUnits: ['Deathshroud Terminators'],
      preferRuinsFor: ['Plague Marines', 'Lord of Virulence', 'Blightlord Terminators'],
      transportPairs: {
        'Chaos Rhino': ['Plague Marines', 'Biologus Putrifier', 'Malignant Plaguecaster', 'Foul Blightspawn'],
        'Chaos Land Raider': ['Deathshroud Terminators', 'Blightlord Terminators', 'Plague Marines']
      }
    },
    command: { useSevenFoldChant: true, useTaintedNarthecium: true },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 10, coverAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.0, clearScreensMultiplier: 1.3, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Mortarion', 'Defiler', 'Daemon Prince of Nurgle', 'Foetid Bloat-drone', 'Deathshroud Terminators', 'Helbrute', 'Typhus', 'Plague Marines']
    }
  };

  var deathLordsChosenProfile = {
    label: "Death Lord's Chosen (Terminator Spearhead & Champions)",
    preferredDetachments: ["Death Lord's Chosen", 'Champions of Contagion', 'Paragons of Putrescence'],
    roleWeights: { melee: 1.52, hybrid: 1.44, transport: 1.28, screen: 1.08, gunline: 1.02, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.05,
    stageInCover: 1.18,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: ['Mortarion', 'Daemon Prince of Nurgle', 'Daemon Prince of Nurgle with Wings', 'Chaos Land Raider', 'Foetid Bloat-drone', 'Plague Marines', 'Chaos Rhino', 'Blightlord Terminators'],
      backlineUnits: ['Plagueburst Crawler', 'Foetid Bloat-drone with Heavy Blight Launcher', 'Death Guard Cultists'],
      screenUnits: ['Poxwalkers', 'Nurglings', 'Death Guard Cultists'],
      reservesUnits: ['Deathshroud Terminators', 'Blightlord Terminators', 'Lord of Contagion', 'Typhus'],
      preferRuinsFor: ['Plague Marines', 'Blightlord Terminators', 'Deathshroud Terminators'],
      transportPairs: {
        'Chaos Land Raider': ['Deathshroud Terminators', 'Blightlord Terminators', 'Lord of Contagion', 'Typhus', 'Plague Marines'],
        'Chaos Rhino': ['Plague Marines', 'Foul Blightspawn', 'Biologus Putrifier', 'Plague Surgeon', 'Lord of Poxes']
      }
    },
    command: { useSevenFoldChant: true, useTaintedNarthecium: true },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteArtilleryBelowDist: 11, kiteGunlineBelowDist: 9, coverAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.4, targetPriority: ['Elite', 'Character', 'Vehicle', 'Monster', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Foul Blightspawn', 'Mortarion', 'Lord of Contagion', 'Typhus', 'Deathshroud Terminators', 'Blightlord Terminators', 'Daemon Prince of Nurgle with Wings', 'Daemon Prince of Nurgle', 'Plague Marines']
    }
  };

  var tallybandSummonersProfile = {
    label: 'Tallyband Summoners (Plague Legions & Contagion Surge)',
    preferredDetachments: ['Tallyband Summoners', 'Paragons of Putrescence'],
    roleWeights: { melee: 1.5, hybrid: 1.45, screen: 1.25, gunline: 1.0, artillery: 1.0, transport: 1.0, aircraft: 0.9 },
    advanceBias: 1.25,
    stageInCover: 1.0,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: ['Rotigus', 'Great Unclean One', 'Mortarion', 'Daemon Prince of Nurgle', 'Daemon Prince of Nurgle with Wings', 'Plaguebearers', 'Plague Drones', 'Beasts of Nurgle', 'Foetid Bloat-drone'],
      backlineUnits: ['Plagueburst Crawler', 'Foetid Bloat-drone with Heavy Blight Launcher', 'Death Guard Cultists'],
      screenUnits: ['Nurglings', 'Poxwalkers', 'Death Guard Cultists'],
      reservesUnits: ['Deathshroud Terminators', 'Plaguebearers', 'Beasts of Nurgle'],
      preferRuinsFor: ['Plague Marines', 'Plaguebearers'],
      transportPairs: {
        'Chaos Land Raider': ['Deathshroud Terminators', 'Plague Marines'],
        'Chaos Rhino': ['Plague Marines', 'Foul Blightspawn', 'Biologus Putrifier']
      }
    },
    command: { useSevenFoldChant: true, useTaintedNarthecium: true },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 11, kiteArtilleryBelowDist: 11, kiteGunlineBelowDist: 9, daemonAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, clearScreensMultiplier: 1.35, targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Rotigus', 'Mortarion', 'Great Unclean One', 'Daemon Prince of Nurgle with Wings', 'Daemon Prince of Nurgle', 'Deathshroud Terminators', 'Plague Drones', 'Beasts of Nurgle', 'Plaguebearers', 'Foetid Bloat-drone']
    }
  };

  var PROFILES = {
    'default': plagueTideProfile,
    'plague-tide': plagueTideProfile,
    'mortarions-hammer': mortarionsHammerProfile,
    'death-lords-chosen': deathLordsChosenProfile,
    'tallyband-summoners': tallybandSummonersProfile
  };

  /* ============================================================================
   * 3. DEATH GUARD CONTAGION & TACTICAL HELPERS
   * ============================================================================ */

  function isTargetAfflicted(t, C, cur) {
    var R = rules();
    var h = R.getFactionHooks ? R.getFactionHooks('deathguard') : null;
    if (h && typeof h.isAfflicted === 'function') {
      var compat = AI.mkFactionHookCtx(C);
      if (Array.isArray(cur)) {
        compat.units = (C.units || []).map(function (z) {
          return z.status === 'placed' ? Object.assign({}, z, { models: AI.liveModelsOf(z, cur) }) : z;
        });
      }
      return !!h.isAfflicted(t, compat);
    }
    if (!t || t.status !== 'placed') return false;
    if (t.inf != null && C.tNo <= t.inf + 1) return true;
    var round = (C.bt && C.bt.round) || 1;
    var baseR = round < 2 ? 3 : round < 3 ? 6 : 9;
    return (C.units || []).some(function (x) {
      return x.p === 1 - t.p && x.status === 'placed' && AI.unitDist(x, t, cur) <= baseR + 1e-9;
    });
  }

  function hasTorrentRanged(u, C) {
    var R = rules();
    return (R.WPof ? R.WPof(u, C) : (u.wps || [])).some(function (w) {
      return w.t === 'r' && /\bTorrent\b/i.test(w.kw || '');
    });
  }

  function canFallBackAndAct(u, C) {
    if (!u) return false;
    if ((u.name || '').indexOf('Foetid Bloat-drone') === 0) return true;
    return !!(AI.hasDet(C.arm && C.arm[u.p], 'Contagion Engines') && u.name === 'Myphitic Blight-haulers');
  }

  function pickPreferredDgPrey(u, C, c0, cur) {
    var uName = u.name || '';
    var armSide = C.arm && C.arm[u.p];
    var wantsArmor = ANTI_TANK_SHOOT_RE.test(uName) || /^(Deathshroud Terminators|Mortarion|Lord of Contagion|Defiler)$/.test(uName);
    var wantsAfflicted = (AI.hasDet(armSide, "Death Lord's Chosen") && /Terminator/i.test(u.kw || '')) ||
      (AI.hasDet(armSide, 'Champions of Contagion') && /Character/i.test(u.kw || '')) ||
      (AI.hasDet(armSide, "Mortarion's Hammer") && /Vehicle/i.test(u.kw || ''));

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.78;
      if (wantsAfflicted && isTargetAfflicted(t, C, cur)) mult *= 0.78;
      if (uName === 'Poxwalkers' && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 1.55;
      if (uName === 'Poxwalkers' && /Infantry/i.test(kw)) mult *= 0.8;
      if (onObj) mult *= 0.82;
      return mult;
    });
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS INTO js/ai/general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Cultists -> Poxwalkers -> Plagueburst Crawler) ---- */
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        'Death Guard Cultists',
        function (x) { return x.name === 'Poxwalkers' && !x.ldr; },
        'Plagueburst Crawler'
      ]);
    },

    /* ---- Deployment: Transport Embarkation Matching ---- */
    canEmbark: function (u, t) {
      if (!u || !t) return false;
      var uName = u.name || '', tName = t.name || '';
      if (tName === 'Chaos Rhino') {
        if (/Terminator/i.test(u.kw || '')) return false;
        return uName === 'Plague Marines' ||
          /^(Biologus Putrifier|Foul Blightspawn|Malignant Plaguecaster|Plague Surgeon|Lord of Poxes|Icon Bearer|Noxious Blightbringer|Tallyman)$/.test(uName);
      }
      if (tName === 'Chaos Land Raider') {
        return /^(Deathshroud Terminators|Blightlord Terminators|Plague Marines|Lord of Contagion|Typhus)$/.test(uName);
      }
      return false;
    },

    /* ---- Deployment: Backline Artillery/Tanks, Miasmic Malignifier & Forward Staging ---- */
    deployAnchor: function (u, rect, C) {
      var uName = u.name || '';
      if (/^(Plagueburst Crawler|Chaos Predator|Foetid Bloat-drone with Heavy Blight Launcher)/.test(uName)) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Plagueburst|Chaos Predator|Foetid Bloat-drone with Heavy)/, { baseSpread: 7, stepSpread: 4, inset: 3 });
      }
      if (uName === 'Miasmic Malignifier') {
        var dw = AI.isLongEdgeMap(rect);
        var pt = dw
          ? { x: (rect.x0 + rect.x1) / 2, y: C.p === 1 ? rect.y1 - 3.5 : rect.y0 + 3.5 }
          : { x: C.p === 1 ? rect.x1 - 3.5 : rect.x0 + 3.5, y: (rect.y0 + rect.y1) / 2 };
        return AI.clampZ(pt, rect.x0, rect.y0, rect.x1, rect.y1);
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, {
        edgeInset: 2.0,
        useRuins: !/Poxwalkers|Cultists/.test(uName)
      });
    },

    /* ---- Command Phase: Contagion Report, Seven-fold Chant & Tainted Narthecium ---- */
    onCommand: function (C, A, info) {
      var armSide = C.arm && C.arm[C.p];
      var plague = (armSide && armSide.plague) || 'Skullsquirm Blight';
      var round = (C.bt && C.bt.round) || 1;
      var baseRange = round < 2 ? 3 : round < 3 ? 6 : 9;

      var afflicted = (C.units || []).filter(function (t) {
        return t.p !== C.p && t.status === 'placed' && (t.models || []).length && isTargetAfflicted(t, C);
      });
      if (afflicted.length) {
        info.lines.push(
          'Nurgle\u2019s Gift (' + plague + ', base Contagion ' + baseRange + '"): Afflicted enemies: ' +
          afflicted.map(function (t) { return t.label; }).join(', ') + '.'
        );
      }

      if (typeof A.tally === 'function') {
        info.mine
          .filter(function (x) { return (x.models || []).length && AI.hasU(x, 'Tallyman') && x.sfc !== C.tNo; })
          .forEach(function (x) {
            var r = A.tally(x);
            if (r) {
              info.dice.push({ l: 'The Seven-fold Chant 2D6: ' + x.label, v: [r.a, r.b], ok: r.ok });
              info.lines.push('The Seven-fold Chant (' + x.label + '): rolled ' + (r.a + r.b) + (r.ok ? ' (7+): +1 CP!' : ' (needs 7+): no CP.'));
            }
          });
      }

      if (typeof A.surgRes === 'function') {
        info.mine
          .filter(function (x) { return x.ldr === 'Plague Surgeon' && x.sr !== C.tNo && AI.bgAliveOf(x) < AI.bgStartOf(x); })
          .forEach(function (x) {
            var n = A.surgRes(x);
            info.lines.push(
              'Tainted Narthecium (' + x.label + '): ' +
              (n ? '1 destroyed Plague Marine rises (' + (AI.bgAliveOf(x) + n) + '/' + AI.bgStartOf(x) + ').' : 'no legal space to return a model.')
            );
          });
      }
    },

    /* ---- Movement Ordering: Transports -> Contagion Vectors & Daemon Auras -> Hammers -> Plague Surgeon ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (/^(Mortarion|Rotigus|Great Unclean One|Daemon Prince of Nurgle)$/.test(u.name || '')) return 2;
        if (CONTAGION_VECTOR_RE.test(u.name || '')) return 3;
        if (HEAVY_HAMMER_RE.test(u.name || '') || u.name === 'Plague Marines') return 4;
        if (u.name === 'Poxwalkers' || u.name === 'Plaguebearers') return 5;
        if (u.name === 'Plague Surgeon') return 7;
        return 6;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Land Raider Assault Ramp vs Chaos Rhino Delivery ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var mvCfg = (profile && profile.movement) || {};
      var baseDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 12;
      var cMove = R.Mof ? (R.Mof(c, C) || 5) : 5;

      if (state.moved) {
        if ((state.assaultDisembark || tr.name === 'Chaos Land Raider') && (state.enemyDist <= 13 || state.objWithin(10))) return true;
        if (tr.name === 'Chaos Rhino') {
          if (state.objWithin(3.2)) return true;
          if (state.enemyDist <= 12 && (hasTorrentRanged(c, C) || AI.dmgOf(tr) >= 5)) return true;
        }
        return false;
      }

      if (tr.name === 'Chaos Land Raider') return state.enemyDist <= 9 || state.objWithin(7);
      if (tr.name === 'Chaos Rhino') return state.enemyDist <= Math.max(baseDist, 3 + cMove + 6) || state.objWithin(3 + cMove + 2);
      return false;
    },

    /* ---- Movement: Contagion Projection, Worldblight Sticky Push, Mortarion Dive & Surgeon Escort ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (AI.visT(u, 0, curCtx).length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 5) : 5;
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];

      if (uName === 'Miasmic Malignifier' || Mv <= 0) return { stay: true };

      // 1. Solo Plague Surgeon shadows wounded Death Guard Infantry Characters for Diseased Healing (3")
      if (!state.isAnchor && uName === 'Plague Surgeon') {
        var woundedChar = (C.units || [])
          .filter(function (z) {
            return z.p === u.p && z.id !== u.id && z.status === 'placed' &&
              /Infantry/i.test(z.kw || '') && /Character/i.test(z.kw || '') && AI.dmgOf(z) > 0;
          })
          .sort(function (a, b) { return AI.dmgOf(b) - AI.dmgOf(a); })[0];
        if (woundedChar) {
          var wCen = G.cen({ models: AI.liveModelsOf(woundedChar, liveCur) });
          return { target: wCen, stopDist: 2.6, adv: G.dist(state.c0, wCen) > Mv + 2.6, skipStage: true, label: woundedChar.label + ' (Diseased Healing escort)' };
        }
      }

      var stickyDone = AI.hasDet(armSide, 'Virulent Vectorium') && AI.onStickySafeObj(u, curCtx, liveCur);

      // 2. Plagueburst Crawler: artillery holds backline when outside 11" and shooting
      if (uName === 'Plagueburst Crawler') {
        if (AI.minEnemyDist(u, curCtx, liveCur) > 11 && R.WPof && R.WPof(u, curCtx).some(function (w) {
          return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
        })) {
          return { stay: true };
        }
        return null;
      }

      // 3. Loaded Chaos Land Raider: Normal Move preserves Assault Ramp & 4x Soulshatter Lascannons
      if (state.hasCargo && uName === 'Chaos Land Raider') {
        var lrPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        var lrObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var goLrObj = !!(lrObj && G.dist(state.c0, lrObj) <= (lrPrey ? lrPrey.edgeD : 999) * 1.1);
        var destLr = goLrObj ? lrObj : (lrPrey ? lrPrey.cen : null);
        if (destLr) {
          return {
            target: destLr, toObj: goLrObj, adv: false, stopDist: goLrObj ? 0 : 7.5, skipStage: true,
            label: goLrObj ? ('Objective ' + (objs.indexOf(destLr) + 1) + ' (Assault Ramp)') : (lrPrey.unit.label + ' (Assault Ramp)')
          };
        }
      }

      // 4. Loaded Chaos Rhino: deliver Plague Marines onto midboard Objectives
      if (state.hasCargo && uName === 'Chaos Rhino') {
        var rhObj = AI.nearestOpenObj(state.c0, state.openObjs) || (AI.mids(curCtx)[0] || null);
        var rhPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        var destRh = rhObj || (rhPrey ? rhPrey.cen : null);
        if (destRh) {
          return {
            target: destRh, toObj: !!rhObj,
            adv: G.dist(state.c0, destRh) > (Mv + 4) && AI.minEnemyDist(u, curCtx, liveCur) > 18,
            stopDist: rhObj ? 0 : 8, skipStage: true,
            label: rhObj ? ('Objective ' + (objs.indexOf(rhObj) + 1) + ' (Plague Marine delivery)') : 'midboard delivery'
          };
        }
      }

      // 5. Empty Chaos Rhino: project Contagion or contest open Objectives
      if (uName === 'Chaos Rhino' && !state.hasCargo && (!state.hold || stickyDone)) {
        var openO = AI.nearestOpenObj(state.c0, state.openObjs);
        if (openO) {
          return {
            target: openO, toObj: true, adv: !canSeeEnemy && G.dist(state.c0, openO) > Mv,
            stopDist: 0, skipStage: true, overrideHold: stickyDone,
            label: 'Objective ' + (objs.indexOf(openO) + 1) + ' (Contagion hull)'
          };
        }
      }

      // 6. Nurglings: push within 6" for Mischief Makers (-1 melee Hit) & Contagion
      if (uName === 'Nurglings' && !state.isAnchor) {
        var nPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        if (nPrey) {
          return { target: nPrey.cen, toObj: false, adv: nPrey.edgeD > (Mv + 5), stopDist: 3.5, skipStage: true, label: nPrey.unit.label + ' (Mischief Makers -1 melee Hit screen)' };
        }
      }

      // 7. Mortarion: close within 6" for Host of Plagues while keeping shooting + Charge
      if (uName === 'Mortarion' && (!state.hold || stickyDone)) {
        var mPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        if (mPrey) {
          var mChNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, mPrey.unit);
          return {
            target: mPrey.cen, toObj: false, adv: false, stopDist: 3.5, skipStage: true, overrideHold: stickyDone,
            label: mPrey.unit.label + (mChNeed <= 8 ? ' (Host of Plagues + Charge)' : ' (Host of Plagues dive)')
          };
        }
      }

      // 8. Poxwalkers & Plaguebearers: flood Objectives / Contagion
      if ((uName === 'Poxwalkers' || uName === 'Plaguebearers') && !state.isAnchor && (!state.hold || stickyDone)) {
        var openPox = AI.nearestOpenObj(state.c0, state.openObjs);
        var poxPrey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        var dPO = openPox ? G.dist(state.c0, openPox) : Infinity;
        var dPE = poxPrey ? poxPrey.edgeD : Infinity;
        var goPO = !!(openPox && dPO <= dPE * 1.45);
        var targetP = goPO ? openPox : (poxPrey ? poxPrey.cen : null);
        if (targetP) {
          var chNeedP = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, poxPrey ? poxPrey.unit : null);
          return {
            target: targetP, toObj: goPO, adv: chNeedP > 7.5 && (goPO ? dPO > Mv : dPE > (Mv + 7)),
            stopDist: goPO ? 0 : 2.5, overrideHold: stickyDone,
            label: goPO ? ('Objective ' + (objs.indexOf(openPox) + 1) + ' (horde flood)') : (poxPrey.unit.label + ' (Contagion swarm)')
          };
        }
      }

      // 9. Core Death Guard Bricks, Daemon Engines, Terminators & Plague Legions
      var uRole = state.role || AI.unitRole11e(u, curCtx);
      if (!state.isAnchor && (!state.hold || stickyDone) && uRole !== 'gunline' && uRole !== 'artillery') {
        var prey = pickPreferredDgPrey(u, curCtx, state.c0, liveCur);
        var openObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var inChargeWindow = chNeed <= (chLim - 0.5);

        var goObj = !!(openObj && (!inChargeWindow || dO <= dE) && dO <= dE * (profile.objectiveBias || 1.25));
        var Q = goObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        var hasValuableShooting = AFFLICTION_TAGGER_RE.test(uName) ||
          /^(Blightlord Terminators|Defiler|Rotigus|Great Unclean One|Plague Drones)$/.test(uName) ||
          hasTorrentRanged(u, curCtx);

        var wantsAdv = !inChargeWindow && (
          (!canSeeEnemy && !hasValuableShooting) ||
          (goObj && dO > Mv && dO <= (Mv + 4) && !canSeeEnemy) ||
          (!hasValuableShooting && dE > (Mv + chLim + 2))
        );

        return {
          target: Q, toObj: goObj, adv: wantsAdv,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goObj
            ? ('Objective ' + (objs.indexOf(openObj) + 1) + (stickyDone ? ' (expanding Worldblight)' : ''))
            : (prey.unit.label + (inChargeWindow ? ' (Contagion + Charge)' : ' (Contagion advance)'))
        };
      }
      return null;
    },

    /* ---- Movement: Preserve Charges & Affliction-Tagger Shooting ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 5) : 5;
      var chLim = HOOKS.chargeLimit(u, 9, C, profile);
      if (AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= (chLim - 0.5) && !/^(Death Guard Cultists|Plagueburst Crawler|Chaos Predator)/.test(u.name || '')) {
        return { adv: false };
      }
      if (advState.adv && AFFLICTION_TAGGER_RE.test(u.name || '') && AI.minEnemyDist(u, C, C.all) <= (Mv + 24)) {
        return { adv: false };
      }
      return null;
    },

    /* ---- Movement: Shamblerot Vectorium Free Advance Re-Roll for Poxwalkers ---- */
    shouldRerollAdvance: function (u, rawRoll, C) {
      if (u.name === 'Poxwalkers' && AI.hasDet(C.arm && C.arm[u.p], 'Shamblerot Vectorium') && rawRoll <= 3) {
        return { label: 'Numberless Horde (Shamblerot)' };
      }
      return false;
    },

    /* ---- Movement Candidate Filtering: Rotigus/GUO 6" Daemon Aura & DP/Malignifier 6" Cover Aura ---- */
    filterMoveCandidates: function (u, cand, state, C, profile) {
      var liveCur = state.cur || C.all;
      if (/Daemon/i.test(u.kw || '') && !/^(Rotigus|Great Unclean One)$/.test(u.name || '')) {
        var daemonModels = AI.findAuraModels(C, u.p, /^(Rotigus|Great Unclean One)$/, liveCur, u.id);
        var dAura = (profile && profile.movement && profile.movement.daemonAuraRange) || 6;
        var res = AI.keepWithinAura(u, cand, state, daemonModels, dAura, 2.0);
        if (res !== cand) return res;
      }
      if (!/^(Daemon Prince of Nurgle|Miasmic Malignifier)$/.test(u.name || '')) {
        var coverModels = AI.findAuraModels(C, u.p, /^(Daemon Prince of Nurgle|Miasmic Malignifier)$/, liveCur, u.id);
        var cAura = (profile && profile.movement && profile.movement.coverAuraRange) || 6;
        return AI.keepWithinAura(u, cand, state, coverModels, cAura, 1.5);
      }
      return cand;
    },

    /* ---- Shared Ordered Fall Back Hook: Bloat-Drones & Contagion Engines Blight-Haulers ---- */
    wantsFallBack: function (u, engEns, curCtx) {
      var R = rules();
      if (!canFallBackAndAct(u, curCtx)) return false;
      if (!(/Fly/i.test(u.kw || '') || u.name === 'Myphitic Blight-haulers')) return false;
      var wantsOut = u.name !== 'Foetid Bloat-drone' || engEns.some(function (e) { return R.fst && R.fst(e, curCtx); });
      if (!wantsOut) return false;
      return {
        dists: u.name === 'Foetid Bloat-drone' ? [3.5, 4.5, 5.5] : [6.5, 8.0, 5.0, 4.0],
        note: u.label + ' executes Ordered Fall Back (eligible to shoot & charge).'
      };
    },

    /* ---- Shared 11e Reinforcements Hook: Drop Terminators onto Afflicted Prey ---- */
    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      var G = geo();
      var objs = (arrCtx.terrain && arrCtx.terrain.obj) || [];
      var cc0 = AI.ctrlOf(arrCtx);
      var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== arrCtx.p; });
      var afflictedEnemy = (arrCtx.units || [])
        .filter(function (t) { return t.p !== arrCtx.p && t.status === 'placed' && (t.models || []).length && isTargetAfflicted(t, arrCtx, curList); })
        .sort(function (a, b) { return b.cost - a.cost; })[0];

      if (/^(Deathshroud Terminators|Typhus|Lord of Contagion)/.test(u.name || '') && afflictedEnemy) {
        return G.cen({ models: AI.liveModelsOf(afflictedEnemy, curList) });
      }
      var anyPrey = pickPreferredDgPrey(u, arrCtx, { x: arrCtx.board.W / 2, y: arrCtx.board.H / 2 }, curList);
      return openObjs[0] || (anyPrey ? anyPrey.cen : defaultAnchor);
    },

    /* ---- End of Movement: Plague Surgeon Diseased Healing & Mortarion Host of Plagues ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var holdNext = false;
      var mine = (C.units || []).filter(function (x) {
        return x.p === C.p && x.status === 'placed' && (x.models || []).length;
      });
      var isWoundedDgChar = function (t) {
        return C.arm[t.p] && C.arm[t.p].f === 'deathguard' &&
          /Infantry/i.test(t.kw || '') && /Character/i.test(t.kw || '') && AI.dmgOf(t) > 0;
      };

      if (typeof A.surgHeal === 'function') {
        mine
          .filter(function (x) { return AI.hasU(x, 'Plague Surgeon') && x.sh2 !== C.tNo; })
          .forEach(function (x) {
            var t = AI.nearOf(x, isWoundedDgChar, C, cur).sort(function (a, b) { return AI.dmgOf(b) - AI.dmgOf(a); })[0];
            if (t) {
              var healed = A.surgHeal(x, t);
              info.lines.push('Diseased Healing (' + x.label + ') heals ' + t.label + ' for ' + healed + ' wound(s).');
            }
          });
      }

      if (typeof A.hostPlagues === 'function') {
        mine
          .filter(function (x) { return x.name === 'Mortarion' && x.hop !== C.tNo; })
          .forEach(function (x) {
            var hasNearEnemy = (C.units || []).some(function (t) {
              return t.p !== C.p && t.status === 'placed' && (t.models || []).length && AI.unitDist(x, t, cur) <= 6 + 1e-9;
            });
            if (!hasNearEnemy) return;
            var out = A.hostPlagues(x, cur);
            if (out && out.length) {
              info.lines.push('Host of Plagues (' + x.label + '): ' + out.join('; ') + '.');
              if (out.q) holdNext = true;
            }
          });
      }

      return holdNext ? { holdNext: true } : null;
    },

    /* ---- Shooting Phase: Blight Bombardment Mark & Typhus Eater Plague ---- */
    beforeShoot: function (C, A) {
      var R = rules();
      var mine = (C.units || []).filter(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length;
      });

      var lov = mine.find(function (u) { return AI.hasU(u, 'Lord of Virulence') && u.bbu !== C.tNo; });
      if (lov && typeof A.bombard === 'function') {
        var visible = AI.visT(lov, 0, C);
        if (visible.length) {
          var markTarget = visible.slice().sort(function (a, b) {
            var score = function (t) {
              return t.cost + ((t.models || []).length >= 5 ? 90 : 0) +
                (/Vehicle|Monster|Elite/i.test(t.kw || '') ? 50 : 0) + (isTargetAfflicted(t, C) ? 35 : 0);
            };
            return score(b) - score(a);
          })[0];
          if (markTarget) {
            A.bombard(lov, markTarget);
            if (A.aiR) {
              return A.aiR(
                'Blight Bombardment: ' + lov.label,
                lov.label + ' marks ' + markTarget.label + ' for Blight Bombardment (Death Guard re-roll Hit 1s; Blast weapons re-roll all failed Hits!).'
              );
            }
            return true;
          }
        }
      }

      var typhus = mine.find(function (u) { return AI.hasU(u, 'Typhus') && u.ep2 !== C.tNo; });
      if (typhus && typeof A.eater === 'function') {
        var in18 = AI.visT(typhus, 18, C);
        if (in18.length) {
          var mwTarget = in18.slice().sort(function (a, b) {
            var score = function (t) {
              return t.cost + (AI.remW(t) <= 4 ? 140 : 0) + (((R.Tn && R.Tn(t, C)) || 4) >= 7 ? 70 : 0);
            };
            return score(b) - score(a);
          })[0];
          if (mwTarget) {
            A.eater(typhus, mwTarget);
            return true;
          }
        }
      }
      return false;
    },

    /* ---- Shooting Phase: Affliction-Tag Sequencing, Blast Synergy & Plague Wind Slow ---- */
    scoreShoot: function (c, baseScore, C, profile) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0, uName = u.name || '', tKw = t.kw || '', wKw = w.kw || '';
      var tAfflicted = isTargetAfflicted(t, C);
      var armSide = C.arm && C.arm[u.p];
      var shCfg = (profile && profile.shooting) || {};

      if (AFFLICTION_TAGGER_RE.test(uName) && !tAfflicted) {
        var unshotPayoff = (C.units || []).some(function (ally) {
          return ally.p === u.p && ally.id !== u.id && ally.status === 'placed' &&
            AFFLICTION_PAYOFF_RE.test(ally.name || '') && !(ally.shot && ally.shot.length);
        });
        if (unshotPayoff) mult *= (t.cost >= 130 ? 2.1 : 1.55);
      }
      if (t.bbm && t.bbm.p === u.p && t.bbm.n === C.tNo) mult *= /\bBL\b/.test(wKw) ? 1.65 : 1.2;
      if (tAfflicted) {
        if (AI.hasDet(armSide, "Mortarion's Hammer") && /Vehicle/i.test(u.kw || '')) mult *= 1.4;
        if (AI.hasDet(armSide, "Death Lord's Chosen") && /Terminator/i.test(u.kw || '')) mult *= 1.45;
        if (AI.hasDet(armSide, 'Flyblown Host') && uName === 'Plague Marines' && AI.unitDist(u, t) <= 12) mult *= 1.3;
      }
      if (w.n === 'Plague Wind' && R.hasM && R.hasM(t, C) && AI.unitDist(u, t) <= 14) mult *= 1.55;
      if ((uName === 'Myphitic Blight-haulers' || uName === 'Chaos Predator Annihilator') && /Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.5;
      if (/\bTorrent\b/i.test(wKw) && /Infantry/i.test(tKw)) mult *= 1.35;

      var blocksHammer = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' && HEAVY_HAMMER_RE.test(ally.name || '') && AI.unitDist(ally, t) <= 11;
      });
      if (blocksHammer && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 7) {
        mult *= (shCfg.clearScreensMultiplier || 1.35);
      }
      return baseScore * mult;
    },

    /* ---- Charge & Fight Phase ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var arrivedDS = !!(u.arrivedThisTurn || (u.mv && /Deep Strike/i.test(u.mv.type || '')));
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 9;
      if (u.ldr === 'Noxious Blightbringer') lim = Math.min(12, lim + 1);
      if (AI.hasDet(C.arm && C.arm[u.p], 'Tallyband Summoners') && /Daemon/i.test(u.kw || '')) lim = Math.min(12, lim + 1);
      if (arrivedDS) lim = Math.max(lim, 9.2);
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return [
        'Foul Blightspawn', 'Mortarion', 'Rotigus', 'Great Unclean One', 'Lord of Contagion', 'Typhus',
        'Deathshroud Terminators', 'Daemon Prince of Nurgle with Wings', 'Daemon Prince of Nurgle',
        'Defiler', 'Foetid Bloat-drone', 'Blightlord Terminators', 'Plague Marines',
        'Plague Drones', 'Beasts of Nurgle', 'Plaguebearers', 'Chaos Spawn', 'Poxwalkers'
      ];
    },

    beforeFight: function (C, A) {
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        unitFilter: function (x) { return HEAVY_HAMMER_RE.test(x.name || '') || x.cost >= 150; }
      });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      AI.tryEpicChallenge(u, t, best, C, A, {
        minCp: 2,
        unitFilter: function (unit) { return EPIC_CHALLENGE_CHAR_RE.test(unit.ldr || unit.name || ''); }
      });
    }
  };

  WH.registerFactionAI('deathguard', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
