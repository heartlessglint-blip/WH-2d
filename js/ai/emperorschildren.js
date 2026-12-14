// js/ai/emperorschildren.js
// Warhammer 40,000 (11th Edition) — Emperor's Children Faction AI Module
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var THRILL_SPEAR_RE = /^(Fulgrim|Lucius the Eternal|Flawless Blades|Infractors|Lord Exultant|Daemon Prince of Slaanesh|Daemon Prince of Slaanesh with Wings|Maulerfiend|Chaos Spawn|Shalaxi Helbane|Keeper of Secrets|Syll'Esske|Fiends)$/;
  var SONIC_FIRE_RE = /^(Noise Marines|Lord Kakophonist|Chaos Land Raider|Defiler)$/;
  var DAEMON_ALLY_RE = /^(Shalaxi Helbane|Keeper of Secrets|Syll'Esske|Infernal Enrapturess|Daemonettes|Fiends|Seekers)$/;
  var HEAVY_HAMMER_RE = /^(Fulgrim|Lucius the Eternal|Flawless Blades|Shalaxi Helbane|Keeper of Secrets|Daemon Prince of Slaanesh|Daemon Prince of Slaanesh with Wings|Maulerfiend|Defiler)$/;

  var peerlessBladesProfile = {
    label: 'Quicksilver Duellists (Peerless Bladesmen / Mercurial / Spectacle)',
    preferredDetachments: ['Peerless Bladesmen', 'Mercurial Host', 'Spectacle of Slaughter', 'Court of the Phoenician', 'Frenzied Host'],
    roleWeights: { melee: 1.55, hybrid: 1.38, transport: 1.3, screen: 1.25, gunline: 1.12, artillery: 0.9, aircraft: 0.95 },
    advanceBias: 1.45,
    stageInCover: 1.2,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: ['Fulgrim', 'Lucius the Eternal', 'Flawless Blades', 'Infractors', 'Lord Exultant', 'Chaos Rhino', 'Maulerfiend', 'Daemon Prince of Slaanesh', 'Daemon Prince of Slaanesh with Wings', 'Chaos Spawn'],
      backlineUnits: ['Noise Marines', 'Chaos Land Raider', 'Defiler'],
      screenUnits: ['Tormentors', 'Chaos Spawn'],
      reservesUnits: ['Chaos Terminators'],
      preferRuinsFor: ['Flawless Blades', 'Infractors', 'Noise Marines', 'Lucius the Eternal'],
      transportPairs: {
        'Chaos Rhino': ['Noise Marines', 'Infractors', 'Flawless Blades', 'Lord Exultant', 'Lord Kakophonist', 'Lucius the Eternal'],
        'Chaos Land Raider': ['Flawless Blades', 'Chaos Terminators', 'Lucius the Eternal']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 2.9, clearScreensMultiplier: 1.45, targetPriority: ['Infantry', 'Character', 'Elite', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Fulgrim', 'Lucius the Eternal', 'Flawless Blades', 'Daemon Prince of Slaanesh with Wings', 'Daemon Prince of Slaanesh', 'Maulerfiend', 'Infractors', 'Chaos Terminators', 'Chaos Spawn']
    }
  };

  var coterieSpearheadProfile = {
    label: 'Coterie Sonic Spearhead (Coterie / Rapid Evisceration / Elegant Brutes)',
    preferredDetachments: ['Coterie of the Conceited', 'Rapid Evisceration', 'Elegant Brutes', "Slaanesh's Chosen"],
    roleWeights: { hybrid: 1.48, gunline: 1.42, transport: 1.4, melee: 1.32, screen: 1.2, artillery: 1.0, aircraft: 0.95 },
    advanceBias: 1.3,
    stageInCover: 1.25,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: ['Chaos Rhino', 'Chaos Land Raider', 'Infractors', 'Maulerfiend', 'Fulgrim', 'Lucius the Eternal'],
      backlineUnits: ['Noise Marines', 'Defiler', 'Sorcerer'],
      screenUnits: ['Tormentors'],
      reservesUnits: ['Chaos Terminators', 'Daemon Prince of Slaanesh with Wings'],
      preferRuinsFor: ['Noise Marines', 'Infractors', 'Tormentors'],
      transportPairs: {
        'Chaos Rhino': ['Noise Marines', 'Lord Kakophonist', 'Infractors', 'Lord Exultant'],
        'Chaos Land Raider': ['Chaos Terminators', 'Flawless Blades']
      }
    },
    movement: { disembarkEnemyDist: 15, stageInRuinsAboveDist: 12, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.35, targetPriority: ['Infantry', 'Battleline', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Chaos Terminators', 'Fulgrim', 'Lucius the Eternal', 'Flawless Blades', 'Maulerfiend', 'Infractors']
    }
  };

  var carnivalExcessProfile = {
    label: 'Carnival of Excess (Daemonic Synergy Pact)',
    preferredDetachments: ['Carnival of Excess'],
    roleWeights: { melee: 1.5, hybrid: 1.4, screen: 1.35, gunline: 1.25, transport: 1.15, artillery: 0.9, aircraft: 0.9 },
    advanceBias: 1.4,
    stageInCover: 1.18,
    objectiveBias: 1.42,
    deploy: {
      forwardUnits: ['Shalaxi Helbane', 'Keeper of Secrets', "Syll'Esske", 'Seekers', 'Fiends', 'Daemonettes', 'Flawless Blades', 'Infractors', 'Daemon Prince of Slaanesh with Wings'],
      backlineUnits: ['Noise Marines', 'Defiler', 'Infernal Enrapturess'],
      screenUnits: ['Tormentors', 'Daemonettes', 'Seekers'],
      reservesUnits: ['Daemonettes', 'Fiends'],
      preferRuinsFor: ['Noise Marines', 'Flawless Blades', 'Daemonettes'],
      transportPairs: {
        'Chaos Rhino': ['Noise Marines', 'Infractors', 'Lord Kakophonist']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.0, clearScreensMultiplier: 1.4, targetPriority: ['Infantry', 'Monster', 'Vehicle', 'Character'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Shalaxi Helbane', 'Keeper of Secrets', "Syll'Esske", 'Flawless Blades', 'Fiends', 'Daemonettes', 'Seekers', 'Infractors']
    }
  };

  var PROFILES = {
    'default': peerlessBladesProfile,
    'peerless-blades': peerlessBladesProfile,
    'coterie-spearhead': coterieSpearheadProfile,
    'carnival-excess': carnivalExcessProfile
  };

  function isAdvOrFb(u) {
    return !!(u && u.mv && (u.mv.type === 'Advance' || u.mv.type === 'Fall Back'));
  }

  function pickPreferredEcPrey(u, C, c0, cur) {
    var uName = u.name || '';
    var wantsEliteArmor = /^(Flawless Blades|Maulerfiend|Fulgrim|Shalaxi Helbane|Keeper of Secrets)$/.test(uName);
    var wantsChars = uName === 'Lucius the Eternal' || AI.hasDet(C.arm && C.arm[u.p], "Slaanesh's Chosen");

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsChars && (/Character/i.test(kw) || !!t.ldr)) mult *= 0.72;
      if (wantsEliteArmor && (/Vehicle|Monster|Terminator/i.test(kw) || (t.cost || 0) >= 140)) mult *= 0.78;
      if (uName === 'Infractors' && onObj) mult *= 0.72;
      else if (onObj) mult *= 0.84;
      return mult;
    });
  }

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Tormentors' && !x.ldr; },
        'Noise Marines',
        'Defiler'
      ]);
    },

    canEmbark: function (u, t) {
      if (!u || !t || /Legions of Excess/i.test(u.kw || '')) return false;
      if (t.name === 'Chaos Rhino') {
        if (/Terminator|Mounted/i.test(u.kw || '')) return false;
        return /^(Noise Marines|Infractors|Flawless Blades|Tormentors|Lord Exultant|Lord Kakophonist|Lucius the Eternal|Sorcerer)$/.test(u.name || '');
      }
      if (t.name === 'Chaos Land Raider') {
        return /^(Flawless Blades|Chaos Terminators|Infractors|Lucius the Eternal|Lord Exultant)$/.test(u.name || '');
      }
      return false;
    },

    deployAnchor: function (u, rect, C) {
      var uName = u.name || '';
      if (uName === 'Tormentors') return null; // Scouted via 11e Infiltrators flank objective placer
      if (/^(Defiler|Chaos Land Raider)$/.test(uName)) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Defiler|Chaos Land Raider)$/, { baseSpread: 7, stepSpread: 4, inset: 3 });
      }
      if (SONIC_FIRE_RE.test(uName)) {
        return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 3.0 });
      }
      if (THRILL_SPEAR_RE.test(uName) || DAEMON_ALLY_RE.test(uName)) {
        return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 1.8 });
      }
      return null;
    },

    onCommand: function (C, A, info) {
      var side = C.arm && C.arm[C.p];
      if (AI.hasDet(side, 'Coterie of the Conceited')) {
        var rd = (C.bt && C.bt.round) || 1;
        var tier = rd >= 4 ? '5+ Pact Points ([Sustained Hits 1])' : rd >= 3 ? '3+ Pact Points (re-roll Wound 1s)' : rd >= 2 ? '1+ Pact Point (re-roll Hit 1s)' : 'Pledge sworn (0 Pact Points)';
        info.lines.push('Coterie of the Conceited (Pledges to the Dark Prince): ' + tier + '.');
      }
    },

    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (DAEMON_ALLY_RE.test(u.name || '')) return 2;
        if (THRILL_SPEAR_RE.test(u.name || '')) return 3;
        if (SONIC_FIRE_RE.test(u.name || '')) return 4;
        return 5;
      };
      return rank(a) - rank(b);
    },

    shouldDisembark: function (c, tr, state) {
      if (state.moved) {
        if ((state.assaultDisembark || tr.name === 'Chaos Land Raider') && (state.enemyDist <= 14 || state.objWithin(10))) return true;
        if (tr.name === 'Chaos Rhino' && c.name === 'Noise Marines' && (state.enemyDist <= 18 || state.objWithin(4))) return true;
        return false;
      }
      return state.enemyDist <= 14 || state.objWithin(10);
    },

    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 7) : 7;
      var uName = u.name || '';
      var isThrill = !/Legions of Excess/i.test(u.kw || '');

      if (state.hasCargo && uName === 'Chaos Rhino') {
        var rhObj = AI.nearestOpenObj(state.c0, state.openObjs) || (AI.mids(curCtx)[0] || null);
        var rhPrey = pickPreferredEcPrey(u, curCtx, state.c0, liveCur);
        var destRh = rhObj || (rhPrey ? rhPrey.cen : null);
        if (destRh) {
          return {
            target: destRh,
            toObj: !!rhObj,
            adv: G.dist(state.c0, destRh) > Mv + 4,
            stopDist: rhObj ? 0 : 8,
            skipStage: true,
            label: rhObj ? ('Objective ' + (objs.indexOf(rhObj) + 1) + ' (Thrill Seekers delivery)') : 'midboard delivery'
          };
        }
      }

      if (!state.isAnchor && !state.hold && (THRILL_SPEAR_RE.test(uName) || DAEMON_ALLY_RE.test(uName))) {
        var prey = pickPreferredEcPrey(u, curCtx, state.c0, liveCur);
        var openObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 10, curCtx, profile);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var inNormalCharge = chNeed <= (chLim - 0.5);

        var goObj = !!(openObj && !inNormalCharge && dO <= dE * (profile.objectiveBias || 1.35));
        var Q = goObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        // Thrill Seekers: Emperor's Children units can Advance AND still Shoot & Charge!
        var wantsAdv = isThrill ? (goObj ? dO > Mv : dE > (Mv + 4)) : (!inNormalCharge && dE > (Mv + chLim + 2));
        return {
          target: Q,
          toObj: goObj,
          adv: wantsAdv,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          label: goObj
            ? ('Objective ' + (objs.indexOf(openObj) + 1))
            : (prey.unit.label + (wantsAdv && isThrill ? ' (Thrill Seekers Advance + Charge)' : ' (quicksilver assault)'))
        };
      }
      return null;
    },

    modifyAdvance: function (u, advState, C) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var isThrill = !/Legions of Excess/i.test(u.kw || '');
      if (isThrill && (THRILL_SPEAR_RE.test(u.name || '') || u.name === 'Noise Marines') && advState.ne0 > 8) {
        return { adv: true };
      }
      if (!isThrill && AI.hasDet(C.arm && C.arm[u.p], 'Carnival of Excess')) {
        return null;
      }
      return null;
    },

    shouldRerollAdvance: function (u, rawRoll, C) {
      var isThrill = !/Legions of Excess/i.test(u.kw || '');
      if (isThrill && AI.hasDet(C.arm && C.arm[u.p], 'Mercurial Host') && rawRoll <= 3) {
        return { label: 'Quicksilver Grace (Mercurial Host)' };
      }
      return false;
    },

    filterMoveCandidates: function (u, cand, state, C) {
      var side = C.arm && C.arm[u.p];
      if (!AI.hasDet(side, 'Carnival of Excess')) return cand;
      var liveCur = state.cur || C.all;
      var isDaemon = /Legions of Excess/i.test(u.kw || '');
      var partnerModels = AI.findAuraModels(C, u.p, function (z) {
        return (/Legions of Excess/i.test(z.kw || '')) !== isDaemon;
      }, liveCur, u.id);
      return AI.keepWithinAura(u, cand, state, partnerModels, 6, 2.0);
    },

    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      var prey = pickPreferredEcPrey(u, arrCtx, { x: arrCtx.board.W / 2, y: arrCtx.board.H / 2 }, curList);
      return prey ? prey.cen : defaultAnchor;
    },

    scoreShoot: function (c, baseScore, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      if (!u || !t) return baseScore;

      // Thrill Seekers: avoid concentrating shooting onto an already-shot target if unit Advanced or Fell Back
      if (isAdvOrFb(u)) {
        var alreadyShotByAlly = C.units.some(function (ally) {
          return ally.p === u.p && ally.id !== u.id && (ally.shot || []).length > 0 && ally.lastShotTurn === C.tNo;
        });
        if (alreadyShotByAlly && AI.targetOnObj(t, C)) return baseScore * 0.85;
      }

      var mult = 1.0;
      if (u.name === 'Noise Marines' && /Infantry/i.test(t.kw || '')) mult *= 1.35;
      if (/Character/i.test(t.kw || '') || !!t.ldr) mult *= 1.25;
      return baseScore * mult;
    },

    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : Math.max(baseLim, 9);
      if (/Terminator/i.test(u.kw || '') && AI.hasDet(C.arm && C.arm[u.p], 'Elegant Brutes') && u.arrivedThisTurn) {
        lim = Math.min(12, lim + 1);
      }
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return ['Fulgrim', 'Lucius the Eternal', 'Shalaxi Helbane', 'Keeper of Secrets', 'Flawless Blades', 'Daemon Prince of Slaanesh with Wings', 'Maulerfiend', 'Infractors', 'Chaos Terminators'];
    },

    beforeFight: function (C, A) {
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        unitFilter: function (x) { return HEAVY_HAMMER_RE.test(x.name || '') || x.cost >= 140; }
      });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      AI.tryEpicChallenge(u, t, best, C, A, {
        minCp: 2,
        unitFilter: function (unit) {
          return /^(Fulgrim|Lucius the Eternal|Lord Exultant|Shalaxi Helbane|Keeper of Secrets)$/.test(unit.ldr || unit.name || '');
        }
      });
    }
  };

  WH.registerFactionAI('emperorschildren', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
