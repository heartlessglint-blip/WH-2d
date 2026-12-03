// js/ai/worldeaters.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  var D = (WH.data = WH.data || {});
  D.PRESETS = D.PRESETS || {};

  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var HEAVY_HAMMER_RE = /^(Angron|Skarbrand|Bloodthirster|Khorne Lord of Skulls|Exalted Eightbound|Eightbound|Chaos Terminators|Kh\u00e2rn the Betrayer|Lord Invocatus|Slaughterbound|Daemon Prince of Khorne|Daemon Prince of Khorne with Wings|Maulerfiend|Defiler)$/;
  var ANTI_ARMOR_MELEE_RE = /^(Angron|Skarbrand|Bloodthirster|Khorne Lord of Skulls|Exalted Eightbound|Maulerfiend|Defiler|Helbrute)$/;
  var EPIC_CHALLENGE_CHAR_RE = /^(Master of Executions|Kh\u00e2rn the Betrayer|Slaughterbound|Lord Invocatus|Lord on Juggernaut|Angron|Daemon Prince of Khorne|Daemon Prince of Khorne with Wings|Bloodthirster|Skarbrand)$/;

  /* ---- 1. Detachment-Aware 11e World Eaters AI Profiles ---- */

  var berzerkerWarbandProfile = {
    label: 'Khornate Rush (Berzerker Warband / Goretrack / Vessels)',
    preferredDetachments: ['Berzerker Warband', 'Goretrack Onslaught', 'Vessels of Wrath'],
    roleWeights: { melee: 1.55, transport: 1.38, hybrid: 1.3, screen: 1.2, gunline: 0.98, artillery: 0.9, aircraft: 0.9 },
    advanceBias: 1.3,
    stageInCover: 1.12,
    objectiveBias: 1.25,
    deploy: {
      forwardUnits: ['Chaos Rhino', 'Chaos Land Raider', 'Lord Invocatus', 'Lord on Juggernaut', 'Eightbound', 'Angron', 'Maulerfiend', 'Daemon Prince of Khorne', 'Khorne Berzerkers', 'Chaos Spawn'],
      backlineUnits: ['Forgefiend', 'Chaos Predator Annihilator', 'Chaos Predator Destructor'],
      screenUnits: ['Goremongers', 'Jakhals'],
      reservesUnits: ['Exalted Eightbound', 'Chaos Terminators', 'Daemon Prince of Khorne with Wings'],
      preferRuinsFor: ['Khorne Berzerkers', 'Eightbound', 'Chaos Terminators'],
      transportPairs: {
        'Chaos Rhino': ['Khorne Berzerkers', 'Kh\u00e2rn the Betrayer', 'Master of Executions', 'Jakhals'],
        'Chaos Land Raider': ['Exalted Eightbound', 'Eightbound', 'Chaos Terminators', 'Khorne Berzerkers', 'Slaughterbound']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 2.9, clearScreensMultiplier: 1.45, targetPriority: ['Infantry', 'Character', 'Vehicle', 'Monster', 'Elite'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Angron', 'Lord Invocatus', 'Kh\u00e2rn the Betrayer', 'Master of Executions', 'Slaughterbound', 'Exalted Eightbound', 'Eightbound', 'Maulerfiend', 'Daemon Prince of Khorne', 'Khorne Berzerkers', 'Chaos Terminators', 'Chaos Spawn']
    }
  };

  var possessedSlaughterbandProfile = {
    label: 'Possessed Slaughterband & Butchers Spearhead',
    preferredDetachments: ['Possessed Slaughterband', 'Butchers of Khorne'],
    roleWeights: { melee: 1.6, hybrid: 1.42, transport: 1.25, screen: 1.15, gunline: 0.95, artillery: 0.9, aircraft: 0.9 },
    advanceBias: 1.25,
    stageInCover: 1.15,
    objectiveBias: 1.22,
    deploy: {
      forwardUnits: ['Angron', 'Slaughterbound', 'Eightbound', 'Lord Invocatus', 'Chaos Land Raider', 'Daemon Prince of Khorne', 'Khorne Berzerkers'],
      backlineUnits: ['Forgefiend', 'Chaos Predator Annihilator'],
      screenUnits: ['Goremongers', 'Jakhals', 'Chaos Spawn'],
      reservesUnits: ['Exalted Eightbound', 'Chaos Terminators'],
      preferRuinsFor: ['Eightbound', 'Exalted Eightbound', 'Chaos Terminators', 'Khorne Berzerkers'],
      transportPairs: {
        'Chaos Land Raider': ['Exalted Eightbound', 'Eightbound', 'Chaos Terminators', 'Slaughterbound'],
        'Chaos Rhino': ['Khorne Berzerkers', 'Kh\u00e2rn the Betrayer', 'Master of Executions']
      }
    },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 2.8, clearScreensMultiplier: 1.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Angron', 'Slaughterbound', 'Exalted Eightbound', 'Eightbound', 'Chaos Terminators', 'Lord Invocatus', 'Khorne Berzerkers']
    }
  };

  var brazenEnginesProfile = {
    label: 'Brazen Engines & Cult of Blood',
    preferredDetachments: ['Brazen Engines', 'Cult of Blood'],
    roleWeights: { melee: 1.45, hybrid: 1.48, gunline: 1.25, screen: 1.35, transport: 1.15, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.2,
    stageInCover: 1.0,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: ['Khorne Lord of Skulls', 'Maulerfiend', 'Defiler', 'Helbrute', 'Angron', 'Daemon Prince of Khorne', 'Jakhals', 'Goremongers'],
      backlineUnits: ['Forgefiend', 'Chaos Predator Annihilator', 'Chaos Predator Destructor'],
      screenUnits: ['Goremongers', 'Jakhals'],
      reservesUnits: ['Exalted Eightbound'],
      preferRuinsFor: ['Khorne Berzerkers', 'Jakhals'],
      transportPairs: {
        'Chaos Rhino': ['Khorne Berzerkers', 'Jakhals']
      }
    },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Infantry', 'Elite', 'Character'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Khorne Lord of Skulls', 'Angron', 'Maulerfiend', 'Defiler', 'Helbrute', 'Daemon Prince of Khorne', 'Khorne Berzerkers', 'Goremongers', 'Jakhals']
    }
  };

  var khorneDaemonkinProfile = {
    label: 'Khorne Daemonkin (Blood Tithe & Blood Legions)',
    preferredDetachments: ['Khorne Daemonkin'],
    roleWeights: { melee: 1.58, hybrid: 1.32, screen: 1.22, transport: 1.1, gunline: 0.95, artillery: 0.9, aircraft: 0.9 },
    advanceBias: 1.35,
    stageInCover: 1.05,
    objectiveBias: 1.3,
    deploy: {
      forwardUnits: ['Skarbrand', 'Bloodthirster', 'Angron', 'Bloodcrushers', 'Flesh Hounds', 'Khorne Berzerkers', 'Eightbound'],
      backlineUnits: ['Forgefiend', 'Jakhals'],
      screenUnits: ['Flesh Hounds', 'Goremongers', 'Jakhals'],
      reservesUnits: ['Bloodletters', 'Bloodcrushers', 'Exalted Eightbound'],
      preferRuinsFor: ['Khorne Berzerkers', 'Bloodletters'],
      transportPairs: {
        'Chaos Rhino': ['Khorne Berzerkers', 'Kh\u00e2rn the Betrayer']
      }
    },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.0, clearScreensMultiplier: 1.4, targetPriority: ['Infantry', 'Character', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Skarbrand', 'Bloodthirster', 'Angron', 'Bloodcrushers', 'Exalted Eightbound', 'Bloodletters', 'Khorne Berzerkers', 'Flesh Hounds']
    }
  };

  var PROFILES = {
    'default': berzerkerWarbandProfile,
    'berzerker-warband': berzerkerWarbandProfile,
    'possessed-slaughterband': possessedSlaughterbandProfile,
    'brazen-engines': brazenEnginesProfile,
    'khorne-daemonkin': khorneDaemonkinProfile
  };

  /* ---- 2. Tactical Target & Blessing Helpers ---- */

  function getWeHooks() {
    var R = rules();
    return R.getFactionHooks ? R.getFactionHooks('worldeaters') : null;
  }

  function ensureAiRoundBlessings(C, pIdx, info) {
    var side = C.arm && C.arm[pIdx];
    var h = getWeHooks();
    var round = (C.bt && C.bt.round) || 1;
    if (!side || side.f !== 'worldeaters' || !h || side.weRound === round) return;

    var hasAngronAlive = (C.units || []).some(function (u) {
      return u.p === pIdx && u.status === 'placed' && (u.models || []).length && u.name === 'Angron';
    });
    if (hasAngronAlive) {
      var minEn = Math.min.apply(null, (C.units || []).filter(function (u) { return u.p === pIdx && u.status === 'placed'; }).map(function (u) { return AI.minEnemyDist(u, C); }).concat([99]));
      side.angronWrath = minEn <= 16 ? 'rage' : 'favour';
      (C.units || []).forEach(function (u) {
        if (u.p === pIdx && u.name === 'Angron') u.wrathful = side.angronWrath;
      });
    }

    var nDice = h.getBlessingDiceCount ? h.getBlessingDiceCount(pIdx, C) : 8;
    var dice = h.rollBlessingsDice(nDice);

    // Angron's Blood God's Favour re-rolls low singleton dice
    if (hasAngronAlive && side.angronWrath === 'favour') {
      var freq = {};
      dice.forEach(function (d) { freq[d] = (freq[d] || 0) + 1; });
      var rerolled = 0;
      dice = dice.map(function (d) {
        if (rerolled < 6 && freq[d] === 1 && d <= 4) {
          rerolled++;
          return 1 + Math.floor(Math.random() * 6);
        }
        return d;
      });
    }

    var chosen = h.pickBestBlessingsFromDice(dice, round);
    side.weRound = round;
    side.weDice = dice;
    side.weBlessings = chosen;
    side.blessings = chosen;

    if (AI.hasDet(side, 'Cult of Blood') && !side.idol) {
      side.idol = round === 1 ? 'burning_wrath' : 'infinite_rage';
    }

    if (info) {
      var names = Object.keys(chosen).filter(function (k) { return chosen[k]; }).map(function (k) {
        return (h.BLESSINGS_TABLE && h.BLESSINGS_TABLE[k] && h.BLESSINGS_TABLE[k].name) || k;
      });
      if (Array.isArray(info.dice)) info.dice.push({ l: 'Blessings of Khorne (' + dice.length + 'D6)', v: dice, ok: names.length > 0 });
      if (Array.isArray(info.lines)) {
        info.lines.push('Blessings of Khorne rolled [' + dice.join(', ') + '] \u2192 Activated: ' + (names.length ? names.join(' & ') : 'none') + '.');
      }
    }
  }

  function pickWePrey(u, C, c0, cur) {
    var uName = u.name || '';
    var wantsHeavy = ANTI_ARMOR_MELEE_RE.test(uName) || uName === 'Chaos Predator Annihilator' || uName === 'Chaos Land Raider';
    var huntsChars = uName === 'Master of Executions' || u.ldr === 'Master of Executions';

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsHeavy && /Monster|Vehicle|Titanic/i.test(kw)) mult *= 0.72;
      if (huntsChars && (/Character/i.test(kw) || !!t.ldr)) mult *= 0.74;
      if ((uName === 'Jakhals' || uName === 'Goremongers') && /Monster|Vehicle|Titanic/i.test(kw)) mult *= 1.5;
      if (onObj) mult *= 0.82;
      return mult;
    });
  }

  /* ---- 3. Faction AI Hooks (Plugs into js/ai/general.js) ---- */

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Jakhals' && !x.ldr; },
        'Goremongers',
        'Forgefiend',
        /^Chaos Predator/
      ]);
    },

    canEmbark: function (u, t) {
      var h = getWeHooks();
      return h && typeof h.canEmbark === 'function' ? h.canEmbark(u, t) : false;
    },

    deployAnchor: function (u, rect, C) {
      var uName = u.name || '';
      if (/^(Forgefiend|Chaos Predator)/.test(uName)) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Forgefiend|Chaos Predator)/, { baseSpread: 7, stepSpread: 4, inset: 3 });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, {
        edgeInset: 2.0,
        useRuins: /Infantry/i.test(u.kw || '') && !/Jakhals/.test(uName)
      });
    },

    onCommand: function (C, A, info) {
      ensureAiRoundBlessings(C, C.p, info);

      // Slaughterbound — Rage Eternal: return 1 destroyed Eightbound / Exalted Eightbound model
      if (A && typeof A.patchU === 'function') {
        var G = geo();
        (info.mine || [])
          .filter(function (x) { return x.ldr === 'Slaughterbound' && x.reTurn !== C.tNo && AI.bgAliveOf(x) < AI.bgStartOf(x); })
          .forEach(function (x) {
            var bgRef = (x.models || []).find(function (m) { return !m.ld; }) || x.models[0];
            if (!bgRef) return;
            var r = (G.rOf ? G.rOf(bgRef) : bgRef.r) || 0.79;
            var placedSpot = null;
            for (var ang = 0; ang < 360; ang += 30) {
              var pt = { x: bgRef.x + Math.cos(ang * Math.PI / 180) * (r * 2 + 0.2), y: bgRef.y + Math.sin(ang * Math.PI / 180) * (r * 2 + 0.2), r: r };
              if (pt.x > r && pt.x < C.board.W - r && pt.y > r && pt.y < C.board.H - r &&
                  !(G.hitW && G.hitW(pt, pt, r, C.terrain)) &&
                  !(C.all || []).some(function (o) { return o.placed !== false && G.ovl && G.ovl(o, pt); }) &&
                  !(C.all || []).some(function (o) { return o.placed !== false && o.p !== x.p && G.inER && G.inER(o, pt); })) {
                placedSpot = pt;
                break;
              }
            }
            if (placedSpot) {
              var newId = x.id + '_rev_' + C.tNo;
              A.patchU(x.id, function (u0) {
                var nextM = Object.assign({}, bgRef, { id: newId, x: placedSpot.x, y: placedSpot.y, ld: false, placed: true, w: u0.stats && /W(\d+)/.exec(u0.stats) ? +(/W(\d+)/.exec(u0.stats)[1]) : 3 });
                return Object.assign({}, u0, { reTurn: C.tNo, models: (u0.models || []).concat([nextM]) });
              });
              info.lines.push('Rage Eternal (' + x.label + '): Slaughterbound returns 1 destroyed Possessed bodyguard model!');
            }
          });
      }
    },

    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (/^(Angron|Eightbound|Bloodthirster|Skarbrand)$/.test(u.name || '')) return 2;
        if (HEAVY_HAMMER_RE.test(u.name || '')) return 3;
        if (u.name === 'Khorne Berzerkers' || u.name === 'Bloodcrushers') return 4;
        return 5;
      };
      return rank(a) - rank(b);
    },

    shouldDisembark: function (c, tr, state, C, profile) {
      ensureAiRoundBlessings(C, c.p);
      var R = rules();
      var mvCfg = (profile && profile.movement) || {};
      var baseDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 13;
      var cMove = R.Mof ? (R.Mof(c, C) || 8) : 8;

      if (state.moved) {
        if ((state.assaultDisembark || tr.name === 'Chaos Land Raider') && (state.enemyDist <= 13 || state.objWithin(10))) return true;
        if (tr.name === 'Chaos Rhino' && (state.objWithin(3.2) || AI.dmgOf(tr) >= 6)) return true;
        return false;
      }
      return state.enemyDist <= Math.max(baseDist, 3 + cMove + 8) || state.objWithin(3 + cMove + 2);
    },

    pickMoveTarget: function (u, state, C, profile) {
      ensureAiRoundBlessings(C, u.p);
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 8) : 8;
      var uName = u.name || '';
      var stickyDone = uName === 'Jakhals' && AI.onStickySafeObj(u, curCtx, liveCur);

      if (state.hasCargo && (uName === 'Chaos Land Raider' || uName === 'Chaos Rhino')) {
        var trObj = AI.nearestOpenObj(state.c0, state.openObjs) || (AI.mids(curCtx)[0] || null);
        var trPrey = pickWePrey(u, curCtx, state.c0, liveCur);
        var goObj = !!(trObj && G.dist(state.c0, trObj) <= (trPrey ? trPrey.edgeD : 999) * 1.15);
        var dest = goObj ? trObj : (trPrey ? trPrey.cen : null);
        if (dest) {
          return {
            target: dest,
            toObj: goObj,
            adv: uName === 'Chaos Rhino' && G.dist(state.c0, dest) > (Mv + 3) && AI.minEnemyDist(u, curCtx, liveCur) > 16,
            stopDist: goObj ? 0 : 7.5,
            skipStage: true,
            label: goObj ? ('Objective ' + (objs.indexOf(dest) + 1) + ' (assault delivery)') : 'enemy frontline (assault delivery)'
          };
        }
      }

      var uRole = state.role || AI.unitRole11e(u, curCtx);
      if (!state.isAnchor && (!state.hold || stickyDone) && uRole !== 'gunline' && uRole !== 'artillery') {
        var prey = pickWePrey(u, curCtx, state.c0, liveCur);
        var openObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 10, curCtx, profile);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var inChargeWindow = chNeed <= chLim;

        var goTargetObj = !!(openObj && (!inChargeWindow || uName === 'Jakhals') && dO <= dE * (uName === 'Jakhals' ? 1.6 : (profile.objectiveBias || 1.2)));
        var Q = goTargetObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        var canAdvCharge = uName === 'Skarbrand';
        var wantsAdv = (canAdvCharge && dE > Mv + 3) || (!inChargeWindow && dE > (Mv + chLim + 1.5));

        return {
          target: Q,
          toObj: goTargetObj,
          adv: wantsAdv,
          stopDist: goTargetObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.4),
          overrideHold: stickyDone,
          label: goTargetObj
            ? ('Objective ' + (objs.indexOf(openObj) + 1))
            : (prey.unit.label + (inChargeWindow ? ' (closing for Charge)' : ' (staging rush)'))
        };
      }
      return null;
    },

    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor || u.name === 'Skarbrand') return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 8) : 8;
      var chLim = HOOKS.chargeLimit(u, 10, C, profile);
      if (AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= chLim && !/^(Forgefiend|Chaos Predator)/.test(u.name || '')) {
        return { adv: false };
      }
      return null;
    },

    shouldRerollAdvance: function (u, rawRoll) {
      if (u && u.ldr === 'Master of Executions' && rawRoll <= 3) {
        return { label: 'Forwards, For Blood! (Master of Executions)' };
      }
      return false;
    },

    filterMoveCandidates: function (u, cand, state, C) {
      var liveCur = state.cur || C.all;
      if (u.name === 'Daemon Prince of Khorne') {
        var infModels = AI.findAuraModels(C, u.p, function (z) { return /Infantry/i.test(z.kw || '') && !/\bBlood Legions\b/i.test(z.kw || ''); }, liveCur, u.id);
        var resDp = AI.keepWithinAura(u, cand, state, infModels, 3, 2.0);
        if (resDp !== cand) return resDp;
      }
      if (!/^(Angron|Eightbound)$/.test(u.name || '') && !/\bBlood Legions\b/i.test(u.kw || '')) {
        var rageModels = AI.findAuraModels(C, u.p, /^(Angron|Eightbound)$/, liveCur, u.id);
        return AI.keepWithinAura(u, cand, state, rageModels, 6, 1.8);
      }
      return cand;
    },

    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      var prey = pickWePrey(u, arrCtx, { x: arrCtx.board.W / 2, y: arrCtx.board.H / 2 }, curList);
      return prey ? prey.cen : defaultAnchor;
    },

    scoreShoot: function (c, baseScore, C, profile) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0;
      var d = AI.unitDist(u, t);
      if (u.name === 'Forgefiend' && d <= 18.05) mult *= 1.35;
      if ((u.name === 'Chaos Predator Annihilator' || u.name === 'Chaos Land Raider') && /Monster|Vehicle|Titanic/i.test(t.kw || '')) {
        mult *= 1.45;
      }
      var blocksCharge = (C.units || []).some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' && HEAVY_HAMMER_RE.test(ally.name || '') && AI.unitDist(ally, t) <= 10;
      });
      if (blocksCharge && /Infantry|Swarm|Beast/i.test(t.kw || '') && w.S <= 8) {
        mult *= ((profile && profile.shooting && profile.shooting.clearScreensMultiplier) || 1.4);
      }
      return baseScore * mult;
    },

    chargeLimit: function (u, baseLim, C, profile) {
      ensureAiRoundBlessings(C, u.p);
      var R = rules();
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 10;
      var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
      if (mvMod.chargeBonus) lim = Math.min(12, lim + mvMod.chargeBonus);
      if (u.name === 'Chaos Terminators') lim = Math.min(12, lim + 1);
      if (u.arrivedThisTurn) lim = Math.max(lim, 9.5);
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return berzerkerWarbandProfile.charge.priorityOrder;
    },

    consolidateDistance: function (unit, C) {
      var h = getWeHooks();
      return h && typeof h.pileConsolidateMax === 'function' ? h.pileConsolidateMax(unit, C) : 3;
    },

    beforeFight: function (C, A) {
      ensureAiRoundBlessings(C, C.p);
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        unitFilter: function (x) { return HEAVY_HAMMER_RE.test(x.name || '') || x.cost >= 150; }
      });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if ((u.name === 'Slaughterbound' || u.ldr === 'Slaughterbound') && !u.possessedLordUsed &&
          (t.cost >= 120 || /Monster|Vehicle|Character|Terminator/i.test(t.kw || '')) && A && A.patchU) {
        u.possessedLordUsed = true;
        u.possessedLordTurn = C.tNo;
        A.patchU(u.id, function (q) { return Object.assign({}, q, { possessedLordUsed: true, possessedLordTurn: C.tNo }); });
        if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' unleashes Possessed Lord (+3 Attacks & [Devastating Wounds])!');
      }

      AI.tryEpicChallenge(u, t, best, C, A, {
        minCp: 2,
        unitFilter: function (unit) { return EPIC_CHALLENGE_CHAR_RE.test(unit.ldr || unit.name || ''); }
      });
    }
  };

  WH.registerFactionAI('worldeaters', {
    profiles: PROFILES,
    hooks: HOOKS
  });

  /* ---- 4. Student Club Teaching Roster Presets ---- */

  D.PRESETS.worldeaters = [
    {
      id: 'we_500_berzerker_intro',
      name: '500 pts \u2014 Berzerker Charge Intro',
      faction: 'worldeaters',
      dets: ['Berzerker Warband'],
      points: 500,
      items: [
        { name: 'Master of Executions', count: 1 },
        { name: 'Khorne Berzerkers', count: 2 },
        { name: 'Jakhals', count: 1 },
        { name: 'Chaos Rhino', count: 1 }
      ]
    },
    {
      id: 'we_1000_red_angel_vanguard',
      name: '1000 pts \u2014 Angron & Eightbound Vanguard',
      faction: 'worldeaters',
      dets: ['Berzerker Warband'],
      points: 1000,
      items: [
        { name: 'Angron', count: 1 },
        { name: 'Kh\u00e2rn the Betrayer', count: 1 },
        { name: 'Khorne Berzerkers', count: 2 },
        { name: 'Exalted Eightbound', count: 1 },
        { name: 'Jakhals', count: 1 },
        { name: 'Chaos Rhino', count: 1 }
      ]
    }
  ];
})(typeof globalThis !== 'undefined' ? globalThis : window);