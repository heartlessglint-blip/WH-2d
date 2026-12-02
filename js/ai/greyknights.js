// js/ai/greyknights.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  /* ============================================================================
   * 1. GREY KNIGHTS COMPETITIVE UNIT BUCKETS
   * Role tables are registered centrally by js/factions/greyknights.js.
   * ============================================================================ */

  var GK_HAMMER_RE = /^(Paladin Squad|Brotherhood Terminator Squad|Grand Master in Nemesis Dreadknight|Nemesis Dreadknight|Grand Master Voldus|Grand Master|Brother-Captain|Brotherhood Chaplain)$/;
  var NON_CHARGER_GK_RE = /^(Purgation Squad|Rhino|Razorback|Land Raider|Land Raider Crusader|Land Raider Redeemer|Stormraven Gunship|Stormhawk Interceptor|Stormtalon Gunship|Grey Knights Thunderhawk Gunship)$/;
  var ASSAULT_RAMP_RE = /^(Land Raider|Land Raider Crusader|Land Raider Redeemer)$/;
  var GK_EPIC_CHAR_RE = /^(Grand Master|Grand Master Voldus|Brother-Captain|Brotherhood Chaplain)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 9 DETACHMENTS COVERED)
   * ============================================================================ */

  var warpbanePurifiersProfile = {
    label: 'Warpbane Task Force (Crowe, Purifiers & Hallowed Ground)',
    preferredDetachments: ['Warpbane Task Force', 'Fires of Purgation', 'Immaterial Interdiction'],
    roleWeights: { hybrid: 1.54, melee: 1.38, gunline: 1.32, screen: 1.25, transport: 1.12, artillery: 0.9, aircraft: 0.9 },
    advanceBias: 1.05,
    stageInCover: 1.28,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: ['Purifier Squad', 'Castellan Crowe', 'Interceptor Squad', 'Grand Master in Nemesis Dreadknight', 'Nemesis Dreadknight', 'Strike Squad', 'Razorback', 'Rhino'],
      backlineUnits: ['Purgation Squad', 'Venerable Dreadnought', 'Brotherhood Techmarine'],
      screenUnits: ['Strike Squad', 'Rhino'],
      reservesUnits: ['Paladin Squad', 'Brotherhood Terminator Squad', 'Grand Master', 'Brother-Captain', 'Brotherhood Chaplain'],
      preferRuinsFor: ['Purifier Squad', 'Strike Squad', 'Purgation Squad', 'Interceptor Squad'],
      transportPairs: {
        'Razorback': ['Purifier Squad', 'Strike Squad', 'Purgation Squad'],
        'Rhino': ['Purifier Squad', 'Castellan Crowe', 'Strike Squad', 'Purgation Squad'],
        'Land Raider Redeemer': ['Paladin Squad', 'Brotherhood Terminator Squad']
      }
    },
    movement: { disembarkEnemyDist: 16, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, hallowedAuraRange: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.35, clearScreensMultiplier: 1.4, targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Paladin Squad', 'Grand Master in Nemesis Dreadknight', 'Brotherhood Terminator Squad', 'Nemesis Dreadknight', 'Castellan Crowe', 'Purifier Squad', 'Interceptor Squad', 'Strike Squad']
    }
  };

  var brotherhoodTeleportProfile = {
    label: 'Brotherhood Strike & Augurium (Gate of Infinity Teleport Assault)',
    preferredDetachments: ['Brotherhood Strike', 'Augurium Task Force', 'Immaterial Interdiction'],
    roleWeights: { hybrid: 1.5, melee: 1.48, screen: 1.3, gunline: 1.15, transport: 0.95, artillery: 0.85, aircraft: 0.9 },
    advanceBias: 1.12,
    stageInCover: 1.3,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: ['Strike Squad', 'Interceptor Squad', 'Brotherhood Librarian', 'Brotherhood Terminator Squad', 'Nemesis Dreadknight'],
      backlineUnits: ['Purgation Squad', 'Venerable Dreadnought'],
      screenUnits: ['Strike Squad'],
      reservesUnits: ['Paladin Squad', 'Grand Master in Nemesis Dreadknight', 'Brotherhood Terminator Squad', 'Purifier Squad', 'Castellan Crowe', 'Grand Master', 'Brother-Captain', 'Brotherhood Chaplain'],
      preferRuinsFor: ['Strike Squad', 'Interceptor Squad', 'Brotherhood Terminator Squad', 'Purifier Squad'],
      transportPairs: {
        'Razorback': ['Strike Squad', 'Purgation Squad'],
        'Rhino': ['Purifier Squad', 'Strike Squad']
      }
    },
    movement: { disembarkEnemyDist: 15, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, clearScreensMultiplier: 1.4, targetPriority: ['Character', 'Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Paladin Squad', 'Grand Master in Nemesis Dreadknight', 'Brotherhood Terminator Squad', 'Nemesis Dreadknight', 'Interceptor Squad', 'Purifier Squad', 'Strike Squad']
    }
  };

  var hallowedConclaveProfile = {
    label: 'Hallowed Conclave & Banishers (Terminator & Paladin Anvil)',
    preferredDetachments: ['Hallowed Conclave', 'Banishers', 'Argent Assault'],
    roleWeights: { melee: 1.62, hybrid: 1.4, transport: 1.28, screen: 1.2, gunline: 1.05, artillery: 0.85, aircraft: 0.85 },
    advanceBias: 1.08,
    stageInCover: 1.22,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: ['Brotherhood Terminator Squad', 'Paladin Squad', 'Grand Master Voldus', 'Grand Master', 'Brother-Captain', 'Brotherhood Chaplain', 'Brotherhood Librarian', 'Land Raider Redeemer', 'Land Raider Crusader', 'Strike Squad'],
      backlineUnits: ['Venerable Dreadnought', 'Purgation Squad'],
      screenUnits: ['Strike Squad'],
      reservesUnits: ['Paladin Squad', 'Brotherhood Terminator Squad', 'Grand Master in Nemesis Dreadknight'],
      preferRuinsFor: ['Brotherhood Terminator Squad', 'Paladin Squad', 'Strike Squad'],
      transportPairs: {
        'Land Raider Redeemer': ['Paladin Squad', 'Grand Master Voldus', 'Brotherhood Chaplain', 'Brotherhood Terminator Squad'],
        'Land Raider Crusader': ['Paladin Squad', 'Brotherhood Terminator Squad'],
        'Land Raider': ['Paladin Squad', 'Brotherhood Terminator Squad']
      }
    },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.2, clearScreensMultiplier: 1.45, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Grand Master Voldus', 'Paladin Squad', 'Brotherhood Terminator Squad', 'Grand Master in Nemesis Dreadknight', 'Nemesis Dreadknight', 'Strike Squad']
    }
  };

  var sancticSpearheadProfile = {
    label: 'Sanctic Spearhead (Dreadknights, Land Raiders & Techmarine Forge)',
    preferredDetachments: ['Sanctic Spearhead', 'Fires of Purgation', 'Argent Assault'],
    roleWeights: { hybrid: 1.62, transport: 1.38, gunline: 1.35, melee: 1.3, screen: 1.15, artillery: 0.9, aircraft: 1.05 },
    advanceBias: 1.25,
    stageInCover: 1.05,
    objectiveBias: 1.25,
    deploy: {
      forwardUnits: ['Grand Master in Nemesis Dreadknight', 'Nemesis Dreadknight', 'Land Raider Redeemer', 'Land Raider', 'Stormraven Gunship', 'Razorback', 'Brotherhood Techmarine', 'Strike Squad'],
      backlineUnits: ['Venerable Dreadnought', 'Purgation Squad'],
      screenUnits: ['Strike Squad', 'Rhino'],
      reservesUnits: ['Grand Master in Nemesis Dreadknight', 'Nemesis Dreadknight', 'Paladin Squad', 'Stormhawk Interceptor', 'Stormtalon Gunship'],
      preferRuinsFor: ['Strike Squad', 'Purgation Squad', 'Brotherhood Techmarine'],
      transportPairs: {
        'Land Raider Redeemer': ['Paladin Squad', 'Brotherhood Terminator Squad'],
        'Land Raider': ['Paladin Squad', 'Brotherhood Terminator Squad'],
        'Stormraven Gunship': ['Paladin Squad', 'Brotherhood Terminator Squad', 'Purifier Squad'],
        'Razorback': ['Strike Squad', 'Purgation Squad', 'Purifier Squad'],
        'Rhino': ['Strike Squad', 'Purifier Squad']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Grand Master in Nemesis Dreadknight', 'Nemesis Dreadknight', 'Paladin Squad', 'Brotherhood Terminator Squad', 'Venerable Dreadnought', 'Strike Squad']
    }
  };

  var PROFILES = {
    'default': warpbanePurifiersProfile,
    'warpbane-purifiers': warpbanePurifiersProfile,
    'brotherhood-teleport': brotherhoodTeleportProfile,
    'hallowed-conclave': hallowedConclaveProfile,
    'sanctic-spearhead': sancticSpearheadProfile
  };

  /* ============================================================================
   * 3. GREY KNIGHTS TACTICAL HELPERS
   * ============================================================================ */

  function canFallBackAndActGk(u, C) {
    if (!u) return false;
    if (u.name === 'Nemesis Dreadknight') return true;
    return !!(AI.hasDet(C.arm && C.arm[u.p], 'Hallowed Conclave') && /Terminator/i.test(u.kw || ''));
  }

  function pickPreferredGkPrey(u, C, c0, cur) {
    var uName = u.name || '';
    var wantsArmor = /^(Grand Master in Nemesis Dreadknight|Nemesis Dreadknight|Venerable Dreadnought)$/.test(uName);
    var wantsInfantry = /^(Purifier Squad|Castellan Crowe|Brotherhood Terminator Squad|Interceptor Squad|Purgation Squad)$/.test(uName);
    var wantsElite = uName === 'Paladin Squad';

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.72;
      if (wantsInfantry && /Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.75;
      if (wantsElite && /Elite|Terminator|Character|Vehicle|Monster/i.test(kw)) mult *= 0.78;
      if (AI.hasU(u, 'Castellan Crowe') && /Character/i.test(kw)) mult *= 0.78;
      if (t.gkGuided === C.tNo) mult *= 0.85;
      if (onObj) mult *= 0.84;
      return mult;
    });
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS INTO js/ai/general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Strike Squad Sanctifying Ritual Sticky First) ---- */
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Strike Squad' && !x.ldr; }
      ]);
    },

    /* ---- Deployment: Transport Pairing ---- */
    canEmbark: function (u, t) {
      if (!u || !t || !/Infantry/i.test(u.kw || '')) return false;
      var uName = u.name || '', tName = t.name || '';
      if (uName === 'Interceptor Squad' || (uName === 'Brotherhood Techmarine' && !u.ldr)) return false;

      if (tName === 'Razorback' || tName === 'Rhino') {
        if (/Terminator/i.test(u.kw || '')) return false;
        return /^(Purifier Squad|Castellan Crowe|Strike Squad|Purgation Squad|Brotherhood Champion)$/.test(uName);
      }
      if (ASSAULT_RAMP_RE.test(tName) || tName === 'Stormraven Gunship') {
        return /^(Paladin Squad|Brotherhood Terminator Squad|Grand Master Voldus|Grand Master|Brother-Captain|Brotherhood Chaplain|Brotherhood Librarian|Purifier Squad)$/.test(uName);
      }
      return false;
    },

    /* ---- Deployment: Techmarine Vehicle Escort, Backline Lanes & Forward Ruins ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var uName = u.name || '';

      if (uName === 'Brotherhood Techmarine' && !u.ldr) {
        var topVeh = (C.units || [])
          .filter(function (z) { return z.p === u.p && z.status === 'placed' && /Vehicle/i.test(z.kw || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (topVeh && topVeh.models && topVeh.models.length) {
          return AI.clampZ(G.cen(topVeh), rect.x0, rect.y0, rect.x1, rect.y1);
        }
      }
      if (uName === 'Venerable Dreadnought' || uName === 'Purgation Squad') {
        return AI.backlineSlotAnchor(u, rect, C, /^(Venerable Dreadnought|Purgation Squad)$/, { baseSpread: 6, stepSpread: 4, midDepth: true });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.0 });
    },

    /* ---- Command Phase: Chaplain Litany, Narthecium, Techmarine, Rhino Repair & Gate of Infinity ---- */
    onCommand: function (C, A, info) {
      var R = rules(), G = geo();
      var armSide = C.arm && C.arm[C.p];
      var pts = (C.cfg && C.cfg.points) || 1000;
      var gateLim = pts >= 2000 ? 3 : pts >= 1000 ? 2 : 1;

      if (typeof A.gkLitanyAct === 'function') {
        info.mine
          .filter(function (x) { return (x.models || []).length && AI.hasU(x, 'Brotherhood Chaplain') && !x.litanyUsed; })
          .forEach(function (ch) {
            var shocked = info.mine
              .filter(function (t) { return t.bs && (t.models || []).length && (R.edU ? R.edU(ch, t, C) : AI.unitDist(ch, t)) <= 12 + 1e-9; })
              .sort(function (a, b) { return b.cost - a.cost; })[0];
            if (shocked && A.gkLitanyAct(ch, shocked)) {
              info.lines.push('Litanies of Sanctity (' + ch.label + '): clears Battle-shock from ' + shocked.label + '.');
            }
          });
      }

      if (typeof A.gkNarthAct === 'function') {
        info.mine
          .filter(function (x) {
            return /^(Brotherhood Terminator Squad|Paladin Squad)$/.test(x.name || '') &&
              x.gkNarth !== C.tNo && (x.narth || (x.spec && x.spec['Apothecary Narthecium'] > 0)) &&
              AI.bgAliveOf(x) < AI.bgStartOf(x);
          })
          .forEach(function (x) {
            if (A.gkNarthAct(x)) info.lines.push('Apothecary Narthecium (' + x.label + '): 1 fallen battle-brother returns to the squad.');
          });
      }

      if (typeof A.gkTechAct === 'function') {
        var isGkVeh = function (t) { return C.arm[t.p] && C.arm[t.p].f === 'greyknights' && /Vehicle/i.test(t.kw || ''); };
        info.mine
          .filter(function (x) { return AI.hasU(x, 'Brotherhood Techmarine') && x.gkTech !== C.tNo; })
          .forEach(function (x) {
            var bestV = AI.nearOf(x, isGkVeh, C).sort(function (a, b) { return (AI.dmgOf(b) * 35 + b.cost) - (AI.dmgOf(a) * 35 + a.cost); })[0];
            if (bestV) {
              var h = A.gkTechAct(x, bestV);
              info.lines.push('Blessing of the Omnissiah (' + x.label + ') on ' + bestV.label + ': heals ' + h + ' W and grants +1 to Hit.');
            }
          });
      }

      if (typeof A.gkRhinoHeal === 'function') {
        info.mine
          .filter(function (x) { return x.name === 'Rhino' && x.gkSelfRep !== C.tNo && AI.dmgOf(x) > 0; })
          .forEach(function (x) {
            var h = A.gkRhinoHeal(x);
            if (h) info.lines.push('Self-Repair (' + x.label + '): regains ' + h + ' lost wound.');
          });
      }

      // Gate of Infinity (Round 2+): pick up stranded unengaged Psyker units into Strategic Reserves
      if (C.bt.round >= 2 && typeof A.gatePickup === 'function') {
        var objs = (C.terrain && C.terrain.obj) || [];
        var cc = AI.ctrlOf(C);
        var openObjs = objs.filter(function (o, i) { return !cc[i] || cc[i].h !== C.p; });
        var isBrotherhoodStrike = AI.hasDet(armSide, 'Brotherhood Strike');

        var gateCands = info.mine
          .filter(function (u) {
            if (!/Psyker/i.test(u.kw || '') || !(u.models || []).length) return false;
            if ((R.eng && R.eng(u, C)) || (u.name === 'Brotherhood Techmarine' && !u.ldr) || AI.mustHoldObj(u, C)) return false;
            var dE = AI.minEnemyDist(u, C);
            var Mv = (R.Mof && R.Mof(u, C)) || 6;
            var nearOpenD = openObjs.length ? Math.min.apply(null, openObjs.map(function (o) { return G.dist(G.cen(u), o); })) : 999;
            return (isBrotherhoodStrike && dE > 14 && nearOpenD > Mv + 2) || (dE > (Mv + 10) && nearOpenD > (Mv + 3.5));
          })
          .sort(function (a, b) { return AI.minEnemyDist(b, C) - AI.minEnemyDist(a, C) || b.cost - a.cost; });

        var picked = 0;
        for (var gi = 0; gi < gateCands.length && picked < gateLim; gi++) {
          if (A.gatePickup(gateCands[gi], false)) {
            picked++;
            info.lines.push('Gate of Infinity: ' + gateCands[gi].label + ' teleports into the warp (will Deep Strike in Movement).');
          }
        }
      }
    },

    /* ---- Movement Ordering: Transports -> Purifiers (Hallowed Ground Hub) -> Strikes/Interceptors -> Hammers -> Techmarine ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (u.name === 'Purifier Squad') return 2;
        if (u.name === 'Strike Squad' || u.name === 'Interceptor Squad') return 3;
        if (GK_HAMMER_RE.test(u.name || '')) return 4;
        if (u.name === 'Brotherhood Techmarine' && !u.ldr) return 6;
        return 5;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Land Raider Assault Ramp & Razorback Fire Support Disembark ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var R = rules();
      var baseDist = (profile && profile.movement && profile.movement.disembarkEnemyDist != null) ? profile.movement.disembarkEnemyDist : 15;
      var isAssaultRamp = ASSAULT_RAMP_RE.test(tr.name || '');

      if (state.moved) {
        if (isAssaultRamp && (state.enemyDist <= 11 || state.objWithin(8))) return true;
        if (!isAssaultRamp && (c.name === 'Purifier Squad' || c.name === 'Purgation Squad') && state.enemyDist <= 18) return true;
        if (state.objWithin(3.2)) return true;
        return AI.dmgOf(tr) >= Math.ceil(((R.Wof && R.Wof(tr, 0)) || 10) * 0.65) && state.enemyDist <= 20;
      }

      if (isAssaultRamp) return state.enemyDist <= 9 || state.objWithin(7);
      return state.enemyDist <= baseDist || state.objWithin(9);
    },

    /* ---- Movement: Techmarine Lone-Op Escort, Sticky Push, Purifier Range & Dreadknight Sprint ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (AI.visT(u, 0, curCtx).length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 6) : 6;
      var uName = u.name || '';
      var armSide = C.arm && C.arm[u.p];

      if (!state.isAnchor && uName === 'Brotherhood Techmarine' && !u.ldr) {
        var bestV = (C.units || [])
          .filter(function (v) { return v.p === u.p && v.id !== u.id && v.status === 'placed' && /Vehicle/i.test(v.kw || '') && (v.models || []).length; })
          .sort(function (a, b) { return (AI.dmgOf(b) * 35 + b.cost) - (AI.dmgOf(a) * 35 + a.cost); })[0];
        if (bestV) {
          var vCen = G.cen({ models: AI.liveModelsOf(bestV, liveCur) });
          return { target: vCen, stopDist: 2.6, adv: G.dist(state.c0, vCen) > Mv + 2.6, skipStage: true, noEngagement: true, label: bestV.label + ' (3" Lone Operative & Omnissiah escort)' };
        }
      }

      var stickyDone = uName === 'Strike Squad' && AI.onStickySafeObj(u, curCtx, liveCur);

      if (state.hasCargo && /Transport/i.test(u.kw || '')) {
        var trPrey = pickPreferredGkPrey(u, curCtx, state.c0, liveCur);
        var trObj = AI.nearestOpenObj(state.c0, state.openObjs) || (AI.mids(curCtx)[0] || null);
        var dest = trObj || (trPrey ? trPrey.cen : null);
        if (dest) {
          return {
            target: dest, toObj: !!trObj,
            adv: AI.hasDet(armSide, 'Sanctic Spearhead') && !ASSAULT_RAMP_RE.test(uName) && G.dist(state.c0, dest) > Mv + 4,
            stopDist: trObj ? 0 : 9, skipStage: true, noEngagement: true,
            label: trObj ? ('Objective ' + (objs.indexOf(trObj) + 1) + ' (armoured delivery)') : 'assault drop zone'
          };
        }
      }

      if ((uName === 'Venerable Dreadnought' || uName === 'Purgation Squad') && !state.isAnchor) {
        if (state.ne0 > 11 && canSeeEnemy && R.WPof && R.WPof(u, curCtx).some(function (w) {
          return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
        })) {
          return { stay: true };
        }
        return null;
      }

      if (uName === 'Purifier Squad' && !state.isAnchor && !state.hold) {
        var pPrey = pickPreferredGkPrey(u, curCtx, state.c0, liveCur);
        var pObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dEp = pPrey ? pPrey.edgeD : Infinity;
        var dOp = pObj ? G.dist(state.c0, pObj) : Infinity;
        var inChP = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, pPrey ? pPrey.unit : null) <= (HOOKS.chargeLimit(u, 8, curCtx, profile) - 0.5);
        var goOp = !!(pObj && dOp <= dEp * 1.2);
        var targetP = goOp ? pObj : (pPrey ? pPrey.cen : null);
        if (targetP) {
          return {
            target: targetP, toObj: goOp, adv: !inChP && dEp > 18 && (!canSeeEnemy || dOp > Mv + 3),
            stopDist: goOp ? 0 : (inChP ? ((G.ENGAGEMENT_RANGE || 2) + 0.5) : 11.5),
            label: goOp ? ('Objective ' + (objs.indexOf(pObj) + 1) + ' (Hallowed Ground push)') : (pPrey.unit.label + ' (Purifying Flame)')
          };
        }
      }

      if ((GK_HAMMER_RE.test(uName) || uName === 'Interceptor Squad' || stickyDone || u.ldr === 'Brotherhood Champion') &&
          !state.isAnchor && (!state.hold || stickyDone)) {
        var prey = pickPreferredGkPrey(u, curCtx, state.c0, liveCur);
        var openO = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openO ? G.dist(state.c0, openO) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var canAdvAndCharge = uName === 'Nemesis Dreadknight' || u.ldr === 'Brotherhood Champion';
        var inChWin = chNeed <= (chLim - 0.5);
        var goO = !!(openO && !inChWin && dO <= dE * (profile.objectiveBias || 1.3));
        var Q = goO ? openO : (prey ? prey.cen : null);
        if (!Q) return null;

        var wantAdv = uName === 'Nemesis Dreadknight'
          ? (goO ? dO > Mv : chNeed > 4.0)
          : canAdvAndCharge
            ? (goO ? dO > Mv : (chNeed > 4.5 && !canSeeEnemy))
            : (!inChWin && !canSeeEnemy && (goO ? dO > Mv : dE > Mv + chLim + 1));

        return {
          target: Q, toObj: goO, adv: wantAdv, stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goO ? ('Objective ' + (objs.indexOf(openO) + 1) + (stickyDone ? ' (Sanctifying Ritual push)' : '')) : (prey.unit.label + ' (teleport/psyk-assault)')
        };
      }
      return null;
    },

    /* ---- Movement: Indomitable Spirit / Charge Preservation & Warpbane 6" Hallowed Ground ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var uName = u.name || '', Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;
      if (uName === 'Nemesis Dreadknight') {
        return AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) > 4.0 ? { adv: true } : null;
      }
      if (u.ldr !== 'Brotherhood Champion' && !NON_CHARGER_GK_RE.test(uName)) {
        var chLim = HOOKS.chargeLimit(u, 9, C, profile);
        if (chLim > 0 && AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= chLim - 0.5) return { adv: false };
      }
      return null;
    },

    filterMoveCandidates: function (u, cand, state, C, profile) {
      if (!AI.hasDet(C.arm && C.arm[u.p], 'Warpbane Task Force') || u.name === 'Purifier Squad') return cand;
      var purModels = AI.findAuraModels(C, u.p, 'Purifier Squad', state.cur || C.all, u.id);
      var auraR = (profile && profile.movement && profile.movement.hallowedAuraRange) || 6;
      return AI.keepWithinAura(u, cand, state, purModels, auraR, 2.0);
    },

    /* ---- Shared Ordered Fall Back Hook: Dreadknights & Hallowed Conclave Terminators ---- */
    wantsFallBack: function (u, engEns, curCtx) {
      if (!canFallBackAndActGk(u, curCtx)) return false;
      return {
        dists: [4.5, 5.5, 3.5, 6.5],
        note: u.label + ' executes tactical Fall Back (eligible to Shoot AND Charge back in!).'
      };
    },

    /* ---- Shared 11e Reinforcements Hooks: Land Purifiers First for Warpbane Hallowed Ground ---- */
    reservesOrder: function (resUnits) {
      return resUnits.slice().sort(function (a, b) {
        return (a.name === 'Purifier Squad' ? -1 : 0) - (b.name === 'Purifier Squad' ? -1 : 0);
      });
    },

    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      if (/Aircraft/i.test(u.kw || '')) return { x: arrCtx.board.W / 2, y: arrCtx.p === 1 ? arrCtx.board.H - 4 : 4 };
      var objs = (arrCtx.terrain && arrCtx.terrain.obj) || [];
      var cc0 = AI.ctrlOf(arrCtx);
      var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== arrCtx.p; });
      if (/^(Strike Squad|Interceptor Squad)$/.test(u.name || '') && openObjs.length) return openObjs[0];
      var prey = pickPreferredGkPrey(u, arrCtx, { x: arrCtx.board.W / 2, y: arrCtx.board.H / 2 }, curList);
      return (prey ? prey.cen : null) || openObjs[0] || defaultAnchor;
    },

    reservesArriveNote: function (u) {
      return 'Teleport Assault: ' + u.label + ' materialises from the warp (>8" from enemies).';
    },

    /* ---- Shooting Phase: Interceptor Personal Teleporters / Echojump & Shared Cleanse ---- */
    beforeShoot: function (C, A) {
      var R = rules();
      if (typeof A.gkInterceptMove !== 'function') return false;
      var isEchojump = AI.hasDet(C.arm && C.arm[C.p], 'Immaterial Interdiction');

      var intCand = (C.units || []).find(function (u) {
        if (u.p !== C.p || u.status !== 'placed' || u.name !== 'Interceptor Squad' || u.gkIntMoved) return false;
        if (!(u.shot && u.shot.length) || (R.eng && R.eng(u, C))) return false;
        if (!isEchojump && (!u.cd && AI.minEnemyDist(u, C) <= 6.5 || AI.mustHoldObj(u, C))) return false;
        return !(R.WPof ? R.WPof(u, C) : []).some(function (w) {
          return w.t === 'r' && R.usable(w) && !R.cant(u, w, C) && u.shot.indexOf(w.n) < 0 && R.tgts && R.tgts(u, w, C).length > 0;
        });
      });

      if (!intCand) return false;
      if (A.gkInterceptMove(intCand)) {
        var title = isEchojump ? ('Echojump: ' + intCand.label) : ('Personal Teleporters: ' + intCand.label);
        var desc = isEchojump
          ? (intCand.label + ' surges forward with Echojump after shooting and remains eligible to Charge!')
          : (intCand.label + ' fades up to 6 Units after shooting with Personal Teleporters.');
        return A.aiR ? A.aiR(title, desc) : true;
      }
      if (A.patchU) A.patchU(intCand.id, function (q) { return Object.assign({}, q, { gkIntMoved: true }); });
      return false;
    },

    canCleanse: function (u) {
      return u.name === 'Strike Squad';
    },

    /* ---- Shooting Phase: Venerable Dreadnought Sequencing, Purgation Pinning & Purifying Flame ---- */
    scoreShoot: function (c, baseScore, C, profile) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0, uName = u.name || '', tKw = t.kw || '';
      var shCfg = (profile && profile.shooting) || {};

      if (uName === 'Venerable Dreadnought' && t.gkGuided !== C.tNo) {
        var hasUnshot = (C.units || []).some(function (ally) {
          return ally.p === u.p && ally.id !== u.id && ally.status === 'placed' && !(ally.shot && ally.shot.length);
        });
        if (hasUnshot) mult *= (t.cost >= 120 ? 2.1 : 1.55);
      }
      if (t.gkGuided === C.tNo) mult *= 1.32;
      if (uName === 'Purgation Squad' && !/Monster|Vehicle/i.test(tKw) && !(R.isShaken && R.isShaken(t, C))) mult *= 1.5;
      if (w.n === 'Purifying Flame') mult *= /Infantry/i.test(tKw) ? 1.75 : (/Vehicle|Monster/i.test(tKw) ? 0.3 : 1.0);

      if ((w.n === 'Sublimator' || w.n === 'Heavy Psycannon' || w.n === 'Searing Purity' || w.S >= 10) && /Vehicle|Monster|Titanic/i.test(tKw)) {
        mult *= 1.6;
      } else if (w.S >= 10 && w.A <= 2 && (t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) {
        mult *= 0.35;
      }
      if (AI.hasU(u, 'Castellan Crowe') && /Character/i.test(tKw)) mult *= 1.4;

      var nearMelee = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' && GK_HAMMER_RE.test(ally.name || '') && AI.unitDist(ally, t) <= 12;
      });
      if (nearMelee && /Infantry|Swarm|Beast/i.test(tKw) && w.S <= 6) mult *= (shCfg.clearScreensMultiplier || 1.4);

      return baseScore * mult;
    },

    /* ---- Charge Phase ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      if (NON_CHARGER_GK_RE.test(u.name || '')) return 0;
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : baseLim;
      return AI.hasU(u, 'Brotherhood Chaplain') ? Math.min(11, lim + 1.5) : lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return [
        'Grand Master Voldus', 'Paladin Squad', 'Grand Master in Nemesis Dreadknight',
        'Brotherhood Terminator Squad', 'Nemesis Dreadknight', 'Castellan Crowe',
        'Purifier Squad', 'Interceptor Squad', 'Strike Squad'
      ];
    },

    /* ---- Fight Phase: Voldus Hammer Aflame, Shared Counter-Offensive, Might of Titan & Epic Challenge ---- */
    beforeFight: function (C, A) {
      var R = rules();
      if (typeof A.gkHammerAct === 'function') {
        var voldusUnit = (C.units || []).find(function (x) {
          return x.p === C.p && x.status === 'placed' && !x.fought &&
            AI.hasU(x, 'Grand Master Voldus') && x.gkHammerTurn !== C.tNo &&
            R.engU && R.engU(x, C).length > 0;
        });
        if (voldusUnit) {
          var engTargets = R.engU(voldusUnit, C).slice().sort(function (a, b) { return b.cost - a.cost; });
          if (engTargets.length) {
            var mw = A.gkHammerAct(voldusUnit, engTargets[0]);
            if (!mw && A.aiR) {
              return A.aiR('Hammer Aflame: ' + voldusUnit.label, voldusUnit.label + ' invokes Hammer Aflame against ' + engTargets[0].label + ' (rolled 1: no Mortal Wounds).');
            }
            return true;
          }
        }
      }

      return AI.tryCounterOffensive(C, A, {
        requireThreat: false,
        announce: true,
        unitFilter: function (x) { return GK_HAMMER_RE.test(x.name || '') || x.cost >= 150; }
      });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if (AI.hasU(u, 'Grand Master') && !u.gkMightUsed && typeof A.gkMightAct === 'function') {
        if (t && (t.cost >= 115 || /Vehicle|Monster|Titanic|Elite|Terminator|Character/i.test(t.kw || ''))) A.gkMightAct(u);
      }
      AI.tryEpicChallenge(u, t, best, C, A, {
        minCp: 2,
        unitFilter: function (unit) { return GK_EPIC_CHAR_RE.test(unit.ldr || unit.name || ''); }
      });
    }
  };

  WH.registerFactionAI('greyknights', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
