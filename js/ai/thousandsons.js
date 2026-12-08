// js/ai/thousandsons.js
// Warhammer 40,000 (11th Edition) — Thousand Sons Faction AI Module
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var CABAL_CORE_RE = /^(Magnus the Red|Ahriman|Exalted Sorcerer|Exalted Sorcerer on Disc of Tzeentch|Infernal Master|Thousand Sons Sorcerer|Rubric Marines|Scarab Occult Terminators|Mutalith Vortex Beast)$/;
  var WARPFORGE_RE = /^(Thousand Sons Forgefiend|Thousand Sons Predator Annihilator|Thousand Sons Land Raider|Thousand Sons Defiler)$/;
  var DAEMON_HOST_RE = /^(Kairos Fateweaver|Lord of Change|The Changeling|Fluxmaster|Pink Horrors|Blue Horrors|Flamers|Exalted Flamer|Screamers)$/;
  var HEAVY_HAMMER_RE = /^(Magnus the Red|Thousand Sons Daemon Prince|Thousand Sons Daemon Prince with Wings|Mutalith Vortex Beast|Thousand Sons Maulerfiend|Thousand Sons Defiler|Scarab Occult Terminators)$/;

  var grandCovenProfile = {
    label: 'Cabalistic Midboard Sorcery (Grand Coven / Hexwarp Thrallband)',
    preferredDetachments: ['Grand Coven', 'Hexwarp Thrallband'],
    roleWeights: { gunline: 1.55, hybrid: 1.45, transport: 1.25, screen: 1.25, melee: 1.15, artillery: 1.1, aircraft: 0.9 },
    advanceBias: 1.15,
    stageInCover: 1.35,
    objectiveBias: 1.45,
    deploy: {
      forwardUnits: ['Magnus the Red', 'Mutalith Vortex Beast', 'Thousand Sons Rhino', 'Tzaangor Enlightened', 'Chaos Spawn', 'Thousand Sons Daemon Prince with Wings'],
      backlineUnits: ['Rubric Marines', 'Infernal Master', 'Ahriman', 'Exalted Sorcerer', 'Thousand Sons Forgefiend', 'Thousand Sons Predator Annihilator'],
      screenUnits: ['Sekhetar Robots', 'Tzaangors', 'Chaos Spawn', 'Tzaangor Enlightened'],
      reservesUnits: ['Scarab Occult Terminators', 'Thousand Sons Sorcerer in Terminator Armour'],
      preferRuinsFor: ['Rubric Marines', 'Infernal Master', 'Exalted Sorcerer', 'Scarab Occult Terminators'],
      transportPairs: {
        'Thousand Sons Rhino': ['Rubric Marines', 'Ahriman', 'Infernal Master', 'Exalted Sorcerer', 'Thousand Sons Sorcerer'],
        'Thousand Sons Land Raider': ['Scarab Occult Terminators', 'Rubric Marines']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 12, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, clearScreensMultiplier: 1.35, targetPriority: ['Elite', 'Infantry', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Magnus the Red', 'Thousand Sons Daemon Prince with Wings', 'Mutalith Vortex Beast', 'Thousand Sons Maulerfiend', 'Scarab Occult Terminators', 'Chaos Spawn']
    }
  };

  var rubricaeWarpforgeProfile = {
    label: 'Immovable Rubricae & Warpforged Engines (Rubricae Phalanx / Warpforged Cabal)',
    preferredDetachments: ['Rubricae Phalanx', 'Warpforged Cabal'],
    roleWeights: { gunline: 1.6, hybrid: 1.4, transport: 1.35, artillery: 1.2, screen: 1.15, melee: 1.1, aircraft: 0.9 },
    advanceBias: 1.05,
    stageInCover: 1.4,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: ['Thousand Sons Rhino', 'Thousand Sons Land Raider', 'Mutalith Vortex Beast', 'Thousand Sons Maulerfiend'],
      backlineUnits: ['Rubric Marines', 'Thousand Sons Forgefiend', 'Thousand Sons Predator Annihilator', 'Thousand Sons Defiler'],
      screenUnits: ['Sekhetar Robots', 'Tzaangors'],
      reservesUnits: ['Scarab Occult Terminators', 'Thousand Sons Sorcerer in Terminator Armour'],
      preferRuinsFor: ['Rubric Marines', 'Scarab Occult Terminators'],
      transportPairs: {
        'Thousand Sons Rhino': ['Rubric Marines', 'Infernal Master', 'Exalted Sorcerer'],
        'Thousand Sons Land Raider': ['Scarab Occult Terminators', 'Thousand Sons Sorcerer in Terminator Armour']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 13, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, clearScreensMultiplier: 1.3, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Thousand Sons Maulerfiend', 'Thousand Sons Defiler', 'Mutalith Vortex Beast', 'Scarab Occult Terminators']
    }
  };

  var changehostWarpmeldProfile = {
    label: 'Scintillating Swarm & Warpmeld Rush (Changehost of Deceit / Warpmeld Pact)',
    preferredDetachments: ['Changehost of Deceit', 'Warpmeld Pact'],
    roleWeights: { hybrid: 1.45, screen: 1.45, melee: 1.35, gunline: 1.3, transport: 1.1, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.35,
    stageInCover: 1.22,
    objectiveBias: 1.5,
    deploy: {
      forwardUnits: ['Lord of Change', 'Kairos Fateweaver', 'Screamers', 'Tzaangor Enlightened', 'Mutalith Vortex Beast', 'Chaos Spawn'],
      backlineUnits: ['Rubric Marines', 'Infernal Master', 'Tzaangor Shaman'],
      screenUnits: ['Pink Horrors', 'Blue Horrors', 'Tzaangors', 'Sekhetar Robots'],
      reservesUnits: ['Flamers', 'Exalted Flamer', 'Scarab Occult Terminators'],
      preferRuinsFor: ['Rubric Marines', 'Pink Horrors', 'Tzaangors'],
      transportPairs: {
        'Thousand Sons Rhino': ['Rubric Marines', 'Infernal Master']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.2, clearScreensMultiplier: 1.45, targetPriority: ['Infantry', 'Character', 'Elite', 'Monster', 'Vehicle'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Screamers', 'Mutalith Vortex Beast', 'Tzaangor Enlightened', 'Chaos Spawn', 'Tzaangors']
    }
  };

  var PROFILES = {
    'default': grandCovenProfile,
    'grand-coven': grandCovenProfile,
    'rubricae-warpforge': rubricaeWarpforgeProfile,
    'changehost-warpmeld': changehostWarpmeldProfile
  };

  function pickPreferredTsPrey(u, C, c0, cur) {
    var uName = u.name || '';
    var wantsArmor = /^(Mutalith Vortex Beast|Sekhetar Robots|Thousand Sons Forgefiend|Thousand Sons Predator Annihilator|Screamers)$/.test(uName);
    var wantsChars = uName === 'Tzaangor Enlightened';

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsChars && (/Character/i.test(kw) || !!t.ldr)) mult *= 0.72;
      if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.76;
      if (uName === 'Rubric Marines' && onObj) mult *= 0.72;
      else if (onObj) mult *= 0.84;
      return mult;
    });
  }

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Tzaangors' && !x.ldr; },
        'Rubric Marines',
        'Thousand Sons Forgefiend'
      ]);
    },

    canEmbark: function (u, t) {
      if (!u || !t || /Scintillating Legions/i.test(u.kw || '')) return false;
      if (t.name === 'Thousand Sons Rhino') {
        if (/Terminator|Mounted/i.test(u.kw || '')) return false;
        return /^(Rubric Marines|Ahriman|Infernal Master|Exalted Sorcerer|Thousand Sons Sorcerer)$/.test(u.name || '');
      }
      if (t.name === 'Thousand Sons Land Raider') {
        return /^(Scarab Occult Terminators|Rubric Marines|Thousand Sons Sorcerer in Terminator Armour|Exalted Sorcerer)$/.test(u.name || '');
      }
      return false;
    },

    deployAnchor: function (u, rect, C) {
      var uName = u.name || '';
      if (/^(Sekhetar Robots|The Changeling|Blue Horrors)$/.test(uName)) return null; // Scouted via 11e Infiltrators placer
      if (WARPFORGE_RE.test(uName)) {
        return AI.backlineSlotAnchor(u, rect, C, WARPFORGE_RE, { baseSpread: 7, stepSpread: 4, inset: 3 });
      }
      if (CABAL_CORE_RE.test(uName) || DAEMON_HOST_RE.test(uName)) {
        return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.5 });
      }
      return null;
    },

    onCommand: function (C, A, info) {
      info.lines.push("Cabal of Sorcerers (Destiny's Ruin): Thousand Sons Psykers channel Warpcharge Rituals (re-roll Hit 1s).");
    },

    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (u.name === 'Magnus the Red' || u.name === 'Mutalith Vortex Beast') return 2;
        if (CABAL_CORE_RE.test(u.name || '') || DAEMON_HOST_RE.test(u.name || '')) return 3;
        if (WARPFORGE_RE.test(u.name || '')) return 4;
        return 5;
      };
      return rank(a) - rank(b);
    },

    shouldDisembark: function (c, tr, state) {
      if (state.moved) {
        if ((state.assaultDisembark || tr.name === 'Thousand Sons Land Raider') && (state.enemyDist <= 13 || state.objWithin(10))) return true;
        if (tr.name === 'Thousand Sons Rhino' && (state.enemyDist <= 18 || state.objWithin(3.5))) return true;
        return false;
      }
      return state.enemyDist <= 14 || state.objWithin(10);
    },

    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 6) : 6;
      var uName = u.name || '';

      if (state.hasCargo && uName === 'Thousand Sons Rhino') {
        var rhObj = AI.nearestOpenObj(state.c0, state.openObjs) || (AI.mids(curCtx)[0] || null);
        var rhPrey = pickPreferredTsPrey(u, curCtx, state.c0, liveCur);
        var destRh = rhObj || (rhPrey ? rhPrey.cen : null);
        if (destRh) {
          return {
            target: destRh,
            toObj: !!rhObj,
            adv: G.dist(state.c0, destRh) > Mv + 4,
            stopDist: rhObj ? 0 : 9,
            skipStage: true,
            label: rhObj ? ('Objective ' + (objs.indexOf(rhObj) + 1) + ' (Rubricae delivery)') : 'midboard fire lane'
          };
        }
      }

      if (!state.isAnchor && !state.hold && (uName === 'Magnus the Red' || uName === 'Mutalith Vortex Beast' || uName === 'Screamers' || uName === 'Thousand Sons Maulerfiend')) {
        var prey = pickPreferredTsPrey(u, curCtx, state.c0, liveCur);
        var openObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var goObj = !!(openObj && dO <= dE * (profile.objectiveBias || 1.35));
        var Q = goObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        return {
          target: Q,
          toObj: goObj,
          adv: false,
          stopDist: goObj ? 0 : (uName === 'Magnus the Red' ? 6.0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5)),
          label: goObj ? ('Objective ' + (objs.indexOf(openObj) + 1)) : (prey.unit.label + ' (Psychic & melee pressure)')
        };
      }
      return null;
    },

    filterMoveCandidates: function (u, cand, state, C) {
      var side = C.arm && C.arm[u.p];
      var liveCur = state.cur || C.all;
      if (AI.hasDet(side, 'Changehost of Deceit')) {
        var isDaemon = /Scintillating Legions/i.test(u.kw || '');
        var partnerModels = AI.findAuraModels(C, u.p, function (z) {
          return (/Scintillating Legions/i.test(z.kw || '')) !== isDaemon;
        }, liveCur, u.id);
        var res = AI.keepWithinAura(u, cand, state, partnerModels, 6, 2.0);
        if (res !== cand) return res;
      }
      if (/Psyker/i.test(u.kw || '') && u.name !== 'Magnus the Red') {
        var magModels = AI.findAuraModels(C, u.p, 'Magnus the Red', liveCur, u.id);
        return AI.keepWithinAura(u, cand, state, magModels, 6, 1.5);
      }
      return cand;
    },

    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      var prey = pickPreferredTsPrey(u, arrCtx, { x: arrCtx.board.W / 2, y: arrCtx.board.H / 2 }, curList);
      return prey ? prey.cen : defaultAnchor;
    },

    scoreShoot: function (c, baseScore, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      if (!u || !t) return baseScore;

      var mult = 1.0;
      if (u.name === 'Rubric Marines' && AI.targetOnObj(t, C)) mult *= 1.45;
      if ((u.name === 'Mutalith Vortex Beast' || u.name === 'Sekhetar Robots') && /Vehicle|Monster|Titanic/i.test(t.kw || '')) mult *= 1.45;
      if (u.name === 'Tzaangor Enlightened' && (/Character/i.test(t.kw || '') || !!t.ldr)) mult *= 1.4;
      if (/Psyker/i.test(u.kw || '') && AI.unitDist(u, t) <= 18.05) mult *= 1.15;
      return baseScore * mult;
    },

    chargeLimit: function (u, baseLim, C, profile) {
      if (u.name === 'Rubric Marines' || u.name === 'Thousand Sons Forgefiend') return 0;
      var ch = (profile && profile.charge) || {};
      return ch.maxChargeDist != null ? ch.maxChargeDist : baseLim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return ['Magnus the Red', 'Thousand Sons Daemon Prince with Wings', 'Mutalith Vortex Beast', 'Thousand Sons Maulerfiend', 'Screamers', 'Scarab Occult Terminators', 'Tzaangor Enlightened', 'Chaos Spawn'];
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
        unitFilter: function (unit) {
          return /^(Magnus the Red|Ahriman|Exalted Sorcerer|Exalted Sorcerer on Disc of Tzeentch|Thousand Sons Daemon Prince|Thousand Sons Daemon Prince with Wings)$/.test(unit.ldr || unit.name || '');
        }
      });
    }
  };

  WH.registerFactionAI('thousandsons', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
