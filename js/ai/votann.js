// js/ai/votann.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  var D = (WH.data = WH.data || {});
  D.PRESETS = D.PRESETS || {};

  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var HEAVY_HAMMER_RE = /^(Einhyr Hearthguard|Einhyr Champion|Cthonian Beserks|Berehk Stornbr\u00f6w|Buri Aegnirssen|Ironkin Steeljacks with Melee Weapons|\u00dbthar the Destined)$/;

  var needgaardProfile = {
    label: 'Needga\u00e2rd & Hearthfyre Combined Arms',
    preferredDetachments: ['Needga\u00e2rd Oathband', 'Hearthfyre Arsenal', 'Mercenary Oathband'],
    roleWeights: { gunline: 1.45, hybrid: 1.42, transport: 1.32, melee: 1.25, artillery: 1.2, screen: 1.2, aircraft: 0.9 },
    advanceBias: 1.15,
    stageInCover: 1.2,
    objectiveBias: 1.45,
    deploy: {
      forwardUnits: ['Sagitaur', 'Hekaton Land Fortress', 'Hernkyn Pioneers', 'Buri Aegnirssen', 'Ironkin Steeljacks with Melee Weapons', 'Kapricus Defenders'],
      backlineUnits: ['Cthonian Earthshakers', 'Br\u00f4khyr Thunderkyn', 'Ironkin Steeljacks with Heavy Volkanite Disintegrators', 'Arkanyst Evaluator'],
      screenUnits: ['Hernkyn Yaegirs', 'Hearthkyn Warriors'],
      reservesUnits: ['Einhyr Hearthguard'],
      preferRuinsFor: ['Hearthkyn Warriors', 'Br\u00f4khyr Thunderkyn', 'Ironkin Steeljacks with Heavy Volkanite Disintegrators'],
      transportPairs: {
        'Sagitaur': ['Cthonian Beserks', 'Hearthkyn Warriors', 'Buri Aegnirssen'],
        'Kapricus Carrier': ['Hernkyn Yaegirs'],
        'Hekaton Land Fortress': ['Einhyr Hearthguard', 'Br\u00f4khyr Thunderkyn', 'Ironkin Steeljacks with Melee Weapons', 'Hearthkyn Warriors']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Einhyr Champion', 'Berehk Stornbr\u00f6w', 'Buri Aegnirssen', 'Cthonian Beserks', 'Ironkin Steeljacks with Melee Weapons', 'Einhyr Hearthguard', '\u00dbthar the Destined']
    }
  };

  var brandfastProfile = {
    label: 'Brandfast & Trailblazers Mechanised Spearhead',
    preferredDetachments: ['Brandfast Oathband', 'Armoured Trailblazers', 'Farseekers', 'Persecution Prospect'],
    roleWeights: { transport: 1.5, gunline: 1.45, hybrid: 1.4, screen: 1.3, melee: 1.22, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.3,
    stageInCover: 1.05,
    objectiveBias: 1.5,
    deploy: {
      forwardUnits: ['Sagitaur', 'Kapricus Carrier', 'Kapricus Defenders', 'Hekaton Land Fortress', 'Hernkyn Pioneers'],
      backlineUnits: ['Br\u00f4khyr Thunderkyn', 'Cthonian Earthshakers'],
      screenUnits: ['Hernkyn Yaegirs'],
      reservesUnits: ['Einhyr Hearthguard'],
      preferRuinsFor: ['Hearthkyn Warriors'],
      transportPairs: {
        'Sagitaur': ['Hearthkyn Warriors', 'Cthonian Beserks'],
        'Kapricus Carrier': ['Hernkyn Yaegirs'],
        'Hekaton Land Fortress': ['Br\u00f4khyr Thunderkyn', 'Hearthkyn Warriors', 'Einhyr Hearthguard']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.6, targetPriority: ['Infantry', 'Vehicle', 'Monster', 'Elite', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Cthonian Beserks', 'Berehk Stornbr\u00f6w', 'Buri Aegnirssen', 'Einhyr Hearthguard']
    }
  };

  var hearthbandProfile = {
    label: 'Hearthband & Delve Close-Assault Hammer',
    preferredDetachments: ['Hearthband', 'Hearthguard Covenant', 'D\u00ealve Assault Shift'],
    roleWeights: { melee: 1.52, hybrid: 1.48, transport: 1.3, gunline: 1.2, screen: 1.15, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.25,
    stageInCover: 1.15,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: ['Hekaton Land Fortress', 'Sagitaur', 'Buri Aegnirssen', 'Ironkin Steeljacks with Melee Weapons', '\u00dbthar the Destined'],
      backlineUnits: ['Br\u00f4khyr Thunderkyn', 'Cthonian Earthshakers'],
      screenUnits: ['Hernkyn Yaegirs', 'Hearthkyn Warriors'],
      reservesUnits: ['Einhyr Hearthguard', 'Cthonian Beserks'],
      preferRuinsFor: ['Einhyr Hearthguard', 'Hearthkyn Warriors'],
      transportPairs: {
        'Sagitaur': ['Cthonian Beserks', 'Hearthkyn Warriors'],
        'Hekaton Land Fortress': ['Einhyr Hearthguard', 'Cthonian Beserks']
      }
    },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Character', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Berehk Stornbr\u00f6w', 'Cthonian Beserks', 'Einhyr Champion', 'Buri Aegnirssen', 'Einhyr Hearthguard', 'Ironkin Steeljacks with Melee Weapons']
    }
  };

  var PROFILES = {
    'default': needgaardProfile,
    'needgaard-oathband': needgaardProfile,
    'brandfast-mechanised': brandfastProfile,
    'hearthband-elites': hearthbandProfile
  };

  function settleAiYieldPoints(C, pIdx, info) {
    var side = C.arm && C.arm[pIdx];
    if (!side || side.f !== 'votann') return;
    var round = (C.bt && C.bt.round) || 1;
    var cc = AI.ctrlOf(C);
    var objs = (C.terrain && C.terrain.obj) || [];
    var hObj = AI.homeObj(C);

    var myTotal = 0, oppTotal = 0, myOutside = 0, heldHome = false;
    objs.forEach(function (o, i) {
      var h = cc[i] ? cc[i].h : null;
      if (h === pIdx) {
        myTotal++;
        if (hObj && o === hObj) heldHome = true;
        else myOutside++;
      } else if (h === 1 - pIdx) {
        oppTotal++;
      }
    });

    var gained = (heldHome ? 1 : 0) +
      (round >= 2 ? ((myOutside >= 1 ? 1 : 0) + (myOutside >= 2 ? 1 : 0) + (myTotal > oppTotal ? 1 : 0)) : 0);

    // Needgaard Oathband: +1 YP per destroyed enemy unit not yet tallied
    if (AI.hasDet(side, 'Needga\u00e2rd Oathband')) {
      side.ypTalliedKills = side.ypTalliedKills || {};
      (C.units || []).forEach(function (eu) {
        if (eu.p !== pIdx && (eu.status === 'destroyed' || !(eu.models && eu.models.length)) && !side.ypTalliedKills[eu.id]) {
          side.ypTalliedKills[eu.id] = true;
          gained += 1;
        }
      });
    }

    // Memnyr Strategist: Computational Mastermind (+1 YP on controlled objective)
    var hasMemnyr = (C.units || []).some(function (u) {
      return u.p === pIdx && u.status === 'placed' && AI.hasU(u, 'Memnyr Strategist') && AI.isOnAnyObj(u, C);
    });
    if (hasMemnyr) gained += 1;

    side.yp = (side.yp || 0) + gained;
    side.votannStance = side.yp >= 7 ? 'fortify' : 'hostile';
    if (info && Array.isArray(info.lines)) {
      info.lines.push('Prioritised Efficiency: +' + gained + ' YP (Total: ' + side.yp + ' YP) \u2192 Active Stance: ' +
        (side.votannStance === 'fortify' ? 'Fortify Takeover' : 'Hostile Acquisition') + '.');
    }
  }

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, ['Cthonian Earthshakers', 'Hearthkyn Warriors', 'Br\u00f4khyr Thunderkyn']);
    },

    canEmbark: function (u, t) {
      var R = rules();
      var h = R.getFactionHooks ? R.getFactionHooks('votann') : null;
      return h && typeof h.canEmbark === 'function' ? h.canEmbark(u, t) : false;
    },

    deployAnchor: function (u, rect, C) {
      if (/^(Cthonian Earthshakers|Br\u00f4khyr Thunderkyn)$/.test(u.name || '')) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Cthonian Earthshakers|Br\u00f4khyr Thunderkyn)/, { baseSpread: 7, stepSpread: 4, inset: 3 });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, {
        edgeInset: 2.0,
        useRuins: /Infantry/i.test(u.kw || '')
      });
    },

    onCommand: function (C, A, info) {
      settleAiYieldPoints(C, C.p, info);

      // Grimnyr's Regard: once/battle clear Battle-shock within 12"
      var grim = (info.mine || []).find(function (u) { return AI.hasU(u, 'Grimnyr') && !u.grimRegardUsed; });
      if (grim && A && A.patchU) {
        var bsAlly = (info.mine || []).find(function (u) { return u.bs && AI.unitDist(grim, u) <= 12 + 1e-9; });
        if (bsAlly) {
          grim.grimRegardUsed = true;
          bsAlly.bs = false;
          A.patchU(grim.id, function (x) { return Object.assign({}, x, { grimRegardUsed: true }); });
          A.patchU(bsAlly.id, function (x) { return Object.assign({}, x, { bs: false }); });
          info.lines.push("Grimnyr's Regard (" + grim.label + '): clears Battle-shock on ' + bsAlly.label + '!');
        }
      }
    },

    onEndOfMovement: function (cur, C, A, info) {
      var R = rules();
      if (!A || !A.patchU) return null;
      (C.units || []).filter(function (u) {
        return u.p === C.p && u.status === 'placed' && AI.hasU(u, 'Br\u00f4khyr Iron-master') && u.ironRepairTurn !== C.tNo;
      }).forEach(function (im) {
        var wounded = AI.nearOf(im, function (t) {
          return /Vehicle|Exoframe|Ironkin Steeljacks/i.test(t.kw || '') && AI.dmgOf(t) > 0 && t.repairedTurn !== C.tNo;
        }, C, cur).sort(function (a, b) { return AI.dmgOf(b) - AI.dmgOf(a); })[0];
        if (wounded && wounded.models && wounded.models[0]) {
          im.ironRepairTurn = C.tNo;
          wounded.repairedTurn = C.tNo;
          var mx = R.Wof ? R.Wof(wounded, 0) : 9;
          var heal = Math.min(3, AI.dmgOf(wounded));
          A.patchU(im.id, function (x) { return Object.assign({}, x, { ironRepairTurn: C.tNo }); });
          A.patchU(wounded.id, function (x) {
            var m0 = x.models[0];
            return Object.assign({}, x, {
              repairedTurn: C.tNo,
              models: [Object.assign({}, m0, { w: Math.min(mx, (m0.w != null ? m0.w : mx) + heal) })].concat(x.models.slice(1))
            });
          });
          info.lines.push('Forgewrought Expertise (' + im.label + '): repairs ' + heal + ' wound(s) on ' + wounded.label + '.');
        }
      });
      return null;
    },

    onBeforeUnitShoot: function (u, t, w, C, A) {
      var side = C.arm && C.arm[u.p];
      if (!side || side.f !== 'votann') return;

      // Hearthfyre Arsenal: spend 1 YP for Optimal Application
      if (AI.hasDet(side, 'Hearthfyre Arsenal') && (side.yp || 0) >= 1 && u.optimalTurn !== C.tNo &&
          /Br\u00f4khyr|Ironkin Steeljacks|Arkanyst Evaluator/i.test(u.kw || '')) {
        side.yp -= 1;
        u.optimalTurn = C.tNo;
        if (A && A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { optimalTurn: C.tNo }); });
      }
      // Arkanyst Evaluator: spend 1 YP for Resource Transmutation
      if (u.name === 'Arkanyst Evaluator' && (side.yp || 0) >= 1 && u.transmuteTurn !== C.tNo) {
        side.yp -= 1;
        u.transmuteTurn = C.tNo;
        if (A && A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { transmuteTurn: C.tNo }); });
      }
      // Brokhyr Thunderkyn: Breaching Fire strips cover for rest of turn
      if (u.name === 'Br\u00f4khyr Thunderkyn' && t) {
        t.breachedUntil = C.tNo + 1;
        if (A && A.patchU) A.patchU(t.id, function (x) { return Object.assign({}, x, { breachedUntil: C.tNo + 1 }); });
      }
      // Persecution Prospect: Assailed & Pinned
      if (AI.hasDet(side, 'Persecution Prospect') && t && !/Monster|Vehicle/i.test(t.kw || '')) {
        if (t.assailedUntil != null && C.tNo <= t.assailedUntil) {
          t.pinnedUntil = C.tNo + 1;
        }
        t.assailedUntil = C.tNo + 1;
      }
    },

    scoreShoot: function (c, baseScore, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      if (!u || !t) return baseScore;
      var mult = 1.0;
      if (u.name === 'Br\u00f4khyr Thunderkyn' && t.breachedUntil == null) mult *= 1.35;
      if (AI.isOnAnyObj(t, C)) mult *= 1.25;
      return baseScore * mult;
    },

    beforeFight: function (C, A) {
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        unitFilter: function (x) { return HEAVY_HAMMER_RE.test(x.name || '') || x.cost >= 130; }
      });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      AI.tryEpicChallenge(u, t, best, C, A, {
        minCp: 2,
        unitFilter: function (unit) { return /^(Buri Aegnirssen|Berehk Stornbr\u00f6w|\u00dbthar the Destined|Einhyr Champion|K\u00e2hl)$/.test(unit.ldr || unit.name || ''); }
      });
    }
  };

  WH.registerFactionAI('votann', {
    profiles: PROFILES,
    hooks: HOOKS
  });

  D.PRESETS.votann = [
    {
      id: 'lov_500_prospect',
      name: '500 pts \u2014 Kin Prospect Patrol',
      faction: 'votann',
      dets: ['Needga\u00e2rd Oathband'],
      points: 500,
      items: [
        { name: 'K\u00e2hl', count: 1 },
        { name: 'Hearthkyn Warriors', count: 1 },
        { name: 'Einhyr Hearthguard', count: 1 },
        { name: 'Hernkyn Pioneers', count: 1 },
        { name: 'Sagitaur', count: 1 }
      ]
    },
    {
      id: 'lov_1000_needgaard',
      name: '1000 pts \u2014 Needga\u00e2rd Oathband Spearhead',
      faction: 'votann',
      dets: ['Needga\u00e2rd Oathband'],
      points: 1000,
      items: [
        { name: '\u00dbthar the Destined', count: 1 },
        { name: 'Einhyr Champion', count: 1 },
        { name: 'Hearthkyn Warriors', count: 2 },
        { name: 'Einhyr Hearthguard', count: 1 },
        { name: 'Br\u00f4khyr Thunderkyn', count: 1 },
        { name: 'Ironkin Steeljacks with Heavy Volkanite Disintegrators', count: 1 },
        { name: 'Hernkyn Pioneers', count: 1 },
        { name: 'Hekaton Land Fortress', count: 1 }
      ]
    }
  ];
})(typeof globalThis !== 'undefined' ? globalThis : window);