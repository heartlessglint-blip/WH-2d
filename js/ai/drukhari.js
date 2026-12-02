// js/ai/drukhari.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  /* ============================================================================
   * 1. DRUKHARI COMPETITIVE UNIT BUCKETS
   * Role tables are registered centrally by js/factions/drukhari.js.
   * ============================================================================ */

  var MELEE_SCALPEL_RE = /^(Incubi|Drazhar|Wyches|Lelith Hesperax|Succubus|Hellions|Archon|Lady Malys|Talos)$/;
  var FIRING_DECK_SHOOTERS_RE = /^(Kabalite Warriors|Hand of the Archon)$/;
  var ANTI_TANK_SHOOT_RE = /^(Ravager|Scourges with Heavy Weapons|Voidraven Bomber|Razorwing Jetfighter|Raider)$/;
  var SCOURGES_RE = /^Scourges/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 9 DETACHMENTS COVERED)
   * ============================================================================ */

  var skysplinterAssaultProfile = {
    label: 'Skysplinter Assault (Mechanized Venom & Raider Blitz)',
    preferredDetachments: ['Skysplinter Assault', "Reaper's Wager"],
    roleWeights: { melee: 1.52, transport: 1.48, hybrid: 1.32, gunline: 1.18, screen: 1.05, artillery: 0.9, aircraft: 1.0 },
    advanceBias: 1.32,
    stageInCover: 1.25,
    objectiveBias: 1.32,
    deploy: {
      forwardUnits: ['Venom', 'Raider', 'Incubi', 'Drazhar', 'Archon', 'Lady Malys', 'Wyches', 'Lelith Hesperax', 'Kabalite Warriors', 'Cronos'],
      backlineUnits: ['Ravager', 'Kharseth'],
      screenUnits: ['Wracks', 'Mandrakes'],
      reservesUnits: ['Scourges with Heavy Weapons', 'Mandrakes'],
      preferRuinsFor: ['Incubi', 'Wyches', 'Kabalite Warriors', 'Hand of the Archon', 'Scourges with Heavy Weapons'],
      transportPairs: {
        'Venom': ['Incubi', 'Drazhar', 'Archon', 'Lady Malys', 'Wracks', 'Haemonculus'],
        'Raider': ['Wyches', 'Lelith Hesperax', 'Succubus', 'Kabalite Warriors', 'Hand of the Archon', 'Archon', 'Lady Malys']
      }
    },
    command: { holdPainTokensForCombat: true },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 12, holdFiringDeckUntilDist: 26, cronosAuraRange: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.2, clearScreensMultiplier: 1.45, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Drazhar', 'Lelith Hesperax', 'Archon', 'Lady Malys', 'Incubi', 'Hellions', 'Succubus', 'Wyches', 'Talos']
    }
  };

  var kabaliteCartelProfile = {
    label: 'Kabalite Cartel (Poisoned Gunboats, Scourges & Ravagers)',
    preferredDetachments: ['Kabalite Cartel', 'Kabalite Agonysts'],
    roleWeights: { gunline: 1.58, transport: 1.38, hybrid: 1.25, screen: 1.12, melee: 1.02, artillery: 0.9, aircraft: 1.15 },
    advanceBias: 1.0,
    stageInCover: 1.38,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: ['Raider', 'Venom', 'Kabalite Warriors', 'Hand of the Archon', 'Archon', 'Lady Malys', 'Kharseth', 'Cronos', 'Reavers'],
      backlineUnits: ['Ravager', 'Voidraven Bomber', 'Razorwing Jetfighter'],
      screenUnits: ['Wracks', 'Mandrakes'],
      reservesUnits: ['Scourges with Heavy Weapons', 'Scourges with Shardcarbines', 'Mandrakes'],
      preferRuinsFor: ['Kabalite Warriors', 'Hand of the Archon', 'Scourges with Heavy Weapons', 'Kharseth'],
      transportPairs: {
        'Venom': ['Archon', 'Lady Malys', 'Incubi', 'Wracks'],
        'Raider': ['Kabalite Warriors', 'Hand of the Archon', 'Archon', 'Lady Malys']
      }
    },
    command: { holdPainTokensForShooting: true },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 13, holdFiringDeckUntilDist: 30, cronosAuraRange: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.3, targetPriority: ['Infantry', 'Mounted', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Drazhar', 'Archon', 'Lady Malys', 'Incubi', 'Reavers', 'Talos']
    }
  };

  var spectacleOfSpiteProfile = {
    label: 'Spectacle of Spite (Wych Cult Speed, Lelith & Hellions)',
    preferredDetachments: ['Spectacle of Spite', 'Exhibition of Slaughter'],
    roleWeights: { melee: 1.6, hybrid: 1.42, transport: 1.32, screen: 1.05, gunline: 0.95, artillery: 0.85, aircraft: 0.95 },
    advanceBias: 1.48,
    stageInCover: 1.15,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: ['Lelith Hesperax', 'Succubus', 'Wyches', 'Hellions', 'Reavers', 'Raider', 'Venom', 'Drazhar', 'Incubi', 'Cronos'],
      backlineUnits: ['Ravager', 'Kharseth'],
      screenUnits: ['Mandrakes', 'Wracks'],
      reservesUnits: ['Scourges with Heavy Weapons', 'Mandrakes'],
      preferRuinsFor: ['Wyches', 'Incubi', 'Mandrakes'],
      transportPairs: {
        'Raider': ['Wyches', 'Lelith Hesperax', 'Succubus', 'Kabalite Warriors'],
        'Venom': ['Incubi', 'Drazhar', 'Succubus', 'Wracks']
      }
    },
    command: { holdPainTokensForCombat: true },
    movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 15, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 12, cronosAuraRange: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.5, targetPriority: ['Infantry', 'Character', 'Battleline', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 11,
      priorityOrder: ['Lelith Hesperax', 'Hellions', 'Succubus', 'Drazhar', 'Wyches', 'Incubi', 'Reavers', 'Talos']
    }
  };

  var realspaceCovenProfile = {
    label: 'Covenite Coterie & Realspace Raiders (Talos, Cronos & Wracks)',
    preferredDetachments: ['Covenite Coterie', 'Realspace Raiders', 'Tools of Torment'],
    roleWeights: { hybrid: 1.5, melee: 1.45, screen: 1.32, transport: 1.18, gunline: 1.1, artillery: 0.9, aircraft: 0.95 },
    advanceBias: 1.2,
    stageInCover: 1.1,
    objectiveBias: 1.42,
    deploy: {
      forwardUnits: ['Talos', 'Cronos', 'Wracks', 'Haemonculus', 'Incubi', 'Drazhar', 'Wyches', 'Lelith Hesperax', 'Venom', 'Raider'],
      backlineUnits: ['Ravager', 'Kharseth', 'Kabalite Warriors'],
      screenUnits: ['Wracks', 'Mandrakes'],
      reservesUnits: ['Scourges with Heavy Weapons', 'Mandrakes'],
      preferRuinsFor: ['Wracks', 'Incubi', 'Kabalite Warriors'],
      transportPairs: {
        'Venom': ['Wracks', 'Haemonculus', 'Incubi', 'Drazhar'],
        'Raider': ['Kabalite Warriors', 'Wyches', 'Lelith Hesperax', 'Wracks']
      }
    },
    command: { farmPainTokensWithWracks: true },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 11, cronosAuraRange: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Drazhar', 'Lelith Hesperax', 'Talos', 'Incubi', 'Wyches', 'Cronos', 'Wracks']
    }
  };

  var PROFILES = {
    'default': skysplinterAssaultProfile,
    'skysplinter-assault': skysplinterAssaultProfile,
    'kabalite-cartel': kabaliteCartelProfile,
    'spectacle-of-spite': spectacleOfSpiteProfile,
    'realspace-coven': realspaceCovenProfile
  };

  /* ============================================================================
   * 3. POWER FROM PAIN & DRUKHARI TACTICAL HELPERS
   * ============================================================================ */

  function eKey(C) {
    var bt = C.bt || { round: 1, idx: 0, ph: 0 };
    return bt.round + '-' + bt.idx + '-' + bt.ph;
  }

  function isEmpoweredNow(u, C) {
    return !!(u && u.emp === eKey(C));
  }

  function painTokensOf(C) {
    return (C.pain && C.pain[C.p]) || 0;
  }

  function nearFriendlyCronos(u, C, cur) {
    return (C.units || []).some(function (z) {
      return z.p === u.p && z.status === 'placed' && z.name === 'Cronos' && AI.unitDist(u, z, cur) <= 9 + 1e-9;
    });
  }

  function safeEmpower(u, C, A) {
    if (!u || C.ap !== C.p || isEmpoweredNow(u, C)) return false;
    if (painTokensOf(C) < 1 || typeof A.empower !== 'function') return false;
    A.empower(u);
    return true;
  }

  function venomUsedCapacity(v, C) {
    return (C.units || [])
      .filter(function (c) { return c.inT === v.id && c.status === 'embarked'; })
      .reduce(function (s, c) { return s + (c.models || []).length; }, 0);
  }

  function findNearbyVenomForEmbark(u, C, maxDist, cur) {
    if (!u || !/Infantry/i.test(u.kw || '') || /Mounted/i.test(u.kw || '')) return null;
    var uCount = (u.models || []).length;
    if (!uCount || uCount > 6) return null;
    var G = geo();
    var venoms = (C.units || []).filter(function (v) {
      return v.p === u.p && v.name === 'Venom' && v.status === 'placed' && (v.models || []).length &&
        venomUsedCapacity(v, C) + uCount <= 6 && AI.unitDist(u, v, cur) <= maxDist + 1e-9;
    });
    if (!venoms.length) return null;
    var uCen = G.cen({ models: AI.liveModelsOf(u, cur) });
    return venoms.sort(function (a, b) {
      return G.dist(uCen, G.cen({ models: AI.liveModelsOf(a, cur) })) - G.dist(uCen, G.cen({ models: AI.liveModelsOf(b, cur) }));
    })[0];
  }

  function pickPreferredDrukhariPrey(u, C, c0, cur) {
    var uName = u.name || '';
    var wantsInfantry = /^(Wyches|Lelith Hesperax|Succubus|Incubi|Drazhar|Wracks|Mandrakes|Hellions)$/.test(uName);
    var wantsArmor = ANTI_TANK_SHOOT_RE.test(uName) || uName === 'Talos';

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsInfantry) {
        if (/Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.75;
        else if (/Vehicle|Monster|Titanic/i.test(kw)) mult *= 1.45;
      } else if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) {
        mult *= 0.72;
      }
      if (t.rv === C.tNo) mult *= 0.85;
      if (onObj) mult *= 0.84;
      return mult;
    });
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS INTO js/ai/general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Wracks -> Mandrakes) ---- */
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Wracks' && !x.ldr; },
        'Mandrakes'
      ]);
    },

    /* ---- Deployment: Precision Boat Loading ---- */
    canEmbark: function (u, t) {
      if (!u || !t) return false;
      var uName = u.name || '', tName = t.name || '';
      var uModels = (u.models || []).length || u.n || 0;
      if (SCOURGES_RE.test(uName) || uName === 'Mandrakes') return false;

      if (tName === 'Venom') {
        return uModels <= 6 && /^(Incubi|Drazhar|Archon|Lady Malys|Wracks|Haemonculus|Succubus|Lelith Hesperax)$/.test(uName);
      }
      if (tName === 'Raider') {
        return uModels <= 11 && /^(Wyches|Lelith Hesperax|Succubus|Kabalite Warriors|Hand of the Archon|Incubi|Drazhar|Archon|Lady Malys|Wracks|Haemonculus)$/.test(uName);
      }
      return false;
    },

    /* ---- Deployment: Backline Ravagers/Kharseth & Forward Ruin Staging ---- */
    deployAnchor: function (u, rect, C) {
      if (u.name === 'Ravager' || u.name === 'Kharseth') {
        return AI.backlineSlotAnchor(u, rect, C, /^(Ravager|Kharseth)$/, { baseSpread: 8, stepSpread: 4, inset: 3 });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.2 });
    },

    /* ---- Command Phase: Pain Token Economy Summary ---- */
    onCommand: function (C, A, info) {
      var tokens = painTokensOf(C);
      var hasCronos = info.mine.some(function (z) { return z.name === 'Cronos'; });
      info.lines.push(
        'Power From Pain: ' + AI.pl(C.p) + ' holds ' + tokens + ' Pain Token' + (tokens === 1 ? '' : 's') +
        (hasCronos ? ' (Cronos Pain Parasite active: 4+ token refund within 9").' : ' ready to Empower key strikes.')
      );
    },

    /* ---- Movement Ordering: Boats -> Melee Hammers & Bikes -> Screens -> Cronos -> Gunships ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/^(Venom|Raider)$/.test(u.name || '')) return 1;
        if (MELEE_SCALPEL_RE.test(u.name || '') || u.name === 'Reavers') return 2;
        if (u.name === 'Wracks' || u.name === 'Mandrakes') return 3;
        if (u.name === 'Cronos') return 4;
        if (u.name === 'Kharseth' || SCOURGES_RE.test(u.name || '')) return 5;
        if (u.name === 'Ravager' || /Aircraft/i.test(u.kw || '')) return 6;
        return 5;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Skysplinter Assault Disembark vs Gunboat Firing Deck Discipline ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var isSkysplinter = AI.hasDet(C.arm && C.arm[c.p], 'Skysplinter Assault');
      var mvCfg = (profile && profile.movement) || {};
      var baseDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 14;

      if (FIRING_DECK_SHOOTERS_RE.test(c.name || '')) {
        if (state.objWithin(3.2)) return true;
        if (isSkysplinter && state.moved && state.enemyDist <= 18 && AI.dmgOf(tr) >= 4) return true;
        return AI.dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 6) * 0.65);
      }

      if (state.moved) {
        if ((state.assaultDisembark || isSkysplinter) && (state.enemyDist <= 12.5 || state.objWithin(10))) return true;
        return state.objWithin(3.2);
      }

      if (isSkysplinter) return state.enemyDist <= 9.5 || state.objWithin(8);
      var cMove = R.Mof ? (R.Mof(c, C) || 8) : 8;
      var reach = Math.max(baseDist, 3 + cMove + 7);
      return state.enemyDist <= reach || state.objWithin(3 + cMove + 2);
    },

    /* ---- Movement: Cronos Shadowing, Boat Delivery/Kiting, Venom Pickup & Kabalite Sticky ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (AI.visT(u, 0, curCtx).length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 8) : 8;
      var uName = u.name || '';
      var isSkysplinter = AI.hasDet(C.arm && C.arm[u.p], 'Skysplinter Assault');

      // 1. Cronos ("Pain Parasite" 9" Aura): shadow centroid of active strike units
      if (!state.isAnchor && uName === 'Cronos') {
        var pack = (C.units || []).filter(function (z) {
          return z.p === u.p && z.id !== u.id && z.status === 'placed' && (z.models || []).length &&
            /Infantry|Mounted|Monster/i.test(z.kw || '') && z.name !== 'Cronos' && z.name !== 'Mandrakes';
        });
        if (pack.length) {
          var avgPos = pack.reduce(function (acc, z) {
            var zc = G.cen({ models: AI.liveModelsOf(z, liveCur) });
            return { x: acc.x + zc.x / pack.length, y: acc.y + zc.y / pack.length };
          }, { x: 0, y: 0 });
          if (G.dist(state.c0, avgPos) > 5.5) {
            return { target: avgPos, toObj: false, adv: G.dist(state.c0, avgPos) > Mv + 4, stopDist: 4.5, skipStage: true, noEngagement: true, label: 'strike pack (9" Pain Parasite aura)' };
          }
        }
      }

      var stickyDone = uName === 'Kabalite Warriors' && AI.onStickySafeObj(u, curCtx, liveCur);

      // 2. Loaded Venoms & Raiders: Skysplinter melee delivery OR Firing Deck gunboat kiting
      if (state.hasCargo && /^(Venom|Raider)$/.test(uName)) {
        var hasMeleeCargo = (C.units || []).some(function (c) {
          return c.inT === u.id && c.status === 'embarked' && MELEE_SCALPEL_RE.test(c.name || '');
        });
        var preyTr = pickPreferredDrukhariPrey(u, curCtx, state.c0, liveCur);
        var openTrObj = AI.nearestOpenObj(state.c0, state.openObjs);

        if (hasMeleeCargo && (preyTr || openTrObj)) {
          var toOb = !!(openTrObj && G.dist(state.c0, openTrObj) <= (preyTr ? preyTr.edgeD : 999) * 1.05);
          var dest = toOb ? openTrObj : preyTr.cen;
          var shouldAdvTr = isSkysplinter ? (G.dist(state.c0, dest) > (Mv + 12.5)) : (G.dist(state.c0, dest) > (Mv + 10));
          return {
            target: dest, toObj: toOb, adv: shouldAdvTr, stopDist: toOb ? 0 : 7.5, skipStage: true, noEngagement: true,
            label: toOb ? ('Objective ' + (objs.indexOf(dest) + 1) + ' (Skysplinter drop)') : (preyTr.unit.label + ' (Skysplinter blitz)')
          };
        }

        if (!hasMeleeCargo && preyTr) {
          if (state.ne0 <= 12) return null;
          if (preyTr.edgeD <= 24 && canSeeEnemy) return { stay: true };
          return { target: preyTr.cen, toObj: false, adv: false, stopDist: 17, skipStage: true, noEngagement: true, label: preyTr.unit.label + ' (Firing Deck gunboat range)' };
        }
      }

      // 3. Empty Venom: shadow nearby Infantry (<=6 models) for Athletic Aerialists re-embark
      if (uName === 'Venom' && !state.hasCargo && !state.hold) {
        var pickupTarget = (C.units || [])
          .filter(function (z) {
            return z.p === u.p && z.status === 'placed' && (z.models || []).length <= 6 &&
              /^(Incubi|Wyches|Wracks|Kabalite Warriors)$/.test(z.name || '');
          })
          .sort(function (a, b) { return AI.minEnemyDist(a, curCtx, liveCur) - AI.minEnemyDist(b, curCtx, liveCur); })[0];
        if (pickupTarget) {
          return {
            target: G.cen({ models: AI.liveModelsOf(pickupTarget, liveCur) }),
            toObj: false, adv: false, stopDist: 4.5, skipStage: true, noEngagement: true,
            label: pickupTarget.label + ' (Athletic Aerialists pickup)'
          };
        }
      }

      // 4. Ravager & Scourges: shoot from cover outside 12", kite below 12"
      if (uName === 'Ravager' || SCOURGES_RE.test(uName)) {
        if (state.ne0 > 12 && canSeeEnemy && R.WPof && R.WPof(u, curCtx).some(function (w) {
          return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
        })) {
          return { stay: true };
        }
        return null;
      }

      // 5. Melee Scalpels, Hellions, Reavers, Talos & Sticky-Done Kabalites
      var uRole = state.role || AI.unitRole11e(u, curCtx);
      if (!state.isAnchor && (!state.hold || stickyDone) && (uRole === 'melee' || uRole === 'hybrid' || stickyDone)) {
        var prey = pickPreferredDrukhariPrey(u, curCtx, state.c0, liveCur);
        var openObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 10, curCtx, profile);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var inChargeWindow = chNeed <= (chLim - 0.5);

        var goObj = !!(openObj && (!inChargeWindow || dO <= dE) && dO <= dE * (profile.objectiveBias || 1.2));
        var Q = goObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        var wantsAdv = !inChargeWindow && (
          (goObj && dO > Mv && dO <= (Mv + 4.5) && !canSeeEnemy) ||
          (!canSeeEnemy && dE > (Mv + chLim + 1)) ||
          (uRole === 'melee' && dE > (Mv + chLim + 2))
        );

        return {
          target: Q, toObj: goObj, adv: wantsAdv,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goObj
            ? ('Objective ' + (objs.indexOf(openObj) + 1) + (stickyDone ? ' (Sadistic Raiders push)' : ''))
            : (prey.unit.label + (inChargeWindow ? ' (staging strike)' : ' (raiding advance)'))
        };
      }
      return null;
    },

    /* ---- Movement: Preserve Melee Charges & Empowered Free Advance Re-Roll ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 8) : 8;
      if (MELEE_SCALPEL_RE.test(u.name || '') && AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= (HOOKS.chargeLimit(u, 10, C, profile) - 0.5)) {
        return { adv: false };
      }
      return null;
    },

    shouldRerollAdvance: function (u, rawRoll, C) {
      return isEmpoweredNow(u, C) && rawRoll <= 3 ? { label: 'Power From Pain (Empowered)' } : false;
    },

    /* ---- Shared Ordered Fall Back Hook: Lelith Hesperax ("Thrilling Spectacle") ---- */
    wantsFallBack: function (u, engEns, curCtx) {
      if (!AI.hasU(u, 'Lelith Hesperax')) return false;
      var shouldCycle = AI.hasDet(curCtx.arm && curCtx.arm[u.p], 'Spectacle of Spite') ||
        engEns.some(function (e) { return /Vehicle|Monster|Titanic/i.test(e.kw || ''); });
      if (!shouldCycle) return false;
      return {
        dists: [3.5, 4.5, 5.5],
        angles: [0, 0.45, -0.45, 0.9, -0.9, 1.3, -1.3],
        note: u.label + ' executes Ordered Fall Back (eligible to Charge via Thrilling Spectacle).'
      };
    },

    /* ---- Shared 11e Reinforcements Hook: Scourges Flanking Lanes & Mandrakes on Objectives ---- */
    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      var G = geo();
      if (/Aircraft/i.test(u.kw || '')) return { x: arrCtx.board.W / 2, y: arrCtx.p === 1 ? arrCtx.board.H - 4 : 4 };
      var objs = (arrCtx.terrain && arrCtx.terrain.obj) || [];
      var cc0 = AI.ctrlOf(arrCtx);
      var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== arrCtx.p; });

      if (u.name === 'Mandrakes' && openObjs.length) return openObjs[0];
      if (SCOURGES_RE.test(u.name || '')) {
        var highValArmor = (arrCtx.units || [])
          .filter(function (t) { return t.p !== arrCtx.p && t.status === 'placed' && /Vehicle|Monster|Titanic/i.test(t.kw || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (highValArmor) {
          var tc = G.cen({ models: AI.liveModelsOf(highValArmor, curList) });
          return {
            x: Math.max(4, Math.min(arrCtx.board.W - 4, tc.x + (tc.x > arrCtx.board.W / 2 ? -16 : 16))),
            y: Math.max(4, Math.min(arrCtx.board.H - 4, tc.y + (arrCtx.p === 1 ? 10 : -10)))
          };
        }
      }
      return openObjs[0] || defaultAnchor;
    },

    /* ---- Shooting Phase: Scourges Winged Strike Fade (6" Shoot-and-Hide) ---- */
    beforeShoot: function (C, A) {
      var R = rules();
      if (typeof A.winged !== 'function') return false;
      var fadeCand = (C.units || []).find(function (u) {
        if (u.p !== C.p || u.status !== 'placed' || !SCOURGES_RE.test(u.name || '') || u.ws) return false;
        if (!(u.shot && u.shot.length) || (R.eng && R.eng(u, C))) return false;
        return !(R.WPof ? R.WPof(u, C) : []).some(function (w) {
          return w.t === 'r' && R.usable(w) && !R.cant(u, w, C) && u.shot.indexOf(w.n) < 0 && R.tgts && R.tgts(u, w, C).length > 0;
        });
      });
      if (fadeCand && A.winged(fadeCand)) {
        return A.aiR ? A.aiR('Winged Strike: ' + fadeCand.label, fadeCand.label + ' fades 6 Units back out of Line of Sight after shooting!') : true;
      }
      return false;
    },

    /* ---- Shooting Phase: Kharseth Riven Sequencing, Lances, Haywire & Poison ---- */
    scoreShoot: function (c, baseScore, C, profile) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0, uName = u.name || '', tKw = t.kw || '', wKw = w.kw || '';
      var shCfg = (profile && profile.shooting) || {};
      var armSide = C.arm && C.arm[u.p];

      if (uName === 'Kharseth' && w.n === 'Dread of the Deep Void' && t.rv !== C.tNo) mult *= (t.cost >= 110 ? 2.15 : 1.55);
      if (/\b(AV4|Melta)\b/i.test(wKw) || (w.S >= 12 && Math.abs(w.AP || 0) >= 3)) {
        if (/Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.65;
        else if ((t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) mult *= 0.35;
      }
      if (/\b(AT2|AT|AS)\b/.test(wKw)) {
        if (/Infantry/i.test(tKw)) mult *= 1.45;
        else if (/Vehicle/i.test(tKw)) mult *= 0.35;
      }
      if (AI.hasDet(armSide, 'Kabalite Cartel') && (/Kabal/i.test(u.kw || '') || SCOURGES_RE.test(uName)) && /Infantry|Mounted/i.test(tKw)) {
        mult *= 1.18;
      }

      var nearMeleeHammer = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' && MELEE_SCALPEL_RE.test(ally.name || '') && AI.unitDist(ally, t) <= 13;
      });
      if (nearMeleeHammer && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 6) mult *= (shCfg.clearScreensMultiplier || 1.4);

      return baseScore * mult;
    },

    /* ---- Shooting Phase: Empower Key Gun Platforms ---- */
    onBeforeUnitShoot: function (u, t, w, C, A, profile) {
      if (!u || C.ap !== C.p || isEmpoweredNow(u, C)) return;
      var tokens = painTokensOf(C);
      if (tokens < 1) return;

      var cmdCfg = (profile && profile.command) || {};
      var nearCronos = nearFriendlyCronos(u, C);
      var minKeep = cmdCfg.holdPainTokensForShooting ? 1 : (nearCronos ? 1 : 2);
      if (tokens < minKeep) return;

      var worthyShooter = /^(Scourges with Heavy Weapons|Ravager|Voidraven Bomber)$/.test(u.name || '') ||
        u.ldr === 'Lady Malys' ||
        (w && (w.S >= 12 || /\bAV4\b/.test(w.kw || '')) && /Vehicle|Monster|Titanic/i.test((t && t.kw) || ''));
      if (worthyShooter && (!t || t.cost >= 100 || nearCronos)) safeEmpower(u, C, A);
    },

    /* ---- Charge Phase: Empower Before Crucial Charges for Free 2D6 Re-Roll ---- */
    beforeCharge: function (u, c, C, A) {
      if (!u || !c || C.ap !== C.p || isEmpoweredNow(u, C) || painTokensOf(C) < 1) return false;
      var needRoll = (c.d || 0) - (c.e || 0);
      var isHighImpact = MELEE_SCALPEL_RE.test(u.name || '') || AI.hasU(u, /^(Drazhar|Lelith Hesperax)$/);
      if (isHighImpact && (needRoll >= 5 || (nearFriendlyCronos(u, C) && needRoll >= 4))) {
        safeEmpower(u, C, A);
      }
      return false;
    },

    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 10;
      if (AI.hasDet(C.arm && C.arm[u.p], 'Spectacle of Spite') && /Wych Cult/i.test(u.kw || '')) lim = Math.min(12, lim + 1);
      if (isEmpoweredNow(u, C) || (C.ap === C.p && painTokensOf(C) >= 1 && MELEE_SCALPEL_RE.test(u.name || ''))) {
        lim = Math.min(12, Math.max(lim, 10.5));
      }
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return ['Drazhar', 'Lelith Hesperax', 'Hellions', 'Archon', 'Lady Malys', 'Incubi', 'Succubus', 'Talos', 'Wyches', 'Reavers', 'Wracks'];
    },

    /* ---- Fight Phase: Thrilling Spectacle & Fight Empowerment ---- */
    onBeforeUnitFight: function (u, t, best, C, A) {
      var armSide = C.arm && C.arm[u.p];
      if (AI.hasU(u, 'Lelith Hesperax') && !u.thrillUsed && typeof A.thrillAct === 'function') {
        if (!t || t.cost >= 90 || /Character|Elite/i.test(t.kw || '') || (t.models || []).length >= 5) A.thrillAct(u);
      }

      if (C.ap === C.p && !isEmpoweredNow(u, C) && painTokensOf(C) >= 1) {
        var wantsFightPain = AI.hasU(u, /^(Drazhar|Lady Malys)$/) || u.name === 'Hellions' ||
          (AI.hasDet(armSide, 'Covenite Coterie') && /Coven/i.test(u.kw || '')) ||
          (AI.hasDet(armSide, 'Exhibition of Slaughter') && /Wych Cult/i.test(u.kw || '')) ||
          MELEE_SCALPEL_RE.test(u.name || '');
        if (wantsFightPain) safeEmpower(u, C, A);
      }
    },

    /* ---- Post-Fight Consolidation: Venom Athletic Aerialists Re-Embark (falls through to shared runConsolidate) ---- */
    beforeConsolidate: function (u, C, A) {
      var G = geo(), R = rules();
      if (!u || u.ed || (R.eng && R.eng(u, C)) || !A.patchU) return false;
      var ens = (C.all || []).filter(function (o) { return o.placed !== false && o.p !== u.p; });
      var nearEnemy = (u.models || []).some(function (m) {
        return m.placed !== false && ens.some(function (o) { return G.ed(m, o) <= 3 + 1e-9; });
      });
      if (nearEnemy || AI.mustHoldObj(u, C)) return false;

      var nearVenom = findNearbyVenomForEmbark(u, C, 6);
      if (!nearVenom) return false;

      A.patchU(u.id, function (x) {
        return Object.assign({}, x, {
          status: 'embarked',
          inT: nearVenom.id,
          ed: true,
          models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
        });
      });
      if (A.say) A.say(AI.pl(u.p) + ': ' + u.label + ' uses Athletic Aerialists to re-embark into ' + nearVenom.label + '!');
      return true;
    }
  };

  WH.registerFactionAI('drukhari', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
