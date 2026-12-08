// js/ai/sororitas.js
// Warhammer 40,000 (11th Edition) — Adepta Sororitas AI Doctrine, Miracle Dice Brain & Presets
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  var D = (WH.data = WH.data || {});
  function rules() { return WH.rules || {}; }
  function sorApi() { return WH.sororitas || {}; }

  var MELEE_HAMMER_RE = /^(Morvenn Vahl|Paragon Warsuits|Saint Celestine|Repentia Squad|Celestian Sacresants|Zephyrim Squad|Penitent Engines|Mortifiers|Arco-flagellants|Canoness with Jump Pack|Daemonifuge)$/;
  var FIRE_SUPPORT_RE = /^(Castigator|Exorcist|Immolator|Retributor Squad)$/;
  var MELTA_HIGH_DMG_RE = /^(Paragon Warsuits|Morvenn Vahl|Retributor Squad|Immolator|Castigator|Exorcist)$/;

  var PROFILES = {
    'hallowed-martyrs': {
      label: 'Hallowed Martyrs (Morvenn Vahl, Castigators & Miracle Dice)',
      preferredDetachments: ['Hallowed Martyrs', 'Army of Faith', 'Sanctified Orators'],
      roleWeights: { hybrid: 1.48, gunline: 1.42, melee: 1.32, artillery: 1.25, transport: 1.25, screen: 1.18, aircraft: 0.9 },
      advanceBias: 1.05, stageInCover: 1.28, objectiveBias: 1.48,
      deploy: {
        forwardUnits: ['Morvenn Vahl', 'Paragon Warsuits', 'Celestian Sacresants', 'Immolator', 'Sororitas Rhino', 'Dominion Squad', 'Battle Sisters Squad', 'Triumph of Saint Katherine', 'Palatine', 'Canoness', 'Hospitaller'],
        backlineUnits: ['Castigator', 'Exorcist', 'Retributor Squad', 'Junith Eruita'],
        screenUnits: ['Arco-flagellants', 'Sisters Novitiate Squad'],
        reservesUnits: ['Seraphim Squad', 'Zephyrim Squad', 'Saint Celestine', 'Canoness with Jump Pack', 'Daemonifuge'],
        preferRuinsFor: ['Battle Sisters Squad', 'Retributor Squad', 'Dominion Squad', 'Celestian Sacresants'],
        transportPairs: {
          'Immolator': ['Retributor Squad', 'Celestian Sacresants', 'Dominion Squad'],
          'Sororitas Rhino': ['Battle Sisters Squad', 'Dominion Squad', 'Repentia Squad', 'Celestian Sacresants', 'Arco-flagellants']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 11, kiteArtilleryBelowDist: 14, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: { maxChargeDist: 9, priorityOrder: ['Morvenn Vahl', 'Paragon Warsuits', 'Saint Celestine', 'Celestian Sacresants', 'Zephyrim Squad', 'Repentia Squad', 'Penitent Engines'] }
    },
    'bringers-of-flame': {
      label: 'Bringers of Flame (Mechanized Immolator & Flamer/Melta Blitz)',
      preferredDetachments: ['Bringers of Flame', 'Chorus of Condemnation'],
      roleWeights: { gunline: 1.5, transport: 1.48, hybrid: 1.4, melee: 1.25, artillery: 1.15, screen: 1.15, aircraft: 0.9 },
      advanceBias: 1.38, stageInCover: 1.12, objectiveBias: 1.38,
      deploy: {
        forwardUnits: ['Immolator', 'Sororitas Rhino', 'Dominion Squad', 'Retributor Squad', 'Paragon Warsuits', 'Morvenn Vahl', 'Castigator', 'Battle Sisters Squad', 'Palatine'],
        backlineUnits: ['Exorcist', 'Junith Eruita'],
        screenUnits: ['Arco-flagellants', 'Sisters Novitiate Squad'],
        reservesUnits: ['Seraphim Squad', 'Canoness with Jump Pack', 'Saint Celestine'],
        preferRuinsFor: ['Dominion Squad', 'Retributor Squad', 'Battle Sisters Squad'],
        transportPairs: {
          'Immolator': ['Retributor Squad', 'Dominion Squad'],
          'Sororitas Rhino': ['Dominion Squad', 'Battle Sisters Squad', 'Retributor Squad']
        }
      },
      movement: { advanceVehiclesToMidboard: true, disembarkEnemyDist: 16, stageInRuinsAboveDist: 12, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.0, targetPriority: ['Vehicle', 'Monster', 'Infantry', 'Elite', 'Character'] },
      charge: { maxChargeDist: 8, priorityOrder: ['Morvenn Vahl', 'Paragon Warsuits', 'Saint Celestine', 'Canoness with Jump Pack', 'Zephyrim Squad', 'Celestian Sacresants'] }
    },
    'penitent-crusade': {
      label: 'Penitent Crusade (Repentia, Sacresants & Warsuit Assault)',
      preferredDetachments: ['Penitent Host', 'Champions of Faith', 'Sacred Champions'],
      roleWeights: { melee: 1.58, hybrid: 1.4, transport: 1.4, gunline: 1.15, screen: 1.28, artillery: 0.95, aircraft: 0.9 },
      advanceBias: 1.32, stageInCover: 1.1, objectiveBias: 1.35,
      deploy: {
        forwardUnits: ['Sororitas Rhino', 'Repentia Squad', 'Arco-flagellants', 'Penitent Engines', 'Mortifiers', 'Celestian Sacresants', 'Paragon Warsuits', 'Morvenn Vahl', 'Ministorum Priest', 'Palatine', 'Hospitaller'],
        backlineUnits: ['Castigator', 'Exorcist', 'Battle Sisters Squad', 'Junith Eruita'],
        screenUnits: ['Arco-flagellants', 'Sisters Novitiate Squad'],
        reservesUnits: ['Zephyrim Squad', 'Seraphim Squad', 'Saint Celestine', 'Daemonifuge'],
        preferRuinsFor: ['Repentia Squad', 'Celestian Sacresants', 'Arco-flagellants'],
        transportPairs: {
          'Sororitas Rhino': ['Repentia Squad', 'Arco-flagellants', 'Celestian Sacresants', 'Ministorum Priest', 'Palatine'],
          'Immolator': ['Celestian Sacresants', 'Retributor Squad']
        }
      },
      movement: { advanceVehiclesToMidboard: true, disembarkEnemyDist: 13, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 2.8, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry', 'Character'] },
      charge: { maxChargeDist: 10, priorityOrder: ['Repentia Squad', 'Penitent Engines', 'Morvenn Vahl', 'Paragon Warsuits', 'Celestian Sacresants', 'Zephyrim Squad', 'Mortifiers', 'Arco-flagellants', 'Saint Celestine'] }
    }
  };

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, ['Battle Sisters Squad', 'Sisters Novitiate Squad', 'Exorcist', 'Junith Eruita']);
    },
    deployAnchor: function (u, rect, C) {
      if (FIRE_SUPPORT_RE.test(u.name || '') || u.name === 'Junith Eruita') {
        return AI.backlineSlotAnchor(u, rect, C, FIRE_SUPPORT_RE, { baseSpread: 7, stepSpread: 4, inset: 3 });
      }
      if (MELEE_HAMMER_RE.test(u.name || '') || /Transport/i.test(u.kw || '')) {
        return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.2 });
      }
      return null;
    },
    onCommand: function (C, A, info) {
      var S = sorApi(), M = WH.mapsAPI || {}, R = rules();
      var side = (C.arm && C.arm[C.p]) || {}, mine = (info && info.mine) || [], lines = [];
      var pool = S.ensureMiraclePool ? S.ensureMiraclePool(C.p, null, C, A) : [];
      if (pool.length) lines.push('Miracle Dice pool (' + pool.length + '): [' + pool.join(', ') + '].');

      var terrain = C.terrain || { obj: [] }, cc = AI.ctrlOf ? AI.ctrlOf(C) : [];
      (terrain.obj || []).forEach(function (ob, idx) {
        if (!cc[idx] || cc[idx].h !== C.p) return;
        var simU = mine.find(function (u) {
          return /^(Battle Sisters Squad|Dominion Squad|Sisters Novitiate Squad)$/.test(u.name || '') &&
            (u.models || []).some(function (m) { return m.placed !== false && M.objIn && M.objIn(m, ob, terrain); });
        });
        if (!simU) return;
        var simKey = 'sim_' + C.tNo + '_' + idx;
        if (side.simRolled && side.simRolled[simKey]) return;
        var roll = R.r6 ? R.r6() : 4;
        var nextSim = Object.assign({}, side.simRolled || {}); nextSim[simKey] = roll; side.simRolled = nextSim;
        if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { simRolled: nextSim }); });
        if (roll >= 4 && S.addMiracleDie) {
          S.addMiracleDie(C.p, roll, 'Simulacrum Obj ' + (idx + 1), null, C, A);
          lines.push('Simulacrum Imperialis (Obj ' + (idx + 1) + '): rolled ' + roll + ' \u2192 +1 MD [' + roll + ']!');
        }
      });

      if (AI.hasDet(side, 'Champions of Faith')) {
        var rPicks = mine.slice().sort(function (a, b) {
          var sa = (/Celestian/i.test(a.kw || '') || a.name === 'Battle Sisters Squad' ? 80 : 0) + (a.cost || 0);
          var sb = (/Celestian/i.test(b.kw || '') || b.name === 'Battle Sisters Squad' ? 80 : 0) + (b.cost || 0);
          return sb - sa;
        }).slice(0, 3).map(function (u) { return u.id; });
        side.righteousIds = rPicks;
        if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { righteousIds: rPicks }); });
        if (rPicks.length) lines.push('Champions of Faith: ' + rPicks.length + ' unit(s) declared Righteous.');
      }

      if (AI.hasDet(side, 'Penitent Host') && side.vowRound !== C.bt.round) {
        var usedV = Array.isArray(side.usedVows) ? side.usedVows : [];
        var minD = mine.reduce(function (b, u) { return /Penitent/i.test(u.kw || '') ? Math.min(b, AI.minEnemyDist(u, C)) : b; }, 99);
        var wantVow = (minD > 11 && usedV.indexOf('path') < 0) ? 'path'
          : (usedV.indexOf('absolution') < 0 ? 'absolution'
            : (usedV.indexOf('passion') < 0 ? 'passion' : (usedV.indexOf('path') < 0 ? 'path' : '')));
        if (wantVow) {
          side.activeVow = wantVow; side.vowRound = C.bt.round; side.usedVows = usedV.concat([wantVow]);
          if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { activeVow: wantVow, vowRound: C.bt.round, usedVows: side.usedVows }); });
          lines.push('Penitent Host Vow of Atonement: ' + wantVow + '.');
        }
      }

      mine.forEach(function (u) {
        if (!(u.name === 'Hospitaller' || u.ldr === 'Hospitaller') || u.hospTurn === C.tNo) return;
        if (AI.bgAliveOf(u) < AI.bgStartOf(u) && A.surgRes) {
          u.hospTurn = C.tNo;
          if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { hospTurn: C.tNo }); });
          if (A.surgRes(u)) lines.push('Sacred Healing (' + u.label + '): 1 destroyed Sister returns.');
        }
      });
      return lines.length ? { lines: lines, dice: [] } : null;
    },
    onBeforeUnitShoot: function (u, t, w, C, A) {
      var S = sorApi();
      if ((u.name === 'Morvenn Vahl' || u.ldr === 'Morvenn Vahl') && u.vahlRepugTurn !== C.tNo && S.ensureMiraclePool) {
        var pool = S.ensureMiraclePool(u.p, null, C, A);
        if (pool.length && pool[pool.length - 1] <= 3) {
          S.spendMiracleDie(u.p, pool.length - 1, u, null, C, A, { isDiscardCost: true, note: 'Righteous Repugnance (+3A)' });
          u.vahlRepugTurn = C.tNo;
          if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { vahlRepugTurn: C.tNo }); });
        }
      }
      if (u.name === 'Castigator' && t && A.patchU) { t.castigatedTurn = C.tNo; A.patchU(t.id, function (x) { return Object.assign({}, x, { castigatedTurn: C.tNo }); }); }
      if (u.name === 'Immolator' && t && A.patchU) { t.immolatorStripTurn = C.tNo; A.patchU(t.id, function (x) { return Object.assign({}, x, { immolatorStripTurn: C.tNo }); }); }
    },
    scoreShoot: function (c, baseScore, C) {
      var u = (C.units || []).find(function (z) { return z.id === c.uid; });
      var t = (C.units || []).find(function (z) { return z.id === c.tid; });
      var mult = 1.0;
      if (u && (u.name === 'Immolator' || u.name === 'Castigator')) mult *= 1.32;
      if (t && (t.castigatedTurn === C.tNo || t.immolatorStripTurn === C.tNo)) mult *= 1.25;
      if (u && MELTA_HIGH_DMG_RE.test(u.name || '') && t && /Vehicle|Monster|Titanic/i.test(t.kw || '')) mult *= 1.22;
      return baseScore * mult;
    },
    beforeFight: function (C, A) {
      return AI.tryCounterOffensive(C, A, { announce: true, unitFilter: function (x) { return MELEE_HAMMER_RE.test(x.name || '') || (x.cost || 0) >= 120; } });
    },
    onBeforeUnitFight: function (u, t, best, C, A) {
      var S = sorApi();
      if ((u.name === 'Morvenn Vahl' || u.ldr === 'Morvenn Vahl') && u.vahlRepugTurn !== C.tNo && S.ensureMiraclePool) {
        var pool = S.ensureMiraclePool(u.p, null, C, A);
        if (pool.length && pool[pool.length - 1] <= 4) {
          S.spendMiracleDie(u.p, pool.length - 1, u, null, C, A, { isDiscardCost: true, note: 'Righteous Repugnance (+3A melee)' });
          u.vahlRepugTurn = C.tNo;
          if (A.patchU) A.patchU(u.id, function (x) { return Object.assign({}, x, { vahlRepugTurn: C.tNo }); });
        }
      }
      if ((u.name === 'Canoness with Jump Pack' || u.ldr === 'Canoness with Jump Pack') && !u.divineDelivUsed && A.patchU) {
        u.divineDelivUsed = true; u.divineDelivTurn = C.tNo;
        A.patchU(u.id, function (x) { return Object.assign({}, x, { divineDelivUsed: true, divineDelivTurn: C.tNo }); });
      }
      AI.tryEpicChallenge(u, t, best, C, A, { minCp: 2 });
    },
    canCleanse: function (u) { return /^(Battle Sisters Squad|Sisters Novitiate Squad|Seraphim Squad|Arco-flagellants)$/.test(u.name || ''); },
    priorityOrder: function () { return ['Morvenn Vahl', 'Paragon Warsuits', 'Saint Celestine', 'Repentia Squad', 'Celestian Sacresants', 'Zephyrim Squad', 'Penitent Engines', 'Mortifiers', 'Arco-flagellants']; }
  };

  D.PRESETS = D.PRESETS || {};
  D.PRESETS.sororitas = [
    {
      id: 'sob_500_hallowed', name: '500 pts \u2014 Sanctified Combat Patrol', faction: 'sororitas',
      dets: ['Sanctified Orators'], points: 500, aiProfile: 'hallowed-martyrs',
      items: [
        { name: 'Canoness', mult: 1, loadout: 'Plasma Pistol, Power Weapon & Rod of Office' },
        { name: 'Battle Sisters Squad', mult: 1 }, { name: 'Celestian Sacresants', mult: 1 },
        { name: 'Seraphim Squad', mult: 1 }, { name: 'Immolator', mult: 1 }, { name: 'Arco-flagellants', mult: 1 }
      ]
    },
    {
      id: 'sob_1000_martyrs', name: '1000 pts \u2014 Morvenn Vahl & Army of Faith', faction: 'sororitas',
      dets: ['Army of Faith'], points: 1000, aiProfile: 'hallowed-martyrs',
      items: [
        { name: 'Morvenn Vahl', mult: 1 }, { name: 'Paragon Warsuits', mult: 1 }, { name: 'Palatine', mult: 1 },
        { name: 'Battle Sisters Squad', mult: 1 }, { name: 'Immolator', mult: 1 }, { name: 'Castigator', mult: 1 },
        { name: 'Seraphim Squad', mult: 1 }, { name: 'Celestian Sacresants', mult: 1 }
      ]
    },
    {
      id: 'sob_1000_flame', name: '1000 pts \u2014 Bringers of Flame Mechanized Blitz', faction: 'sororitas',
      dets: ['Bringers of Flame'], points: 1000, aiProfile: 'bringers-of-flame',
      items: [
        { name: 'Canoness with Jump Pack', mult: 1 }, { name: 'Palatine', mult: 1 }, { name: 'Battle Sisters Squad', mult: 1 },
        { name: 'Dominion Squad', mult: 1 }, { name: 'Retributor Squad', mult: 1 }, { name: 'Immolator', mult: 1 },
        { name: 'Immolator', mult: 1, loadout: 'Twin Multi-melta' }, { name: 'Castigator', mult: 1 },
        { name: 'Seraphim Squad', mult: 1 }, { name: 'Arco-flagellants', mult: 1 }
      ]
    },
    {
      id: 'sob_1000_penitent', name: '1000 pts \u2014 Penitent Host & Celestine Crusade', faction: 'sororitas',
      dets: ['Penitent Host'], points: 1000, aiProfile: 'penitent-crusade',
      items: [
        { name: 'Saint Celestine', mult: 1 }, { name: 'Ministorum Priest', mult: 1 }, { name: 'Battle Sisters Squad', mult: 1 },
        { name: 'Repentia Squad', mult: 2 }, { name: 'Arco-flagellants', mult: 2 }, { name: 'Penitent Engines', mult: 2 },
        { name: 'Mortifiers', mult: 1 }, { name: 'Sororitas Rhino', mult: 1 }, { name: 'Zephyrim Squad', mult: 1 }
      ]
    },
    {
      id: 'sob_2000_martyrs', name: '2000 pts \u2014 Hallowed Martyrs Grand Crusade (1,995 pts)', faction: 'sororitas',
      dets: ['Hallowed Martyrs'], points: 2000, aiProfile: 'hallowed-martyrs',
      items: [
        { name: 'Morvenn Vahl', mult: 1 }, { name: 'Paragon Warsuits', mult: 1 }, { name: 'Saint Celestine', mult: 1 },
        { name: 'Junith Eruita', mult: 1 }, { name: 'Palatine', mult: 1 }, { name: 'Hospitaller', mult: 1 },
        { name: 'Battle Sisters Squad', mult: 1 }, { name: 'Dominion Squad', mult: 1 }, { name: 'Celestian Sacresants', mult: 2 },
        { name: 'Seraphim Squad', mult: 1 }, { name: 'Zephyrim Squad', mult: 1 }, { name: 'Immolator', mult: 1 },
        { name: 'Immolator', mult: 1, loadout: 'Twin Multi-melta' }, { name: 'Castigator', mult: 1 },
        { name: 'Castigator', mult: 1, loadout: 'Castigator Autocannons (RF4, Twin-linked)' },
        { name: 'Exorcist', mult: 1 }, { name: 'Arco-flagellants', mult: 1 }
      ]
    }
  ];

  WH.registerFactionAI('sororitas', { profiles: PROFILES, hooks: HOOKS });
})(typeof globalThis !== 'undefined' ? globalThis : window);