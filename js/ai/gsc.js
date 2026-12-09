// js/ai/gsc.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var GSC_MELEE_RE = /^(Patriarch|Purestrain Genestealers|Aberrants|Abominant|Hybrid Metamorphs|Acolyte Hybrids with Autopistols|Goliath Rockgrinder|Sanctus|Locus)$/;
  var NON_CHARGER_GSC_RE = /^(Neophyte Hybrids|Acolyte Hybrids with Hand Flamers|Achilles Ridgerunners|Goliath Truck|Kelermorph|Reductus Saboteur|Jackal Alphus|Benefictus|Nexos|Clamavus|Magus|Brood Brothers Shock Troops|Brood Brothers Scout Sentinels|Brood Brothers Chimera|Brood Brothers Hellhound|Brood Brothers Leman Russ)$/;

  /* ---- 1. Competitive AI Profiles ---- */

  var hostOfAscensionProfile = {
    label: 'Host of Ascension (Deep Strike Crossfire & Demolition Ambush)',
    preferredDetachments: ['Host of Ascension', 'Subterranean Uprising'],
    roleWeights: { gunline: 1.54, hybrid: 1.4, melee: 1.32, screen: 1.28, transport: 1.18 },
    advanceBias: 1.15,
    stageInCover: 1.34,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: ['Purestrain Genestealers', 'Reductus Saboteur', 'Hybrid Metamorphs', 'Goliath Truck', 'Goliath Rockgrinder', 'Acolyte Hybrids with Autopistols'],
      backlineUnits: ['Achilles Ridgerunners', 'Neophyte Hybrids'],
      screenUnits: ['Atalan Jackals', 'Purestrain Genestealers', 'Neophyte Hybrids'],
      reservesUnits: ['Neophyte Hybrids', 'Primus', 'Benefictus', 'Acolyte Hybrids with Hand Flamers', 'Kelermorph'],
      preferRuinsFor: ['Neophyte Hybrids', 'Acolyte Hybrids with Autopistols', 'Hybrid Metamorphs', 'Reductus Saboteur'],
      transportPairs: {
        'Goliath Truck': ['Hybrid Metamorphs', 'Biophagus', 'Acolyte Hybrids with Hand Flamers', 'Acolyte Hybrids with Autopistols']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.5, clearScreensMultiplier: 1.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: { maxChargeDist: 9, priorityOrder: ['Purestrain Genestealers', 'Aberrants', 'Hybrid Metamorphs', 'Goliath Rockgrinder', 'Acolyte Hybrids with Autopistols'] }
  };

  var biosancticProfile = {
    label: 'Biosanctic Broodsurge (Aberrants, Purestrains & Patriarch Blitz)',
    preferredDetachments: ['Biosanctic Broodsurge', 'Subterranean Uprising'],
    roleWeights: { melee: 1.64, hybrid: 1.4, transport: 1.32, screen: 1.25, gunline: 1.15 },
    advanceBias: 1.36,
    stageInCover: 1.25,
    objectiveBias: 1.36,
    deploy: {
      forwardUnits: ['Purestrain Genestealers', 'Patriarch', 'Aberrants', 'Abominant', 'Biophagus', 'Hybrid Metamorphs', 'Goliath Truck', 'Goliath Rockgrinder'],
      backlineUnits: ['Achilles Ridgerunners', 'Neophyte Hybrids'],
      screenUnits: ['Purestrain Genestealers', 'Neophyte Hybrids', 'Atalan Jackals'],
      reservesUnits: ['Aberrants', 'Acolyte Hybrids with Hand Flamers', 'Purestrain Genestealers'],
      preferRuinsFor: ['Aberrants', 'Purestrain Genestealers', 'Hybrid Metamorphs'],
      transportPairs: {
        'Goliath Truck': ['Aberrants', 'Biophagus', 'Hybrid Metamorphs'],
        'Goliath Rockgrinder': ['Hybrid Metamorphs', 'Acolyte Hybrids with Autopistols']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry'] },
    charge: { maxChargeDist: 10, priorityOrder: ['Patriarch', 'Abominant', 'Aberrants', 'Purestrain Genestealers', 'Hybrid Metamorphs', 'Goliath Rockgrinder'] }
  };

  var outlanderClawProfile = {
    label: 'Outlander Claw (Jackals, Ridgerunners & Goliath Convoy)',
    preferredDetachments: ['Outlander Claw', 'Subterranean Uprising'],
    roleWeights: { transport: 1.52, gunline: 1.48, screen: 1.46, hybrid: 1.44, melee: 1.25 },
    advanceBias: 1.38,
    stageInCover: 1.15,
    objectiveBias: 1.54,
    deploy: {
      forwardUnits: ['Atalan Jackals', 'Jackal Alphus', 'Goliath Rockgrinder', 'Goliath Truck', 'Hybrid Metamorphs', 'Reductus Saboteur', 'Purestrain Genestealers'],
      backlineUnits: ['Achilles Ridgerunners', 'Neophyte Hybrids'],
      screenUnits: ['Atalan Jackals', 'Purestrain Genestealers'],
      reservesUnits: ['Acolyte Hybrids with Hand Flamers', 'Kelermorph'],
      preferRuinsFor: ['Neophyte Hybrids', 'Reductus Saboteur'],
      transportPairs: {
        'Goliath Truck': ['Acolyte Hybrids with Hand Flamers', 'Hybrid Metamorphs', 'Neophyte Hybrids'],
        'Goliath Rockgrinder': ['Acolyte Hybrids with Autopistols', 'Hybrid Metamorphs']
      }
    },
    movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 13, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.6, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: { maxChargeDist: 9, priorityOrder: ['Goliath Rockgrinder', 'Purestrain Genestealers', 'Hybrid Metamorphs', 'Acolyte Hybrids with Autopistols'] }
  };

  var xenocreedProfile = {
    label: 'Xenocreed Congregation (Fanatical Character-Led Cult Tide)',
    preferredDetachments: ['Xenocreed Congregation', 'Subterranean Uprising'],
    roleWeights: { melee: 1.52, hybrid: 1.48, screen: 1.38, gunline: 1.28, transport: 1.25 },
    advanceBias: 1.32,
    stageInCover: 1.26,
    objectiveBias: 1.45,
    deploy: {
      forwardUnits: ['Hybrid Metamorphs', 'Acolyte Iconward', 'Biophagus', 'Locus', 'Acolyte Hybrids with Autopistols', 'Primus', 'Magus', 'Goliath Truck', 'Purestrain Genestealers'],
      backlineUnits: ['Achilles Ridgerunners', 'Neophyte Hybrids'],
      screenUnits: ['Neophyte Hybrids', 'Purestrain Genestealers'],
      reservesUnits: ['Acolyte Hybrids with Hand Flamers', 'Neophyte Hybrids'],
      preferRuinsFor: ['Hybrid Metamorphs', 'Acolyte Hybrids with Autopistols', 'Neophyte Hybrids'],
      transportPairs: {
        'Goliath Truck': ['Hybrid Metamorphs', 'Acolyte Hybrids with Autopistols']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster'] },
    charge: { maxChargeDist: 10, priorityOrder: ['Locus', 'Acolyte Hybrids with Autopistols', 'Hybrid Metamorphs', 'Purestrain Genestealers'] }
  };

  var broodBrothersProfile = {
    label: 'Brood Brothers Auxilia (Leman Russes, Sentinels & Cult Guerrillas)',
    preferredDetachments: ['Brood Brothers Auxilia', 'Host of Ascension'],
    roleWeights: { gunline: 1.56, screen: 1.35, hybrid: 1.32, transport: 1.25, melee: 1.2 },
    advanceBias: 1.1,
    stageInCover: 1.28,
    objectiveBias: 1.36,
    deploy: {
      forwardUnits: ['Brood Brothers Scout Sentinels', 'Brood Brothers Hellhound', 'Brood Brothers Chimera', 'Brood Brothers Shock Troops', 'Purestrain Genestealers', 'Reductus Saboteur'],
      backlineUnits: ['Brood Brothers Leman Russ', 'Achilles Ridgerunners', 'Neophyte Hybrids'],
      screenUnits: ['Brood Brothers Shock Troops', 'Brood Brothers Scout Sentinels'],
      reservesUnits: ['Neophyte Hybrids', 'Primus', 'Benefictus', 'Acolyte Hybrids with Hand Flamers', 'Kelermorph'],
      preferRuinsFor: ['Neophyte Hybrids', 'Brood Brothers Shock Troops'],
      transportPairs: {
        'Brood Brothers Chimera': ['Brood Brothers Shock Troops']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.45, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: { maxChargeDist: 9, priorityOrder: ['Purestrain Genestealers', 'Acolyte Hybrids with Autopistols', 'Hybrid Metamorphs'] }
  };

  var PROFILES = {
    'default': hostOfAscensionProfile,
    'host-of-ascension': hostOfAscensionProfile,
    'biosanctic-broodsurge': biosancticProfile,
    'outlander-claw': outlanderClawProfile,
    'xenocreed-congregation': xenocreedProfile,
    'brood-brothers': broodBrothersProfile
  };

  /* ---- 2. Cult Ambush AI Spending & Regeneration ---- */

  function ensureResurgencePool(C, A) {
    var R = rules();
    var side = (C.arm && C.arm[C.p]) || {};
    if (side.gscRpInit) return side.gscRp || 0;
    var h = R.getFactionHooks ? R.getFactionHooks('gsc') : null;
    var startRp = (h && h.getStartingResurgencePoints) ? h.getStartingResurgencePoints(C) : 6;
    if (A && A.upd) {
      A.upd(C.p, function (s) { return Object.assign({}, s, { gscRpInit: true, gscRp: startRp, gscRpMax: startRp }); });
    }
    return startRp;
  }

  function spendAiResurgencePoints(C, A, lines) {
    if (C.bt.round >= 5 || !A.patchU || !A.upd) return;
    var R = rules();
    var h = R.getFactionHooks ? R.getFactionHooks('gsc') : null;
    if (!h || !h.getResurgenceCost || !h.buildRespawnedCultUnit) return;

    var rp = ensureResurgencePool(C, A);
    if (rp <= 0) return;

    var deadCult = (C.units || [])
      .filter(function (u) {
        return u && u.p === C.p && (u.status === 'destroyed' || !(u.models && u.models.length)) &&
          h.getResurgenceCost(u) != null && h.getResurgenceCost(u) <= rp;
      })
      .sort(function (a, b) { return b.cost - a.cost; });

    deadCult.forEach(function (u) {
      var cost = h.getResurgenceCost(u);
      if (cost == null || cost > rp) return;
      rp -= cost;
      var rebuilt = h.buildRespawnedCultUnit(u);
      A.patchU(u.id, function () { return rebuilt; });
      var msg = 'Cult Ambush (spends ' + cost + ' RP, ' + rp + ' RP left): destroyed ' + rebuilt.label + ' returns at full Starting Strength into Strategic Reserves!';
      if (lines) lines.push(msg);
      else if (A.say) A.say(AI.pl(C.p) + ': ' + msg);
    });

    A.upd(C.p, function (s) { return Object.assign({}, s, { gscRpInit: true, gscRp: rp }); });
  }

  /* ---- 3. Faction AI Hooks ---- */

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Neophyte Hybrids' && !x.ldr; },
        function (x) { return x.name === 'Brood Brothers Shock Troops'; },
        function (x) { return x.name === 'Acolyte Hybrids with Autopistols' && !x.ldr; }
      ]);
    },

    canEmbark: function (u, t) {
      if (!u || !t || !/Infantry/i.test(u.kw || '')) return false;
      if (t.name === 'Brood Brothers Chimera') return /\bBrood Brothers\b/i.test(u.kw || '');
      if (t.name === 'Goliath Truck') {
        if (/\bBrood Brothers\b/i.test(u.kw || '')) return false;
        var slots = (u.name === 'Aberrants' || u.name === 'Abominant') ? 2 : 1;
        return ((u.models || []).length * slots) <= 12 && /^(Aberrants|Hybrid Metamorphs|Acolyte Hybrids with Hand Flamers|Acolyte Hybrids with Autopistols)$/.test(u.name || '');
      }
      if (t.name === 'Goliath Rockgrinder') {
        if (/\bBrood Brothers\b/i.test(u.kw || '') || u.name === 'Aberrants') return false;
        return (u.models || []).length <= 6 && /^(Hybrid Metamorphs|Acolyte Hybrids with Autopistols|Acolyte Hybrids with Hand Flamers)$/.test(u.name || '');
      }
      return false;
    },

    deployAnchor: function (u, rect, C) {
      if (/^(Achilles Ridgerunners|Brood Brothers Leman Russ)$/.test(u.name || '')) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Achilles Ridgerunners|Brood Brothers Leman Russ)$/, { midDepth: true });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.0 });
    },

    onCommand: function (C, A, info) {
      var R = rules(), G = geo();
      ensureResurgencePool(C, A);
      spendAiResurgencePoints(C, A, info.lines);

      // Acolyte Hybrids with Autopistols: Vile Insurrectionists (+1 CP on controlled Objective, 4+)
      var acolOnObj = info.mine.find(function (u) {
        return u.name === 'Acolyte Hybrids with Autopistols' && AI.isOnControlledObj && AI.isOnAnyObj(u, C);
      });
      if (acolOnObj) {
        var rollCp = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
        if (rollCp >= 4 && A.spendCp) {
          A.spendCp(C.p, -1);
          info.lines.push('Vile Insurrectionists (' + acolOnObj.label + ' rolled ' + rollCp + ' on Objective): generates +1 CP!');
        }
      }

      // Cult Icon model regeneration (Neophyte Hybrids = up to 3 models; Acolytes/Metamorphs = up to D3 models)
      info.mine
        .filter(function (u) { return u.spec && u.spec['Cult Icon'] > 0 && AI.bgAliveOf(u) < AI.bgStartOf(u) && u.iconRegenTurn !== C.tNo; })
        .forEach(function (u) {
          var maxBack = u.name === 'Neophyte Hybrids' ? 3 : (R.rx ? R.rx('D3').t : 2);
          var missing = AI.bgStartOf(u) - AI.bgAliveOf(u);
          var count = Math.min(maxBack, missing);
          if (count > 0 && A.patchU) {
            var refM = (u.models || []).find(function (m) { return !m.ld; }) || u.models[0];
            if (!refM) return;
            var added = [];
            for (var k = 0; k < count; k++) {
              var ang = ((k * 75) + 15) * Math.PI / 180;
              var r0 = refM.r || 0.55;
              var cx = Math.max(r0 + 0.2, Math.min(C.board.W - r0 - 0.2, refM.x + Math.cos(ang) * (r0 * 2.3)));
              var cy = Math.max(r0 + 0.2, Math.min(C.board.H - r0 - 0.2, refM.y + Math.sin(ang) * (r0 * 2.3)));
              added.push(Object.assign({}, refM, {
                id: u.id + '-ico' + C.tNo + '_' + k,
                n: u.name + ' (Icon)',
                ld: false,
                placed: true,
                x: cx,
                y: cy,
                w: 1,
                mx: 1
              }));
            }
            A.patchU(u.id, function (q) {
              return Object.assign({}, q, { iconRegenTurn: C.tNo, models: (q.models || []).concat(added) });
            });
            info.lines.push('Cult Icon (' + u.label + '): returns ' + added.length + ' destroyed model(s) to the uprising!');
          }
        });

      // Magus: Mind Control (-1 Hit on visible enemy within 18")
      info.mine
        .filter(function (u) { return AI.hasU(u, 'Magus'); })
        .forEach(function (mg) {
          var tgt = AI.visT(mg, 18, C).sort(function (a, b) { return b.cost - a.cost; })[0];
          if (tgt && A.patchU) {
            A.patchU(tgt.id, function (q) { return Object.assign({}, q, { magusMindTurn: C.tNo }); });
            info.lines.push('Mind Control (' + mg.label + '): clouds ' + tgt.label + ' (-1 to Hit rolls)!');
          }
        });
    },

    reservesOrder: function (list) {
      var rank = function (u) {
        if (u.name === 'Achilles Ridgerunners') return 1;
        if (/^(Neophyte Hybrids|Acolyte Hybrids with Hand Flamers|Kelermorph)$/.test(u.name || '')) return 2;
        return 3;
      };
      return list.slice().sort(function (a, b) { return rank(a) - rank(b); });
    },

    shouldDisembark: function (c, tr, state, C, profile) {
      var baseDist = (profile && profile.movement && profile.movement.disembarkEnemyDist != null) ? profile.movement.disembarkEnemyDist : 13;
      if (state.moved) return state.objWithin(3.2);
      return state.enemyDist <= baseDist || state.objWithin(9);
    },

    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var Mv = (R.Mof && R.Mof(u, curCtx)) || 6;
      var uName = u.name || '';
      var side = (C.arm && C.arm[u.p]) || {};

      var stickyDone = (uName === 'Neophyte Hybrids' || uName === 'Brood Brothers Shock Troops' ||
        (uName === 'Atalan Jackals' && AI.hasDet(side, 'Outlander Claw'))) && AI.onStickySafeObj(u, curCtx, liveCur);

      if ((GSC_MELEE_RE.test(uName) || stickyDone) && !state.isAnchor && (!state.hold || stickyDone)) {
        var prey = AI.pickWeightedPrey(u, curCtx, state.c0, liveCur, function (t, onObj) {
          return onObj ? 0.78 : 1.0;
        });
        var openO = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openO ? G.dist(state.c0, openO) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var mvMod = (R.getMoveMod && R.getMoveMod(u, curCtx)) || {};
        var canAdvChg = !!(mvMod.canChargeAfterAdvance || mvMod.chargeAfterAdvance);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var inChWin = chNeed <= (chLim - 0.5);
        var goO = !!(openO && !inChWin && dO <= dE * (profile.objectiveBias || 1.38));
        var Q = goO ? openO : (prey ? prey.cen : null);
        if (!Q) return null;

        return {
          target: Q,
          toObj: goO,
          adv: canAdvChg ? (goO ? dO > Mv : chNeed > 4.0) : (!inChWin && (goO ? dO > Mv : dE > Mv + chLim + 1)),
          stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goO ? 'Objective' : (prey.unit.label + ' (Cult uprising)')
        };
      }
      return null;
    },

    onEndOfMovement: function (cur, C, A, info) {
      var R = rules();
      var curCtx = Object.assign({}, C, { all: cur });

      // Atalan Jackals: Demolition Run (1D6 per model within 6" of enemy: 4+ = 1 MW)
      (C.units || [])
        .filter(function (u) {
          return u.p === C.p && u.status === 'placed' && u.name === 'Atalan Jackals' &&
            u.demoRunTurn !== C.tNo && !(R.eng && R.eng(u, curCtx));
        })
        .forEach(function (jk) {
          var targetE = (C.units || []).find(function (e) {
            return e.p !== C.p && e.status === 'placed' && (e.models || []).length && R.edU && R.edU(jk, e, curCtx) <= 6 + 1e-9;
          });
          if (targetE && A.patchU) {
            var cnt = (jk.models || []).length;
            var mws = 0;
            for (var i = 0; i < cnt; i++) {
              if ((R.r6 ? R.r6() : 4) >= 4) mws++;
            }
            A.patchU(jk.id, function (q) { return Object.assign({}, q, { demoRunTurn: C.tNo }); });
            if (mws > 0 && R.applyDamagePackets11e) {
              A.patchU(targetE.id, function (q) {
                var res = R.applyDamagePackets11e(q.models, [{ dmg: mws, isMW: true, cap1: false }], function (tm) {
                  return R.fnpOf ? R.fnpOf(q, true, curCtx, { model: tm }) : null;
                });
                if (!res.models.length) return Object.assign({}, q, { status: 'destroyed', models: [] });
                return R.rv ? R.rv(q, res.models) : Object.assign({}, q, { models: res.models });
              });
            }
            info.lines.push('Demolition Run (' + jk.label + ' -> ' + targetE.label + '): inflicts ' + mws + ' Mortal Wound(s)!');
          }
        });
    },

    onBeforeUnitShoot: function (u, t, w, C, A) {
      if (!u || !t || !A.patchU) return;
      // Achilles Ridgerunners: apply Crossfire (+1 AP & strip Cover) for subsequent GSC shooters!
      if (u.name === 'Achilles Ridgerunners' && t.crossfireTurn !== C.tNo) {
        A.patchU(t.id, function (q) { return Object.assign({}, q, { crossfireTurn: C.tNo }); });
        if (A.say) A.say(AI.pl(C.p) + ': Crossfire (' + u.label + ') marks ' + t.label + ' (+1 AP & no Cover for Cult attacks this phase)!');
      }
      // Jackal Alphus: Priority Target
      if (AI.hasU(u, 'Jackal Alphus') && t.alphusMarkTurn !== C.tNo) {
        A.patchU(t.id, function (q) { return Object.assign({}, q, { alphusMarkTurn: C.tNo }); });
      }
      // Brood Brothers Auxilia: Integrated Tactics (+1 ranged Hit within 18")
      var side = (C.arm && C.arm[u.p]) || {};
      if (AI.hasDet(side, 'Brood Brothers Auxilia') && /\bBrood Brothers\b/i.test(u.kw || '') && AI.unitDist(u, t) <= 18 + 1e-9 && t.bbSpotTurn !== C.tNo) {
        A.patchU(t.id, function (q) { return Object.assign({}, q, { bbSpotTurn: C.tNo }); });
      }
    },

    canCleanse: function (u) {
      return /^(Neophyte Hybrids|Brood Brothers Shock Troops|Atalan Jackals)$/.test(u.name || '');
    },

    scoreShoot: function (c, baseScore, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;
      var mult = 1.0;
      // Fire Achilles Ridgerunners FIRST before other units to apply Crossfire +1 AP!
      if (u.name === 'Achilles Ridgerunners' && t.crossfireTurn !== C.tNo) mult *= 1.65;
      else if (t.crossfireTurn === C.tNo && u.name !== 'Achilles Ridgerunners') mult *= 1.3;
      if ((w.S >= 9 || /Demolition|Mining laser|Psionic/i.test(w.n || '')) && /Vehicle|Monster|Titanic/i.test(t.kw || '')) {
        mult *= 1.45;
      }
      return baseScore * mult;
    },

    chargeLimit: function (u, baseLim, C, profile) {
      if (NON_CHARGER_GSC_RE.test(u.name || '')) return 0;
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : baseLim;
      var side = (C.arm && C.arm[u.p]) || {};
      if (AI.hasDet(side, 'Biosanctic Broodsurge') && /^(Aberrants|Purestrain Genestealers|Patriarch|Abominant)$/.test(u.name || '')) {
        lim = Math.min(11, lim + 1);
      }
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return ['Patriarch', 'Aberrants', 'Purestrain Genestealers', 'Hybrid Metamorphs', 'Goliath Rockgrinder', 'Acolyte Hybrids with Autopistols'];
    },

    beforeFight: function (C, A) {
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        announce: true,
        unitFilter: function (x) { return GSC_MELEE_RE.test(x.name || '') || x.cost >= 130; }
      });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if (AI.hasU(u, 'Biophagus') && !u.bioSurgeUsed && t && /Infantry/i.test(t.kw || '') && A.patchU) {
        A.patchU(u.id, function (q) { return Object.assign({}, q, { bioSurgeUsed: true, bioSurgeTurn: C.tNo }); });
        if (A.say) A.say(AI.pl(C.p) + ': Biological Warfare (' + u.label + ') -> +1 to melee Wound rolls against Infantry this phase!');
      }
      if (AI.hasU(u, 'Acolyte Iconward') && !u.iconwardSurgeUsed && A.patchU) {
        A.patchU(u.id, function (q) { return Object.assign({}, q, { iconwardSurgeUsed: true, iconwardSurgeTurn: C.tNo }); });
      }
      AI.tryEpicChallenge(u, t, best, C, A, { minCp: 2 });
    },

    afterFight: function (C, A) {
      spendAiResurgencePoints(C, A, null);
      return false;
    }
  };

  WH.registerFactionAI('gsc', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
