// js/ai/chaosspacemarines.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var CSM_HAMMER_RE = /^(Abaddon the Despoiler|Chosen|Possessed|Chaos Terminators|Legionaries|Nemesis Claw|Accursed Cultists|Maulerfiend|Vashtorr the Arkifane|Daemon Prince|Daemon Prince with Wings|Warp Talons|Raptors|Khorne Lord of Skulls)$/;
  var NON_CHARGER_CSM_RE = /^(Havocs|Obliterators|Forgefiend|Chaos Predator Annihilator|Chaos Predator Destructor|Chaos Vindicator|Chaos Rhino|Chaos Land Raider|Traitor Guardsmen Squad|Noctilith Crown|Warpsmith)$/;
  var DAEMON_ENGINE_RE = /^(Forgefiend|Maulerfiend|Venomcrawler|Defiler|Heldrake|Khorne Lord of Skulls)$/;

  /* ---- 1. Competitive AI Profiles ---- */

  var veteransProfile = {
    label: 'Veterans of the Long War (Black Legion Combined Arms & Focus of Hatred)',
    preferredDetachments: ['Veterans of the Long War', 'Fellhammer Siege-Host', 'Deceptors'],
    roleWeights: { hybrid: 1.48, melee: 1.42, gunline: 1.4, transport: 1.28, screen: 1.22, artillery: 1.0, aircraft: 0.85 },
    advanceBias: 1.1,
    stageInCover: 1.26,
    objectiveBias: 1.36,
    deploy: {
      forwardUnits: ['Abaddon the Despoiler', 'Chosen', 'Chaos Lord', 'Legionaries', 'Chaos Rhino', 'Chaos Land Raider', 'Chaos Terminators', 'Possessed', 'Helbrute', 'Chaos Vindicator'],
      backlineUnits: ['Forgefiend', 'Havocs', 'Chaos Predator Destructor', 'Chaos Predator Annihilator', 'Warpsmith'],
      screenUnits: ['Cultist Mob', 'Chaos Bikers', 'Traitor Guardsmen Squad'],
      reservesUnits: ['Obliterators', 'Warp Talons', 'Raptors', 'Chaos Terminators'],
      preferRuinsFor: ['Legionaries', 'Chosen', 'Havocs', 'Cultist Mob'],
      transportPairs: {
        'Chaos Rhino': ['Chosen', 'Chaos Lord', 'Legionaries', 'Master of Executions', 'Nemesis Claw', 'Havocs'],
        'Chaos Land Raider': ['Chosen', 'Chaos Terminators', 'Possessed', 'Abaddon the Despoiler']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, clearScreensMultiplier: 1.35, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Abaddon the Despoiler', 'Chosen', 'Possessed', 'Chaos Terminators', 'Maulerfiend', 'Warp Talons', 'Legionaries', 'Raptors']
    }
  };

  var renegadeRaidersProfile = {
    label: 'Renegade Raiders (Mechanised Rhino Blitz & Objective +1 AP)',
    preferredDetachments: ['Renegade Raiders', 'Deceptors', 'Dread Talons'],
    roleWeights: { hybrid: 1.54, transport: 1.48, melee: 1.44, gunline: 1.32, screen: 1.22, artillery: 0.9, aircraft: 0.9 },
    advanceBias: 1.38,
    stageInCover: 1.18,
    objectiveBias: 1.5,
    deploy: {
      forwardUnits: ['Chaos Rhino', 'Chosen', 'Chaos Lord', 'Huron Blackheart', 'Legionaries', 'Chaos Bikers', 'Chaos Predator Destructor', 'Chaos Vindicator', 'Venomcrawler', 'Cypher'],
      backlineUnits: ['Chaos Predator Annihilator', 'Forgefiend', 'Havocs'],
      screenUnits: ['Cultist Mob', 'Chaos Bikers'],
      reservesUnits: ['Warp Talons', 'Raptors', 'Obliterators'],
      preferRuinsFor: ['Chosen', 'Legionaries', 'Nemesis Claw'],
      transportPairs: {
        'Chaos Rhino': ['Chosen', 'Chaos Lord', 'Huron Blackheart', 'Legionaries', 'Master of Executions', 'Nemesis Claw']
      }
    },
    movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.6, clearScreensMultiplier: 1.4, targetPriority: ['Elite', 'Infantry', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Chosen', 'Chaos Lord', 'Warp Talons', 'Legionaries', 'Nemesis Claw', 'Chaos Bikers', 'Venomcrawler']
    }
  };

  var pactboundZealotsProfile = {
    label: 'Pactbound Zealots & Creations of Bile (5+ Crit Pacts & Augmented Infantry)',
    preferredDetachments: ['Pactbound Zealots', 'Creations of Bile', 'Fellhammer Siege-Host'],
    roleWeights: { melee: 1.56, hybrid: 1.46, gunline: 1.35, transport: 1.22, screen: 1.18, artillery: 0.9 },
    advanceBias: 1.22,
    stageInCover: 1.24,
    objectiveBias: 1.34,
    deploy: {
      forwardUnits: ['Abaddon the Despoiler', 'Fabius Bile', 'Chosen', 'Possessed', 'Master of Possession', 'Helbrute', 'Chaos Rhino', 'Legionaries'],
      backlineUnits: ['Forgefiend', 'Havocs', 'Chaos Predator Annihilator', 'Chaos Vindicator'],
      screenUnits: ['Cultist Mob', 'Accursed Cultists'],
      reservesUnits: ['Obliterators', 'Warp Talons', 'Chaos Terminators'],
      preferRuinsFor: ['Chosen', 'Possessed', 'Legionaries', 'Havocs'],
      transportPairs: {
        'Chaos Rhino': ['Chosen', 'Fabius Bile', 'Chaos Lord', 'Legionaries'],
        'Chaos Land Raider': ['Possessed', 'Master of Possession', 'Chaos Terminators']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.25, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Possessed', 'Chosen', 'Abaddon the Despoiler', 'Fabius Bile', 'Chaos Terminators', 'Legionaries', 'Warp Talons']
    }
  };

  var soulforgedWarpackProfile = {
    label: 'Soulforged Warpack (Vashtorr & Daemon Engine Stampede)',
    preferredDetachments: ['Soulforged Warpack', 'Fellhammer Siege-Host'],
    roleWeights: { gunline: 1.54, melee: 1.48, hybrid: 1.48, screen: 1.2, transport: 0.95, aircraft: 1.0 },
    advanceBias: 1.26,
    stageInCover: 1.05,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: ['Vashtorr the Arkifane', 'Maulerfiend', 'Venomcrawler', 'Defiler', 'Helbrute', 'Warpsmith', 'Legionaries'],
      backlineUnits: ['Forgefiend', 'Chaos Predator Annihilator', 'Havocs'],
      screenUnits: ['Cultist Mob', 'Chaos Spawn'],
      reservesUnits: ['Vashtorr the Arkifane', 'Obliterators', 'Warp Talons'],
      preferRuinsFor: ['Cultist Mob', 'Legionaries', 'Warpsmith']
    },
    movement: { advanceVehiclesToMidboard: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Vashtorr the Arkifane', 'Maulerfiend', 'Defiler', 'Khorne Lord of Skulls', 'Venomcrawler', 'Helbrute', 'Legionaries']
    }
  };

  var dreadCultProfile = {
    label: 'Chaos Cult & Dread Talons (Accursed Horde & Jump Pack Terror)',
    preferredDetachments: ['Chaos Cult', 'Dread Talons', 'Deceptors'],
    roleWeights: { melee: 1.6, screen: 1.46, hybrid: 1.25, gunline: 1.08, transport: 1.0 },
    advanceBias: 1.38,
    stageInCover: 1.22,
    objectiveBias: 1.44,
    deploy: {
      forwardUnits: ['Accursed Cultists', 'Dark Commune', 'Dark Apostle', 'Nemesis Claw', 'Raptors', 'Haarken Worldclaimer', 'Chaos Lord with Jump Pack', 'Possessed'],
      backlineUnits: ['Traitor Guardsmen Squad', 'Havocs', 'Forgefiend'],
      screenUnits: ['Cultist Mob', 'Traitor Guardsmen Squad', 'Fellgor Beastmen'],
      reservesUnits: ['Warp Talons', 'Raptors', 'Haarken Worldclaimer', 'Chaos Lord with Jump Pack', 'Fellgor Beastmen'],
      preferRuinsFor: ['Accursed Cultists', 'Nemesis Claw', 'Raptors', 'Cultist Mob'],
      transportPairs: {
        'Chaos Rhino': ['Nemesis Claw', 'Chaos Lord', 'Legionaries']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.35, targetPriority: ['Infantry', 'Character', 'Elite', 'Vehicle'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Haarken Worldclaimer', 'Chaos Lord with Jump Pack', 'Warp Talons', 'Accursed Cultists', 'Raptors', 'Nemesis Claw', 'Possessed']
    }
  };

  var PROFILES = {
    'default': veteransProfile,
    'veterans-long-war': veteransProfile,
    'renegade-raiders': renegadeRaidersProfile,
    'pactbound-zealots': pactboundZealotsProfile,
    'soulforged-warpack': soulforgedWarpackProfile,
    'dread-cult': dreadCultProfile
  };

  /* ---- 2. Dark Pact Dice & Prey Helpers ---- */

  function runAiDarkPactTest(u, C, A) {
    if (!u || /Noctilith Crown/i.test(u.name || '') || u.pactMode === 'off') return;
    var R = rules();
    var pKey = C.bt.round + '-' + C.bt.idx + '-' + C.bt.ph;
    if (u.pactRolledKey === pKey) return;

    var d1 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
    var d2 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
    var ldNeed = R.Ldn ? R.Ldn(u, C) : 6;
    var tot = d1 + d2;
    var hasIcon = !!((u.spec && u.spec['Chaos Icon'] > 0) || u.name === 'Chosen' ||
      AI.findAuraModels(C, u.p, /^(Abaddon the Despoiler|Noctilith Crown)$/, C.all, null).some(function (am) {
        return (u.models || []).some(function (m) { return geo().ed ? geo().ed(m, am) <= 6.05 : false; });
      }));
    var rerolled = false;
    if (tot < ldNeed && hasIcon) {
      d1 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
      d2 = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
      tot = d1 + d2;
      rerolled = true;
    }
    var pass = tot >= ldNeed;

    if (pass && tot >= 7 && (u.name === 'Abaddon the Despoiler' || u.ldr === 'Abaddon the Despoiler') && A.spendCp) {
      A.spendCp(u.p, -1);
      if (A.say) A.say(AI.pl(u.p) + ': Dark Destiny (Abaddon rolled ' + tot + ' on Dark Pact) -> +1 CP!');
    }

    var mwLost = 0;
    var nextModels = u.models;
    if (!pass && u.models && u.models.length) {
      var mwRaw = R.rx ? R.rx('D3').t : 2;
      if (R.applyDamagePackets11e) {
        var fnpFn = function (tm) { return R.fnpOf ? R.fnpOf(u, true, C, { model: tm }) : null; };
        var dmgRes = R.applyDamagePackets11e(u.models, [{ dmg: mwRaw, isMW: true, cap1: false }], fnpFn);
        mwLost = dmgRes.lostWounds;
        nextModels = dmgRes.models;
      }
    }

    if (A.patchU) {
      A.patchU(u.id, function (x) {
        if (!nextModels.length) return Object.assign({}, x, { pactRolledKey: pKey, status: 'destroyed', models: [] });
        var base = (!pass && R.rv) ? R.rv(x, nextModels) : Object.assign({}, x, { models: nextModels });
        return Object.assign({}, base, {
          pactRolledKey: pKey,
          pactConfirmedTurn: pass ? C.tNo : x.pactConfirmedTurn
        });
      });
    }
    if (A.say) {
      A.say(
        AI.pl(u.p) + ': Dark Pact (' + u.label + ', Ld ' + ldNeed + '+): rolled ' + d1 + '+' + d2 + '=' + tot +
        (rerolled ? ' (Chaos Icon re-roll)' : '') +
        (pass ? ' (passed!).' : (' (failed -> suffered ' + mwLost + ' Mortal Wound(s)).'))
      );
    }
  }

  function pickCsmPrey(u, C, c0, cur) {
    var side = (C.arm && C.arm[u.p]) || {};
    var focusId = side.focusOfHatredId || '';
    var uName = u.name || '';
    var huntsArmor = /^(Maulerfiend|Vashtorr the Arkifane|Chaos Terminators|Obliterators|Havocs|Khorne Lord of Skulls)$/.test(uName);

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (focusId && t.id === focusId) mult *= 0.72;
      if (huntsArmor && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.74;
      if (AI.hasU(u, 'Master of Executions') && (/Character/i.test(kw) || !!t.ldr)) mult *= 0.72;
      if (t.bs) mult *= 0.85;
      if (onObj) mult *= 0.8;
      return mult;
    });
  }

  /* ---- 3. Faction AI Hooks ---- */

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Cultist Mob' && !x.ldr; },
        function (x) { return x.name === 'Traitor Guardsmen Squad' && !x.ldr; },
        function (x) { return x.name === 'Havocs'; }
      ]);
    },

    canEmbark: function (u, t) {
      if (!u || !t || !/Infantry/i.test(u.kw || '')) return false;
      var uName = u.name || '', tName = t.name || '';
      if (uName === 'Warpsmith' && !u.ldr) return false;
      if (tName === 'Chaos Rhino') {
        if (/Terminator|Possessed|Jump Pack|Mounted/i.test(u.kw || '') || uName === 'Obliterators') return false;
        return /^(Chosen|Legionaries|Nemesis Claw|Havocs|Traitor Guardsmen Squad)$/.test(uName);
      }
      if (tName === 'Chaos Land Raider') {
        return /^(Chosen|Chaos Terminators|Possessed|Legionaries|Abaddon the Despoiler)$/.test(uName);
      }
      return false;
    },

    deployAnchor: function (u, rect, C) {
      var G = geo();
      var uName = u.name || '';
      if (uName === 'Warpsmith' && !u.ldr) {
        var topVeh = (C.units || [])
          .filter(function (z) { return z.p === u.p && z.status === 'placed' && /Vehicle/i.test(z.kw || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (topVeh && topVeh.models && topVeh.models.length) {
          return AI.clampZ(G.cen(topVeh), rect.x0, rect.y0, rect.x1, rect.y1);
        }
      }
      if (/^(Havocs|Forgefiend|Chaos Predator Annihilator|Chaos Predator Destructor)$/.test(uName)) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Havocs|Forgefiend|Chaos Predator Annihilator|Chaos Predator Destructor)$/, { midDepth: true });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.0 });
    },

    onCommand: function (C, A, info) {
      var R = rules();
      var side = (C.arm && C.arm[C.p]) || {};

      // Veterans of the Long War: Focus of Hatred
      if (AI.hasDet(side, 'Veterans of the Long War') && A.upd) {
        var topEnemy = (C.units || [])
          .filter(function (e) { return e.p !== C.p && e.status === 'placed' && (e.models || []).length; })
          .sort(function (a, b) {
            var aObj = AI.isOnAnyObj(a, C) ? 90 : 0;
            var bObj = AI.isOnAnyObj(b, C) ? 90 : 0;
            return (b.cost + bObj) - (a.cost + aObj);
          })[0];
        if (topEnemy) {
          A.upd(C.p, function (s) { return Object.assign({}, s, { focusOfHatredId: topEnemy.id }); });
          info.lines.push('Focus of Hatred (Veterans of the Long War): nominates ' + topEnemy.label + ' for full Hit re-rolls!');
        }
      }

      // Abaddon the Despoiler: select Warmaster Aura
      var abaddon = info.mine.find(function (x) { return x.name === 'Abaddon the Despoiler' || x.ldr === 'Abaddon the Despoiler'; });
      if (abaddon && A.patchU) {
        var auraChoice = C.bt.round === 1 && info.nearE(abaddon) > 16 ? 'invuln' : 'hatred';
        A.patchU(abaddon.id, function (q) { return Object.assign({}, q, { warmasterAura: auraChoice }); });
        if (A.upd) A.upd(C.p, function (s) { return Object.assign({}, s, { abaddonAura: auraChoice }); });
        info.lines.push('The Warmaster (' + abaddon.label + '): activates ' +
          (auraChoice === 'invuln' ? 'Mark of Chaos Ascendant (6" 4++ Invuln)' : 'Paragon of Hatred (6" Hit re-rolls)') + '.');
      }

      // Dark Apostle: Demagogue (clear Battle-shock once/battle)
      info.mine
        .filter(function (x) { return AI.hasU(x, 'Dark Apostle') && !x.demagogueUsed; })
        .forEach(function (apU) {
          var shocked = info.mine.find(function (t) { return t.bs && AI.unitDist(apU, t) <= 12 + 1e-9; });
          if (shocked && A.patchU) {
            A.patchU(apU.id, function (q) { return Object.assign({}, q, { demagogueUsed: true }); });
            A.patchU(shocked.id, function (q) { return Object.assign({}, q, { bs: false }); });
            info.lines.push('Demagogue (' + apU.label + '): clears Battle-shock from ' + shocked.label + '!');
          }
        });

      // Chaos Spawn: Mutated Beyond Reason (regain D3 W)
      info.mine
        .filter(function (x) { return x.name === 'Chaos Spawn' && AI.dmgOf(x) > 0 && x.spawnHealTurn !== C.tNo; })
        .forEach(function (sp) {
          var h = R.rx ? R.rx('D3').t : 2;
          if (A.patchU) {
            A.patchU(sp.id, function (q) {
              var done = false;
              var ms = (q.models || []).map(function (m) {
                var mx = m.mx != null ? m.mx : 4;
                var w = m.w != null ? m.w : mx;
                if (!done && w < mx) { done = true; return Object.assign({}, m, { w: Math.min(mx, w + h) }); }
                return m;
              });
              return Object.assign({}, q, { spawnHealTurn: C.tNo, models: ms });
            });
          }
          info.lines.push('Mutated Beyond Reason (' + sp.label + '): regains up to ' + h + ' lost wound(s).');
        });
    },

    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (/^(Abaddon the Despoiler|Helbrute|Vashtorr the Arkifane)$/.test(u.name || '')) return 2;
        if (CSM_HAMMER_RE.test(u.name || '')) return 3;
        if (u.name === 'Warpsmith' && !u.ldr) return 5;
        return 4;
      };
      return rank(a) - rank(b);
    },

    shouldDisembark: function (c, tr, state, C, profile) {
      var baseDist = (profile && profile.movement && profile.movement.disembarkEnemyDist != null) ? profile.movement.disembarkEnemyDist : 13;
      var isLandRaider = tr.name === 'Chaos Land Raider';
      if (state.moved) {
        if (isLandRaider && (state.enemyDist <= 11 || state.objWithin(8))) return true;
        if (!isLandRaider && state.objWithin(3.2)) return true;
        return false;
      }
      return isLandRaider ? (state.enemyDist <= 9 || state.objWithin(7)) : (state.enemyDist <= baseDist || state.objWithin(9));
    },

    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var Mv = (R.Mof && R.Mof(u, curCtx)) || 6;
      var uName = u.name || '';
      var mvMod = (R.getMoveMod && R.getMoveMod(u, curCtx)) || {};

      // Warpsmith escorts highest-value friendly Vehicle within 2.6" for Lone Operative + Master of Mechanisms
      if (!state.isAnchor && uName === 'Warpsmith' && !u.ldr) {
        var bestV = (C.units || [])
          .filter(function (v) { return v.p === u.p && v.id !== u.id && v.status === 'placed' && /Vehicle/i.test(v.kw || '') && (v.models || []).length; })
          .sort(function (a, b) { return (AI.dmgOf(b) * 35 + b.cost) - (AI.dmgOf(a) * 35 + a.cost); })[0];
        if (bestV) {
          var vCen = G.cen({ models: AI.liveModelsOf(bestV, liveCur) });
          return { target: vCen, stopDist: 2.6, adv: G.dist(state.c0, vCen) > Mv + 2.6, skipStage: true, noEngagement: true, label: bestV.label + ' (Warpsmith 3" escort)' };
        }
      }

      var stickyDone = uName === 'Cultist Mob' && AI.onStickySafeObj(u, curCtx, liveCur);

      if ((CSM_HAMMER_RE.test(uName) || stickyDone) && !state.isAnchor && (!state.hold || stickyDone)) {
        var prey = pickCsmPrey(u, curCtx, state.c0, liveCur);
        var openO = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openO ? G.dist(state.c0, openO) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var canAdvChg = !!(mvMod.canChargeAfterAdvance || mvMod.chargeAfterAdvance);
        var inChWin = chNeed <= (chLim - 0.5);
        var goO = !!(openO && !inChWin && dO <= dE * (profile.objectiveBias || 1.35));
        var Q = goO ? openO : (prey ? prey.cen : null);
        if (!Q) return null;

        var wantAdv = canAdvChg
          ? (goO ? dO > Mv : chNeed > 4.0)
          : (!inChWin && (goO ? dO > Mv : dE > Mv + chLim + 1));

        return {
          target: Q,
          toObj: goO,
          adv: wantAdv,
          stopDist: goO ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goO ? ('Objective ' + (objs.indexOf(openO) + 1)) : (prey.unit.label + ' (Heretic assault)')
        };
      }
      return null;
    },

    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = (R.Mof && R.Mof(u, C)) || 6;
      var mvMod = (R.getMoveMod && R.getMoveMod(u, C)) || {};
      if (u.name === 'Chosen' || mvMod.canChargeAfterAdvance) {
        return AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) > 4.0 ? { adv: true } : null;
      }
      if (!NON_CHARGER_CSM_RE.test(u.name || '')) {
        var chLim = HOOKS.chargeLimit(u, 9, C, profile);
        if (chLim > 0 && AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= chLim - 0.5) return { adv: false };
      }
      return null;
    },

    filterMoveCandidates: function (u, cand, state, C) {
      var uName = u.name || '';
      if (DAEMON_ENGINE_RE.test(uName)) {
        var vashModels = AI.findAuraModels(C, u.p, 'Vashtorr the Arkifane', state.cur || C.all, u.id);
        if (vashModels.length) return AI.keepWithinAura(u, cand, state, vashModels, 6, 2.0);
      }
      if (uName !== 'Helbrute' && uName !== 'Abaddon the Despoiler') {
        var auraModels = AI.findAuraModels(C, u.p, /^(Helbrute|Abaddon the Despoiler)$/, state.cur || C.all, u.id);
        if (auraModels.length) return AI.keepWithinAura(u, cand, state, auraModels, 6, 2.0);
      }
      return cand;
    },

    wantsFallBack: function (u) {
      if (u.name !== 'Chosen') return false;
      return {
        dists: [4.5, 5.5, 3.5],
        note: u.label + ' executes Chosen Marauders Fall Back (eligible to Shoot AND Charge!).'
      };
    },

    onEndOfMovement: function (cur, C, A, info) {
      var R = rules();
      var curCtx = Object.assign({}, C, { all: cur });
      var isCsmVeh = function (t) { return /Vehicle/i.test(t.kw || '') && t.p === C.p; };

      // Warpsmith: Master of Mechanisms (heal D3 W & +1 to Hit)
      (C.units || [])
        .filter(function (x) { return x.p === C.p && x.status === 'placed' && AI.hasU(x, 'Warpsmith') && x.wsUsedTurn !== C.tNo; })
        .forEach(function (ws) {
          var bestV = AI.nearOf(ws, isCsmVeh, curCtx, cur).sort(function (a, b) {
            return (AI.dmgOf(b) * 35 + b.cost) - (AI.dmgOf(a) * 35 + a.cost);
          })[0];
          if (bestV && A.patchU) {
            var h = R.rx ? R.rx('D3').t : 2;
            A.patchU(ws.id, function (q) { return Object.assign({}, q, { wsUsedTurn: C.tNo }); });
            A.patchU(bestV.id, function (q) {
              var ms = (q.models || []).map(function (m, idx) {
                if (idx > 0) return m;
                var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(q, 0) : 12);
                var w = m.w != null ? m.w : mx;
                return Object.assign({}, m, { w: Math.min(mx, w + h) });
              });
              return Object.assign({}, q, { warpsmithBuff: C.tNo, models: ms });
            });
            info.lines.push('Master of Mechanisms (' + ws.label + ') on ' + bestV.label + ': repairs up to ' + h + ' W and grants +1 to Hit!');
          }
        });
    },

    beforeShoot: function (C, A) {
      // Sorcerer in Terminator Armour: Death Hex (+1 AP mark within 18")
      var sorc = (C.units || []).find(function (u) {
        return u.p === C.p && u.status === 'placed' && AI.hasU(u, 'Sorcerer in Terminator Armour') && u.deathHexCast !== C.tNo;
      });
      if (sorc && A.patchU) {
        var tgts = AI.visT(sorc, 18, C).sort(function (a, b) { return b.cost - a.cost; });
        if (tgts.length) {
          A.patchU(sorc.id, function (q) { return Object.assign({}, q, { deathHexCast: C.tNo }); });
          A.patchU(tgts[0].id, function (q) { return Object.assign({}, q, { deathHexTurn: C.tNo }); });
          if (A.say) A.say(AI.pl(C.p) + ': Death Hex (' + sorc.label + ') curses ' + tgts[0].label + ' (+1 AP against it this phase)!');
        }
      }
      return false;
    },

    onBeforeUnitShoot: function (u, t, w, C, A) {
      runAiDarkPactTest(u, C, A);
    },

    canCleanse: function (u) {
      return /^(Cultist Mob|Traitor Guardsmen Squad)$/.test(u.name || '');
    },

    scoreShoot: function (c, baseScore, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0;
      var side = (C.arm && C.arm[u.p]) || {};
      var tKw = t.kw || '';
      if (side.focusOfHatredId === t.id) mult *= 1.38;
      if (t.deathHexTurn === C.tNo) mult *= 1.3;
      if (u.name === 'Chaos Predator Destructor' && /Infantry/i.test(tKw)) mult *= 1.35;
      if ((w.S >= 10 || u.name === 'Obliterators') && /Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.45;
      return baseScore * mult;
    },

    chargeLimit: function (u, baseLim, C, profile) {
      if (NON_CHARGER_CSM_RE.test(u.name || '')) return 0;
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : baseLim;
      if (AI.hasU(u, 'Chaos Lord with Jump Pack') || u.ldr === 'Master of Possession') lim = Math.min(11, lim + 1.5);
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return ['Abaddon the Despoiler', 'Possessed', 'Chosen', 'Chaos Terminators', 'Vashtorr the Arkifane', 'Maulerfiend', 'Warp Talons', 'Legionaries'];
    },

    beforeFight: function (C, A) {
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        announce: true,
        unitFilter: function (x) { return CSM_HAMMER_RE.test(x.name || '') || x.cost >= 140; }
      });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if (AI.hasU(u, 'Chaos Lord') && !u.gloryUsed && t && t.cost >= 110 && A.patchU) {
        A.patchU(u.id, function (q) { return Object.assign({}, q, { gloryUsed: true, gloryTurn: C.tNo }); });
        if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' activates Chance for Glory (+1 A, +1 S, +1 AP, +1 D)!');
      }
      if (u.name === 'Possessed' && !u.bloodshedUsed && t && t.cost >= 110 && A.patchU) {
        A.patchU(u.id, function (q) { return Object.assign({}, q, { bloodshedUsed: true, bloodshedTurn: C.tNo }); });
        if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' unleashes Unholy Bloodshed ([Devastating Wounds] this phase)!');
      }
      if (AI.hasU(u, 'Dark Commune') && !u.darkRitualUsed && A.patchU) {
        A.patchU(u.id, function (q) { return Object.assign({}, q, { darkRitualUsed: true, darkRitualTurn: C.tNo }); });
        if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' invokes Dark Ritual (+1 Hit & +1 Wound in melee)!');
      }
      runAiDarkPactTest(u, C, A);
      AI.tryEpicChallenge(u, t, best, C, A, { minCp: 2 });
    },

    afterFight: function (C, A) {
      var R = rules();
      if (C.bt.round >= 4 || !A.patchU) return false;
      var wt = (C.units || []).find(function (u) {
        return u.p === C.p && u.status === 'placed' && u.name === 'Warp Talons' &&
          u.fought && !(R.eng && R.eng(u, C)) && !AI.mustHoldObj(u, C);
      });
      if (wt) {
        A.patchU(wt.id, function (q) {
          return Object.assign({}, q, {
            status: 'reserves',
            repositioned: true,
            fought: false,
            models: (q.models || []).map(function (m) { return Object.assign({}, m, { placed: false }); })
          });
        });
        var msg = wt.label + ' triggers Warp Strike after slaying its prey and vanishes into Strategic Reserves!';
        if (A.say) A.say(AI.pl(C.p) + ': ' + msg);
        return A.aiR ? A.aiR('Warp Strike: ' + wt.label, msg) : true;
      }
      return false;
    }
  };

  WH.registerFactionAI('chaosspacemarines', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
