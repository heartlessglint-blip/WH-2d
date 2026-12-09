// js/ai/aeldari.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var AE_MELEE_RE = /^(Avatar of Khaine|Jain Zar|Howling Banshees|Striking Scorpions|Shining Spears|Wraithblades|Wraithlord|Solitaire|Troupe|The Yncarne|Prince Yriel|Corsair Voidscarred)$/;
  var NON_CHARGER_AE_RE = /^(Guardian Defenders|Rangers|Dark Reapers|Fire Dragons|Warp Spiders|Swooping Hawks|Support Weapons|Fire Prism|Night Spinner|Wave Serpent|Falcon|Starweaver|Voidweaver|War Walkers|Vyper|Death Jester|Eldrad Ulthran|Farseer|Farseer Skyrunner|Spiritseer)$/;

  var warhostProfile = {
    label: 'Craftworld Warhost (Battle Focus Combined Arms & Grav-Tanks)',
    preferredDetachments: ['Warhost', 'Armoured Warhost', 'Path of the Outcast'],
    roleWeights: { gunline: 1.48, hybrid: 1.4, transport: 1.32, screen: 1.25, melee: 1.22, artillery: 1.15, aircraft: 0.9 },
    advanceBias: 1.15,
    stageInCover: 1.35,
    objectiveBias: 1.32,
    deploy: {
      forwardUnits: ['Wave Serpent', 'Falcon', 'Fire Dragons', 'Dire Avengers', 'Wraithlord', 'Storm Guardians', 'Autarch', 'Striking Scorpions', 'War Walkers'],
      backlineUnits: ['Fire Prism', 'Night Spinner', 'Dark Reapers', 'Guardian Defenders', 'Eldrad Ulthran', 'Farseer', 'Support Weapons'],
      screenUnits: ['Rangers', 'Shroud Runners', 'Storm Guardians', 'Corsair Voidreavers'],
      reservesUnits: ['Warp Spiders', 'Swooping Hawks', 'Falcon'],
      preferRuinsFor: ['Dark Reapers', 'Dire Avengers', 'Guardian Defenders', 'Rangers'],
      transportPairs: {
        'Wave Serpent': ['Fire Dragons', 'Fuegan', 'Dire Avengers', 'Asurmen', 'Howling Banshees', 'Wraithguard'],
        'Falcon': ['Fire Dragons', 'Dire Avengers', 'Howling Banshees']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.35, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: { maxChargeDist: 9, priorityOrder: ['Avatar of Khaine', 'Wraithlord', 'Howling Banshees', 'Striking Scorpions', 'Shining Spears'] }
  };

  var aspectHostProfile = {
    label: 'Aspect Host (Phoenix Lords, Fire Dragons & Shrine Warriors)',
    preferredDetachments: ['Aspect Host', 'Warhost', 'Armoured Warhost'],
    roleWeights: { gunline: 1.5, melee: 1.48, transport: 1.38, hybrid: 1.35, screen: 1.18, artillery: 0.95 },
    advanceBias: 1.25,
    stageInCover: 1.32,
    objectiveBias: 1.3,
    deploy: {
      forwardUnits: ['Avatar of Khaine', 'Wave Serpent', 'Falcon', 'Howling Banshees', 'Jain Zar', 'Dire Avengers', 'Asurmen', 'Fire Dragons', 'Fuegan', 'Striking Scorpions', 'Shining Spears'],
      backlineUnits: ['Dark Reapers', 'Maugan Ra', 'Guardian Defenders'],
      screenUnits: ['Striking Scorpions', 'Rangers', 'Storm Guardians'],
      reservesUnits: ['Warp Spiders', 'Lhykhis', 'Swooping Hawks', 'Baharroth', 'Falcon'],
      preferRuinsFor: ['Dark Reapers', 'Dire Avengers', 'Howling Banshees', 'Fire Dragons'],
      transportPairs: {
        'Wave Serpent': ['Howling Banshees', 'Jain Zar', 'Dire Avengers', 'Asurmen', 'Fire Dragons', 'Fuegan'],
        'Falcon': ['Fire Dragons', 'Fuegan', 'Howling Banshees', 'Dire Avengers']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: { maxChargeDist: 9, priorityOrder: ['Avatar of Khaine', 'Jain Zar', 'Howling Banshees', 'Shining Spears', 'Striking Scorpions', 'Lhykhis'] }
  };

  var spiritConclaveProfile = {
    label: 'Spirit Conclave (Iyanden Wraithguard, Wraithlords & Spiritseers)',
    preferredDetachments: ['Spirit Conclave', 'Armoured Warhost', 'Seer Council'],
    roleWeights: { hybrid: 1.55, gunline: 1.45, melee: 1.42, transport: 1.25, screen: 1.15, artillery: 0.95 },
    advanceBias: 1.05,
    stageInCover: 1.18,
    objectiveBias: 1.45,
    deploy: {
      forwardUnits: ['Wraithblades', 'Wraithguard', 'Spiritseer', 'Wraithlord', 'Wraithknight', 'Wave Serpent', 'Warlock Conclave', 'Eldrad Ulthran'],
      backlineUnits: ['Guardian Defenders', 'War Walkers', 'Fire Prism'],
      screenUnits: ['Warlock Skyrunners', 'Rangers', 'Storm Guardians'],
      reservesUnits: ['Warp Spiders', 'Swooping Hawks'],
      preferRuinsFor: ['Wraithguard', 'Wraithblades', 'Spiritseer', 'Eldrad Ulthran'],
      transportPairs: {
        'Wave Serpent': ['Wraithguard', 'Wraithblades', 'Spiritseer']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.25, targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Elite', 'Infantry'] },
    charge: { maxChargeDist: 9, priorityOrder: ['Wraithblades', 'Wraithlord', 'Wraithknight'] }
  };

  var windriderProfile = {
    label: 'Windrider & Armoured Host (Jetbikes, Fire Prisms & Falcons)',
    preferredDetachments: ['Windrider Host', 'Armoured Warhost', 'Path of the Outcast'],
    roleWeights: { gunline: 1.6, hybrid: 1.35, transport: 1.3, screen: 1.28, melee: 1.2, artillery: 1.1 },
    advanceBias: 1.35,
    stageInCover: 1.2,
    objectiveBias: 1.3,
    deploy: {
      forwardUnits: ['Shining Spears', 'Autarch Skyrunner', 'Windriders', 'Farseer Skyrunner', 'Vyper', 'Falcon', 'Fire Dragons', 'Shroud Runners'],
      backlineUnits: ['Fire Prism', 'Night Spinner', 'Guardian Defenders', 'War Walkers'],
      screenUnits: ['Shroud Runners', 'Rangers', 'Vyper'],
      reservesUnits: ['Windriders', 'Farseer Skyrunner', 'Falcon', 'Swooping Hawks'],
      preferRuinsFor: ['Guardian Defenders', 'Rangers'],
      transportPairs: {
        'Falcon': ['Fire Dragons', 'Dire Avengers']
      }
    },
    movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 11, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.45, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: { maxChargeDist: 9, priorityOrder: ['Shining Spears', 'Autarch Skyrunner'] }
  };

  var harlequinProfile = {
    label: 'Ghosts of the Webway & Masque (Harlequin Troupes, Solitaire & Starweavers)',
    preferredDetachments: ['Ghosts of the Webway', 'Twilight Flickers', "Serpent's Brood"],
    roleWeights: { melee: 1.62, transport: 1.45, hybrid: 1.4, gunline: 1.2, screen: 1.22, artillery: 0.8 },
    advanceBias: 1.42,
    stageInCover: 1.28,
    objectiveBias: 1.38,
    deploy: {
      forwardUnits: ['Starweaver', 'Troupe', 'Troupe Master', 'Shadowseer', 'Solitaire', 'Skyweavers', 'Voidweaver', 'Wave Serpent'],
      backlineUnits: ['Death Jester', 'Fire Prism', 'War Walkers'],
      screenUnits: ['Corsair Voidreavers', 'Rangers'],
      reservesUnits: ['Skyweavers', 'Warp Spiders'],
      preferRuinsFor: ['Troupe', 'Solitaire', 'Death Jester'],
      transportPairs: {
        'Starweaver': ['Troupe', 'Troupe Master', 'Shadowseer'],
        'Wave Serpent': ['Troupe', 'Shadowseer']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Vehicle', 'Elite', 'Infantry', 'Character'] },
    charge: { maxChargeDist: 9, priorityOrder: ['Solitaire', 'Troupe Master', 'Troupe', 'Skyweavers'] }
  };

  var PROFILES = {
    'default': warhostProfile,
    'warhost-combined': warhostProfile,
    'aspect-host': aspectHostProfile,
    'spirit-conclave': spiritConclaveProfile,
    'windrider-armoured': windriderProfile,
    'harlequin-masque': harlequinProfile
  };

  function ensureRoundTokens(C, A) {
    var R = rules();
    var side = (C.arm && C.arm[C.p]) || {};
    if (side.bfRound === C.bt.round && side.bfTokens != null) return side.bfTokens;
    var h = R.getFactionHooks ? R.getFactionHooks('aeldari') : null;
    var mx = (h && h.getMaxBattleFocusTokens) ? h.getMaxBattleFocusTokens(C.p, C) : 2;
    if (A && A.upd) {
      A.upd(C.p, function (s) { return Object.assign({}, s, { bfRound: C.bt.round, bfTokens: mx, bfMax: mx }); });
    }
    return mx;
  }

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Guardian Defenders'; },
        function (x) { return x.name === 'Rangers' && !x.ldr; },
        function (x) { return x.name === 'Storm Guardians'; },
        function (x) { return x.name === 'Dark Reapers'; }
      ]);
    },

    canEmbark: function (u, t) {
      if (!u || !t || !/Infantry/i.test(u.kw || '')) return false;
      if (t.name === 'Starweaver') return /\bHarlequins\b/i.test(u.kw || '') && u.name !== 'Solitaire' && (u.models || []).length <= 6;
      if (t.name === 'Falcon') return /^(Fire Dragons|Dire Avengers|Howling Banshees)$/.test(u.name || '') && (u.models || []).length <= 6;
      if (t.name === 'Wave Serpent') {
        if (/Wraith Construct/i.test(u.kw || '')) return (u.models || []).length <= 6;
        return /^(Fire Dragons|Dire Avengers|Howling Banshees|Troupe|Corsair Voidscarred)$/.test(u.name || '');
      }
      return false;
    },

    deployAnchor: function (u, rect, C) {
      var G = geo();
      if (u.name === 'Spiritseer' && !u.ldr) {
        var topW = (C.units || [])
          .filter(function (z) { return z.p === u.p && z.status === 'placed' && /Wraith Construct/i.test(z.kw || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (topW && topW.models && topW.models.length) {
          return AI.clampZ(G.cen(topW), rect.x0, rect.y0, rect.x1, rect.y1);
        }
      }
      if (/^(Fire Prism|Night Spinner|Dark Reapers|Support Weapons|Guardian Defenders)$/.test(u.name || '')) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Fire Prism|Night Spinner|Dark Reapers|Support Weapons|Guardian Defenders)$/, { midDepth: true });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.2 });
    },

    onCommand: function (C, A, info) {
      var R = rules();
      var tok = ensureRoundTokens(C, A);
      info.lines.push('Battle Focus (Round ' + C.bt.round + '): ' + tok + ' Battle Focus token(s) ready for Agile Manoeuvres.');

      // Eldrad Ulthran: Diviner of Futures (+1 CP) & Doom
      var eldrad = info.mine.find(function (x) { return AI.hasU(x, 'Eldrad Ulthran'); });
      if (eldrad) {
        if (A.spendCp) A.spendCp(C.p, -1);
        info.lines.push('Diviner of Futures (' + eldrad.label + '): generates +1 CP!');
        var doomTgt = AI.visT(eldrad, 18, C).sort(function (a, b) { return b.cost - a.cost; })[0];
        if (doomTgt && A.patchU) {
          A.patchU(doomTgt.id, function (q) { return Object.assign({}, q, { eldradDoomTurn: C.tNo }); });
          info.lines.push('Doom (' + eldrad.label + '): curses ' + doomTgt.label + ' (+1 to Wound against it this turn)!');
        }
      }

      // Farseer / Farseer Skyrunner: Guide (+1 to Hit on top shooter within 12")
      info.mine
        .filter(function (x) { return AI.hasU(x, 'Farseer') || AI.hasU(x, 'Farseer Skyrunner'); })
        .forEach(function (fs) {
          var bestShooter = info.mine
            .filter(function (t) { return t.id !== fs.id && AI.unitDist(fs, t) <= 12 + 1e-9 && t.farseerGuideTurn !== C.tNo; })
            .sort(function (a, b) { return b.cost - a.cost; })[0];
          if (bestShooter && A.patchU) {
            A.patchU(bestShooter.id, function (q) { return Object.assign({}, q, { farseerGuideTurn: C.tNo }); });
            info.lines.push('Guide (' + fs.label + '): grants +1 to Hit rolls to ' + bestShooter.label + '!');
          }
        });

      // Spiritseer: Tears of Isha & Spirit Mark
      info.mine
        .filter(function (x) { return AI.hasU(x, 'Spiritseer') && x.ishaTurn !== C.tNo; })
        .forEach(function (ss) {
          var wraiths = info.mine
            .filter(function (w) { return /Wraith Construct/i.test(w.kw || '') && AI.unitDist(ss, w) <= 12 + 1e-9; })
            .sort(function (a, b) { return (AI.dmgOf(b) * 40 + b.cost) - (AI.dmgOf(a) * 40 + a.cost); });
          if (wraiths.length && A.patchU) {
            var wTgt = wraiths[0];
            var h = R.rx ? R.rx('D3').t : 2;
            A.patchU(ss.id, function (q) { return Object.assign({}, q, { ishaTurn: C.tNo }); });
            A.patchU(wTgt.id, function (q) {
              var ms = (q.models || []).map(function (m, idx) {
                if (idx > 0) return m;
                var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(q, 0) : 10);
                var wCur = m.w != null ? m.w : mx;
                return Object.assign({}, m, { w: Math.min(mx, wCur + h) });
              });
              return Object.assign({}, q, { spiritMarkTurn: C.tNo, models: ms });
            });
            info.lines.push('Spirit Mark & Tears of Isha (' + ss.label + ' -> ' + wTgt.label + '): +1 Hit / [Sustained Hits 1] & heals up to ' + h + ' W!');
          }
        });
    },

    shouldDisembark: function (c, tr, state, C, profile) {
      var baseDist = (profile && profile.movement && profile.movement.disembarkEnemyDist != null) ? profile.movement.disembarkEnemyDist : 14;
      if (state.moved) return state.objWithin(3.2);
      return state.enemyDist <= baseDist || state.objWithin(9);
    },

    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var Mv = (R.Mof && R.Mof(u, curCtx)) || 7;
      var uName = u.name || '';
      var side = (C.arm && C.arm[u.p]) || {};

      // Spiritseer escorts nearest Wraith Construct within 2.6"
      if (!state.isAnchor && uName === 'Spiritseer' && !u.ldr) {
        var bestW = (C.units || [])
          .filter(function (w) { return w.p === u.p && w.id !== u.id && w.status === 'placed' && /Wraith Construct/i.test(w.kw || '') && (w.models || []).length; })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (bestW) {
          var wCen = G.cen({ models: AI.liveModelsOf(bestW, liveCur) });
          return { target: wCen, stopDist: 2.6, adv: G.dist(state.c0, wCen) > Mv + 2.6, skipStage: true, noEngagement: true, label: bestW.label + ' (Spiritseer 3" escort)' };
        }
      }

      var stickyDone = uName === 'Storm Guardians' && AI.onStickySafeObj(u, curCtx, liveCur);

      if ((AE_MELEE_RE.test(uName) || stickyDone) && !state.isAnchor && (!state.hold || stickyDone)) {
        var prey = AI.pickWeightedPrey(u, curCtx, state.c0, liveCur, function (t, onObj) {
          var mult = 1.0;
          if (t.eldradDoomTurn === C.tNo || t.vengefulDead) mult *= 0.72;
          if (onObj) mult *= 0.8;
          return mult;
        });
        var openO = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openO ? G.dist(state.c0, openO) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var mvMod = (R.getMoveMod && R.getMoveMod(u, curCtx)) || {};
        var canAdvChg = !!(mvMod.canChargeAfterAdvance || mvMod.chargeAfterAdvance);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var inChWin = chNeed <= (chLim - 0.5);
        var goO = !!(openO && !inChWin && dO <= dE * (profile.objectiveBias || 1.32));
        var Q = goO ? openO : (prey ? prey.cen : null);
        if (!Q) return null;

        // Solitaire Blitz once per battle when closing for a kill
        if (uName === 'Solitaire' && !u.blitzUsed && !goO && dE <= Mv + 15) {
          u.blitzUsed = true;
          u.blitzTurn = C.tNo;
          u.blitzMove = (R.r6 ? R.r6() : 4) + (R.r6 ? R.r6() : 4);
        }

        // Spend Battle Focus token on Swift as the Wind if needed to close gap
        if ((side.bfTokens || 0) > 0 && u.bfSwiftTurn !== C.tNo && /\b(Asuryani|Anhrathe)\b/i.test(u.kw || '') && chNeed > 6.5 && chNeed <= 11.5) {
          side.bfTokens -= 1;
          u.bfSwiftTurn = C.tNo;
        }

        return {
          target: Q,
          toObj: goO,
          adv: canAdvChg ? (goO ? dO > Mv : chNeed > 4.0) : (!inChWin && (goO ? dO > Mv : dE > Mv + chLim + 1)),
          stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goO ? 'Objective' : (prey.unit.label + ' (Aeldari strike)')
        };
      }
      return null;
    },

    beforeShoot: function (C, A) {
      // Shroud Runners: Target Acquisition (strip Benefit of Cover on visible enemy)
      var sr = (C.units || []).find(function (u) {
        return u.p === C.p && u.status === 'placed' && u.name === 'Shroud Runners' && u.shroudMarkTurn !== C.tNo;
      });
      if (sr && A.patchU) {
        var tgts = AI.visT(sr, 36, C).sort(function (a, b) { return b.cost - a.cost; });
        if (tgts.length) {
          A.patchU(sr.id, function (q) { return Object.assign({}, q, { shroudMarkTurn: C.tNo }); });
          A.patchU(tgts[0].id, function (q) { return Object.assign({}, q, { shroudStripTurn: C.tNo }); });
          if (A.say) A.say(AI.pl(C.p) + ': Target Acquisition (' + sr.label + ') strips Benefit of Cover from ' + tgts[0].label + '!');
        }
      }
      return false;
    },

    onBeforeUnitShoot: function (u, t, w, C, A) {
      if (!u || !t || !A.patchU) return;
      if (u.name === 'War Walkers' && t.walkerApTurn !== C.tNo) {
        A.patchU(t.id, function (q) { return Object.assign({}, q, { walkerApTurn: C.tNo }); });
      }
      if (AI.hasU(u, 'Lhykhis') && t.lhykhisWebTurn !== C.tNo) {
        A.patchU(t.id, function (q) { return Object.assign({}, q, { lhykhisWebTurn: C.tNo }); });
      }
    },

    canCleanse: function (u) {
      return /^(Rangers|Guardian Defenders|Storm Guardians|Corsair Voidreavers)$/.test(u.name || '');
    },

    scoreShoot: function (c, baseScore, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;
      var mult = 1.0;
      if (t.eldradDoomTurn === C.tNo) mult *= 1.35;
      if (t.walkerApTurn === C.tNo) mult *= 1.22;
      if ((u.name === 'Fire Dragons' || /Bright lance|Prism cannon|Wraithcannon|haywire/i.test(w.n || '')) && /Vehicle|Monster|Titanic/i.test(t.kw || '')) {
        mult *= 1.5;
      }
      return baseScore * mult;
    },

    chargeLimit: function (u, baseLim, C, profile) {
      if (NON_CHARGER_AE_RE.test(u.name || '')) return 0;
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : baseLim;
      if (AI.hasU(u, 'Troupe Master') || AI.hasFriendlyWithin && u.name === 'Avatar of Khaine') lim = Math.min(11, lim + 1);
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return ['Avatar of Khaine', 'Solitaire', 'Howling Banshees', 'Troupe', 'Shining Spears', 'Wraithblades', 'Wraithlord'];
    },

    beforeFight: function (C, A) {
      var side = (C.arm && C.arm[C.p]) || {};
      // Spend 1 Battle Focus token on Sudden Strike (6" Pile-in & Consolidation) for top charging unit
      if ((side.bfTokens || 0) > 0 && side.bfSuddenPhase !== (C.tNo + '-F') && A.patchU) {
        var chgU = (C.units || []).find(function (u) {
          return u.p === C.p && u.status === 'placed' && u.chg && !u.fought && /\b(Asuryani|Anhrathe)\b/i.test(u.kw || '');
        });
        if (chgU) {
          if (A.upd) A.upd(C.p, function (s) { return Object.assign({}, s, { bfTokens: Math.max(0, (s.bfTokens || 0) - 1), bfSuddenPhase: C.tNo + '-F' }); });
          A.patchU(chgU.id, function (q) { return Object.assign({}, q, { bfSuddenTurn: C.tNo }); });
          if (A.say) A.say(AI.pl(C.p) + ': Sudden Strike (1 Battle Focus token) -> ' + chgU.label + ' gains 6" Pile-in & Consolidation!');
        }
      }
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        announce: true,
        unitFilter: function (x) { return AE_MELEE_RE.test(x.name || '') || x.cost >= 130; }
      });
    },

    consolidateDistance: function (u, C) {
      return u && u.bfSuddenTurn === C.tNo ? 6 : 3;
    }
  };

  WH.registerFactionAI('aeldari', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);