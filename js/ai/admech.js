// js/ai/admech.js
// Warhammer 40,000 (11th Edition) — Adeptus Mechanicus Tactical AI Directives
// Manages Doctrina Imperatives, 6" Battleline Network Tethering, Cawl's Machine Vengeance,
// Thulia Ghuld's Icon of War, Haloscreed Noospheric Overrides, Rad-Bombardment & Datasmith Protocols.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function') {
    throw new Error('js/ai/admech.js requires js/registry.js (or js/ai/general.js) to be loaded first.');
  }

  function ai() { return WH.ai || {}; }
  function rules() { return WH.rules || {}; }
  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }

  /* ---- 1. Five 11th Edition Adeptus Mechanicus AI Playstyle Profiles ---- */

  var PROFILES = {
    'haloscreed-clade': {
      label: 'Haloscreed Battle Clade (Kataphron Breachers, Cawl & Noospheric Overrides)',
      preferredDetachments: ['Haloscreed Battle Clade', 'Eradication Cohort', 'Cohort Cybernetica'],
      roleWeights: { gunline: 1.45, hybrid: 1.25, screen: 1.2, transport: 1.15, melee: 1.0, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.05,
      stageInCover: 1.25,
      objectiveBias: 1.2,
      deploy: {
        forwardUnits: ['Kataphron Breachers', 'Thulia Ghuld', 'Skorpius Dunerider', 'Hastarii Fusiliers', 'Hastarii Exterminators', 'Kastelan Robots'],
        backlineUnits: ['Belisarius Cawl', 'Skorpius Disintegrator', 'Onager Dunecrawler', 'Ironstrider Ballistarii', 'Kataphron Destroyers', 'Tech-Priest Enginseer', 'Sydonian Skatros'],
        screenUnits: ['Skitarii Vanguard', 'Skitarii Rangers', 'Serberys Raiders', 'Servitor Battleclade', 'Technoarcheologist'],
        reservesUnits: ['Pteraxii Sterylizors', 'Pteraxii Skystalkers'],
        preferRuinsFor: ['Kataphron Breachers', 'Skitarii Vanguard', 'Skitarii Rangers', 'Hastarii Fusiliers'],
        transportPairs: {
          'Skorpius Dunerider': ['Skitarii Vanguard', 'Hastarii Fusiliers', 'Hastarii Exterminators', 'Fulgurite Electro-Priests', 'Corpuscarii Electro-Priests', 'Skitarii Marshal']
        }
      },
      command: { defaultDoctrina: 'protector', switchToConquerorRound: 2, tetherWithinBattleline: 6 },
      movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 8, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character'] },
      charge: { maxChargeDist: 8, chargeWithMeleeOnly: true, priorityOrder: ['Thulia Ghuld', 'Kastelan Robots', 'Belisarius Cawl', 'Sicarian Ruststalkers'] }
    },

    'skitarii-hunter': {
      label: 'Skitarii Hunter Cohort & Battleline Web (Stealth Phalanx & Doctrina Crossfire)',
      preferredDetachments: ['Skitarii Hunter Cohort', 'Cohort Acquisitus', 'Cohort Cybernetica'],
      roleWeights: { gunline: 1.35, screen: 1.3, hybrid: 1.2, transport: 1.15, melee: 1.1, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 1.0,
      stageInCover: 1.3,
      objectiveBias: 1.28,
      deploy: {
        forwardUnits: ['Skorpius Dunerider', 'Sicarian Infiltrators', 'Sicarian Ruststalkers', 'Sydonian Dragoons with Taser Lances', 'Serberys Sulphurhounds', 'Hastarii Exterminators'],
        backlineUnits: ['Onager Dunecrawler', 'Skorpius Disintegrator', 'Ironstrider Ballistarii', 'Sydonian Dragoons with Radium Jezzails', 'Sydonian Skatros'],
        screenUnits: ['Skitarii Rangers', 'Skitarii Vanguard', 'Serberys Raiders'],
        reservesUnits: ['Pteraxii Sterylizors', 'Pteraxii Skystalkers'],
        preferRuinsFor: ['Skitarii Rangers', 'Skitarii Vanguard', 'Sicarian Ruststalkers', 'Hastarii Fusiliers'],
        transportPairs: {
          'Skorpius Dunerider': ['Skitarii Vanguard', 'Hastarii Exterminators', 'Hastarii Fusiliers', 'Sicarian Ruststalkers', 'Skitarii Marshal']
        }
      },
      command: { defaultDoctrina: 'protector', switchToConquerorRound: 2, tetherWithinBattleline: 6 },
      movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 9, disembarkEnemyDist: 12, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
      charge: { maxChargeDist: 9, chargeWithMeleeOnly: true, priorityOrder: ['Sydonian Dragoons with Taser Lances', 'Sicarian Ruststalkers', 'Thulia Ghuld', 'Serberys Sulphurhounds'] }
    },

    'cybernetica-legion': {
      label: 'Cohort Cybernetica & Iron Forges (Kastelan Robots, Onagers & Skorpius Armour)',
      preferredDetachments: ['Cohort Cybernetica', 'Lords of the Forge', 'Rad-Zone Corps'],
      roleWeights: { gunline: 1.4, hybrid: 1.38, melee: 1.15, screen: 1.15, transport: 1.05, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.12,
      stageInCover: 1.05,
      objectiveBias: 1.15,
      deploy: {
        forwardUnits: ['Kastelan Robots', 'Thulia Ghuld', 'Sydonian Dragoons with Taser Lances', 'Kataphron Breachers', 'Skorpius Dunerider'],
        backlineUnits: ['Belisarius Cawl', 'Onager Dunecrawler', 'Skorpius Disintegrator', 'Ironstrider Ballistarii', 'Tech-Priest Enginseer'],
        screenUnits: ['Skitarii Vanguard', 'Skitarii Rangers', 'Serberys Sulphurhounds'],
        reservesUnits: ['Pteraxii Sterylizors'],
        preferRuinsFor: ['Skitarii Vanguard', 'Skitarii Rangers', 'Kataphron Breachers'],
        transportPairs: {
          'Skorpius Dunerider': ['Skitarii Vanguard', 'Hastarii Exterminators', 'Hastarii Fusiliers']
        }
      },
      command: { defaultDoctrina: 'conqueror', tetherWithinBattleline: 6 },
      movement: { advanceVehiclesToMidboard: true, kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 7, disembarkEnemyDist: 11, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 2.95, targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite'] },
      charge: { maxChargeDist: 9, chargeWithMeleeOnly: true, priorityOrder: ['Kastelan Robots', 'Thulia Ghuld', 'Sydonian Dragoons with Taser Lances', 'Belisarius Cawl'] }
    },

    'rad-zone-corps': {
      label: 'Rad-Zone Corps & Hastarii Purge (Bombardment, Fusiliers & Exterminators)',
      preferredDetachments: ['Rad-Zone Corps', 'Eradication Cohort', 'Cohort Acquisitus'],
      roleWeights: { gunline: 1.42, screen: 1.25, hybrid: 1.2, transport: 1.2, melee: 1.0, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.02,
      stageInCover: 1.25,
      objectiveBias: 1.25,
      deploy: {
        forwardUnits: ['Thulia Ghuld', 'Skorpius Dunerider', 'Hastarii Exterminators', 'Hastarii Fusiliers', 'Kataphron Breachers'],
        backlineUnits: ['Belisarius Cawl', 'Onager Dunecrawler', 'Skorpius Disintegrator', 'Ironstrider Ballistarii', 'Technoarcheologist'],
        screenUnits: ['Skitarii Vanguard', 'Skitarii Rangers', 'Serberys Raiders', 'Serberys Sulphurhounds'],
        reservesUnits: ['Pteraxii Sterylizors', 'Pteraxii Skystalkers'],
        preferRuinsFor: ['Skitarii Vanguard', 'Skitarii Rangers', 'Hastarii Fusiliers', 'Hastarii Exterminators'],
        transportPairs: {
          'Skorpius Dunerider': ['Skitarii Vanguard', 'Hastarii Exterminators', 'Hastarii Fusiliers', 'Skitarii Marshal']
        }
      },
      command: { defaultDoctrina: 'protector', switchToConquerorRound: 2, tetherWithinBattleline: 6 },
      movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 8, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.25, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry'] },
      charge: { maxChargeDist: 8, chargeWithMeleeOnly: true, priorityOrder: ['Thulia Ghuld', 'Serberys Sulphurhounds', 'Sicarian Ruststalkers', 'Belisarius Cawl'] }
    },

    'data-psalm-cult': {
      label: 'Data-Psalm Conclave (Kataphron Gunline & Electro-Priest Shock Choir)',
      preferredDetachments: ['Data-Psalm Conclave', 'Cohort Cybernetica', 'Luminen Auto-choir'],
      roleWeights: { hybrid: 1.38, melee: 1.25, gunline: 1.35, transport: 1.28, screen: 1.15, artillery: 0.9, aircraft: 0.8 },
      advanceBias: 1.1,
      stageInCover: 1.18,
      objectiveBias: 1.25,
      deploy: {
        forwardUnits: ['Kataphron Breachers', 'Fulgurite Electro-Priests', 'Corpuscarii Electro-Priests', 'Skorpius Dunerider', 'Thulia Ghuld'],
        backlineUnits: ['Kataphron Destroyers', 'Belisarius Cawl', 'Onager Dunecrawler', 'Skorpius Disintegrator', 'Tech-Priest Enginseer'],
        screenUnits: ['Skitarii Vanguard', 'Skitarii Rangers', 'Servitor Battleclade'],
        reservesUnits: ['Pteraxii Sterylizors'],
        preferRuinsFor: ['Fulgurite Electro-Priests', 'Corpuscarii Electro-Priests', 'Kataphron Breachers', 'Skitarii Vanguard'],
        transportPairs: {
          'Skorpius Dunerider': ['Fulgurite Electro-Priests', 'Corpuscarii Electro-Priests', 'Skitarii Vanguard', 'Tech-Priest Dominus']
        }
      },
      command: { defaultDoctrina: 'conqueror', tetherWithinBattleline: 6 },
      movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 8, disembarkEnemyDist: 11, stageInRuinsAboveDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Elite', 'Infantry', 'Vehicle', 'Monster'] },
      charge: { maxChargeDist: 9, chargeWithMeleeOnly: true, priorityOrder: ['Fulgurite Electro-Priests', 'Thulia Ghuld', 'Belisarius Cawl'] }
    }
  };

  /* ---- 2. Internal State Patchers & Battlefield Evaluators ---- */

  function hasDet(side, name) {
    return !!(side && Array.isArray(side.dets) && side.dets.indexOf(name) >= 0);
  }

  function isBattleline(u) {
    return !!(u && /\bBattleline\b/i.test(u.kw || ''));
  }

  function isLedByTechPriest(u) {
    if (!u || !u.ldr) return false;
    return /\bTech-Priest\b/i.test(u.ldk || '') || /^(Tech-Priest |Technoarcheologist$|Cybernetica Datasmith$)/.test(u.ldr);
  }

  function patchSide(C, A, patchObj) {
    var side = C.arm && C.arm[C.p];
    if (side) Object.assign(side, patchObj);
    if (A && typeof A.upd === 'function') {
      A.upd(C.p, function (prev) { return Object.assign({}, prev, patchObj); });
    }
  }

  function patchUnit(u, A, patchObj) {
    if (!u) return;
    Object.assign(u, patchObj);
    if (A && typeof A.patchU === 'function') {
      A.patchU(u.id, function (prev) { return Object.assign({}, prev, patchObj); });
    }
  }

  function applyAiMortalWounds(target, rawMw, C, A) {
    if (!target || !(rawMw > 0) || !(target.models && target.models.length)) return 0;
    var R = rules();
    if (!R.applyDamagePackets11e) return 0;
    var res = R.applyDamagePackets11e(target.models, [{ dmg: rawMw, isMW: true, cap1: false }], function (tm) {
      return R.fnpOf ? R.fnpOf(target, true, C, { model: tm }) : null;
    });
    if (res.models.length) {
      var upd = R.rv ? R.rv(target, res.models) : Object.assign({}, target, { models: res.models });
      Object.assign(target, upd);
      if (A && A.patchU) A.patchU(target.id, function () { return Object.assign({}, target); });
    } else {
      patchUnit(target, A, { models: [], status: 'destroyed' });
    }
    return res.lostWounds;
  }

  function spendAiStratWithTether(u, code, baseCost, C, A) {
    var R = rules();
    var cost = R.stratCost11e ? R.stratCost11e(C.p, u ? u.id : null, baseCost, C, code) : baseCost;
    var curCp = (C.cp && C.cp[C.p]) || 0;
    if (curCp < cost || (R.canS && !R.canS(C.p, code, u ? u.id : null, C))) return { ok: false, note: '' };

    var refunded = false;
    var dtNote = '';
    if (u && cost > 0 && /^(Ironstrider Ballistarii|Sydonian Dragoons|Onager Dunecrawler|Skorpius Disintegrator|Skorpius Dunerider)/.test(u.name || '')) {
      var dtRoll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
      if (dtRoll >= 5) {
        refunded = true;
        dtNote = ' (Data-tether ' + dtRoll + ' \u2192 +1 CP refunded!)';
      } else {
        dtNote = ' (Data-tether ' + dtRoll + ')';
      }
    }

    var netCost = refunded ? Math.max(0, cost - 1) : cost;
    if (netCost > 0) {
      if (C.cp) C.cp[C.p] = Math.max(0, C.cp[C.p] - netCost);
      if (A && A.spendCp) A.spendCp(C.p, netCost);
    }
    if (A && A.useS) A.useS(C.p, code, u ? u.id : null);
    return { ok: true, note: dtNote, cost: cost };
  }

  function hasFriendlyBattlelineWithin6(u, C, cur) {
    if (!u) return false;
    if (isBattleline(u)) return true;
    var AI = ai(), R = rules();
    return (C.units || []).some(function (b) {
      if (!b || b.p !== u.p || b.id === u.id || b.status !== 'placed' || !isBattleline(b)) return false;
      var d = AI.unitDist ? AI.unitDist(u, b, cur) : (R.edU ? R.edU(u, b, C) : 99);
      return d <= 6 + 1e-9;
    });
  }

  function chooseOptimalDoctrina(C, mine, enemies, profile) {
    var AI = ai(), R = rules();
    var side = (C.arm && C.arm[C.p]) || {};
    var round = (C.bt && C.bt.round) || 1;
    var cmdCfg = (profile && profile.command) || {};

    if (!enemies.length) return cmdCfg.defaultDoctrina || 'protector';

    var meleeHammersClose = 0;
    var shootersInMidRange = 0;
    var longRangeGunners = 0;

    mine.forEach(function (u) {
      var dE = AI.minEnemyDist ? AI.minEnemyDist(u, C) : 99;
      if (/^(Kastelan Robots|Sydonian Dragoons with Taser Lances|Sicarian Ruststalkers|Fulgurite Electro-Priests|Thulia Ghuld)$/.test(u.name || '')) {
        if (dE <= 16) meleeHammersClose += (u.cost || 100);
      }
      if (/^(Kataphron Breachers|Hastarii Fusiliers|Hastarii Exterminators|Skitarii Vanguard|Corpuscarii Electro-Priests|Pteraxii Sterylizors|Pteraxii Skystalkers)$/.test(u.name || '')) {
        if (dE <= 22 && hasFriendlyBattlelineWithin6(u, C)) shootersInMidRange += (u.cost || 85);
      }
      if (/^(Onager Dunecrawler|Skorpius Disintegrator|Ironstrider Ballistarii|Kataphron Destroyers|Skitarii Rangers)$/.test(u.name || '')) {
        if (dE > 18) longRangeGunners += (u.cost || 100);
      }
    });

    var engagedFriendly = mine.some(function (u) { return R.eng && R.eng(u, C); });
    if (engagedFriendly && meleeHammersClose >= 140) return 'conqueror';
    if (round === 1 && cmdCfg.defaultDoctrina === 'protector' && meleeHammersClose < 220 && shootersInMidRange < 260) {
      return 'protector';
    }
    if (hasDet(side, 'Cohort Cybernetica') || hasDet(side, 'Data-Psalm Conclave')) {
      return (round >= 2 || meleeHammersClose >= 150) ? 'conqueror' : (cmdCfg.defaultDoctrina || 'conqueror');
    }
    if (meleeHammersClose + shootersInMidRange > longRangeGunners * 0.95 && round >= (cmdCfg.switchToConquerorRound || 2)) {
      return 'conqueror';
    }
    return 'protector';
  }

  /* ---- 3. Tactical AI Hooks Across Deployment & All 5 Battle Phases ---- */

  var hooks = {
    // Anchor Home Objective with Technoarcheologist (12" Deep Strike denial) or Skitarii Rangers (Sticky Objective!)
    pickAnchor: function (L) {
      var AI = ai();
      if (AI.pickAnchorByPriority) {
        return AI.pickAnchorByPriority(L, [
          'Technoarcheologist',
          'Skitarii Rangers',
          'Servitor Battleclade',
          'Skitarii Vanguard'
        ]);
      }
      return L[0] || null;
    },

    // Keep at least 1 Battleline Skitarii squad on foot Turn 1 so the 6" Doctrina Network is live immediately!
    canEmbark: function (u, tr, C, profile) {
      if (!u || !tr) return false;
      if (!/\bInfantry\b/i.test(u.kw || '') || /\b(Kataphron|Jump Pack|Monster)\b/i.test(u.kw || '')) return false;
      if (/^(Fulgurite Electro-Priests|Corpuscarii Electro-Priests|Hastarii Exterminators|Hastarii Fusiliers|Sicarian Ruststalkers)$/.test(u.name || '')) {
        return true;
      }
      if (isBattleline(u)) {
        var footBattlelineOther = (C.units || []).filter(function (z) {
          return z && z.p === u.p && z.id !== u.id && isBattleline(z) && z.status !== 'embarked' && !z.inT;
        }).length;
        if (footBattlelineOther < 1) return false;
        return true;
      }
      var pairs = profile && profile.deploy && profile.deploy.transportPairs;
      if (pairs && Array.isArray(pairs[tr.name])) return pairs[tr.name].indexOf(u.name) >= 0;
      return false;
    },

    // Deploy Battleline forward as 6" network nodes, tether Breachers/Onagers to Battleline, and tuck Cawl/Thulia/Enginseer within 3" Lone Op!
    deployAnchor: function (u, rect, C) {
      var AI = ai(), G = geo();
      if (!AI.forwardRuinOrEdgeAnchor || !G.cen) return null;

      // 1. Lone Operative 3" Bodyguard / Vehicle tether for Cawl, Thulia & unattached Enginseer
      if (u.name === 'Tech-Priest Enginseer' && !u.ldr) {
        var veh = (C.units || []).find(function (z) {
          return z && z.p === u.p && z.status === 'placed' && /\bVehicle\b/i.test(z.kw || '') && (z.models || []).length;
        });
        if (veh) return AI.clampZ ? AI.clampZ(G.cen(veh), rect.x0, rect.y0, rect.x1, rect.y1, C, u.p) : G.cen(veh);
      }
      if (u.name === 'Belisarius Cawl' || u.name === 'Thulia Ghuld') {
        var buddy = (C.units || []).find(function (z) {
          return z && z.p === u.p && z.id !== u.id && z.status === 'placed' &&
            /^(Kataphron Breachers|Kastelan Robots|Onager Dunecrawler|Skorpius Disintegrator|Skitarii Vanguard|Hastarii)/.test(z.name || '') &&
            (z.models || []).length;
        });
        if (buddy) return AI.clampZ ? AI.clampZ(G.cen(buddy), rect.x0, rect.y0, rect.x1, rect.y1, C, u.p) : G.cen(buddy);
      }

      // 2. Battleline Skitarii claim forward cover nodes facing No Man's Land objectives
      if (isBattleline(u)) {
        return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.2, useRuins: true });
      }

      // 3. Kataphron Breachers, Hastarii & Onager Dunecrawlers deploy within 6" of an already-placed Battleline node
      if (/^(Kataphron Breachers|Onager Dunecrawler|Hastarii Fusiliers|Hastarii Exterminators)$/.test(u.name || '')) {
        var blPlaced = (C.units || []).filter(function (z) {
          return z && z.p === u.p && z.status === 'placed' && isBattleline(z) && (z.models || []).length;
        });
        if (blPlaced.length) {
          var idx = (C.units || []).filter(function (z) { return z && z.p === u.p && z.status === 'placed'; }).length % blPlaced.length;
          var anchorCen = G.cen(blPlaced[idx]);
          return AI.clampZ ? AI.clampZ({ x: anchorCen.x, y: anchorCen.y }, rect.x0, rect.y0, rect.x1, rect.y1, C, u.p) : anchorCen;
        }
      }
      return null;
    },

    // Full 11th Edition Command Phase Brain
    onCommand: function (C, A, info) {
      var AI = ai(), R = rules(), G = geo(), M = maps();
      var side = (C.arm && C.arm[C.p]) || {};
      var round = (C.bt && C.bt.round) || 1;
      var curT = C.tNo;
      var mine = (C.units || []).filter(function (u) { return u && u.p === C.p && u.status === 'placed' && (u.models || []).length; });
      var enemies = (C.units || []).filter(function (u) { return u && u.p !== C.p && u.status === 'placed' && (u.models || []).length; });
      var lines = [], dice = [];

      // 1. Doctrina Imperatives
      var chosenDoc = chooseOptimalDoctrina(C, mine, enemies, info && info.profile);
      var linkedCnt = mine.filter(function (u) { return hasFriendlyBattlelineWithin6(u, C); }).length;
      patchSide(C, A, { doctrinaImperative: chosenDoc, doctrinaRound: round });
      lines.push(
        'Doctrina Imperative: broadcasts ' +
        (chosenDoc === 'protector'
          ? 'Protector Imperative ([HEAVY], +1 BS, -1 incoming melee Hit in 6" Battleline Network)'
          : 'Conqueror Imperative ([ASSAULT], +1 WS, +1 AP in 6" Battleline Network)') +
        ' (' + linkedCnt + '/' + mine.length + ' units linked).'
      );

      // 2. Belisarius Cawl: Self-Repair & Canticles of the Omnissiah (Machine Vengeance vs Shroudpsalm)
      var cawl = mine.find(function (u) { return u.name === 'Belisarius Cawl'; });
      if (cawl) {
        if (AI.dmgOf && AI.dmgOf(cawl) > 0 && cawl.admSelfRepTurn !== curT) {
          var hCawl = R.rx ? R.rx('D3').t : 2;
          var m0 = cawl.models[0];
          var mx0 = m0.mx != null ? m0.mx : 10;
          var nextW = Math.min(mx0, (m0.w != null ? m0.w : mx0) + hCawl);
          patchUnit(cawl, A, { admSelfRepTurn: curT, models: [Object.assign({}, m0, { w: nextW })] });
          lines.push('Belisarius Cawl (Self-Repair): regains ' + hCawl + ' wound(s) (' + nextW + '/' + mx0 + ' W).');
        }
        if (enemies.length) {
          var bestPrey = enemies.slice().sort(function (a, b) {
            var visA = mine.some(function (mu) { return G.los && G.los(mu, a, curT, C.terrain); }) ? 1.45 : 0.75;
            var visB = mine.some(function (mu) { return G.los && G.los(mu, b, curT, C.terrain); }) ? 1.45 : 0.75;
            var objA = (AI.isOnAnyObj && AI.isOnAnyObj(a, C)) ? 1.25 : 1.0;
            var objB = (AI.isOnAnyObj && AI.isOnAnyObj(b, C)) ? 1.25 : 1.0;
            return ((b.cost || 80) * visB * objB) - ((a.cost || 80) * visA * objA);
          })[0];
          var anyVisible = bestPrey && mine.some(function (mu) { return G.los && G.los(mu, bestPrey, curT, C.terrain); });
          if (bestPrey && (anyVisible || round >= 2)) {
            patchSide(C, A, { cawlCanticle: 'vengeance', machineVengeanceTargetId: bestPrey.id, cawlCanticleRound: round });
            lines.push('Canticles of the Omnissiah (Belisarius Cawl): Invocation of Machine Vengeance marks ' + bestPrey.label + ' for army-wide Hit re-rolls!');
          } else {
            patchSide(C, A, { cawlCanticle: 'shroudpsalm', machineVengeanceTargetId: '', cawlCanticleRound: round });
            lines.push('Canticles of the Omnissiah (Belisarius Cawl): chants Shroudpsalm (6" Stealth aura).');
          }
        }
      }

      // 3. Thulia Ghuld: Icon of War (6" Skitarii Directive)
      var thulia = mine.find(function (u) { return u.name === 'Thulia Ghuld'; });
      if (thulia) {
        var skit6 = mine.filter(function (u) {
          return (u.id === thulia.id || /\bSkitarii\b/i.test(u.kw || '')) && (!R.edU || R.edU(thulia, u, C) <= 6 + 1e-9);
        });
        if (skit6.length) {
          var engagedSkit = skit6.find(function (u) { return u.id !== thulia.id && R.eng && R.eng(u, C); });
          var pickIconU = engagedSkit || skit6.slice().sort(function (a, b) {
            var wa = (a.id === thulia.id ? 145 : (a.cost || 75)) + (/Hastarii|Disintegrator|Ironstrider|Dragoons/.test(a.name || '') ? 45 : 0);
            var wb = (b.id === thulia.id ? 145 : (b.cost || 75)) + (/Hastarii|Disintegrator|Ironstrider|Dragoons/.test(b.name || '') ? 45 : 0);
            return wb - wa;
          })[0];
          var iconMode = engagedSkit
            ? 'adaptive'
            : ((chosenDoc === 'protector' || /Hastarii|Disintegrator|Vanguard|Thulia/.test(pickIconU.name || '')) ? 'fires' : 'devotion');
          patchUnit(pickIconU, A, { admIconMode: iconMode, admIconRound: round });
          var modeLabel = iconMode === 'fires'
            ? 'The Fires of Mars (BOTH Protector & Conqueror active!)'
            : (iconMode === 'adaptive' ? 'Adaptive Tactics (Fall Back + Shoot & Charge)' : 'Fanatical Devotion (Advance + Shoot & Charge)');
          lines.push('Icon of War (Thulia Ghuld): grants ' + modeLabel + ' to ' + pickIconU.label + '!');
        }
      }

      // 4. Haloscreed Battle Clade: Noospheric Transference (1 / 2 / 3 Halo Override units)
      if (hasDet(side, 'Haloscreed Battle Clade') && mine.length) {
        var pts = (C.cfg && C.cfg.points) || 1000;
        var haloCap = pts >= 2000 ? 3 : (pts >= 1000 ? 2 : 1);
        var sortedHalo = mine
          .filter(function (u) { return !/Transport|Aircraft/i.test(u.kw || ''); })
          .sort(function (a, b) {
            var pa = (/Kataphron|Kastelan|Hastarii|Dragoons|Ruststalkers|Disintegrator|Onager/.test(a.name || '') ? 80 : 0) + (a.cost || 60);
            var pb = (/Kataphron|Kastelan|Hastarii|Dragoons|Ruststalkers|Disintegrator|Onager/.test(b.name || '') ? 80 : 0) + (b.cost || 60);
            return pb - pa;
          })
          .slice(0, haloCap);
        var hasCloseMelee = sortedHalo.some(function (u) {
          return /Kastelan|Ruststalkers|Fulgurite|Thulia/.test(u.name || '') && (AI.minEnemyDist ? AI.minEnemyDist(u, C) <= 16 : false);
        });
        var haloMode = round === 1 ? 'move' : (hasCloseMelee ? 'charge' : 'tough');
        var haloIds = sortedHalo.map(function (u) { return u.id; });
        patchSide(C, A, { haloRound: round, haloMode: haloMode, haloUnitIds: haloIds });
        lines.push(
          'Noospheric Transference (Haloscreed): ' + sortedHalo.map(function (u) { return u.label; }).join(', ') +
          ' gain Halo Override (' + (haloMode === 'move' ? '+2" Move' : haloMode === 'charge' ? 'Charge after Advancing' : '+1 Toughness') + ').'
        );
      }

      // 5. Data-Psalm Conclave: Benedictions of the Omnissiah
      if (hasDet(side, 'Data-Psalm Conclave')) {
        var fulgClose = mine.some(function (u) {
          return u.name === 'Fulgurite Electro-Priests' && (AI.minEnemyDist ? AI.minEnemyDist(u, C) <= 15 : false);
        });
        var psalm = fulgClose ? 'savagery' : 'panegyric';
        patchSide(C, A, { psalmMode: psalm });
        lines.push('Data-Psalm Conclave: chants ' + (psalm === 'savagery' ? 'Citation in Savagery (+1 A & +1 S on Charge)' : 'Panegyric Precision (+1 AP within half range)') + '.');
      }

      // 6. Explorator Maniple: Acquisition at Any Cost
      if (hasDet(side, 'Explorator Maniple')) {
        var objs = (C.terrain && C.terrain.obj) || [];
        if (objs.length) {
          var bestObjIdx = 0, bestObjSc = -1;
          objs.forEach(function (ob, idx) {
            var enOn = enemies.filter(function (e) {
              return (e.models || []).some(function (m) { return m.placed !== false && M.objIn && M.objIn(m, ob, C.terrain); });
            }).length;
            var myOn = mine.filter(function (mu) {
              return (mu.models || []).some(function (m) { return m.placed !== false && M.objIn && M.objIn(m, ob, C.terrain); });
            }).length;
            var sc = enOn * 3 + myOn * 2 + (idx > 0 && idx < objs.length - 1 ? 1 : 0);
            if (sc > bestObjSc) { bestObjSc = sc; bestObjIdx = idx; }
          });
          patchSide(C, A, { acquisitionObjIdx: bestObjIdx });
          lines.push('Explorator Maniple: designates Objective ' + (bestObjIdx + 1) + ' as Acquisition Objective (re-roll Wound 1s).');
        }
      }

      // 7. Rad-Zone Corps: Rad-Bombardment (R1) & Rad-Fallout (R2-5)
      if (hasDet(side, 'Rad-Zone Corps') && side.radBombRound !== round) {
        var oppP = 1 - C.p;
        var mapId = (C.cfg && C.cfg.map) || 'dow';
        var inOppDz = enemies.filter(function (eu) {
          return (eu.models || []).some(function (m) {
            return m.placed !== false && M.inZone && M.inZone(mapId, oppP, m.x, m.y, C.board);
          });
        });
        patchSide(C, A, { radBombRound: round });
        if (inOppDz.length) {
          var radRolls = [], radNotes = [];
          inOppDz.forEach(function (eu) {
            var r0 = R.r6 ? R.r6() : 4;
            radRolls.push(r0);
            if (round === 1) {
              if (r0 >= 3) {
                var mw1 = R.rx ? R.rx('D3').t : 2;
                var lost1 = applyAiMortalWounds(eu, mw1, C, A);
                radNotes.push(eu.label + ' (' + r0 + ' \u2192 ' + lost1 + ' MW)');
              }
            } else if (r0 >= 3) {
              var lost2 = applyAiMortalWounds(eu, 1, C, A);
              var b1 = R.r6 ? R.r6() : 3, b2 = R.r6 ? R.r6() : 3;
              var ldNeed = R.Ldn ? R.Ldn(eu, C) : 7;
              if ((b1 + b2) < ldNeed) patchUnit(eu, A, { bs: true });
              radNotes.push(eu.label + ' (' + r0 + ' \u2192 ' + lost2 + ' MW' + ((b1 + b2) < ldNeed ? ' & Battle-shocked!' : '') + ')');
            }
          });
          dice.push({ l: 'Rad-' + (round === 1 ? 'Bombardment' : 'Fallout') + ' (1D6 per unit in enemy DZ)', v: radRolls });
          if (radNotes.length) lines.push('Rad-' + (round === 1 ? 'Bombardment' : 'Fallout') + ': ' + radNotes.join('; ') + '.');
        }
      }

      // 8. Cohort Cybernetica: Auto-divinatory Targeting (1 CP -> BS 3+ & [IGNORES COVER])
      if (hasDet(side, 'Cohort Cybernetica') && side.autoDivUsedRound !== round && ((C.cp && C.cp[C.p]) || 0) >= 2) {
        var bestCybVeh = mine
          .filter(function (u) {
            return /\b(Legio Cybernetica|Vehicle)\b/i.test(u.kw || '') && !u.bs &&
              (R.WPof ? R.WPof(u, C) : []).some(function (w) { return w.t === 'r' && R.usable && R.usable(w); }) &&
              enemies.some(function (e) { return G.los && G.los(u, e, curT, C.terrain); });
          })
          .sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0];
        if (bestCybVeh) {
          var sp = spendAiStratWithTether(bestCybVeh, 'auto_div', 1, C, A);
          if (sp.ok) {
            patchUnit(bestCybVeh, A, { admAutoDivRound: round });
            patchSide(C, A, { autoDivUsedRound: round });
            lines.push('Auto-divinatory Targeting (1 CP): ' + bestCybVeh.label + ' sets ranged BS to 3+ & gains [IGNORES COVER]!' + sp.note);
          }
        }
      }

      // 9. Cybernetica Datasmith: Battle Protocols on Kastelan Robots (2D6 Ld 7+)
      mine.filter(function (u) {
        return u.name === 'Kastelan Robots' && u.ldr === 'Cybernetica Datasmith' && u.kastelanProtoRound !== round;
      }).forEach(function (kb) {
        var d1 = R.r6 ? R.r6() : 4, d2 = R.r6 ? R.r6() : 4;
        var ldNeed = R.Ldn ? R.Ldn(kb, C) : 7;
        var pass = (d1 + d2) >= ldNeed;
        var hasHeavyRanged = (R.WPof ? R.WPof(kb, C) : []).some(function (w) { return w.t === 'r' && /Phosphor/i.test(w.n || ''); });
        var nearDist = AI.minEnemyDist ? AI.minEnemyDist(kb, C) : 99;
        var wantProto = nearDist <= 14 ? 'conqueror' : (hasHeavyRanged ? 'protector' : 'aegis');
        dice.push({ l: 'Datasmith Battle Protocols 2D6 (' + kb.label + ')', v: [d1, d2], ok: pass });
        if (pass) {
          patchUnit(kb, A, { kastelanProtocol: wantProto, kastelanProtoRound: round });
          lines.push('Battle Protocols (' + kb.label + '): passed Ld (' + (d1 + d2) + ') \u2192 enters ' + wantProto.toUpperCase() + ' Protocol!');
        } else {
          patchUnit(kb, A, { kastelanProtoRound: round });
        }
      });

      // 10. Tech-Priest Enginseer: Omnissiah's Blessing (Heal D3 W + grant 5+ Feel No Pain to Vehicle within 3")
      mine.filter(function (u) {
        return /Enginseer/i.test(u.ldr || u.name || '') && u.admRepTurn !== curT;
      }).forEach(function (eng) {
        var nearVehs = mine
          .filter(function (v) { return /\bVehicle\b/i.test(v.kw || '') && (!R.edU || R.edU(eng, v, C) <= 3 + 1e-9); })
          .sort(function (a, b) {
            var da = AI.dmgOf ? AI.dmgOf(a) : 0, db = AI.dmgOf ? AI.dmgOf(b) : 0;
            return (db * 30 + (b.cost || 0)) - (da * 30 + (a.cost || 0));
          });
        var v = nearVehs[0];
        if (!v) return;
        var h = R.rx ? R.rx('D3').t : 2;
        var nextModels = (v.models || []).slice();
        var healed = 0;
        if (nextModels[0]) {
          var m0 = nextModels[0];
          var mxW = m0.mx != null ? m0.mx : (R.Wof ? R.Wof(v, 0) : 11);
          var curW = m0.w != null ? m0.w : mxW;
          healed = Math.min(h, Math.max(0, mxW - curW));
          nextModels[0] = Object.assign({}, m0, { w: curW + healed });
        }
        patchUnit(v, A, { models: nextModels, admEngFnp: curT });
        patchUnit(eng, A, { admRepTurn: curT });
        lines.push("Omnissiah's Blessing (" + eng.label + ' \u2192 ' + v.label + '): ' + (healed > 0 ? ('heals ' + healed + 'W and ') : '') + 'grants Feel No Pain 5+!');
      });

      // 11. Skitarii Marshal: Servo-skull Uplink (once/battle clear Battle-shock)
      mine.filter(function (u) {
        return (u.name === 'Skitarii Marshal' || u.ldr === 'Skitarii Marshal') && u.bs && !u.servoSkullUsed;
      }).forEach(function (mu) {
        patchUnit(mu, A, { servoSkullUsed: true, bs: false });
        lines.push('Servo-skull Uplink (' + mu.label + '): clears Battle-shock!');
      });

      return { lines: lines, dice: dice };
    },

    // Move Battleline Skitarii FIRST so their 6" Doctrina Network anchors are established before Breachers/Hastarii/Onagers move!
    moveOrder: function (a, b) {
      var aBl = isBattleline(a) ? 0 : (/^(Kataphron|Hastarii|Onager|Sicarian Ruststalkers)/.test(a.name || '') ? 1 : (/^(Belisarius Cawl|Thulia Ghuld|Tech-Priest Enginseer)$/.test(a.name || '') ? 2 : 1));
      var bBl = isBattleline(b) ? 0 : (/^(Kataphron|Hastarii|Onager|Sicarian Ruststalkers)/.test(b.name || '') ? 1 : (/^(Belisarius Cawl|Thulia Ghuld|Tech-Priest Enginseer)$/.test(b.name || '') ? 2 : 1));
      return aBl !== bBl ? aBl - bBl : 0;
    },

    // Tether Kataphron Breachers / Hastarii / Ruststalkers / Onagers within 6" of Battleline & keep Cawl/Thulia/Enginseer in 3" Lone Op!
    filterMoveCandidates: function (u, cand, state, C) {
      var AI = ai();
      if (!cand || cand.length <= 1 || !AI.findAuraModels || !AI.keepWithinAura) return cand;

      if (u.name === 'Tech-Priest Enginseer' && !u.ldr) {
        var vehModels = AI.findAuraModels(C, u.p, function (z) { return /\bVehicle\b/i.test(z.kw || ''); }, state.cur, u.id);
        return AI.keepWithinAura(u, cand, state, vehModels, 2.9, 2.8);
      }
      if (u.name === 'Belisarius Cawl' || u.name === 'Thulia Ghuld') {
        var allyModels = AI.findAuraModels(C, u.p, function () { return true; }, state.cur, u.id);
        return AI.keepWithinAura(u, cand, state, allyModels, 2.9, 2.2);
      }
      if (!isBattleline(u) && /^(Kataphron Breachers|Hastarii Fusiliers|Hastarii Exterminators|Sicarian Ruststalkers|Onager Dunecrawler|Kataphron Destroyers)$/.test(u.name || '')) {
        var blModels = AI.findAuraModels(C, u.p, isBattleline, state.cur, u.id);
        var maxDetour = u.name === 'Kataphron Breachers' ? 2.6 : 1.9;
        return AI.keepWithinAura(u, cand, state, blModels, 5.9, maxDetour);
      }
      return cand;
    },

    // Ordered Fall Back for Ironstrider Ballistarii & Adaptive Tactics units (or Haloscreed Guided Retreat / Cybernetica Machine Superiority)
    wantsFallBack: function (u, engEnemies, C) {
      var R = rules();
      if (!u || /^(Kastelan Robots|Sydonian Dragoons with Taser Lances|Sicarian Ruststalkers|Fulgurite Electro-Priests|Thulia Ghuld|Belisarius Cawl)$/.test(u.name || '')) {
        return false;
      }
      var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
      if (mvMod.canShootAfterFallBack || mvMod.fallBackShoot) {
        return { note: u.label + ' executes Ordered Fall Back to bring ranged weapons back online!' };
      }
      return false;
    },

    // End of Movement: Aggressive Impulse (Skorpius Dunerider Assault Disembark) & Archaeopter Fusilave Bomb Rack
    onEndOfMovement: function (cur, C, A) {
      var R = rules();
      var side = (C.arm && C.arm[C.p]) || {};
      var curT = C.tNo;
      var curCtx = Object.assign({}, C, { all: cur });
      var lines = [], dice = [];

      // Archaeopter Fusilave: Bomb Rack (6D6, 4+ = 1 MW vs enemy within 12" after Normal Move)
      (C.units || []).filter(function (u) {
        return u && u.p === C.p && u.status === 'placed' && u.name === 'Archaeopter Fusilave' &&
          u.mv && u.mv.type === 'Normal' && u.fusilaveBombTurn !== curT;
      }).forEach(function (fus) {
        var nearEn = (C.units || []).filter(function (e) {
          return e && e.p !== C.p && e.status === 'placed' && (e.models || []).length &&
            (!R.edU || R.edU(fus, e, curCtx) <= 12 + 1e-9);
        }).sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0];
        if (!nearEn) return;
        var rolls = [], mws = 0;
        for (var k = 0; k < 6; k++) {
          var v = R.r6 ? R.r6() : 4;
          rolls.push(v);
          if (v >= 4) mws++;
        }
        patchUnit(fus, A, { fusilaveBombTurn: curT });
        var lost = mws > 0 ? applyAiMortalWounds(nearEn, mws, C, A) : 0;
        dice.push({ l: 'Bomb Rack 6D6 (' + fus.label + ' \u2192 ' + nearEn.label + ')', v: rolls });
        lines.push('Bomb Rack (' + fus.label + '): drops seismic bombs on ' + nearEn.label + ' (' + lost + ' Mortal Wounds)!');
      });

      // Haloscreed Guided Retreat (1 CP) if a high-value gunline unit had to Fall Back
      if (hasDet(side, 'Haloscreed Battle Clade') && ((C.cp && C.cp[C.p]) || 0) >= 2) {
        var fbGun = (C.units || []).find(function (u) {
          return u && u.p === C.p && u.status === 'placed' && u.mv && u.mv.type === 'Fall Back' &&
            (u.cost || 0) >= 120 && u.admFallBackShootTurn !== curT;
        });
        if (fbGun) {
          var spGr = spendAiStratWithTether(fbGun, 'guid_ret', 1, C, A);
          if (spGr.ok) {
            patchUnit(fbGun, A, { admFallBackShootTurn: curT, admFallBackChargeTurn: curT });
            lines.push('Guided Retreat (1 CP): ' + fbGun.label + ' may Shoot & Charge after Falling Back!' + spGr.note);
          }
        }
      }

      return { lines: lines, dice: dice };
    },

    // Servitor Battleclade: Network Override lets it Cleanse AND still Shoot!
    cleanseOpts: function () {
      return {
        canShootAfter: function (u) {
          return !!(u && u.name === 'Servitor Battleclade' && isLedByTechPriest(u));
        },
        keepShootNote: ' (Network Override: Servitor Battleclade may still shoot!)'
      };
    },

    canCleanse: function (u) {
      if (!u) return false;
      if (u.name === 'Servitor Battleclade' && isLedByTechPriest(u)) return true;
      return (u.cost || 0) <= 115 && !/^(Kataphron|Kastelan|Skorpius Disintegrator|Onager|Belisarius Cawl|Thulia Ghuld)/.test(u.name || '');
    },

    // Start of Shooting: Thulia Ghuld's Secutor of Olympus (12" vs enemy Vehicle -> 2+ deals D3+1 MW)
    beforeShoot: function (C, A) {
      var R = rules(), AI = ai();
      var curT = C.tNo;
      var thulia = (C.units || []).find(function (u) {
        return u && u.p === C.p && u.status === 'placed' && (u.models || []).length &&
          u.name === 'Thulia Ghuld' && u.secutorTurn !== curT;
      });
      if (!thulia) return false;

      var veh12 = (C.units || []).filter(function (e) {
        return e && e.p !== C.p && e.status === 'placed' && (e.models || []).length &&
          /\bVehicle\b/i.test(e.kw || '') && (!R.edU || R.edU(thulia, e, C) <= 12 + 1e-9);
      }).sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })[0];
      if (!veh12) return false;

      var roll = R.r6 ? R.r6() : 4;
      patchUnit(thulia, A, { secutorTurn: curT });
      var rawMw = roll >= 2 ? ((R.rx ? R.rx('D3').t : 2) + 1) : 0;
      var lost = rawMw > 0 ? applyAiMortalWounds(veh12, rawMw, C, A) : 0;
      var msg = 'Secutor of Olympus (Thulia Ghuld \u2192 ' + veh12.label + '): rolled ' + roll +
        (rawMw > 0 ? (' (2+) \u2192 ' + lost + ' Mortal Wound(s)!') : ' (1 = no effect).');
      if (A && A.say) A.say((AI.pl ? AI.pl(C.p) : 'Player B') + ': ' + msg);
      if (A && A.aiR) return A.aiR('Secutor of Olympus: Thulia Ghuld', [msg], [{ l: 'Secutor 1D6 (2+)', v: [roll], ok: roll >= 2 }]);
      return true;
    },

    // Target Priority: Fire Skorpius Duneriders FIRST to apply Fire Support, and focus Cawl's Machine Vengeance quarry!
    scoreShoot: function (c, score, C) {
      if (!c || !(score > 0)) return score;
      var side = (C.arm && C.arm[C.p]) || {};
      var u = (C.units || []).find(function (z) { return z.id === c.uid; });
      var t = (C.units || []).find(function (z) { return z.id === c.tid; });
      if (!u || !t) return score;

      var out = score;
      if (side.cawlCanticle === 'vengeance' && side.machineVengeanceTargetId === t.id) {
        out *= 1.18;
      }
      if (u.name === 'Skorpius Dunerider' && u.fireSupportShotTurn !== C.tNo && t.admFireSupportTurn !== C.tNo) {
        var hasDisembarkedShooter = (C.units || []).some(function (du) {
          return du && du.p === u.p && du.status === 'placed' && du.dis && !(du.shot && du.shot.length);
        });
        if (hasDisembarkedShooter) out *= 2.4;
      }
      return out;
    },

    // Apply Fire Support, Dread Snipers & Electro-infusion markers automatically when those units shoot
    onBeforeUnitShoot: function (u, t, w, C, A) {
      if (!u || !t) return;
      var R = rules(), AI = ai();
      var curT = C.tNo;

      if (u.name === 'Skorpius Dunerider' && u.fireSupportShotTurn !== curT) {
        patchUnit(u, A, { fireSupportShotTurn: curT });
        patchUnit(t, A, { admFireSupportTurn: curT });
        if (A && A.say) A.say((AI.pl ? AI.pl(C.p) : 'Player B') + ': Fire Support (' + u.label + ') marks ' + t.label + ' for disembarked Wound re-rolls!');
      }
      if (u.name === 'Sydonian Skatros' && u.skatrosDreadTurn !== curT) {
        var d1 = R.r6 ? R.r6() : 3, d2 = R.r6 ? R.r6() : 3;
        var ldNeed = R.Ldn ? R.Ldn(t, C) : 7;
        patchUnit(u, A, { skatrosDreadTurn: curT });
        if ((d1 + d2) < ldNeed) {
          patchUnit(t, A, { bs: true });
          if (A && A.say) A.say((AI.pl ? AI.pl(C.p) : 'Player B') + ': Dread Snipers (' + u.label + ') Battle-shocks ' + t.label + ' (' + (d1 + d2) + ' vs Ld ' + ldNeed + '+)!');
        }
      }
      if (u.name === 'Corpuscarii Electro-Priests' && u.electroInfuseTurn !== curT && /\b(Infantry|Mounted)\b/i.test(t.kw || '')) {
        patchUnit(u, A, { electroInfuseTurn: curT });
        patchUnit(t, A, { shakenUntil: curT + 1 });
        if (A && A.say) A.say((AI.pl ? AI.pl(C.p) : 'Player B') + ': Electro-infusion (' + u.label + ') shakes ' + t.label + ' (-2" Move & -2" Charge)!');
      }
    },

    // Fight Phase: Counter-Offensive, Dominus Data-spike, Manipulus 4++ Shield, Sulphurhounds Line-breakers & Luminen Fulgurite Regen
    beforeFight: function (C, A) {
      var AI = ai(), R = rules(), G = geo();
      var curT = C.tNo;

      if (AI.tryCounterOffensive && AI.tryCounterOffensive(C, A, { announce: true })) return true;

      // Serberys Sulphurhounds: Line-breakers on Charge (2+ within 6" of Battleline, 4+ otherwise)
      var hounds = (C.units || []).find(function (u) {
        return u && u.p === C.p && u.status === 'placed' && u.chg &&
          u.name === 'Serberys Sulphurhounds' && u.sulphurChargeTurn !== curT &&
          R.engU && R.engU(u, C).length > 0;
      });
      if (hounds) {
        var tgtH = R.engU(hounds, C)[0];
        var inNet = hasFriendlyBattlelineWithin6(hounds, C);
        var needH = inNet ? 2 : 4;
        var cntH = (hounds.models || []).filter(function (m) {
          return m.placed !== false && (tgtH.models || []).some(function (em) { return em.placed !== false && G.inER && G.inER(m, em); });
        }).length || 1;
        var rollsH = [], mwsH = 0;
        for (var i = 0; i < cntH; i++) {
          var rh = R.r6 ? R.r6() : 4;
          rollsH.push(rh);
          if (rh >= needH) mwsH++;
        }
        patchUnit(hounds, A, { sulphurChargeTurn: curT });
        var lostH = mwsH > 0 ? applyAiMortalWounds(tgtH, mwsH, C, A) : 0;
        var msgH = 'Line-breakers (' + hounds.label + ' \u2192 ' + tgtH.label + '): rolled ' + cntH + 'D6 (' + needH + '+) \u2192 ' + lostH + ' Mortal Wound(s)!';
        if (A && A.say) A.say((AI.pl ? AI.pl(C.p) : 'Player B') + ': ' + msgH);
        if (A && A.aiR) return A.aiR('Line-breakers: ' + hounds.label, [msgH], [{ l: 'Line-breakers (' + needH + '+)', v: rollsH }]);
        return true;
      }

      // Tech-Priest Dominus: Data-spike vs engaged Vehicle (2+ leading Kataphrons, 4+ otherwise -> D3 MW)
      var domU = (C.units || []).find(function (u) {
        return u && u.p === C.p && u.status === 'placed' && (u.name === 'Tech-Priest Dominus' || u.ldr === 'Tech-Priest Dominus') &&
          u.dataSpikeTurn !== curT && R.engU && R.engU(u, C).some(function (e) { return /\bVehicle\b/i.test(e.kw || ''); });
      });
      if (domU) {
        var ev = R.engU(domU, C).find(function (e) { return /\bVehicle\b/i.test(e.kw || ''); });
        var dsNeed = /\bKataphron\b/i.test(domU.kw || '') ? 2 : 4;
        var dsRoll = R.r6 ? R.r6() : 4;
        patchUnit(domU, A, { dataSpikeTurn: curT });
        var rawDs = dsRoll >= dsNeed ? (R.rx ? R.rx('D3').t : 2) : 0;
        var lostDs = rawDs > 0 ? applyAiMortalWounds(ev, rawDs, C, A) : 0;
        var msgDs = 'Data-spike (' + domU.label + ' \u2192 ' + ev.label + '): rolled ' + dsRoll + ' (' + dsNeed + '+) \u2192 ' + (rawDs > 0 ? (lostDs + ' Mortal Wound(s)!') : 'no effect.');
        if (A && A.say) A.say((AI.pl ? AI.pl(C.p) : 'Player B') + ': ' + msgDs);
        if (A && A.aiR) return A.aiR('Data-spike: ' + domU.label, [msgDs], [{ l: 'Data-spike 1D6 (' + dsNeed + '+)', v: [dsRoll], ok: dsRoll >= dsNeed }]);
        return true;
      }

      return false;
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      var AI = ai();
      if ((u.name === 'Tech-Priest Manipulus' || u.ldr === 'Tech-Priest Manipulus') && !u.manipulus4ppUsed && (t.cost || 0) >= 120) {
        patchUnit(u, A, { manipulus4ppUsed: true, admManipulus4ppTurn: C.tNo });
        if (A && A.say) A.say((AI.pl ? AI.pl(C.p) : 'Player B') + ': Defend the Divine Work (' + u.label + ') activates 4+ Invulnerable Save!');
      }
      if (AI.tryEpicChallenge) AI.tryEpicChallenge(u, t, best, C, A, { minCp: 2 });
    },

    afterFight: function (C, A) {
      var AI = ai(), R = rules();
      var side = (C.arm && C.arm[C.p]) || {};
      if (!hasDet(side, 'Luminen Auto-choir')) return false;
      var curT = C.tNo;
      var fulg = (C.units || []).find(function (u) {
        return u && u.p === C.p && u.status === 'placed' && u.name === 'Fulgurite Electro-Priests' &&
          u.fought && u.luminenHealTurn !== curT &&
          AI.bgAliveOf && AI.bgStartOf && AI.bgAliveOf(u) < AI.bgStartOf(u);
      });
      if (!fulg) return false;
      var want = Math.min(R.rx ? R.rx('D3').t : 2, AI.bgStartOf(fulg) - AI.bgAliveOf(fulg));
      var refM = (fulg.models || []).find(function (m) { return !m.ld; }) || fulg.models[0];
      if (!refM || !(want > 0)) return false;
      var r0 = refM.r || 0.63;
      var added = [];
      for (var k = 0; k < want; k++) {
        var ang = (k * 72 + 18) * Math.PI / 180;
        added.push(Object.assign({}, refM, {
          id: fulg.id + '-lum' + curT + '_' + k,
          n: fulg.name + ' (Restored)',
          ld: false,
          placed: true,
          x: Math.min(C.board.W - r0, Math.max(r0, refM.x + Math.cos(ang) * (r0 * 2.2))),
          y: Math.min(C.board.H - r0, Math.max(r0, refM.y + Math.sin(ang) * (r0 * 2.2))),
          w: 1,
          mx: 1
        }));
      }
      patchUnit(fulg, A, { luminenHealTurn: curT, models: (fulg.models || []).concat(added) });
      var msg = 'Cyber-Static Canticles: restores ' + added.length + ' fallen Fulgurite Electro-Priest(s) to ' + fulg.label + '!';
      if (A && A.say) A.say((AI.pl ? AI.pl(C.p) : 'Player B') + ': ' + msg);
      if (A && A.aiR) return A.aiR('Cyber-Static Canticles', [msg], []);
      return true;
    }
  };

  var profilesWithDefault = Object.assign({ default: PROFILES['haloscreed-clade'] }, PROFILES);

  WH.registerFactionAI('admech', {
    profiles: profilesWithDefault,
    hooks: hooks
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
