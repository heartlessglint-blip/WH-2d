// js/ai/necrons.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  var D = (WH.data = WH.data || {});
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }
  function necApi() { return WH.necrons || {}; }

  /* ============================================================================
   * 1. NECRONS COMPETITIVE UNIT BUCKETS
   * Role tables are registered centrally by js/factions/necrons.js.
   * ============================================================================ */

  var MELEE_HAMMER_RE = /^(C'tan Shard of the Nightbringer|C'tan Shard of the Void Dragon|Skorpekh Destroyers|Skorpekh Lord|Nekrosor Ammentar|Lychguard|Canoptek Wraiths|Ophydian Destroyers)$/;
  var ANVIL_BRICK_RE = /^(Necron Warriors|Lychguard|Canoptek Wraiths|Immortals)$/;
  var HEAVY_GUN_RE = /^(Doomsday Ark|Canoptek Doomstalker|Lokhust Heavy Destroyers|Monolith)$/;

  /* ============================================================================
   * 2. TOURNAMENT-LEVEL AI PROFILES (ALL 10 DETACHMENTS COVERED)
   * ============================================================================ */

  var undyingPhalanxProfile = {
    label: 'Undying Phalanx (Awakened Dynasty / Silver Tide & Reanimator)',
    preferredDetachments: ['Awakened Dynasty', 'Hand of the Dynasty', 'Obeisance Phalanx'],
    roleWeights: { hybrid: 1.48, melee: 1.38, gunline: 1.32, artillery: 1.25, transport: 1.25, screen: 1.15, aircraft: 0.9 },
    advanceBias: 1.05,
    stageInCover: 1.25,
    objectiveBias: 1.48,
    deploy: {
      forwardUnits: [
        'Lychguard', 'Necron Warriors', 'Canoptek Wraiths', 'Ghost Ark',
        'Canoptek Reanimator', 'Overlord', 'Imotekh the Stormlord', 'Technomancer',
        'Royal Warden', 'Skorpekh Destroyers', 'Skorpekh Lord', "C'tan Shard of the Nightbringer"
      ],
      backlineUnits: ['Doomsday Ark', 'Canoptek Doomstalker', 'Lokhust Heavy Destroyers', 'Immortals'],
      screenUnits: ['Canoptek Scarab Swarms', 'Flayed Ones'],
      reservesUnits: ['Hexmark Destroyer', 'Ophydian Destroyers', 'Deathmarks', 'Monolith'],
      preferRuinsFor: ['Immortals', 'Lychguard', 'Skorpekh Destroyers', 'Deathmarks'],
      transportPairs: {
        'Ghost Ark': ['Necron Warriors', 'Overlord', 'Royal Warden', 'Technomancer', 'Chronomancer', 'Plasmancer']
      }
    },
    movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, kiteArtilleryBelowDist: 11, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.35, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        "C'tan Shard of the Nightbringer", "C'tan Shard of the Void Dragon",
        'Skorpekh Lord', 'Nekrosor Ammentar', 'Skorpekh Destroyers',
        'Canoptek Wraiths', 'Lychguard', 'Ophydian Destroyers', 'Overlord'
      ]
    }
  };

  var canoptekMatrixProfile = {
    label: 'Canoptek Power Matrix (Wraiths, Doomstalkers & Cryptek Conclave)',
    preferredDetachments: ['Canoptek Court', 'Cryptek Conclave'],
    roleWeights: { artillery: 1.5, gunline: 1.42, melee: 1.38, hybrid: 1.32, screen: 1.22, transport: 1.0, aircraft: 0.9 },
    advanceBias: 1.0,
    stageInCover: 1.32,
    objectiveBias: 1.55,
    deploy: {
      forwardUnits: ['Canoptek Wraiths', 'Technomancer', 'Canoptek Reanimator', 'Necron Warriors', 'Immortals', 'Plasmancer', 'Chronomancer', 'Lychguard'],
      backlineUnits: ['Canoptek Doomstalker', 'Doomsday Ark', 'Lokhust Heavy Destroyers'],
      screenUnits: ['Canoptek Scarab Swarms', 'Flayed Ones'],
      reservesUnits: ['Hexmark Destroyer', 'Deathmarks', 'Ophydian Destroyers'],
      preferRuinsFor: ['Immortals', 'Deathmarks', 'Necron Warriors'],
      transportPairs: {
        'Ghost Ark': ['Necron Warriors', 'Technomancer', 'Chronomancer', 'Plasmancer']
      }
    },
    movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 10, kiteArtilleryBelowDist: 12, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.45, targetPriority: ['Vehicle', 'Monster', 'Infantry', 'Elite', 'Character'] },
    charge: {
      maxChargeDist: 8.5,
      priorityOrder: ['Canoptek Wraiths', "C'tan Shard of the Nightbringer", "C'tan Shard of the Void Dragon", 'Lychguard', 'Skorpekh Destroyers']
    }
  };

  var destroyerAnnihilationProfile = {
    label: 'Destroyer Cult Onslaught (Annihilation & Cursed Legion)',
    preferredDetachments: ['Annihilation Legion', 'Cursed Legion', 'Skyshroud Spearhead'],
    roleWeights: { melee: 1.58, gunline: 1.38, hybrid: 1.25, artillery: 1.2, screen: 1.15, transport: 0.95, aircraft: 0.9 },
    advanceBias: 1.34,
    stageInCover: 1.18,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: ['Skorpekh Destroyers', 'Skorpekh Lord', 'Nekrosor Ammentar', 'Canoptek Wraiths', 'Lychguard', 'Lokhust Destroyers', 'Lokhust Lord'],
      backlineUnits: ['Lokhust Heavy Destroyers', 'Doomsday Ark', 'Immortals', 'Imotekh the Stormlord'],
      screenUnits: ['Flayed Ones', 'Canoptek Scarab Swarms'],
      reservesUnits: ['Ophydian Destroyers', 'Hexmark Destroyer', 'Tomb Blades', 'Deathmarks'],
      preferRuinsFor: ['Skorpekh Destroyers', 'Flayed Ones', 'Immortals']
    },
    movement: { advanceCavalryAndVehicles: false, disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: [
        'Nekrosor Ammentar', 'Skorpekh Lord', 'Skorpekh Destroyers',
        "C'tan Shard of the Nightbringer", "C'tan Shard of the Void Dragon",
        'Ophydian Destroyers', 'Flayed Ones', 'Canoptek Wraiths', 'Lychguard'
      ]
    }
  };

  var hypercryptArsenalProfile = {
    label: 'Hypercrypt & Starshatter Arsenal (Monolith, Arks & Teleport Phasing)',
    preferredDetachments: ['Hypercrypt Legion', 'Starshatter Arsenal'],
    roleWeights: { artillery: 1.48, hybrid: 1.45, gunline: 1.38, melee: 1.3, transport: 1.2, screen: 1.1, aircraft: 0.9 },
    advanceBias: 1.22,
    stageInCover: 1.2,
    objectiveBias: 1.42,
    deploy: {
      forwardUnits: ['Tomb Blades', 'Lokhust Destroyers', 'Canoptek Wraiths', 'Lychguard', 'Necron Warriors', 'Ghost Ark', "C'tan Shard of the Void Dragon"],
      backlineUnits: ['Doomsday Ark', 'Lokhust Heavy Destroyers', 'Canoptek Doomstalker', 'Imotekh the Stormlord'],
      screenUnits: ['Canoptek Scarab Swarms', 'Flayed Ones'],
      reservesUnits: ['Monolith', 'Hexmark Destroyer', 'Ophydian Destroyers', 'Deathmarks', 'Immortals'],
      preferRuinsFor: ['Immortals', 'Lychguard', 'Deathmarks']
    },
    movement: { advanceVehiclesToMidboard: false, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ["C'tan Shard of the Void Dragon", "C'tan Shard of the Nightbringer", 'Canoptek Wraiths', 'Skorpekh Destroyers', 'Lychguard', 'Monolith']
    }
  };

  var PROFILES = {
    'default': undyingPhalanxProfile,
    'undying-phalanx': undyingPhalanxProfile,
    'canoptek-matrix': canoptekMatrixProfile,
    'destroyer-annihilation': destroyerAnnihilationProfile,
    'hypercrypt-arsenal': hypercryptArsenalProfile
  };

  /* ============================================================================
   * 3. NECRON TACTICAL & REANIMATION HELPERS
   * ============================================================================ */

  function isLed(u) {
    return !!(u && u.ldr && (u.models || []).some(function (m) { return m.ld && m.placed !== false; }));
  }

  function modelMaxW(u, m) {
    var N = necApi(), R = rules();
    if (N.modelMaxW) return N.modelMaxW(u, m);
    if (m && m.mx != null) return m.mx;
    return R.Wof ? R.Wof(u, m ? m.j : 0) : 1;
  }

  function applyDirectMortals(target, mwCount, C, A) {
    var R = rules();
    if (!target || !(mwCount > 0) || !A.patchU) return 0;
    if (typeof R.applyDamagePackets11e === 'function') {
      var pkts = Array(mwCount).fill({ dmg: 1, isMW: true, cap1: false });
      var res = R.applyDamagePackets11e(target.models, pkts, function (tm) {
        return R.fnpOf ? R.fnpOf(target, true, C, { model: tm }) : null;
      });
      A.patchU(target.id, function (x) {
        var upd = R.rv ? R.rv(x, res.models) : Object.assign({}, x, { models: res.models });
        return Object.assign({}, upd, { status: res.models.length ? x.status : 'destroyed' });
      });
      return res.lostWounds;
    }
    return 0;
  }

  function runPostShootFade(u, maxDist, towardObj, C, A) {
    var G = geo(), R = rules();
    if (!u || !A.patchU || (R.eng && R.eng(u, C))) return null;
    var enemies = (C.units || []).filter(function (e) {
      return e.p !== u.p && e.status === 'placed' && (e.models || []).length;
    });
    if (!enemies.length) return null;

    var c0 = G.cen(u);
    var cc0 = AI.ctrlOf(C);
    var objs = (C.terrain && C.terrain.obj) || [];
    var openO = towardObj ? objs.find(function (ob, idx) { return (!cc0[idx] || cc0[idx].h !== u.p) && G.dist(c0, ob) <= maxDist + 3.5; }) : null;
    var nearE = enemies.reduce(function (b, t) { return !b || G.dist(c0, G.cen(t)) < G.dist(c0, G.cen(b)) ? t : b; }, null);
    var bx = openO
      ? Math.atan2(openO.y - c0.y, openO.x - c0.x)
      : Math.atan2(c0.y - G.cen(nearE).y, c0.x - G.cen(nearE).x);

    var ownIds = new Set(u.models.map(function (m) { return m.id; }));
    var deltas = [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6];
    var picked = null;

    for (var di = 0; di < deltas.length && !picked; di++) {
      for (var L = maxDist; L >= 1.5; L -= 1) {
        var ms2 = u.models.map(function (m) {
          return Object.assign({}, m, { x: m.x + Math.cos(bx + deltas[di]) * L, y: m.y + Math.sin(bx + deltas[di]) * L });
        });
        var illegal = ms2.some(function (m) {
          var r = (G.rOf ? G.rOf(m) : m.r) || 0.63;
          if (m.x < r || m.x > C.board.W - r || m.y < r || m.y > C.board.H - r) return true;
          if (G.hitW && G.hitW(m, m, r, C.terrain)) return true;
          return (C.all || []).some(function (o) {
            return o.placed !== false && !ownIds.has(o.id) && ((G.ovl && G.ovl(o, m)) || (o.p !== u.p && G.inER && G.inER(o, m)));
          });
        });
        if (illegal || (G.coh && !G.coh(ms2).ok)) continue;
        var hidden = !openO && enemies.every(function (t) { return !G.los(Object.assign({}, u, { models: ms2 }), t, C.tNo, C.terrain); });
        if (!picked || hidden) picked = { ms: ms2, L: L };
        if (hidden || openO) break;
      }
    }
    return picked;
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS DIRECTLY INTO js/ai/general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Scarabs / Doomstalker / Lokhust Heavy) ---- */
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        'Canoptek Scarab Swarms',
        'Canoptek Doomstalker',
        'Lokhust Heavy Destroyers',
        'Flayed Ones',
        'Doomsday Ark'
      ]);
    },

    /* ---- Deployment: Ghost Ark Loading ---- */
    canEmbark: function (u, t) {
      if (!u || !t || t.name !== 'Ghost Ark') return false;
      var cnt = (u.models || []).length || u.n || 0;
      if (u.name === 'Necron Warriors' && cnt <= 11) return true;
      return cnt === 1 && /Infantry/i.test(u.kw || '') && /Character/i.test(u.kw || '') && !/Destroyer Cult/i.test(u.kw || '');
    },

    /* ---- Deployment: Stationary Artillery Lanes & Midboard Anvil Staging ---- */
    deployAnchor: function (u, rect, C) {
      if (/^(Doomsday Ark|Canoptek Doomstalker|Lokhust Heavy Destroyers)$/.test(u.name || '')) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Doomsday Ark|Canoptek Doomstalker|Lokhust Heavy Destroyers)$/, {
          baseSpread: 7, stepSpread: 4.5, inset: 3.2
        });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.2 });
    },

    /* ---- Command Phase: Reanimation Protocols, Worthy Foes, Warden & Imotekh ---- */
    onCommand: function (C, A, info) {
      var R = rules(), N = necApi();
      var side = (C.arm && C.arm[C.p]) || {};
      var curT = C.tNo;

      // 1. Obeisance Phalanx: Worthy Foes (+1 to Wound mark on highest-value enemy)
      if (AI.hasDet(side, 'Obeisance Phalanx')) {
        var liveEnemies = (C.units || []).filter(function (e) {
          return e.p !== C.p && e.status === 'placed' && (e.models || []).length;
        });
        var topFoe = liveEnemies.sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0];
        if (topFoe) {
          side.worthyFoeId = topFoe.id;
          if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { worthyFoeId: topFoe.id }); });
          if (A.patchU) A.patchU(topFoe.id, function (x) { return Object.assign({}, x, { worthyFoeBy: { p: C.p, n: curT } }); });
          info.lines.push('Worthy Foes (Obeisance Phalanx): marks ' + topFoe.label + ' (+1 to Wound for Overlord & Lychguard units).');
        }
      }

      // 2. Royal Warden: Engrammatic Logic (once/battle clear Battle-shock)
      info.mine.forEach(function (u) {
        if (u.bs && !u.wardenLogicUsed && AI.hasU(u, 'Royal Warden') && A.patchU) {
          A.patchU(u.id, function (x) { return Object.assign({}, x, { bs: false, wardenLogicUsed: true }); });
          info.lines.push('Engrammatic Logic (' + u.label + '): Royal Warden clears Battle-shock!');
        }
      });

      // 3. Imotekh the Stormlord: Grand Strategist (+1 CP) & Lord of the Storm (12" MW burst)
      var imo = info.mine.find(function (u) { return AI.hasU(u, 'Imotekh the Stormlord'); });
      if (imo) {
        if (imo.imotekhCpTurn !== curT) {
          if (A.patchU) A.patchU(imo.id, function (x) { return Object.assign({}, x, { imotekhCpTurn: curT }); });
          if (A.spendCp) A.spendCp(C.p, -1);
          info.lines.push('Grand Strategist (' + imo.label + '): generates +1 CP.');
        }
        if (!imo.stormUsed) {
          var nearEnemies12 = (C.units || []).filter(function (e) {
            return e.p !== C.p && e.status === 'placed' && (e.models || []).length && AI.unitDist(imo, e) <= 12 + 1e-9;
          });
          if (nearEnemies12.length >= 2 || nearEnemies12.some(function (e) { return (e.cost || 0) >= 150; })) {
            if (A.patchU) A.patchU(imo.id, function (x) { return Object.assign({}, x, { stormUsed: true }); });
            var stormRolls = [];
            nearEnemies12.forEach(function (eu) {
              var v = R.r6 ? R.r6() : 4;
              stormRolls.push(v);
              var mw = v === 6 ? ((R.rx ? R.rx('D3').t : 2) + 3) : (v >= 2 ? (R.rx ? R.rx('D3').t : 2) : 0);
              var dealt = mw > 0 ? applyDirectMortals(eu, mw, C, A) : 0;
              info.lines.push('Lord of the Storm \u2192 ' + eu.label + ': rolled ' + v + (dealt ? (' (' + dealt + ' MW!)') : ' (safe).'));
            });
            if (stormRolls.length) info.dice.push({ l: 'Lord of the Storm (1D6)', v: stormRolls });
          }
        }
      }

      // 4. Reanimation Protocols (11e Army Rule — heals & revives models across all damaged Necron units)
      if (typeof N.reanimateUnit11e === 'function' && typeof N.getReanimInfo === 'function') {
        var reanimCount = 0;
        info.mine.forEach(function (u) {
          var rInf = N.getReanimInfo(u, C, C);
          if (!rInf.needsReanim || rInf.doneThisTurn) return;
          var wantOrb = rInf.orbReady && (rInf.missingModels + rInf.woundsLost >= 3);
          var rep = N.reanimateUnit11e(u, C, C, A, { useResOrb: wantOrb, silentMsg: true });
          if (rep) {
            reanimCount++;
            info.dice.push({ l: rep.source + ': ' + u.label, v: [rep.pool], ok: true });
            info.lines.push(
              rep.source + ' (' + u.label + '): [' + rep.diceText + ' = ' + rep.pool + ' W] \u2192 ' +
              rep.revivedCount + ' model(s) risen, ' + rep.healedW + ' W healed.'
            );
          }
        });
        if (!reanimCount) {
          info.lines.push('Reanimation Protocols: all active Necron units on the battlefield are at full strength.');
        }
      }
    },

    /* ---- Opponent's Command Phase: Reactive Resurrection Orb & Hyperphasing ---- */
    onOpponentCommand: function (C, A) {
      var N = necApi(), R = rules();
      var pAi = 1;
      var side = (C.arm && C.arm[pAi]) || {};
      if (side.f !== 'necrons') return;
      var myUnits = (C.units || []).filter(function (u) {
        return u.p === pAi && u.status === 'placed' && (u.models || []).length;
      });

      // 1. Resurrection Orb on heavily depleted Overlord / Lokhust Lord unit before Player A's turn
      if (N.getReanimInfo && N.reanimateUnit11e && side.resOrbUsedTurn !== C.tNo) {
        var orbCand = myUnits.find(function (u) {
          var inf = N.getReanimInfo(u, C, C);
          return inf.orbReady && (inf.missingModels + inf.woundsLost >= 4);
        });
        if (orbCand) {
          N.reanimateUnit11e(orbCand, C, C, A, { useResOrb: true, keepCmdAvail: true, silentMsg: true, sourceLabel: 'Resurrection Orb (Opponent Command)' });
        }
      }

      // 2. Ophydian Destroyers (Tunnelling Horrors) & Hypercrypt Legion (Hyperphasing) reposition
      if ((C.bt && C.bt.round >= 2) && (C.bt.round <= 4) && A.patchU) {
        var isHyper = AI.hasDet(side, 'Hypercrypt Legion');
        var pickedUp = 0;
        myUnits.forEach(function (u) {
          if (pickedUp >= 1) return;
          if (R.eng && R.eng(u, C)) return;
          if (AI.mustHoldObj(u, C)) return;
          var farOutOfPos = AI.minEnemyDist(u, C) > 22;
          if ((u.name === 'Ophydian Destroyers' && farOutOfPos) || (isHyper && farOutOfPos && /Infantry/i.test(u.kw || '') && u.cost >= 70)) {
            pickedUp++;
            A.patchU(u.id, function (x) {
              return Object.assign({}, x, {
                status: 'reserves', repositioned: true, mv: null,
                models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
              });
            });
            if (A.say) A.say('Player B (AI): ' + (u.name === 'Ophydian Destroyers' ? 'Tunnelling Horrors' : 'Hyperphasing') + ' \u2014 ' + u.label + ' phases into Strategic Reserves!');
          }
        });
      }
    },

    /* ---- Movement Ordering: Frontline Anvils -> Hammers -> Screens -> Reanimator/Technomancer -> Artillery ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        var nm = u.name || '';
        if (nm === 'Ghost Ark' || ANVIL_BRICK_RE.test(nm)) return 1;
        if (MELEE_HAMMER_RE.test(nm)) return 2;
        if (/^(Canoptek Scarab Swarms|Flayed Ones|Tomb Blades)$/.test(nm)) return 3;
        if (nm === 'Canoptek Reanimator' || nm === 'Technomancer') return 4;
        if (HEAVY_GUN_RE.test(nm)) return 6;
        return 5;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Ghost Ark Warrior Delivery ---- */
    shouldDisembark: function (c, tr, state) {
      if (tr.name !== 'Ghost Ark') return false;
      if (state.objWithin(3.2)) return true;
      if (AI.dmgOf(tr) >= 7) return true;
      return state.enemyDist <= 13;
    },

    /* ---- Movement: Stationary Doomsday Ark, 3" Reanimator Beam Shadowing & Midboard March ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (AI.visT(u, 0, curCtx).length > 0);
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 5) : 5;
      var uName = u.name || '';
      var objs = (C.terrain && C.terrain.obj) || [];

      // 1. Doomsday Ark & Canoptek Doomstalker: Remain Stationary for [HEAVY] + Overwhelming Obliteration [DEVASTATING WOUNDS]!
      if ((uName === 'Doomsday Ark' || uName === 'Canoptek Doomstalker') && state.ne0 > 12 && canSeeEnemy) {
        var hasHeavyTarget = (R.WPof ? R.WPof(u, curCtx) : []).some(function (w) {
          return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length > 0;
        });
        if (hasHeavyTarget) return { stay: true };
      }

      // 2. Canoptek Reanimator: shadow within 2.5" of frontline/damaged brick so 3" Nanoscarab Beam (+D3) stays active!
      if (!state.isAnchor && uName === 'Canoptek Reanimator') {
        var bricks = (C.units || []).filter(function (z) {
          return z.p === u.p && z.id !== u.id && z.status === 'placed' && (z.models || []).length &&
            (ANVIL_BRICK_RE.test(z.name || '') || MELEE_HAMMER_RE.test(z.name || ''));
        }).sort(function (a, b) {
          var aLost = ((a.n || 1) - (a.models || []).length) * 30 + AI.dmgOf(a) * 20;
          var bLost = ((b.n || 1) - (b.models || []).length) * 30 + AI.dmgOf(b) * 20;
          return (bLost + (b.cost || 0)) - (aLost + (a.cost || 0));
        });
        if (bricks.length) {
          var bCen = G.cen({ models: AI.liveModelsOf(bricks[0], liveCur) });
          var dBrick = AI.unitDist(u, bricks[0], liveCur);
          if (dBrick <= 2.7) return { stay: true };
          return {
            target: bCen, toObj: false, adv: dBrick > Mv + 2.5, stopDist: 2.2,
            skipStage: true, noEngagement: true,
            label: bricks[0].label + ' (3" Nanoscarab Beam aura)'
          };
        }
      }

      // 3. Empty Ghost Ark: shadow Necron Warriors within 2.8" for Repair Barge!
      if (uName === 'Ghost Ark' && !state.hasCargo && !state.hold) {
        var warUnit = (C.units || []).find(function (z) {
          return z.p === u.p && z.status === 'placed' && z.name === 'Necron Warriors' && (z.models || []).length;
        });
        if (warUnit) {
          var dWar = AI.unitDist(u, warUnit, liveCur);
          if (dWar <= 2.8 && canSeeEnemy) return { stay: true };
          return {
            target: G.cen({ models: AI.liveModelsOf(warUnit, liveCur) }),
            toObj: false, adv: false, stopDist: 2.3, skipStage: true, noEngagement: true,
            label: warUnit.label + ' (3" Repair Barge support)'
          };
        }
      }

      // 4. Melee Hammers & Frontline Phalanx Pushers
      var uRole = state.role || AI.unitRole11e(u, curCtx);
      if (!state.isAnchor && !state.hold && (uRole === 'melee' || uRole === 'hybrid')) {
        var wantsVehicles = uName === "C'tan Shard of the Void Dragon";
        var prey = AI.pickWeightedPrey(u, curCtx, state.c0, liveCur, function (t, onObj) {
          var mult = onObj ? 0.82 : 1.0;
          if (wantsVehicles && /Vehicle/i.test(t.kw || '')) mult *= 0.65;
          if (R.half && R.half(t) && (/Destroyer Cult/i.test(u.kw || '') || uName === 'Flayed Ones')) mult *= 0.78;
          return mult;
        });
        var openObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dE = prey ? prey.edgeD : Infinity;
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var chLim = HOOKS.chargeLimit(u, 9, curCtx, profile);
        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var inChargeWindow = uRole === 'melee' && chNeed <= (chLim - 0.5);

        var goObj = !!(openObj && (!inChargeWindow || dO <= dE) && dO <= dE * (profile.objectiveBias || 1.3));
        var Q = goObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        var mvMod = R.getMoveMod ? R.getMoveMod(u, curCtx) : {};
        var canAdvShoot = !!(mvMod.canShootAfterAdvance || mvMod.shootAfterAdvance);
        var wantsAdv = !inChargeWindow && (
          (canAdvShoot && goObj && dO > Mv) ||
          (!canSeeEnemy && dE > (Mv + chLim + 1)) ||
          (uRole === 'melee' && dE > (Mv + chLim + 2.5))
        );

        return {
          target: Q, toObj: goObj, adv: wantsAdv,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          label: goObj ? ('Objective ' + (objs.indexOf(openObj) + 1) + ' (Phalanx claim)') : (prey.unit.label + ' (closing)')
        };
      }

      return null;
    },

    filterMoveCandidates: function (u, cand, state, C) {
      if (u.name === 'Canoptek Reanimator') {
        var brickModels = AI.findAuraModels(C, u.p, ANVIL_BRICK_RE, state.cur, u.id);
        if (brickModels.length) return AI.keepWithinAura(u, cand, state, brickModels, 2.95, 2.5);
      }
      return cand;
    },

    /* ---- Movement: Preserve Melee Charges ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;
      if (MELEE_HAMMER_RE.test(u.name || '') &&
          AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= (HOOKS.chargeLimit(u, 9, C, profile) - 0.5)) {
        return { adv: false };
      }
      return null;
    },

    /* ---- Ordered Fall Back: Royal Warden ("Adaptive Strategy" Fall Back + Shoot & Charge!) ---- */
    wantsFallBack: function (u) {
      if (!AI.hasU(u, 'Royal Warden')) return false;
      return {
        dists: [3.5, 4.5, 5.0],
        angles: [0, 0.45, -0.45, 0.9, -0.9],
        note: u.label + ' executes Ordered Fall Back (Adaptive Strategy: still eligible to Shoot & Charge!).'
      };
    },

    /* ---- Reinforcements: Monolith, Hexmark, Deathmarks, Ophydians & Tomb Blades ---- */
    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      var G = geo();
      var objs = (arrCtx.terrain && arrCtx.terrain.obj) || [];
      var cc0 = AI.ctrlOf(arrCtx);
      var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== arrCtx.p; });

      if (/^(Hexmark Destroyer|Deathmarks|Tomb Blades)$/.test(u.name || '') && openObjs.length) {
        return openObjs[0];
      }
      if (u.name === 'Monolith') {
        var armor = (arrCtx.units || [])
          .filter(function (t) { return t.p !== arrCtx.p && t.status === 'placed' && /Vehicle|Monster|Titanic/i.test(t.kw || ''); })
          .sort(function (a, b) { return b.cost - a.cost; })[0];
        if (armor) {
          var tc = G.cen({ models: AI.liveModelsOf(armor, curList) });
          return {
            x: Math.max(6, Math.min(arrCtx.board.W - 6, tc.x)),
            y: Math.max(6, Math.min(arrCtx.board.H - 6, (tc.y + arrCtx.board.H / 2) / 2))
          };
        }
      }
      return openObjs[0] || defaultAnchor;
    },

    /* ---- End of Movement: Technomancer D3 Repair, Ghost Ark Repair Barge & Monolith Eternity Gate ---- */
    onEndOfMovement: function (cur, C, A) {
      var G = geo(), R = rules(), N = necApi();
      var outLines = [], outDice = [];
      var curCtx = Object.assign({}, C, { all: cur });
      var myPlaced = (C.units || []).filter(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length;
      });

      // 1. Technomancer: Repair D3 lost wounds on a damaged friendly Necrons model within 6"
      myPlaced
        .filter(function (u) { return AI.hasU(u, 'Technomancer') && u.techRepTurn !== C.tNo; })
        .forEach(function (tc) {
          var hurt = myPlaced
            .filter(function (t) { return AI.unitDist(tc, t, cur) <= 6 + 1e-9 && AI.dmgOf(t) > 0; })
            .sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0];
          if (!hurt || !A.patchU) return;
          var roll = Math.ceil((R.r6 ? R.r6() : 4) / 2);
          var healed = 0;
          A.patchU(tc.id, function (x) { return Object.assign({}, x, { techRepTurn: C.tNo }); });
          A.patchU(hurt.id, function (x) {
            return Object.assign({}, x, {
              models: x.models.map(function (m) {
                var mx = modelMaxW(x, m), cw = m.w != null ? m.w : mx;
                if (!healed && cw < mx) {
                  var nw = Math.min(mx, cw + roll);
                  healed = nw - cw;
                  return Object.assign({}, m, { w: nw });
                }
                return m;
              })
            });
          });
          outDice.push({ l: 'Technomancer Repair (D3): ' + hurt.label, v: [roll], ok: true });
          outLines.push('Technomancer (' + tc.label + ') repairs ' + healed + ' wound(s) on ' + hurt.label + '.');
        });

      // 2. Ghost Ark: Repair Barge (once per turn Reanimation on Necron Warriors within 3")
      if (N.reanimateUnit11e && N.getReanimInfo) {
        myPlaced
          .filter(function (u) { return u.name === 'Ghost Ark' && u.repairBargeTurn !== C.tNo; })
          .forEach(function (ark) {
            var war = myPlaced.find(function (w) {
              return w.name === 'Necron Warriors' && AI.unitDist(ark, w, cur) <= 3 + 1e-9 &&
                N.getReanimInfo(w, curCtx, curCtx).needsReanim;
            });
            if (!war) return;
            if (A.patchU) A.patchU(ark.id, function (x) { return Object.assign({}, x, { repairBargeTurn: C.tNo }); });
            var rep = N.reanimateUnit11e(war, curCtx, curCtx, A, {
              keepCmdAvail: true, silentMsg: true, sourceLabel: 'Repair Barge (' + ark.label + ')'
            });
            if (rep) {
              outDice.push({ l: 'Repair Barge: ' + war.label, v: [rep.pool], ok: true });
              outLines.push('Repair Barge (' + ark.label + ' \u2192 ' + war.label + '): ' + rep.revivedCount + ' risen, ' + rep.healedW + ' W healed.');
            }
          });
      }

      // 3. Monolith: Eternity Gate (teleport 1 Reserves or stranded Infantry unit within 6" of Monolith & >8" from enemies)
      myPlaced
        .filter(function (u) { return u.name === 'Monolith' && u.eternityTurn !== C.tNo; })
        .forEach(function (mo) {
          var candInf = (C.units || []).find(function (u) {
            if (u.p !== C.p || u.id === mo.id || !/Infantry/i.test(u.kw || '')) return false;
            if (u.status === 'reserves') return true;
            return u.status === 'placed' && !(R.eng && R.eng(u, curCtx)) && !AI.mustHoldObj(u, curCtx, cur) && AI.unitDist(u, mo, cur) > 16;
          });
          if (!candInf || !A.patchU || !G.autoLayout) return;
          var mm = AI.liveModelsOf(mo, cur)[0] || mo.models[0];
          var layout = G.autoLayout(
            null, C.p, candInf.models.length, cur,
            {
              rect: [Math.max(1, mm.x - 8), Math.max(1, mm.y - 8), Math.min(C.board.W - 1, mm.x + 8), Math.min(C.board.H - 1, mm.y + 8)],
              pm: function (q) {
                return G.ed(mm, { x: q.x, y: q.y, r: candInf.models[0].r }) <= 6 + 1e-9 &&
                  !R.resOk(q.x, q.y, Object.assign({}, candInf, { js: true }), curCtx);
              }
            },
            candInf.models[0].r, candInf.kw, mm, candInf.models[0], C.board, C.terrain
          );
          if (!layout) return;
          var placedMs = candInf.models.map(function (m, i) {
            return Object.assign({}, m, { placed: true, x: layout[i].x, y: layout[i].y, distMoved: 99 });
          });
          A.patchU(mo.id, function (x) { return Object.assign({}, x, { eternityTurn: C.tNo }); });
          A.patchU(candInf.id, function (x) {
            return Object.assign({}, x, {
              status: 'placed', cd: true, models: placedMs,
              mv: { type: 'Eternity Gate', adv: 0, start: {}, locked: true, moved: true }
            });
          });
          placedMs.forEach(function (pm) {
            var q = cur.find(function (z) { return z.id === pm.id; });
            if (q) { q.x = pm.x; q.y = pm.y; q.placed = true; }
            else cur.push(Object.assign({}, pm, { p: candInf.p }));
          });
          outLines.push('Eternity Gate (' + mo.label + '): teleports ' + candInf.label + ' wholly within 6" (>8" from enemies)!');
        });

      return outLines.length ? { lines: outLines, dice: outDice } : null;
    },

    /* ---- Secondary Actions: Cleanse ('d') ---- */
    canCleanse: function (u, C) {
      if (/^(Flayed Ones|Deathmarks|Tomb Blades|Canoptek Scarab Swarms)$/.test(u.name || '')) return true;
      var side = C.arm && C.arm[u.p];
      if (AI.hasDet(side, 'Hand of the Dynasty') && /^(Necron Warriors|Immortals)$/.test(u.name || '')) return true;
      return u.cost <= 85 && !MELEE_HAMMER_RE.test(u.name || '');
    },

    /* ---- Shooting Phase: Pre-Shoot Living Lightning & Void Dragon Matter Absorption ---- */
    beforeShoot: function (C, A) {
      var R = rules();
      var side = (C.arm && C.arm[C.p]) || {};
      var myPlaced = (C.units || []).filter(function (u) {
        return u.p === C.p && u.status === 'placed' && (u.models || []).length;
      });
      var enemies = (C.units || []).filter(function (e) {
        return e.p !== C.p && e.status === 'placed' && (e.models || []).length;
      });
      if (!enemies.length) return false;

      // Cryptek Conclave: auto-pick optimal Technosorcerous Augmentation
      if (AI.hasDet(side, 'Cryptek Conclave')) {
        var infHeavy = enemies.filter(function (e) { return /Infantry/i.test(e.kw || ''); }).length >= Math.ceil(enemies.length * 0.6);
        side.cryptekAug = infHeavy ? 'anti_inf' : 'ignores_cover';
      }

      // 1. Plasmancer: Living Lightning (4D6, 4+ = 1 MW within 18")
      var plas = myPlaced.find(function (u) { return AI.hasU(u, 'Plasmancer') && u.plasBoltTurn !== C.tNo; });
      if (plas && A.patchU) {
        var tgt18 = enemies
          .filter(function (e) { return AI.unitDist(plas, e) <= 18 + 1e-9 && AI.visT(plas, 18, C).some(function (v) { return v.id === e.id; }); })
          .sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0];
        if (tgt18) {
          A.patchU(plas.id, function (x) { return Object.assign({}, x, { plasBoltTurn: C.tNo }); });
          var dice = [1, 2, 3, 4].map(function () { return R.r6 ? R.r6() : 4; });
          var mw = dice.filter(function (v) { return v >= 4; }).length;
          var dealt = mw > 0 ? applyDirectMortals(tgt18, mw, C, A) : 0;
          var msg = 'Living Lightning (' + plas.label + ' \u2192 ' + tgt18.label + '): [' + dice.join(', ') + '] \u2192 ' + dealt + ' Mortal Wound(s)!';
          if (A.say) A.say(AI.pl(C.p) + ': ' + msg);
          return A.aiR ? A.aiR('Living Lightning: ' + plas.label, msg, [{ l: 'Living Lightning (4D6, 4+)', v: dice }]) : true;
        }
      }

      // 2. C'tan Shard of the Void Dragon: Matter Absorption (12" enemy Vehicle -> 2+ = D3 MW & heal Void Dragon)
      var vd = myPlaced.find(function (u) { return u.name === "C'tan Shard of the Void Dragon" && u.matterTurn !== C.tNo; });
      if (vd && A.patchU) {
        var veh12 = enemies
          .filter(function (e) { return /Vehicle/i.test(e.kw || '') && AI.unitDist(vd, e) <= 12 + 1e-9; })
          .sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0];
        if (veh12) {
          var vRoll = R.r6 ? R.r6() : 4;
          var mwDrained = vRoll >= 2 ? Math.ceil((R.r6 ? R.r6() : 4) / 2) : 0;
          var dealtV = mwDrained > 0 ? applyDirectMortals(veh12, mwDrained, C, A) : 0;
          A.patchU(vd.id, function (x) {
            var m0 = x.models[0];
            if (!m0 || !dealtV) return Object.assign({}, x, { matterTurn: C.tNo });
            var mx = modelMaxW(x, m0), cw = m0.w != null ? m0.w : mx;
            return Object.assign({}, x, {
              matterTurn: C.tNo,
              models: [Object.assign({}, m0, { w: Math.min(mx, cw + dealtV) })]
            });
          });
          var vdMsg = 'Matter Absorption (' + vd.label + ' \u2192 ' + veh12.label + '): rolled ' + vRoll +
            (dealtV ? (' \u2192 drained ' + dealtV + ' MW and healed Void Dragon!') : ' \u2192 no effect.');
          if (A.say) A.say(AI.pl(C.p) + ': ' + vdMsg);
          return A.aiR ? A.aiR('Matter Absorption: ' + vd.label, vdMsg, [{ l: 'Matter Absorption (2+)', v: [vRoll], ok: vRoll >= 2 }]) : true;
        }
      }

      return false;
    },

    /* ---- Shooting Phase: Target Priority (Doomsday Anti-Tank, Immortals on Objectives, Closest Destroyer) ---- */
    scoreShoot: function (c, baseScore, C) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0;
      var tKw = t.kw || '';
      var side = C.arm && C.arm[u.p];

      // Anti-tank cannons focus Vehicles & Monsters
      if (/Doomsday|Gauss destructor|Death rays|Spear of the Void Dragon|Tachyon arrow/i.test(w.n || '')) {
        if (/Vehicle|Monster|Titanic/i.test(tKw)) mult *= 1.65;
        else if ((t.models || []).length >= 5 && ((R.Wof && R.Wof(t, 0)) || 1) === 1) mult *= 0.35;
      }

      // Immortals re-roll ALL Wounds against enemies on Objectives
      if (u.name === 'Immortals' && AI.isOnAnyObj(t, C)) mult *= 1.35;

      // Obeisance Phalanx Worthy Foes focus fire
      if (AI.hasDet(side, 'Obeisance Phalanx') && side.worthyFoeId === t.id &&
          /Overlord|Noble|Lychguard/i.test((u.name || '') + ' ' + (u.ldr || '') + ' ' + (u.kw || ''))) {
        mult *= 1.3;
      }

      // Destroyer Cult closest-target bonus (Annihilation Legion +1 AP & Lokhust Hard-wired)
      if (/Destroyer Cult/i.test(u.kw || '')) {
        var dCur = AI.unitDist(u, t);
        var isClosest = !(C.units || []).some(function (e) {
          return e.p !== u.p && e.id !== t.id && e.status === 'placed' && (e.models || []).length && AI.unitDist(u, e) < dCur - 0.05;
        });
        if (isClosest) mult *= 1.25;
      }

      return baseScore * mult;
    },

    /* ---- Post-Shoot: Chronomancer Chronometron (5") & Tomb Blades Evasion Engrams (6") ---- */
    afterShoot: function (C, A) {
      var mover = (C.units || []).find(function (u) {
        if (u.p !== C.p || u.status !== 'placed' || u.necFadeTurn === C.tNo) return false;
        if (!(u.shot && u.shot.length)) return false;
        return u.name === 'Tomb Blades' || AI.hasU(u, 'Chronomancer');
      });
      if (!mover || !A.patchU) return false;

      var isTomb = mover.name === 'Tomb Blades';
      var maxD = isTomb ? 6 : 5;
      var fade = runPostShootFade(mover, maxD, true, C, A);
      A.patchU(mover.id, function (x) {
        return Object.assign({}, x, {
          necFadeTurn: C.tNo,
          cd: fade ? true : x.cd,
          models: fade ? fade.ms : x.models
        });
      });
      if (!fade) return false;

      var abilName = isTomb ? 'Evasion Engrams' : 'Chronometron';
      var msg = mover.label + ' uses ' + abilName + ' to reposition ' + fade.L + ' Units after shooting!';
      if (A.say) A.say(AI.pl(C.p) + ': ' + msg);
      return A.aiR ? A.aiR(abilName + ': ' + mover.label, msg) : true;
    },

    /* ---- Charge Phase: Annihilation Legion Reach & Hammer Priority ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var lim = ch.maxChargeDist != null ? ch.maxChargeDist : 9;
      var side = C.arm && C.arm[u.p];
      if (AI.hasDet(side, 'Annihilation Legion') && (/Destroyer Cult/i.test(u.kw || '') || u.name === 'Flayed Ones')) {
        lim = Math.min(12, Math.max(lim, 10.5));
      }
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return [
        "C'tan Shard of the Nightbringer", "C'tan Shard of the Void Dragon",
        'Nekrosor Ammentar', 'Skorpekh Lord', 'Skorpekh Destroyers',
        'Canoptek Wraiths', 'Lychguard', 'Ophydian Destroyers', 'Overlord'
      ];
    },

    /* ---- Fight Phase: Counter-Offensive, Nightbringer Drain Life, Plasmacyte & Epic Challenge ---- */
    beforeFight: function (C, A) {
      var R = rules();
      var co = AI.tryCounterOffensive(C, A, {
        announce: true,
        unitFilter: function (x) { return MELEE_HAMMER_RE.test(x.name || '') || (x.cost || 0) >= 120; }
      });
      if (co) return co;

      // C'tan Shard of the Nightbringer: Drain Life (4+ = D3 MW to every enemy within 6")
      var nb = (C.units || []).find(function (u) {
        return u.p === C.p && u.status === 'placed' && u.name === "C'tan Shard of the Nightbringer" && u.drainTurn !== C.tNo;
      });
      if (nb && A.patchU) {
        var near6 = (C.units || []).filter(function (e) {
          return e.p !== C.p && e.status === 'placed' && (e.models || []).length && AI.unitDist(nb, e) <= 6 + 1e-9;
        });
        if (near6.length) {
          A.patchU(nb.id, function (x) { return Object.assign({}, x, { drainTurn: C.tNo }); });
          var rolls = [], notes = [];
          near6.forEach(function (eu) {
            var v = R.r6 ? R.r6() : 4;
            rolls.push(v);
            var mw = v >= 4 ? Math.ceil((R.r6 ? R.r6() : 4) / 2) : 0;
            var dealt = mw > 0 ? applyDirectMortals(eu, mw, C, A) : 0;
            notes.push(eu.label + ': rolled ' + v + (dealt ? (' \u2192 ' + dealt + ' MW!') : ' (resisted)'));
          });
          var dlMsg = 'Drain Life (' + nb.label + '): ' + notes.join('; ') + '.';
          if (A.say) A.say(AI.pl(C.p) + ': ' + dlMsg);
          return A.aiR ? A.aiR('Drain Life: ' + nb.label, dlMsg, [{ l: 'Drain Life (4+ = D3 MW)', v: rolls }]) : true;
        }
      }
      return false;
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      // Skorpekh Destroyers: Plasmacyte (once/battle [DEVASTATING WOUNDS] against tough or high-value targets)
      if (u.name === 'Skorpekh Destroyers' && !u.plasmacyteUsed && A.patchU &&
          (!t || /Vehicle|Monster|Titanic|Elite|Terminator/i.test(t.kw || '') || (t.cost || 0) >= 115)) {
        A.patchU(u.id, function (x) { return Object.assign({}, x, { plasmacyteUsed: true, plasmacyteTurn: C.tNo }); });
        best.cs.forEach(function (c) {
          if (c && c.w && !/\bDW\b/.test(c.w.kw || '')) {
            c.w = Object.assign({}, c.w, { kw: ((c.w.kw || '') + ' DW').trim() });
          }
        });
        if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' activates Plasmacyte ([DEVASTATING WOUNDS] in melee this phase)!');
      }

      AI.tryEpicChallenge(u, t, best, C, A, { minCp: 2 });
    }
  };

  /* ============================================================================
   * 5. READY-TO-PLAY NECRON ARMY PRESETS (500 PTS & 1,000 PTS)
   * ============================================================================ */

  D.PRESETS = D.PRESETS || {};
  D.PRESETS.necrons = [
    {
      id: 'nec_500_dynasty',
      name: '500 pts \u2014 Awakening Tomb Patrol',
      faction: 'necrons',
      dets: ['Hand of the Dynasty'],
      points: 500,
      aiProfile: 'undying-phalanx',
      items: [
        { name: 'Overlord', mult: 1 },
        { name: 'Royal Warden', mult: 1 },
        { name: 'Necron Warriors', mult: 1 },
        { name: 'Immortals', mult: 1 },
        { name: 'Skorpekh Destroyers', mult: 1 },
        { name: 'Canoptek Reanimator', mult: 1 },
        { name: 'Canoptek Scarab Swarms', mult: 1 }
      ]
    },
    {
      id: 'nec_1000_canoptek',
      name: '1000 pts \u2014 Canoptek Power Matrix',
      faction: 'necrons',
      dets: ['Canoptek Court'],
      points: 1000,
      aiProfile: 'canoptek-matrix',
      items: [
        { name: 'Imotekh the Stormlord', mult: 1 },
        { name: 'Technomancer', mult: 1 },
        { name: 'Plasmancer', mult: 1 },
        { name: 'Necron Warriors', mult: 1 },
        { name: 'Immortals', mult: 1, loadout: 'Tesla Carbines (Assault, Sustained Hits 2)' },
        { name: 'Immortals', mult: 1 },
        { name: 'Canoptek Wraiths', mult: 1 },
        { name: 'Canoptek Reanimator', mult: 1 },
        { name: 'Canoptek Doomstalker', mult: 1 },
        { name: 'Canoptek Doomstalker', mult: 1 },
        { name: 'Lokhust Heavy Destroyers', mult: 2 }
      ]
    },
    {
      id: 'nec_1000_destroyers',
      name: '1000 pts \u2014 Destroyer Cult Annihilation',
      faction: 'necrons',
      dets: ['Annihilation Legion'],
      points: 1000,
      aiProfile: 'destroyer-annihilation',
      items: [
        { name: 'Nekrosor Ammentar', mult: 1 },
        { name: 'Skorpekh Lord', mult: 1 },
        { name: 'Hexmark Destroyer', mult: 1 },
        { name: 'Immortals', mult: 1 },
        { name: 'Skorpekh Destroyers', mult: 2 },
        { name: 'Ophydian Destroyers', mult: 1 },
        { name: 'Flayed Ones', mult: 1 },
        { name: 'Lokhust Destroyers', mult: 1 },
        { name: 'Lokhust Heavy Destroyers', mult: 3 }
      ]
    },
    {
      id: 'nec_1000_obeisance',
      name: '1000 pts \u2014 Royal Phalanx & Doomsday Ark',
      faction: 'necrons',
      dets: ['Obeisance Phalanx'],
      points: 1000,
      aiProfile: 'undying-phalanx',
      items: [
        { name: 'Imotekh the Stormlord', mult: 1 },
        { name: 'Overlord', mult: 1, loadout: 'Voidscythe & Resurrection Orb' },
        { name: 'Technomancer', mult: 1 },
        { name: 'Necron Warriors', mult: 1 },
        { name: 'Immortals', mult: 1 },
        { name: 'Lychguard', mult: 2 },
        { name: 'Canoptek Wraiths', mult: 1 },
        { name: 'Canoptek Reanimator', mult: 1 },
        { name: 'Doomsday Ark', mult: 1 },
        { name: 'Canoptek Scarab Swarms', mult: 1 }
      ]
    }
  ];

  WH.registerFactionAI('necrons', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
