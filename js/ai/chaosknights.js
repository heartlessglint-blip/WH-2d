// js/ai/chaosknights.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  var D = (WH.data = WH.data || {});
  D.PRESETS = D.PRESETS || {};

  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var traitorisDreadProfile = {
    label: 'Traitoris Dread Lance (Terror Auras & Abhorrent Crush)',
    preferredDetachments: ['Traitoris Lance', 'Lords of Dread', 'Helhunt Lance'],
    roleWeights: { hybrid: 1.5, melee: 1.48, gunline: 1.28, transport: 1.0, screen: 1.0, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.25,
    stageInCover: 0.35,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: ['Knight Rampager', 'Knight Abominant', 'Knight Ruinator', 'War Dog Karnivore', 'War Dog Stalker', 'War Dog Huntsman'],
      backlineUnits: ['Knight Desecrator', 'Knight Despoiler', 'Knight Tyrant', 'War Dog Brigand', 'War Dog Executioner'],
      screenUnits: [],
      reservesUnits: []
    },
    movement: { kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Character', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Knight Rampager', 'War Dog Karnivore', 'Knight Ruinator', 'Knight Abominant', 'War Dog Stalker', 'War Dog Huntsman']
    }
  };

  var infernalSurgeProfile = {
    label: 'Infernal Lance (Malefic Surge Overdrive)',
    preferredDetachments: ['Infernal Lance', 'Bastions of Tyranny', 'Iconoclast Fiefdom'],
    roleWeights: { gunline: 1.48, hybrid: 1.48, melee: 1.4, transport: 1.0, screen: 1.0, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.2,
    stageInCover: 0.35,
    objectiveBias: 1.32,
    deploy: {
      forwardUnits: ['Knight Rampager', 'Knight Abominant', 'Knight Ruinator', 'War Dog Karnivore', 'War Dog Brigand'],
      backlineUnits: ['Knight Tyrant', 'Knight Despoiler', 'Knight Desecrator', 'War Dog Executioner'],
      screenUnits: [],
      reservesUnits: []
    },
    movement: { kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Titanic', 'Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Knight Rampager', 'War Dog Karnivore', 'Knight Abominant', 'Knight Ruinator', 'War Dog Stalker']
    }
  };

  var houndpackProfile = {
    label: 'Houndpack Lance (War Dog Hunting Pack)',
    preferredDetachments: ['Houndpack Lance', 'Hunting Warpack'],
    roleWeights: { melee: 1.52, hybrid: 1.5, gunline: 1.42, transport: 1.0, screen: 1.0, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.32,
    stageInCover: 0.45,
    objectiveBias: 1.5,
    deploy: {
      forwardUnits: ['War Dog Karnivore', 'War Dog Stalker', 'War Dog Huntsman', 'War Dog Brigand'],
      backlineUnits: ['War Dog Executioner', 'Knight Desecrator'],
      screenUnits: [],
      reservesUnits: ['War Dog Karnivore']
    },
    movement: { kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['War Dog Karnivore', 'War Dog Stalker', 'War Dog Huntsman']
    }
  };

  var PROFILES = {
    'default': traitorisDreadProfile,
    'traitoris-lance': traitorisDreadProfile,
    'infernal-lance': infernalSurgeProfile,
    'houndpack-lance': houndpackProfile
  };

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, ['War Dog Executioner', 'Knight Tyrant', 'Knight Desecrator', 'War Dog Brigand']);
    },

    deployAnchor: function (u, rect, C) {
      if (/^(Knight Tyrant|Knight Desecrator|Knight Despoiler|War Dog Executioner)$/.test(u.name || '')) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Knight Tyrant|Knight Desecrator|Knight Despoiler|War Dog Executioner)$/, { baseSpread: 8, stepSpread: 5, inset: 3.5 });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.8, useRuins: false });
    },

    onCommand: function (C, A, info) {
      var side = C.arm && C.arm[C.p];
      var R = rules();
      if (!side || side.f !== 'chaosknights') return;
      var round = (C.bt && C.bt.round) || 1;

      // Progressive Harbingers of Dread unlocks
      side.ckDreads = side.ckDreads || { darkness: true };
      if (AI.hasDet(side, 'Traitoris Lance')) side.ckDreads.doom = true;
      if (round >= 3) { side.ckDreads.doom = true; side.ckDreads.despair = true; }
      if (round >= 5) side.ckDreads.dominion = true;
      info.lines.push('Harbingers of Dread active: ' + Object.keys(side.ckDreads).filter(function (k) { return side.ckDreads[k]; }).join(', ') + '.');

      // Knight Ruinator — Methodical Destruction victim selection
      (info.mine || []).filter(function (u) { return u.name === 'Knight Ruinator' && !u.victimId; }).forEach(function (ruin) {
        var bestTgt = (C.units || []).filter(function (e) { return e.p !== C.p && e.status === 'placed'; })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (bestTgt) {
          ruin.victimId = bestTgt.id;
          if (A && A.patchU) A.patchU(ruin.id, function (x) { return Object.assign({}, x, { victimId: bestTgt.id }); });
          info.lines.push('Methodical Destruction (' + ruin.label + '): marks ' + bestTgt.label + ' as its chosen victim!');
        }
      });

      // Houndpack Lance — Marked Prey
      if (AI.hasDet(side, 'Houndpack Lance')) {
        var prey = (C.units || []).filter(function (e) { return e.p !== C.p && e.status === 'placed' && (e.models || []).length; })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (prey) {
          side.markedPreyId = prey.id;
          info.lines.push('Marked Prey (Houndpack Lance): War Dogs hunt ' + prey.label + ' ([Sustained Hits 1]).');
        }
      }

      // Infernal Lance — Malefic Surge (Ld test; fail = D3 MW; Empower for the round)
      if (AI.hasDet(side, 'Infernal Lance')) {
        (info.mine || []).forEach(function (u) {
          if (u.maleficRound === round || !u.models || !u.models[0]) return;
          var curW = u.models[0].w != null ? u.models[0].w : (R.Wof ? R.Wof(u, 0) : 14);
          if (curW <= 4) return;
          var d1 = R.r6 ? R.r6() : 4, d2 = R.r6 ? R.r6() : 3;
          var ldNeed = R.Ldn ? R.Ldn(u, C) : 6;
          var passed = (d1 + d2) >= ldNeed;
          var mw = passed ? 0 : (R.rx ? R.rx('D3').t : 2);
          var choice = AI.minEnemyDist(u, C) > 18 ? 'hunger' : (/Rampager|Karnivore/.test(u.name || '') ? 'diabolic_sh' : 'diabolic_lh');
          u.maleficRound = round;
          u.maleficChoice = choice;
          if (A && A.patchU) {
            A.patchU(u.id, function (x) {
              var m0 = x.models[0];
              var nextW = Math.max(1, (m0.w != null ? m0.w : curW) - mw);
              return Object.assign({}, x, {
                maleficRound: round,
                maleficChoice: choice,
                models: [Object.assign({}, m0, { w: nextW })]
              });
            });
          }
          info.dice.push({ l: 'Malefic Surge Ld (' + u.label + ')', v: [d1, d2], ok: passed });
          info.lines.push('Malefic Surge (' + u.label + '): rolled ' + (d1 + d2) + (passed ? ' (passed)' : (' (failed: -' + mw + ' MW)')) + ' \u2192 ' + choice.replace('diabolic_', 'Diabolic Power ') + '!');
        });
      }
    },

    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Abhorrent/.test(u.kw || '')) return 1;
        if (u.name === 'War Dog Karnivore') return 2;
        if (/War Dog/.test(u.kw || '')) return 3;
        return 4;
      };
      return rank(a) - rank(b);
    },

    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var objs = (C.terrain && C.terrain.obj) || [];
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 10) : 10;

      if (!state.isAnchor && !state.hold && !/^(Knight Tyrant|Knight Desecrator|War Dog Executioner)$/.test(u.name || '')) {
        var prey = AI.pickWeightedPrey(u, curCtx, state.c0, liveCur, function (t, onObj) {
          var mult = t.bs ? 0.75 : (/Vehicle|Monster|Titanic/i.test(t.kw || '') ? 0.8 : 1.0);
          return onObj ? mult * 0.82 : mult;
        });
        var openObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var dE = prey ? prey.edgeD : Infinity;
        var goObj = !!(openObj && u.name !== 'Knight Rampager' && dO <= dE * (profile.objectiveBias || 1.35));
        var Q = goObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        return {
          target: Q,
          toObj: goObj,
          adv: !state.canSeeEnemy && chNeed > 10,
          stopDist: goObj ? 0 : (u.name === 'Knight Abominant' ? 3.5 : 2.6),
          skipStage: true,
          label: goObj ? ('Objective ' + (objs.indexOf(openObj) + 1) + ' (Dread projection)') : prey.unit.label
        };
      }
      return null;
    },

    filterMoveCandidates: function (u, cand, state, C) {
      var liveCur = state.cur || C.all;
      if (/War Dog/i.test(u.kw || '')) {
        var abhModels = AI.findAuraModels(C, u.p, function (z) { return /Abhorrent|Dominus/i.test(z.kw || ''); }, liveCur, u.id);
        var res = AI.keepWithinAura(u, cand, state, abhModels, 9, 1.8);
        if (res !== cand) return res;
      }
      return cand;
    },

    // End of Movement: Knight Abominant — Warp Storms (9": 3+ = D3 Mortal Wounds)
    onEndOfMovement: function (cur, C, A, info) {
      var R = rules();
      if (!A || !A.patchU) return null;
      var aboms = (C.units || []).filter(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length && u.name === 'Knight Abominant' && u.warpStormTurn !== C.tNo;
      });
      if (!aboms.length) return null;

      aboms.forEach(function (ab) {
        ab.warpStormTurn = C.tNo;
        A.patchU(ab.id, function (x) { return Object.assign({}, x, { warpStormTurn: C.tNo }); });
        (C.units || []).forEach(function (eu) {
          if (eu.p === C.p || eu.status !== 'placed' || !(eu.models && eu.models.length)) return;
          if (AI.unitDist(ab, eu, cur) > 9 + 1e-9) return;
          var roll = R.r6 ? R.r6() : 4;
          info.dice.push({ l: 'Warp Storms 1D6 \u2192 ' + eu.label, v: [roll], ok: roll >= 3 });
          if (roll >= 3) {
            var mw = R.rx ? R.rx('D3').t : 2;
            var fnp = R.fnpOf ? R.fnpOf(eu, true, C) : null;
            var res = R.applyDamagePackets11e ? R.applyDamagePackets11e(eu.models, [mw], fnp) : null;
            if (res) {
              A.patchU(eu.id, function (x) {
                return res.models.length ? R.rv(x, res.models) : Object.assign({}, x, { status: 'destroyed', models: [] });
              });
              info.lines.push('Warp Storms (' + ab.label + ' \u2192 ' + eu.label + '): rolled ' + roll + ' \u2192 ' + res.lostWounds + ' Mortal Wound(s)!');
            }
          }
        });
      });
      return null;
    },

    // Start of Shooting: Knight Abominant — Vortex Terrors (24": force Battle-shock test)
    beforeShoot: function (C, A) {
      var R = rules();
      if (!A || !A.patchU) return false;
      var ab = (C.units || []).find(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length && u.name === 'Knight Abominant' && u.vortexTurn !== C.tNo;
      });
      if (!ab) return false;
      var vis24 = AI.visT(ab, 24, C).filter(function (t) { return !t.bs; });
      if (!vis24.length) return false;

      var tgt = vis24.sort(function (a, b) { return b.cost - a.cost; })[0];
      var d1 = R.r6 ? R.r6() : 3, d2 = R.r6 ? R.r6() : 3;
      var ldNeed = R.Ldn ? R.Ldn(tgt, C) : 7;
      var pass = (d1 + d2) >= ldNeed;
      ab.vortexTurn = C.tNo;
      A.patchU(ab.id, function (x) { return Object.assign({}, x, { vortexTurn: C.tNo }); });
      if (!pass) {
        tgt.bs = true;
        A.patchU(tgt.id, function (x) { return Object.assign({}, x, { bs: true }); });
      }
      var msg = ab.label + ' unleashes Vortex Terrors on ' + tgt.label + ' (Ld ' + ldNeed + '+): rolled ' + d1 + ' + ' + d2 + ' = ' + (d1 + d2) + (pass ? ' (passed).' : ' \u2192 FAILED (Battle-shocked, 0 OC & Doom +1 to Wound active)!');
      if (A.say) A.say(AI.pl(C.p) + ': ' + msg);
      if (A.aiR) return A.aiR('Vortex Terrors: ' + ab.label, [msg], [{ l: 'Battle-shock 2D6: ' + tgt.label, v: [d1, d2], ok: pass }]);
      return true;
    },

    scoreShoot: function (c, baseScore, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;
      var mult = 1.0;
      var side = C.arm && C.arm[u.p];
      if (side && side.markedPreyId === t.id && /War Dog/i.test(u.kw || '')) mult *= 1.35;
      if (t.bs) mult *= 1.25;
      if (u.name === 'War Dog Brigand' && AI.isOnAnyObj(t, C)) mult *= 1.3;
      if (w.S >= 12 && /Vehicle|Monster|Titanic/i.test(t.kw || '')) mult *= 1.45;
      return baseScore * mult;
    },

    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 10;
      if (u.name === 'War Dog Karnivore' || u.name === 'Knight Rampager') lim = Math.min(12, lim + 1);
      return lim;
    },

    beforeFight: function (C, A) {
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        unitFilter: function (x) { return /^(Knight Rampager|Knight Ruinator|Knight Abominant|War Dog Karnivore)$/.test(x.name || ''); }
      });
    }
  };

  WH.registerFactionAI('chaosknights', {
    profiles: PROFILES,
    hooks: HOOKS
  });

  D.PRESETS.chaosknights = [
    {
      id: 'ck_500_houndpack',
      name: '500 pts \u2014 Houndpack War Dog Hunt',
      faction: 'chaosknights',
      dets: ['Houndpack Lance'],
      points: 500,
      items: [
        { name: 'War Dog Brigand', count: 1 },
        { name: 'War Dog Karnivore', count: 1 },
        { name: 'War Dog Stalker', count: 1 }
      ]
    },
    {
      id: 'ck_1000_traitoris_dread',
      name: '1000 pts \u2014 Traitoris Dread Lance',
      faction: 'chaosknights',
      dets: ['Traitoris Lance'],
      points: 1000,
      items: [
        { name: 'Knight Abominant', count: 1 },
        { name: 'Knight Ruinator', count: 1 },
        { name: 'War Dog Brigand', count: 1 },
        { name: 'War Dog Karnivore', count: 1 }
      ]
    }
  ];
})(typeof globalThis !== 'undefined' ? globalThis : window);