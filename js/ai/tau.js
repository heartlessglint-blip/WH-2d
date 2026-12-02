// js/ai/tau.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  /* ============================================================================
   * 1. T'AU EMPIRE COMPETITIVE UNIT BUCKETS
   * Role tables are registered centrally by js/factions/tau.js.
   * ============================================================================ */

  var PRIME_GUIDED_RE = /^(Crisis Sunforge Battlesuits|Crisis Fireknife Battlesuits|Crisis Starscythe Battlesuits|Riptide Battlesuit|Broadside Battlesuits|Hammerhead Gunship|Sky Ray Gunship|Breacher Team|Stormsurge|Ta'unar Supremacy Armour|Ghostkeel Battlesuit|Firesight Team|The Twin Lance)$/;
  var DEDICATED_OBSERVER_RE = /^(Stealth Battlesuits|Pathfinder Team|Strike Team|Devilfish|Piranhas)$/;
  var CLOSE_SUIT_RE = /^(Crisis Sunforge Battlesuits|Crisis Starscythe Battlesuits|Commander Farsight|The Twin Lance)$/;
  var HEAVY_GUNSHIP_RE = /^(Broadside Battlesuits|Hammerhead Gunship|Sky Ray Gunship|Riptide Battlesuit|Stormsurge|Ta'unar Supremacy Armour)$/;
  var MELEE_TAU_RE = /^(Krootox Rampagers|Kroot Flesh Shaper|Kroot War Shaper|Kroot Trail Shaper|Commander Farsight|The Twin Lance)$/;
  var FALLBACK_SHOOT_RE = /^(Commander Shadowsun|Crisis Starscythe Battlesuits|The Twin Lance)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 7 DETACHMENTS COVERED)
   * ============================================================================ */

  var montkaBlitzProfile = {
    label: "Mont'ka Blitz (Devilfish Breachers, Lethal Hits & Fast Strike)",
    preferredDetachments: ["Mont'ka", 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
    roleWeights: { gunline: 1.54, transport: 1.38, screen: 1.28, hybrid: 1.25, melee: 0.95, artillery: 0.9, aircraft: 0.95 },
    advanceBias: 1.22,
    stageInCover: 1.18,
    objectiveBias: 1.32,
    deploy: {
      forwardUnits: ['Devilfish', 'Breacher Team', 'Cadre Fireblade', 'Piranhas', 'Stealth Battlesuits', 'Pathfinder Team', 'Ghostkeel Battlesuit', 'Riptide Battlesuit', 'Kroot Carnivores', 'Commander Shadowsun', 'The Twin Lance'],
      backlineUnits: ['Hammerhead Gunship', 'Sky Ray Gunship', 'Broadside Battlesuits', 'Strike Team', 'Firesight Team', 'Ethereal', 'Stormsurge'],
      screenUnits: ['Kroot Carnivores', 'Stealth Battlesuits', 'Pathfinder Team', 'Piranhas', 'Strike Team'],
      reservesUnits: ['Crisis Sunforge Battlesuits', 'Crisis Starscythe Battlesuits', 'Crisis Fireknife Battlesuits', 'Vespid Stingwings'],
      preferRuinsFor: ['Stealth Battlesuits', 'Pathfinder Team', 'Strike Team', 'Breacher Team', 'Firesight Team', 'Darkstrider', 'Broadside Battlesuits'],
      transportPairs: { 'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Pathfinder Team', 'Darkstrider', 'Strike Team'] }
    },
    command: { useRepairDrones: true },
    movement: { disembarkEnemyDist: 16, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 12, shadowsunAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: { maxChargeDist: 8, priorityOrder: ['Krootox Rampagers', 'Commander Farsight', 'The Twin Lance'] }
  };

  var kauyonGunlineProfile = {
    label: 'Kauyon Patient Hunter (Castle, Stealth Spotters & Sustained Hits 2)',
    preferredDetachments: ['Kauyon', 'Experimental Prototype Cadre', 'Advanced Acquisition Cadre'],
    roleWeights: { gunline: 1.65, screen: 1.32, transport: 1.12, hybrid: 1.15, melee: 0.88, artillery: 0.9, aircraft: 0.95 },
    advanceBias: 0.72,
    stageInCover: 1.42,
    objectiveBias: 1.22,
    deploy: {
      forwardUnits: ['Ghostkeel Battlesuit', 'Stealth Battlesuits', 'Pathfinder Team', 'Kroot Carnivores', 'Piranhas', 'Devilfish', 'Breacher Team', 'Riptide Battlesuit'],
      backlineUnits: ['Broadside Battlesuits', 'Hammerhead Gunship', 'Sky Ray Gunship', 'Commander Shadowsun', 'Stormsurge', "Ta'unar Supremacy Armour", 'Firesight Team', 'Strike Team', 'Ethereal'],
      screenUnits: ['Kroot Carnivores', 'Strike Team', 'Stealth Battlesuits', 'Pathfinder Team'],
      reservesUnits: ['Crisis Fireknife Battlesuits', 'Crisis Sunforge Battlesuits', 'Vespid Stingwings'],
      preferRuinsFor: ['Broadside Battlesuits', 'Stealth Battlesuits', 'Pathfinder Team', 'Strike Team', 'Firesight Team', 'Commander Shadowsun'],
      transportPairs: { 'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Strike Team', 'Pathfinder Team'] }
    },
    command: { useRepairDrones: true },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 14, shadowsunAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.3, targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Elite', 'Infantry'] },
    charge: { maxChargeDist: 7, priorityOrder: ['Krootox Rampagers', 'Commander Farsight', 'The Twin Lance'] }
  };

  var retaliationCadreProfile = {
    label: 'Retaliation Cadre (Close-Range Crisis Drops, Farsight & Battlesuits)',
    preferredDetachments: ['Retaliation Cadre', 'Experimental Prototype Cadre'],
    roleWeights: { gunline: 1.56, hybrid: 1.46, screen: 1.18, transport: 0.95, melee: 1.0, artillery: 0.85, aircraft: 0.9 },
    advanceBias: 1.08,
    stageInCover: 1.24,
    objectiveBias: 1.26,
    deploy: {
      forwardUnits: ['Ghostkeel Battlesuit', 'Riptide Battlesuit', 'Stealth Battlesuits', 'Commander Shadowsun', 'The Twin Lance', 'Crisis Starscythe Battlesuits', 'Commander in Coldstar Battlesuit', 'Kroot Carnivores'],
      backlineUnits: ['Broadside Battlesuits', 'Hammerhead Gunship', 'Sky Ray Gunship', 'Pathfinder Team'],
      screenUnits: ['Stealth Battlesuits', 'Kroot Carnivores', 'Pathfinder Team', 'Kroot Hounds'],
      reservesUnits: ['Crisis Sunforge Battlesuits', 'Crisis Fireknife Battlesuits', 'Crisis Starscythe Battlesuits', 'Commander Farsight', 'Commander in Coldstar Battlesuit', 'Commander in Enforcer Battlesuit', 'Vespid Stingwings'],
      preferRuinsFor: ['Stealth Battlesuits', 'Pathfinder Team', 'Broadside Battlesuits', 'Crisis Starscythe Battlesuits', 'Crisis Fireknife Battlesuits'],
      transportPairs: { 'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Pathfinder Team'] }
    },
    command: { useRepairDrones: true },
    movement: { disembarkEnemyDist: 15, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, shadowsunAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
    charge: { maxChargeDist: 8, priorityOrder: ['Commander Farsight', 'The Twin Lance', 'Krootox Rampagers'] }
  };

  var krootHuntingPackProfile = {
    label: 'Kroot Hunting Pack & Auxiliary Cadre (Rampagers, Carnivores & Pincer Fire)',
    preferredDetachments: ['Kroot Hunting Pack', 'Auxiliary Cadre'],
    roleWeights: { melee: 1.48, screen: 1.48, hybrid: 1.36, gunline: 1.25, transport: 0.95, artillery: 0.85, aircraft: 0.85 },
    advanceBias: 1.25,
    stageInCover: 1.15,
    objectiveBias: 1.48,
    deploy: {
      forwardUnits: ['Krootox Rampagers', 'Kroot Carnivores', 'Kroot Flesh Shaper', 'Kroot War Shaper', 'Kroot Trail Shaper', 'Kroot Farstalkers', 'Kroot Lone-Spear', 'Kroot Hounds', 'Krootox Riders', 'Ghostkeel Battlesuit', 'Stealth Battlesuits'],
      backlineUnits: ['Broadside Battlesuits', 'Hammerhead Gunship', 'Sky Ray Gunship', 'Riptide Battlesuit'],
      screenUnits: ['Kroot Carnivores', 'Kroot Hounds', 'Kroot Farstalkers', 'Stealth Battlesuits'],
      reservesUnits: ['Vespid Stingwings', 'Crisis Sunforge Battlesuits'],
      preferRuinsFor: ['Kroot Carnivores', 'Kroot Farstalkers', 'Kroot Lone-Spear', 'Stealth Battlesuits', 'Broadside Battlesuits'],
      transportPairs: { 'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Pathfinder Team'] }
    },
    command: { useRepairDrones: true },
    movement: { disembarkEnemyDist: 15, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 12, shadowsunAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, clearScreensMultiplier: 1.35, targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Krootox Rampagers', 'Kroot Flesh Shaper', 'Kroot War Shaper', 'Kroot Trail Shaper', 'Kroot Carnivores', 'Kroot Hounds', 'Commander Farsight', 'The Twin Lance']
    }
  };

  var PROFILES = {
    'default': montkaBlitzProfile,
    'montka-blitz': montkaBlitzProfile,
    'kauyon-gunline': kauyonGunlineProfile,
    'retaliation-cadre': retaliationCadreProfile,
    'kroot-hunting-pack': krootHuntingPackProfile
  };

  /* ============================================================================
   * 3. FOR THE GREATER GOOD & T'AU TACTICAL HELPERS
   * ============================================================================ */

  function isTauAux(u) {
    return !!(u && (/Kroot/i.test(u.kw || '') || u.name === 'Vespid Stingwings'));
  }

  function canShootAfterAdvNow(u, C) {
    if (!u) return false;
    if (u.ldr === 'Commander in Coldstar Battlesuit') return true;
    var round = (C.bt && C.bt.round) || 1;
    if (AI.hasDet(C.arm && C.arm[u.p], "Mont'ka") && round <= 3) return true;
    var R = rules();
    return (R.WPof ? R.WPof(u, C) : (u.wps || [])).some(function (w) { return w.t === 'r' && /\bAssault\b/i.test(w.kw || ''); });
  }

  function isAtStartingStrength(t) {
    if (!t || !(t.models && t.models.length)) return false;
    if (t.n > 1) return t.models.length >= t.n;
    var m0 = t.models[0], mx = m0.mx != null ? m0.mx : 1;
    return (m0.w == null ? mx : m0.w) >= mx;
  }

  function hasPendingPrimeShooters(C, excludeId) {
    return (C.units || []).some(function (ally) {
      return ally.p === C.p && ally.id !== excludeId && ally.status === 'placed' &&
        (ally.models || []).length && PRIME_GUIDED_RE.test(ally.name || '') && !(ally.shot && ally.shot.length);
    });
  }

  function findBestObserver(shooter, target, C) {
    var G = geo(), R = rules();
    if (!shooter || !target || isTauAux(shooter) || shooter.gd) return null;

    var isPrime = PRIME_GUIDED_RE.test(shooter.name || '') || shooter.cost >= 110;
    var candidates = (C.units || []).filter(function (obs) {
      if (obs.p !== shooter.p || obs.id === shooter.id || obs.status !== 'placed' || !(obs.models || []).length) return false;
      if (obs.bs || isTauAux(obs) || (obs.shot && obs.shot.length) || obs.gd) return false;
      if ((obs.obsCount || 0) >= (obs.name === 'Pathfinder Team' ? 2 : 1)) return false;
      if (R.eng && R.eng(obs, C) && !/Vehicle|Monster/i.test(obs.kw || '')) return false;
      return !!(G.los && G.los(obs, target, C.tNo, C.terrain));
    });
    if (!candidates.length) return null;

    var rankObserver = function (o) {
      var s = o.name === 'Stealth Battlesuits' ? (isPrime ? 420 : 120)
        : o.name === 'Pathfinder Team' ? (340 - (o.obsCount || 0) * 30)
        : /Markerlight/i.test(o.kw || '') ? 260
        : /^(Devilfish|Piranhas)$/.test(o.name || '') ? 180 : 80;
      if (PRIME_GUIDED_RE.test(o.name || '')) s -= 240;
      return s - (o.cost || 0) * 0.25;
    };

    candidates.sort(function (a, b) { return rankObserver(b) - rankObserver(a); });
    var chosen = candidates[0];
    return (!isPrime && PRIME_GUIDED_RE.test(chosen.name || '')) ? null : chosen;
  }

  function pickPreferredTauPrey(u, C, c0, cur) {
    var uName = u.name || '';
    var wantsArmor = /^(Crisis Sunforge Battlesuits|Hammerhead Gunship|Broadside Battlesuits|Piranhas)$/.test(uName);
    var wantsFly = uName === 'Sky Ray Gunship';
    var wantsInfantry = /^(Crisis Starscythe Battlesuits|Breacher Team|Strike Team|Krootox Rampagers|Kroot Carnivores)$/.test(uName);

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsFly && /Fly/i.test(kw)) mult *= 0.7;
      else if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.74;
      else if (wantsInfantry && /Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.78;
      if (onObj) mult *= (uName === 'Breacher Team' ? 0.68 : 0.84);
      return mult;
    });
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS INTO js/ai/general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Kroot Sticky -> Strike Team -> Kroot Hounds) ---- */
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Kroot Carnivores' && !x.ldr; },
        function (x) { return x.name === 'Strike Team' && !x.ldr; },
        'Kroot Hounds'
      ]);
    },

    /* ---- Deployment: Devilfish Loading ---- */
    canEmbark: function (u, t) {
      if (!u || !t || t.name !== 'Devilfish') return false;
      if (/Battlesuit|Kroot|Mounted/i.test(u.kw || '') || u.name === 'Vespid Stingwings') return false;
      return /^(Breacher Team|Cadre Fireblade|Pathfinder Team|Darkstrider|Strike Team|Ethereal)$/.test(u.name || '');
    },

    /* ---- Deployment: Backline Fire Lanes, Shadowsun Hub & Forward Ruin Spotters ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var uName = u.name || '';

      if (HEAVY_GUNSHIP_RE.test(uName)) {
        return AI.backlineSlotAnchor(u, rect, C, HEAVY_GUNSHIP_RE, { baseSpread: 7, stepSpread: 4.5, inset: 3 });
      }
      if (uName === 'Commander Shadowsun') {
        var gunHub = (C.units || [])
          .filter(function (z) { return z.p === u.p && z.status === 'placed' && HEAVY_GUNSHIP_RE.test(z.name || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (gunHub && gunHub.models && gunHub.models.length) {
          return AI.clampZ(G.cen(gunHub), rect.x0, rect.y0, rect.x1, rect.y1);
        }
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.0 });
    },

    /* ---- Command Phase: Philosophy Report, Ethereal CP & Automated Repair Drones ---- */
    onCommand: function (C, A, info) {
      var R = rules();
      var cmdCfg = (info.profile && info.profile.command) || {};
      var armSide = C.arm && C.arm[C.p];
      var round = (C.bt && C.bt.round) || 1;

      var phil = AI.hasDet(armSide, "Mont'ka") && round <= 3
        ? "Mont'ka (Killing Blow active: Assault & Guided Lethal Hits)"
        : (AI.hasDet(armSide, 'Kauyon') && round >= 3
            ? 'Kauyon (Patient Hunter active: Sustained Hits 1 / Guided Sustained Hits 2)'
            : 'For the Greater Good');
      info.lines.push(phil + ': Observers and Guided fire teams will pair in the Shooting Phase.');

      info.mine
        .filter(function (x) { return (x.models || []).length && AI.hasU(x, 'Ethereal') && x.cl2 !== C.tNo; })
        .forEach(function (x) {
          var r = R.r6 ? R.r6() : 4, ok = r >= 4;
          if (A.patchU) A.patchU(x.id, function (q) { return Object.assign({}, q, { cl2: C.tNo }); });
          if (ok && A.spendCp) A.spendCp(C.p, -1);
          if (A.say) A.say(AI.pl(C.p) + ': Coordinated Leadership (' + x.label + '): 1D6 = ' + r + (ok ? ' (4+): +1 CP!' : ' (needs 4+).'));
          info.dice.push({ l: 'Coordinated Leadership 1D6: ' + x.label, v: [r], ok: ok });
          info.lines.push('Coordinated Leadership (' + x.label + '): rolled ' + r + (ok ? ' (4+): +1 CP.' : ' (needs 4+): no CP.'));
        });

      if (cmdCfg.useRepairDrones !== false && typeof A.dronesAct === 'function') {
        var curCp = (C.cp && C.cp[C.p]) || 0;
        var woundedSuits = info.mine
          .filter(function (x) { return /Vehicle|Battlesuit/i.test(x.kw || '') && AI.dmgOf(x) >= 3 && x.cost >= 110; })
          .sort(function (a, b) { return (AI.dmgOf(b) * 25 + b.cost) - (AI.dmgOf(a) * 25 + a.cost); });
        if (woundedSuits.length && (curCp >= 2 || (curCp >= 1 && AI.dmgOf(woundedSuits[0]) >= 5))) {
          var healed = A.dronesAct(woundedSuits[0]);
          info.lines.push('Automated Repair Drones (1 CP): heals ' + healed + ' wound(s) on ' + woundedSuits[0].label + '.');
        }
      }
    },

    /* ---- Movement Ordering: Devilfish -> Shadowsun -> Auxiliaries -> Spotters -> Close Suits -> Gunships ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (u.name === 'Devilfish') return 1;
        if (u.name === 'Commander Shadowsun') return 2;
        if (isTauAux(u) || u.name === 'Piranhas') return 3;
        if (DEDICATED_OBSERVER_RE.test(u.name || '')) return 4;
        if (CLOSE_SUIT_RE.test(u.name || '') || u.name === 'Ghostkeel Battlesuit') return 5;
        if (HEAVY_GUNSHIP_RE.test(u.name || '')) return 6;
        return 5;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Devilfish Rapid Deployment Disembark ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var baseDist = (profile && profile.movement && profile.movement.disembarkEnemyDist != null) ? profile.movement.disembarkEnemyDist : 16;
      var breachReach = 10 + (AI.hasDet(C.arm && C.arm[c.p], 'Experimental Prototype Cadre') ? 6 : 0);

      if (state.moved) {
        if (c.name === 'Breacher Team' && (state.enemyDist <= breachReach + 3 || state.objWithin(breachReach + 3))) return true;
        if (state.objWithin(3.2)) return true;
        return AI.dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 11) * 0.65) && state.enemyDist <= 22;
      }

      if (c.name === 'Breacher Team') return state.enemyDist <= Math.min(baseDist, breachReach + 4) || state.objWithin(9);
      return state.objWithin(8) || state.enemyDist <= 14;
    },

    /* ---- Movement: Devilfish Delivery, Backline Lanes, Close-Range Suits & Auxiliary Pincer ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (AI.visT(u, 0, curCtx).length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 6) : 6;
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];
      var expBonus = AI.hasDet(armSide, 'Experimental Prototype Cadre') ? 6 : 0;
      var canAdvShoot = canShootAfterAdvNow(u, curCtx);

      var stickyDone = uName === 'Kroot Carnivores' && AI.onStickySafeObj(u, curCtx, liveCur);

      // 1. Loaded Devilfish: Normal Move preserves Rapid Deployment
      if (state.hasCargo && uName === 'Devilfish') {
        var dfPrey = pickPreferredTauPrey(u, curCtx, state.c0, liveCur);
        var dfObj = AI.nearestOpenObj(state.c0, state.openObjs) || (AI.mids(curCtx)[0] || null);
        var goObj = !!(dfObj && G.dist(state.c0, dfObj) <= (dfPrey ? dfPrey.edgeD : 999) * 1.15);
        var dest = goObj ? dfObj : (dfPrey ? dfPrey.cen : null);
        if (dest) {
          return {
            target: dest, toObj: goObj, adv: false, stopDist: goObj ? 0 : Math.max(8, 11 + expBonus * 0.5),
            skipStage: true, noEngagement: true,
            label: goObj ? ('Objective ' + (objs.indexOf(dest) + 1) + ' (Rapid Deployment)') : (dfPrey.unit.label + ' (Breacher drop)')
          };
        }
      }

      // 2. Empty Devilfish: screen / spot / contest open Objectives
      if (uName === 'Devilfish' && !state.hasCargo && !state.hold) {
        var openO = AI.nearestOpenObj(state.c0, state.openObjs);
        if (openO) {
          return {
            target: openO, toObj: true, adv: !canSeeEnemy && G.dist(state.c0, openO) > Mv,
            stopDist: 0, skipStage: true, noEngagement: true,
            label: 'Objective ' + (objs.indexOf(openO) + 1) + ' (empty Devilfish screen)'
          };
        }
      }

      // 3. Backline Gunships & Broadsides (>12" from melee)
      if (HEAVY_GUNSHIP_RE.test(uName) && uName !== 'Riptide Battlesuit') {
        if (state.ne0 > 12 && canSeeEnemy && R.WPof && R.WPof(u, curCtx).some(function (w) {
          return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
        })) {
          return { stay: true };
        }
        return null;
      }

      // 4. Dedicated Spotters (Stealth Suits & Pathfinders)
      if ((uName === 'Stealth Battlesuits' || uName === 'Pathfinder Team') && !state.isAnchor) {
        return (state.ne0 > 11 && canSeeEnemy) ? { stay: true } : null;
      }

      // 5. Close-Range Battlesuits (Retaliation Cadre / Farsight 8" sweet spot)
      if (CLOSE_SUIT_RE.test(uName) && !state.isAnchor) {
        var suitPrey = pickPreferredTauPrey(u, curCtx, state.c0, liveCur);
        if (suitPrey && state.ne0 > 8.5) {
          var desired = (AI.hasDet(armSide, 'Retaliation Cadre') || AI.hasU(u, 'Commander Farsight')) ? 8.0 : 12.0;
          if (suitPrey.edgeD > desired + 2) {
            return {
              target: suitPrey.cen, toObj: false, adv: canAdvShoot && suitPrey.edgeD > (Mv + desired),
              stopDist: desired, skipStage: true, noEngagement: true,
              label: suitPrey.unit.label + ' (close-range Battlesuit strike)'
            };
          }
          if (canSeeEnemy) return { stay: true };
        }
      }

      // 6. Auxiliary Cadre 9" Pincer
      if (AI.hasDet(armSide, 'Auxiliary Cadre') && isTauAux(u) && !MELEE_TAU_RE.test(uName) && !state.isAnchor && (!state.hold || stickyDone)) {
        var auxPrey = pickPreferredTauPrey(u, curCtx, state.c0, liveCur);
        if (auxPrey && auxPrey.edgeD > 8.5) {
          return {
            target: auxPrey.cen, toObj: false, adv: auxPrey.edgeD > (Mv + 8.5), stopDist: 7.5,
            overrideHold: stickyDone, label: auxPrey.unit.label + ' (9" Auxiliary Cadre +1 AP pincer)'
          };
        }
      }

      // 7. Krootox Rampagers, Kroot Melee Packs & Sticky-Done Kroot Carnivores
      if ((MELEE_TAU_RE.test(uName) || uName === 'Kroot Hounds' || stickyDone || (uName === 'Kroot Carnivores' && AI.hasDet(armSide, 'Kroot Hunting Pack'))) &&
          !state.isAnchor && (!state.hold || stickyDone)) {
        var kPrey = pickPreferredTauPrey(u, curCtx, state.c0, liveCur);
        var kObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = kPrey ? kPrey.edgeD : Infinity;
        var dO = kObj ? G.dist(state.c0, kObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var inChWin = chLim > 0 && AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, kPrey ? kPrey.unit : null) <= (chLim - 0.5);
        var goO = !!(kObj && !inChWin && dO <= dE * (profile.objectiveBias || 1.25));
        var Q = goO ? kObj : (kPrey ? kPrey.cen : null);
        if (Q) {
          return {
            target: Q, toObj: goO, adv: !inChWin && (goO ? dO > Mv : dE > (Mv + Math.max(8, chLim))),
            stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5), overrideHold: stickyDone,
            label: goO ? ('Objective ' + (objs.indexOf(kObj) + 1) + (stickyDone ? ' (Fieldcraft push)' : '')) : (kPrey.unit.label + ' (Kroot assault)')
          };
        }
      }
      return null;
    },

    /* ---- Movement: Protect Kroot Charges & Non-Assault Gunlines + Shadowsun 6" Aura ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;
      if (MELEE_TAU_RE.test(u.name || '')) {
        var chLim = HOOKS.chargeLimit(u, 9, C, profile);
        if (chLim > 0 && AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= chLim - 0.5) return { adv: false };
      }
      if (advState.adv && !canShootAfterAdvNow(u, C) && AI.visT(u, 0, C).length > 0) return { adv: false };
      return null;
    },

    filterMoveCandidates: function (u, cand, state, C, profile) {
      if (isTauAux(u) || u.name === 'Commander Shadowsun') return cand;
      var ssModels = AI.findAuraModels(C, u.p, 'Commander Shadowsun', state.cur || C.all, u.id);
      var auraR = (profile && profile.movement && profile.movement.shadowsunAuraRange) || 6;
      return AI.keepWithinAura(u, cand, state, ssModels, auraR, 2.0);
    },

    /* ---- Shared Ordered Fall Back Hook: Starscythe / Shadowsun / Twin Lance ---- */
    wantsFallBack: function (u) {
      if (!FALLBACK_SHOOT_RE.test(u.name || '')) return false;
      return {
        dists: [7.5, 6.0, 9.0, 4.5],
        note: u.label + ' executes Ordered Fall Back (eligible to shoot!).'
      };
    },

    /* ---- Shared 11e Reinforcements Hook: Manta Strike / Vespid Drops ---- */
    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      if (/Aircraft/i.test(u.kw || '')) return { x: arrCtx.board.W / 2, y: arrCtx.p === 1 ? arrCtx.board.H - 4 : 4 };
      var objs = (arrCtx.terrain && arrCtx.terrain.obj) || [];
      var cc0 = AI.ctrlOf(arrCtx);
      var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== arrCtx.p; });
      if (u.name === 'Vespid Stingwings' && openObjs.length) return openObjs[0];

      var prey = pickPreferredTauPrey(u, arrCtx, { x: arrCtx.board.W / 2, y: arrCtx.board.H / 2 }, curList);
      if (/^Crisis|Commander/.test(u.name || '') && prey) return prey.cen;
      return openObjs[0] || (prey ? prey.cen : defaultAnchor);
    },

    reservesArriveNote: function (u) {
      return 'Manta Strike / Deep Strike: ' + u.label + ' drops onto the battlefield (>8" from enemies).';
    },

    /* ---- Shooting Phase: Shared Cleanse, FTGG Observer-Hold Sequencing & Target Priority ---- */
    canCleanse: function (u) {
      return /^(Kroot Carnivores|Kroot Farstalkers|Strike Team|Ethereal)$/.test(u.name || '');
    },

    scoreShoot: function (c, baseScore, C) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0, uName = u.name || '', tKw = t.kw || '';
      var armSide = C.arm && C.arm[u.p];

      if (DEDICATED_OBSERVER_RE.test(uName) && !(u.shot && u.shot.length) && hasPendingPrimeShooters(C, u.id)) mult *= 0.22;
      if (u.gd) mult *= (u.gd.tgt === t.id ? 1.55 : 0.35);
      if (uName === 'Kroot Lone-Spear') mult *= 1.6;
      if (uName === 'Crisis Fireknife Battlesuits' && isAtStartingStrength(t)) mult *= 1.5;

      if ((uName === 'Crisis Sunforge Battlesuits' || uName === 'Hammerhead Gunship' || w.S >= 12) && /Vehicle|Monster|Titanic/i.test(tKw)) {
        mult *= 1.65;
      } else if (w.S >= 12 && (t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) {
        mult *= 0.3;
      }
      if (uName === 'Sky Ray Gunship' && /Fly/i.test(tKw)) mult *= 1.65;
      if (uName === 'Breacher Team' && AI.targetOnObj(t, C)) mult *= 1.65;
      if ((uName === 'Crisis Starscythe Battlesuits' || uName === 'Strike Team') && /Infantry/i.test(tKw)) mult *= 1.4;

      if (AI.hasDet(armSide, 'Kroot Hunting Pack') && /Kroot/i.test(u.kw || '')) {
        if ((t.models || []).length < t.n) mult *= 1.3;
        if ((t.models || []).length * 2 < t.n) mult *= 1.25;
      }
      if (/\bPREC\b/.test(w.kw || '') && (t.ldr || /Character/i.test(tKw))) mult *= 1.55;

      return baseScore * mult;
    },

    /* ---- Shooting Phase: For the Greater Good Pairing, Riptide Nova Charge & Prototype Cadre ---- */
    onBeforeUnitShoot: function (u, t, w, C, A) {
      if (!u || !t) return;
      var armSide = C.arm && C.arm[u.p];

      if (!u.gd && !isTauAux(u) && !(u.shot && u.shot.length) && A.patchU) {
        var obs = findBestObserver(u, t, C);
        if (obs) {
          A.patchU(u.id, function (q) { return Object.assign({}, q, { gd: { obs: obs.id, tgt: t.id } }); });
          A.patchU(obs.id, function (q) { return Object.assign({}, q, { obsCount: (q.obsCount || 0) + 1 }); });
          if (A.say) {
            A.say(
              AI.pl(C.p) + ': For the Greater Good \u2014 ' + obs.label + ' guides ' + u.label +
              ' onto ' + t.label + (/Markerlight/i.test(obs.kw || '') ? ' (Markerlight: Ignores Cover).' : '.')
            );
          }
        }
      }

      if (u.name === 'Riptide Battlesuit' && !u.novaUsed && typeof A.novaAct === 'function') {
        if (t.cost >= 130 || /Vehicle|Monster|Titanic|Elite/i.test(t.kw || '')) A.novaAct(u);
      }

      if (AI.hasDet(armSide, 'Experimental Prototype Cadre') && /Vehicle|Battlesuit/i.test(u.kw || '') && w && w.t === 'r' && A.patchU) {
        var epUsed = (C.units || []).some(function (z) { return z.p === C.p && !!z.ep; });
        var alreadyDW = /\bDW\b/.test(w.kw || '') || (u.name === 'Riptide Battlesuit' && u.novaTurn === C.tNo);
        if (!epUsed && !alreadyDW && w.S >= 8 && Math.abs(w.AP || 0) >= 2 && (t.cost >= 110 || /Vehicle|Monster|Titanic|Elite/i.test(t.kw || ''))) {
          A.patchU(u.id, function (q) { return Object.assign({}, q, { ep: w.n }); });
          if (A.say) A.say(AI.pl(C.p) + ': Experimental Prototype Cadre gives ' + u.label + '\u2019s ' + w.n + ' [Devastating Wounds]!');
        }
      }
    },

    /* ---- Charge Phase: Impact Mortals & Strict Gunline Charge Refusal ---- */
    hasImpactMortals: function (u) {
      return !!(u && u.name === 'Krootox Rampagers');
    },

    chargeLimit: function (u, baseLim, C, profile) {
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];
      var isKrootList = AI.hasDet(armSide, 'Kroot Hunting Pack') || AI.hasDet(armSide, 'Auxiliary Cadre');
      if (!MELEE_TAU_RE.test(uName) && !(isKrootList && /^(Kroot Carnivores|Kroot Hounds|Kroot Farstalkers)$/.test(uName))) {
        return 0;
      }
      var ch = (profile && profile.charge) || {};
      return ch.maxChargeDist != null ? ch.maxChargeDist : 9;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return ['Krootox Rampagers', 'Commander Farsight', 'The Twin Lance', 'Kroot Flesh Shaper', 'Kroot War Shaper', 'Kroot Carnivores', 'Kroot Hounds'];
    }
  };

  WH.registerFactionAI('tau', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
