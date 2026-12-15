// js/ai/orks.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }
  function rules() { return WH.rules || {}; }
  function data() { return WH.data || {}; }

  /* ============================================================================
   * 1. ORKS COMPETITIVE UNIT BUCKETS
   * Role tables are registered centrally by js/factions/orks.js.
   * Keep Kill Rig & Hunta Rig as 'hybrid' so Monster Transports can Charge!
   * ============================================================================ */

  if (WH.factions && WH.factions.orcs && WH.factions.orcs.aiRole) {
    WH.factions.orcs.aiRole['Kill Rig'] = 'hybrid';
    WH.factions.orcs.aiRole['Hunta Rig'] = 'hybrid';
  }

  var SCALPEL_RE = /^(Ghazghkull Thraka|Mozrog Skragbad|Beastboss on Squigosaur|Nobz|Meganobz|Breaka Boyz|Squighog Boyz|Warboss|Warboss in Mega Armour|Beastboss|Deff Dread|Gorkanaut|Morkanaut|Stompa|Kill Rig|Hunta Rig)$/;
  var PRIORITY_CARGO_RE = /^(Ghazghkull Thraka|Meganobz|Nobz|Breaka Boyz|Warboss in Mega Armour|Big Mek in Mega Armour)$/;
  var TRADE_WAVE_RE = /^(Boyz Mob|Beast Snagga Boyz|Warbikers|Kommandos|Boss Snikrot|Stormboyz|Deffkoptas|Wartrakks|Burna Boyz|Gretchin)$/;
  var ANTI_TANK_MELEE_RE = /^(Breaka Boyz|Beast Snagga Boyz|Squighog Boyz|Mozrog Skragbad|Beastboss on Squigosaur|Beastboss|Ghazghkull Thraka|Meganobz|Nobz|Deff Dread|Gorkanaut|Morkanaut|Stompa|Kill Rig)$/;
  var ANTI_TANK_SHOOT_RE = /^(Tankbustas|Mek Gunz|Big Mek with Shokk Attack Gun|Killa Kans|Megatrakk Scrapjet|Deffkoptas|Morkanaut|Stompa|Big'ed Bossbunka)$/;
  var BEAST_SNAGGA_INF_RE = /^(Beast Snagga Boyz|Beastboss|Painboss|Wurrboy)$/;
  var REAL_SHOOTERS_RE = /^(Lootas|Tankbustas|Flash Gitz|Big Mek with Shokk Attack Gun|Big Mek Dakkarig|Mek Gunz|Rukkatrukk Squigbuggies|Gunwagon|Burna Boyz|Killa Kans|Morkanaut|Gorkanaut|Stompa|Dakkajet|Burna-bommer|Blitza-bommer|Nazdreg)$/;
  var ASSAULT_TRANSPORT_RE = /^(Battlewagon|Gorkanaut|Morkanaut|Stompa)$/;
  var RIG_TRANSPORT_RE = /^(Kill Rig|Hunta Rig)$/;
  var PLUS_ONE_CHARGE_RE = /^(Breaka Boyz|Beastboss on Squigosaur)$/;

  /* ============================================================================
   * 2. COMPETITIVE HUMAN-STYLE AI PROFILES (ALL 11 DETACHMENTS COVERED)
   * ============================================================================ */

  var greenTideProfile = {
    label: 'Green Tide & War Horde (2-Wave Pressure & Sticky Flood)',
    preferredDetachments: ['Green Tide', 'War Horde'],
    roleWeights: { melee: 1.45, hybrid: 1.2, transport: 1.25, screen: 1.1, gunline: 0.78, artillery: 0.75, aircraft: 0.9 },
    advanceBias: 1.45,
    stageInCover: 1.05,
    objectiveBias: 1.3,
    deploy: {
      preferRuinsFor: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Big Mek with Shokk Attack Gun', 'Nobz', 'Breaka Boyz'],
      reservesUnits: ['Stormboyz', 'Deffkoptas'],
      screenUnits: ['Gretchin', 'Runtherd', 'Kommandos', 'Boss Snikrot'],
      backlineUnits: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Mek Gunz', 'Big Mek with Shokk Attack Gun'],
      forwardUnits: ['Boyz Mob', 'Beast Snagga Boyz', 'Nobz', 'Meganobz', 'Breaka Boyz', 'Ghazghkull Thraka', 'Warboss', 'Warboss in Mega Armour', 'Painboy', 'Trukk', 'Battlewagon', 'Gorkanaut', 'Warbikers'],
      transportPairs: {
        Battlewagon: ['Ghazghkull Thraka', 'Meganobz', 'Nobz', 'Breaka Boyz', 'Warboss in Mega Armour', 'Boyz Mob'],
        Gorkanaut: ['Nobz', 'Meganobz', 'Breaka Boyz', 'Warboss in Mega Armour', 'Warboss'],
        Morkanaut: ['Meganobz', 'Flash Gitz', 'Breaka Boyz', 'Big Mek in Mega Armour'],
        Stompa: ['Boyz Mob', 'Nobz', 'Meganobz', 'Ghazghkull Thraka'],
        'Kill Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Wurrboy'],
        'Hunta Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Wurrboy'],
        Trukk: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Boyz Mob', 'Burna Boyz', 'Flash Gitz', 'Warboss', 'Warboss in Mega Armour', 'Big Mek in Mega Armour', 'Painboy', 'Bigboss', 'Bannernob']
      }
    },
    command: {
      prioritizeGretchinHomeObjective: true, riledUpMaxEnemyDist: 20, riledUpDefensiveSave: true,
      riledUpTargets: ['Boyz Mob', 'Beast Snagga Boyz', 'Nobz', 'Meganobz', 'Breaka Boyz', 'Burna Boyz', 'Kommandos', 'Squighog Boyz', 'Warbikers']
    },
    movement: {
      disembarkEnemyDist: 12, riledUpDisembarkDist: 16, battlewagonAssaultDisembarkDist: 13,
      advanceInfantryAboveDist: 8, rerollAdvanceMax: 3, stageInRuinsAboveDist: 10, holdFiringDeckUntilDist: 22, ghazAuraRange: 6, aggressiveDeepStrikeRound: 2
    },
    shooting: { focusObjectivesMultiplier: 3.4, clearScreensMultiplier: 1.45, targetPriority: ['Infantry', 'Battleline', 'Character', 'Vehicle', 'Monster'] },
    charge: {
      greenTideMaxDist: 11, defaultMaxDist: 10, maxChargeDist: 11,
      priorityOrder: ['Warboss in Mega Armour', 'Ghazghkull Thraka', 'Mozrog Skragbad', 'Breaka Boyz', 'Meganobz', 'Nobz', 'Warboss', 'Beastboss', 'Squighog Boyz', 'Boyz Mob', 'Beast Snagga Boyz', 'Stormboyz']
    }
  };

  var bullyBoyzProfile = {
    label: 'Bully Boyz & Wreckas (Elite Scalpels & Assault Wagons)',
    preferredDetachments: ['Bully Boyz', 'Brute Bosses', 'Wreckas'],
    roleWeights: { melee: 1.5, hybrid: 1.25, transport: 1.3, screen: 1.0, gunline: 0.85, artillery: 0.75, aircraft: 0.85 },
    advanceBias: 1.35,
    stageInCover: 1.15,
    objectiveBias: 1.15,
    deploy: {
      preferRuinsFor: ['Nobz', 'Meganobz', 'Breaka Boyz', 'Tankbustas', 'Flash Gitz', 'Lootas'],
      reservesUnits: ['Stormboyz', 'Deffkoptas'],
      screenUnits: ['Gretchin', 'Runtherd', 'Kommandos'],
      backlineUnits: ['Tankbustas', 'Lootas', 'Mek Gunz', 'Big Mek with Shokk Attack Gun'],
      forwardUnits: ['Ghazghkull Thraka', 'Warboss in Mega Armour', 'Warboss', 'Meganobz', 'Nobz', 'Breaka Boyz', 'Battlewagon', 'Trukk', 'Gorkanaut', 'Morkanaut'],
      transportPairs: {
        Battlewagon: ['Ghazghkull Thraka', 'Meganobz', 'Nobz', 'Breaka Boyz', 'Warboss in Mega Armour'],
        Gorkanaut: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Warboss in Mega Armour'],
        Morkanaut: ['Meganobz', 'Breaka Boyz', 'Big Mek in Mega Armour', 'Flash Gitz'],
        Stompa: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Ghazghkull Thraka'],
        'Kill Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss'],
        'Hunta Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss'],
        Trukk: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Tankbustas', 'Warboss', 'Warboss in Mega Armour', 'Big Mek in Mega Armour', 'Painboy', 'Boyz Mob']
      }
    },
    command: {
      prioritizeGretchinHomeObjective: true, riledUpMaxEnemyDist: 21, riledUpDefensiveSave: true,
      riledUpTargets: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Boyz Mob', 'Beast Snagga Boyz', 'Flash Gitz']
    },
    movement: {
      disembarkEnemyDist: 12, riledUpDisembarkDist: 16, battlewagonAssaultDisembarkDist: 13,
      advanceInfantryAboveDist: 8, rerollAdvanceMax: 3, stageInRuinsAboveDist: 9, holdFiringDeckUntilDist: 24, ghazAuraRange: 6, aggressiveDeepStrikeRound: 2
    },
    shooting: { focusObjectivesMultiplier: 3.1, clearScreensMultiplier: 1.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
    charge: {
      greenTideMaxDist: 11, defaultMaxDist: 10, maxChargeDist: 11,
      priorityOrder: ['Warboss in Mega Armour', 'Ghazghkull Thraka', 'Breaka Boyz', 'Meganobz', 'Nobz', 'Warboss', 'Deff Dread', 'Boyz Mob']
    }
  };

  var dreadMobProfile = {
    label: 'Dread Mob & Dakka (Walkers, Nauts & Mek Support)',
    preferredDetachments: ['Dread Mob', 'Madcap Meks', 'Shoota Boyz'],
    roleWeights: { gunline: 1.35, hybrid: 1.3, transport: 1.1, melee: 1.15, screen: 1.05, artillery: 1.25, aircraft: 0.95 },
    advanceBias: 0.9,
    stageInCover: 1.15,
    objectiveBias: 1.05,
    deploy: {
      preferRuinsFor: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Big Mek with Shokk Attack Gun', 'Nazdreg'],
      reservesUnits: ['Stormboyz', 'Deffkoptas'],
      screenUnits: ['Gretchin', 'Runtherd', 'Zodgrod Wortsnagga'],
      backlineUnits: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Mek Gunz', 'Big Mek with Shokk Attack Gun', 'Gunwagon', "Big'ed Bossbunka"],
      forwardUnits: ['Stompa', 'Gorkanaut', 'Morkanaut', 'Deff Dread', 'Killa Kans', 'Big Mek Dakkarig', 'Battlewagon', 'Trukk', 'Meganobz', 'Mek', 'Boyz Mob'],
      transportPairs: {
        Gorkanaut: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Big Mek in Mega Armour'],
        Morkanaut: ['Meganobz', 'Flash Gitz', 'Big Mek in Mega Armour', 'Nazdreg'],
        Stompa: ['Meganobz', 'Flash Gitz', 'Boyz Mob', 'Mek'],
        Battlewagon: ['Meganobz', 'Flash Gitz', 'Tankbustas', 'Big Mek in Mega Armour'],
        Trukk: ['Flash Gitz', 'Tankbustas', 'Lootas', 'Burna Boyz', 'Meganobz', 'Nobz', 'Breaka Boyz', 'Boyz Mob', 'Mek'],
        "Big'ed Bossbunka": ['Flash Gitz', 'Lootas', 'Tankbustas']
      }
    },
    command: {
      prioritizeGretchinHomeObjective: true, riledUpMaxEnemyDist: 20, riledUpDefensiveSave: true,
      riledUpTargets: ['Meganobz', 'Flash Gitz', 'Tankbustas', 'Lootas', 'Boyz Mob', 'Nobz', 'Breaka Boyz']
    },
    movement: {
      escortVehiclesWithMekWithin: 3, disembarkEnemyDist: 11, riledUpDisembarkDist: 14, battlewagonAssaultDisembarkDist: 12,
      advanceInfantryAboveDist: 10, rerollAdvanceMax: 3, stageInRuinsAboveDist: 10, holdFiringDeckUntilDist: 24,
      kiteGunlineBelowDist: 10, kiteArtilleryBelowDist: 12, ghazAuraRange: 6, aggressiveDeepStrikeRound: 2
    },
    shooting: { focusObjectivesMultiplier: 2.9, clearScreensMultiplier: 1.25, targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry'] },
    charge: {
      greenTideMaxDist: 10, defaultMaxDist: 9, maxChargeDist: 10,
      priorityOrder: ['Stompa', 'Gorkanaut', 'Morkanaut', 'Deff Dread', 'Killa Kans', 'Ghazghkull Thraka', 'Warboss in Mega Armour', 'Meganobz', 'Breaka Boyz', 'Nobz']
    }
  };

  var squigStampedeProfile = {
    label: 'Da Big Hunt & Kult of Speed (Fast Monster-Hunter Stampede)',
    preferredDetachments: ['Da Big Hunt', 'Kult of Speed'],
    roleWeights: { melee: 1.45, hybrid: 1.3, transport: 1.35, screen: 0.95, gunline: 0.85, artillery: 0.7, aircraft: 1.05 },
    advanceBias: 1.55,
    stageInCover: 0.8,
    objectiveBias: 1.15,
    deploy: {
      preferRuinsFor: ['Lootas', 'Tankbustas', 'Flash Gitz'],
      reservesUnits: ['Deffkoptas', 'Stormboyz'],
      screenUnits: ['Gretchin', 'Runtherd', 'Kommandos'],
      backlineUnits: ['Rukkatrukk Squigbuggies', 'Lootas', 'Tankbustas', 'Mek Gunz'],
      forwardUnits: ['Mozrog Skragbad', 'Beastboss on Squigosaur', 'Squighog Boyz', 'Kill Rig', 'Hunta Rig', 'Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Deffkilla Wartrike', 'Warbikers', 'Wartrakks', 'Megatrakk Scrapjet', 'Warbuggies', 'Trukk', 'Battlewagon'],
      transportPairs: {
        'Kill Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Wurrboy'],
        'Hunta Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Wurrboy'],
        Battlewagon: ['Nobz', 'Meganobz', 'Breaka Boyz', 'Ghazghkull Thraka', 'Warboss in Mega Armour'],
        Trukk: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Boyz Mob', 'Warboss', 'Painboy']
      }
    },
    command: {
      prioritizeGretchinHomeObjective: true, riledUpMaxEnemyDist: 22, riledUpDefensiveSave: true,
      riledUpTargets: ['Squighog Boyz', 'Beast Snagga Boyz', 'Warbikers', 'Nobz', 'Boyz Mob', 'Meganobz', 'Breaka Boyz']
    },
    movement: {
      advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, riledUpDisembarkDist: 16, battlewagonAssaultDisembarkDist: 13,
      advanceInfantryAboveDist: 7, rerollAdvanceMax: 3, stageInRuinsAboveDist: 12, holdFiringDeckUntilDist: 20, ghazAuraRange: 6, aggressiveDeepStrikeRound: 2
    },
    shooting: { focusObjectivesMultiplier: 2.8, clearScreensMultiplier: 1.4, targetPriority: ['Monster', 'Vehicle', 'Transport', 'Character', 'Infantry'] },
    charge: {
      greenTideMaxDist: 11, defaultMaxDist: 11, maxChargeDist: 12,
      priorityOrder: ['Mozrog Skragbad', 'Beastboss on Squigosaur', 'Squighog Boyz', 'Deffkilla Wartrike', 'Kill Rig', 'Hunta Rig', 'Beastboss', 'Beast Snagga Boyz', 'Warbikers', 'Ghazghkull Thraka', 'Breaka Boyz', 'Nobz']
    }
  };

  var runtSwarmProfile = {
    label: 'Runt Swarm (Grot Flood, Kans & Objective Denial)',
    preferredDetachments: ['Runt Swarm'],
    roleWeights: { screen: 1.4, hybrid: 1.3, artillery: 1.3, gunline: 1.15, melee: 1.05, transport: 1.0, aircraft: 0.85 },
    advanceBias: 1.25,
    stageInCover: 1.1,
    objectiveBias: 1.45,
    deploy: {
      preferRuinsFor: ['Gretchin', 'Lootas', 'Tankbustas', 'Big Mek with Shokk Attack Gun'],
      reservesUnits: ['Stormboyz', 'Deffkoptas'],
      screenUnits: ['Gretchin', 'Zodgrod Wortsnagga', 'Runtherd'],
      backlineUnits: ['Mek Gunz', 'Lootas', 'Tankbustas', 'Big Mek with Shokk Attack Gun'],
      forwardUnits: ['Zodgrod Wortsnagga', 'Gretchin', 'Killa Kans', 'Deff Dread', 'Boyz Mob', 'Mek'],
      transportPairs: {
        Battlewagon: ['Nobz', 'Meganobz', 'Breaka Boyz'],
        Trukk: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Boyz Mob', 'Burna Boyz', 'Tankbustas', 'Mek']
      }
    },
    command: {
      prioritizeGretchinHomeObjective: true, riledUpMaxEnemyDist: 20, riledUpDefensiveSave: true,
      riledUpTargets: ['Gretchin', 'Boyz Mob', 'Nobz', 'Meganobz']
    },
    movement: {
      escortVehiclesWithMekWithin: 3, disembarkEnemyDist: 11, riledUpDisembarkDist: 14,
      advanceInfantryAboveDist: 8, rerollAdvanceMax: 3, stageInRuinsAboveDist: 10, holdFiringDeckUntilDist: 24, kiteArtilleryBelowDist: 12, aggressiveDeepStrikeRound: 2
    },
    shooting: { focusObjectivesMultiplier: 3.5, clearScreensMultiplier: 1.25, targetPriority: ['Infantry', 'Battleline', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      greenTideMaxDist: 10, defaultMaxDist: 9, maxChargeDist: 10,
      priorityOrder: ['Killa Kans', 'Deff Dread', 'Meganobz', 'Nobz', 'Boyz Mob']
    }
  };

  var PROFILES = {
    'default': greenTideProfile,
    'green-tide': greenTideProfile,
    'bully-boyz': bullyBoyzProfile,
    'dread-mech': dreadMobProfile,
    'squig-stampede': squigStampedeProfile,
    'runt-swarm': runtSwarmProfile
  };

  /* ============================================================================
   * 3. ORKS-SPECIFIC TACTICAL HELPERS
   * ============================================================================ */

  function isKultSpeedEligible(u, C) {
    return !!(u && C.arm && AI.hasDet(C.arm[u.p], 'Kult of Speed') &&
      /Mounted|Vehicle/i.test(u.kw || '') && !/Walker/i.test(u.kw || ''));
  }

  function canAdvanceAndCharge(u, C) {
    if (!u) return false;
    if (u.ru || isKultSpeedEligible(u, C)) return true;
    var R = rules();
    var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : null;
    return !!(mvMod && mvMod.canChargeAfterAdvance);
  }

  function isMeleeOrk(u, C) {
    var r = AI.unitRole11e(u, C);
    return r === 'melee' || r === 'hybrid';
  }

  function hasTorrentWeapon(u, C) {
    var R = rules();
    return (R.WPof ? R.WPof(u, C) : []).some(function (w) { return w.t === 'r' && /\bTorrent\b/i.test(w.kw || ''); });
  }

  function hasMeaningfulDakka(u, C) {
    if (!u) return false;
    if (REAL_SHOOTERS_RE.test(u.name || '')) return true;
    if (/^(Big Mek with Shokk Attack Gun|Nazdreg|Big Mek)$/.test(u.ldr || '')) return true;
    var R = rules();
    var ws = R.WPof ? R.WPof(u, C) : (u.wps || []);
    return u.name === 'Boyz Mob' && AI.hasDet(C.arm && C.arm[u.p], 'Shoota Boyz') &&
      ws.some(function (w) { return w.n === 'Shoota' || w.n === 'Rokkit Launcha'; });
  }

  function maxRangedReachOf(u, C) {
    var R = rules();
    var r = 0;
    (R.WPof ? R.WPof(u, C) : (u.wps || [])).forEach(function (w) {
      if (w.t === 'r' && w.R > r && !/\bPIS\b/.test(w.kw || '')) r = w.R;
    });
    return r;
  }

  function shouldHoldAdvanceForFiringDeck(tr, C, Mv, cur) {
    if (!tr || tr.ard || isKultSpeedEligible(tr, C) || tr.ru) return false;
    var fdeck = (data().FDECK && data().FDECK[tr.name]) || 0;
    if (!fdeck) return false;
    var cargo = (C.units || []).filter(function (c) {
      return c.inT === tr.id && c.status === 'embarked' && hasMeaningfulDakka(c, C);
    });
    if (!cargo.length) return false;
    var bestGunRange = cargo.reduce(function (mx, c) { return Math.max(mx, maxRangedReachOf(c, C)); }, 0);
    return bestGunRange > 0 && AI.minEnemyDist(tr, C, cur) <= (Mv + bestGunRange);
  }

  function isUnitExposedToEnemy(u, C) {
    var G = geo();
    if (!u || !(u.models && u.models.length)) return false;
    return (C.units || []).some(function (e) {
      return e.p !== u.p && e.status === 'placed' && (e.models || []).length &&
        AI.unitDist(u, e) <= 30 && G.los && G.los(e, u, C.tNo, C.terrain);
    });
  }

  function findWeirdboyJumpCandidate(C, cur) {
    var G = geo(), R = rules();
    var curCtx = cur ? Object.assign({}, C, { all: cur }) : C;
    var wbs = (C.units || []).filter(function (x) {
      return x.p === C.p && x.status === 'placed' && !x.dj && !x.bs && AI.hasU(x, 'Weirdboy');
    });
    for (var wi = 0; wi < wbs.length; wi++) {
      var wb = wbs[wi];
      var wbModels = AI.liveModelsOf(wb, cur).filter(function (m) { return m.n === 'Weirdboy' || wb.name === 'Weirdboy'; });
      if (!wbModels.length) continue;

      var boyz = (C.units || []).find(function (b) {
        if (b.p !== C.p || b.status !== 'placed' || b.name !== 'Boyz Mob') return false;
        if ((R.eng && R.eng(b, curCtx)) || AI.mustHoldObj(b, curCtx, cur) || AI.minEnemyDist(b, C, cur) <= 15) return false;
        var bModels = AI.liveModelsOf(b, cur);
        return wbModels.some(function (wm) {
          return bModels.some(function (bm) { return (G.ed ? G.ed(wm, bm) : G.dist(wm, bm)) <= 6 + 1e-9; });
        });
      });
      if (boyz) return { wb: wb, boyz: boyz };
    }
    return null;
  }

  function pickPreferredEnemy(u, C, c0, cur) {
    var armSide = C.arm && C.arm[u.p];
    var wantsBigTarget = ANTI_TANK_MELEE_RE.test(u.name || '') ||
      (/Beast Snagga/i.test(u.kw || '') && AI.hasDet(armSide, 'Da Big Hunt')) ||
      (/^(Breaka Boyz|Tankbustas)$/.test(u.name || '') && AI.hasDet(armSide, 'Wreckas'));
    var wantsCharacters = AI.hasU(u, 'Boss Snikrot');
    var wantsInfantry = /^(Boyz Mob|Burna Boyz|Kommandos|Warbikers|Stormboyz)$/.test(u.name || '');

    return AI.pickWeightedPrey(u, C, c0, cur, function (t, onObj) {
      var kw = t.kw || '';
      var mult = 1.0;
      if (wantsCharacters && (/Character/i.test(kw) || t.ldr)) mult *= 0.65;
      else if (wantsBigTarget && /Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.72;
      else if (wantsInfantry) {
        if (/Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.8;
        else if (/Titanic/i.test(kw)) mult *= 1.45;
      }
      if (onObj) mult *= 0.82;
      return mult;
    });
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS INTO js/ai/general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Gretchin CP Farm) ---- */
    pickAnchor: function (L, C, profile) {
      if (profile && profile.command && profile.command.prioritizeGretchinHomeObjective === false) return null;
      return AI.pickAnchorByPriority(L, [
        function (x) { return x.name === 'Gretchin' && !x.ldr; },
        'Gretchin'
      ]);
    },

    /* ---- Deployment: List-Aware Transport Embarkation Matching ---- */
    canEmbark: function (u, t, C, profile) {
      if (!u || !t) return false;
      var uName = u.name || '', tName = t.name || '', uKw = u.kw || '';
      var capMap = data().CAP || {};

      if (RIG_TRANSPORT_RE.test(tName)) return BEAST_SNAGGA_INF_RE.test(uName) || (/Beast Snagga/i.test(uKw) && /Infantry/i.test(uKw));
      if (tName === "Big'ed Bossbunka") return /^(Flash Gitz|Lootas|Tankbustas|Burna Boyz)$/.test(uName);

      if (uName === 'Boyz Mob' && C && Array.isArray(C.units)) {
        var genSeats = C.units
          .filter(function (tr) { return tr.p === u.p && /Transport/.test(tr.kw || '') && !RIG_TRANSPORT_RE.test(tr.name) && tr.name !== "Big'ed Bossbunka"; })
          .reduce(function (s, tr) { return s + (capMap[tr.name] || 0); }, 0);
        var prioDemand = C.units
          .filter(function (z) { return z.p === u.p && z.status === 'pending' && PRIORITY_CARGO_RE.test(z.name || ''); })
          .reduce(function (s, z) { return s + (z.models ? z.models.length : z.n || 0); }, 0);
        if (prioDemand > 0 && prioDemand + (u.models ? u.models.length : u.n || 10) > genSeats) return false;
      }

      if (ASSAULT_TRANSPORT_RE.test(tName)) {
        return /^(Ghazghkull Thraka|Meganobz|Nobz|Breaka Boyz|Warboss in Mega Armour|Big Mek in Mega Armour|Flash Gitz|Tankbustas|Warboss|Boyz Mob)$/.test(uName);
      }
      if (tName === 'Trukk') {
        var armSide = C && C.arm && C.arm[u.p];
        var isDakka = (profile && (profile.id === 'dread-mob' || profile.id === 'dread-mech')) ||
          AI.hasDet(armSide, 'Dread Mob') || AI.hasDet(armSide, 'Madcap Meks');
        return isDakka
          ? /^(Flash Gitz|Tankbustas|Lootas|Burna Boyz|Meganobz|Nobz|Breaka Boyz|Boyz Mob|Mek|Warboss|Warboss in Mega Armour|Big Mek in Mega Armour|Painboy)$/.test(uName)
          : /^(Meganobz|Nobz|Breaka Boyz|Boyz Mob|Burna Boyz|Flash Gitz|Tankbustas|Warboss|Warboss in Mega Armour|Big Mek in Mega Armour|Painboy|Bigboss|Bannernob|Mek)$/.test(uName);
      }
      return false;
    },

    /* ---- Deployment: Ruins Staging for Fragile Shooters & Scalpels ---- */
    deployAnchor: function (u, rect, C) {
      var ruins = (C.terrain && C.terrain.ruin) || [];
      if (!ruins.length) return null;
      var wantsFwd = /^(Nobz|Meganobz|Breaka Boyz|Ghazghkull Thraka|Boyz Mob|Beast Snagga Boyz|Kommandos)$/.test(u.name || '');
      var wantsBack = /^(Lootas|Tankbustas|Flash Gitz|Big Mek with Shokk Attack Gun|Nazdreg)$/.test(u.name || '');
      if (!wantsFwd && !wantsBack) return null;

      var dw = AI.isLongEdgeMap(rect);
      var ref = wantsFwd
        ? (dw ? { x: (rect.x0 + rect.x1) / 2, y: C.p === 1 ? rect.y1 - 1.5 : rect.y0 + 1.5 } : { x: C.p === 1 ? rect.x1 - 1.5 : rect.x0 + 1.5, y: (rect.y0 + rect.y1) / 2 })
        : { x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 };
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { ref: ref, useRuins: true });
    },

    /* ---- Command Phase: 11e War Cry (Once per Battle) & Gretchin Sticky Reminder ---- */
    onCommand: function (C, A, info) {
      var M = maps();
      var cmdCfg = (info.profile && info.profile.command) || {};
      var armSide = C.arm && C.arm[C.p];
      if (!armSide) return;

      if (!armSide.warCryUsed) {
        var threatUnits = info.mine.filter(function (z) {
          return !/Fortification/i.test(z.kw || '') && z.name !== 'Gretchin' && AI.minEnemyDist(z, C) <= 20;
        });
        var closeRush = info.mine.filter(function (z) { return AI.minEnemyDist(z, C) <= 15; });
        var shouldCallWarCry = (C.bt.round >= 2 && threatUnits.length >= 2) ||
          (C.bt.round === 1 && closeRush.length >= 2) ||
          (C.bt.round >= 3 && info.mine.length > 0);

        if (shouldCallWarCry) {
          if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { warCryUsed: true, warCryRound: C.bt.round }); });
          else { armSide.warCryUsed = true; armSide.warCryRound = C.bt.round; }
          C.units.forEach(function (u0) {
            if (u0.p === C.p && u0.status !== 'destroyed' && !/Fortification/i.test(u0.kw || '')) {
              u0.ru = true;
              if (A.patchU) A.patchU(u0.id, function (q) { return Object.assign({}, q, { ru: true }); });
            }
          });
          if (A.say) A.say(AI.pl(C.p) + ' calls a WAR CRY! Every friendly Orks unit is Riled Up until its next Command Phase!');
          info.lines.push('War Cry! (Once per battle): All friendly Orks units become Riled Up (5+ Invuln, Assault ranged weapons, Charge after Advancing).');
        }
      }

      if (cmdCfg.prioritizeGretchinHomeObjective !== false) {
        var home = AI.homeObj(C);
        var grot = home && info.mine.find(function (x) {
          return x.name === 'Gretchin' && (x.models || []).some(function (m) { return M.objIn && M.objIn(m, home, C.terrain); });
        });
        if (grot) info.lines.push('Home Anchor: ' + grot.label + ' secures the home Objective via Thievin\u2019 Scavengers.');
      }
    },

    /* ---- Movement Ordering: Transports & Ghaz First, Meks After Vehicles ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (AI.hasU(u, 'Ghazghkull Thraka')) return 2;
        if (/Vehicle|Monster/i.test(u.kw || '') && !AI.hasU(u, 'Mek')) return 3;
        if (TRADE_WAVE_RE.test(u.name || '')) return 4;
        if (SCALPEL_RE.test(u.name || '')) return 5;
        if (AI.hasU(u, 'Mek')) return 7;
        return 6;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Smart Pre-Move vs Post-Move Disembark ---- */
    shouldDisembark: function (c, tr, state, C, profile) {
      var mvCfg = (profile && profile.movement) || {};
      var isPureShooter = /^(Lootas|Tankbustas|Flash Gitz|Big Mek with Shokk Attack Gun)$/.test(c.name || '') || state.isRanged;
      var baseDisDist = mvCfg.disembarkEnemyDist != null ? mvCfg.disembarkEnemyDist : 12;
      var riledDisDist = mvCfg.riledUpDisembarkDist != null ? mvCfg.riledUpDisembarkDist : 16;
      var assaultDisDist = mvCfg.battlewagonAssaultDisembarkDist != null ? mvCfg.battlewagonAssaultDisembarkDist : 13;
      var armSide = C.arm && C.arm[c.p];

      if (state.moved) {
        if ((state.assaultDisembark || ASSAULT_TRANSPORT_RE.test(tr.name || '')) && !isPureShooter) {
          var reach = c.ru ? (assaultDisDist + 4) : assaultDisDist;
          if (state.enemyDist <= reach || state.objWithin(reach)) return true;
        }
        if (isPureShooter) {
          var shootReach = c.name === 'Burna Boyz' ? 14 : 24;
          var hasNoDeck = !!tr.ard || /^(Gorkanaut|Morkanaut|Stompa)$/.test(tr.name || '');
          var wantsBuff = (c.name === 'Tankbustas' && AI.hasDet(armSide, 'Wreckas') && state.enemyDist <= 24 && state.enemyDist > 10) ||
            (c.name === 'Flash Gitz' && state.enemyDist <= 18 && state.enemyDist > 9 && AI.dmgOf(tr) >= 3);
          if (state.objWithin(3) || (state.enemyDist <= shootReach && (hasNoDeck || AI.dmgOf(tr) >= 5 || wantsBuff))) return true;
        }
        return state.objWithin(3.2) && !isPureShooter;
      }

      if (!isPureShooter) {
        if (ASSAULT_TRANSPORT_RE.test(tr.name || '')) return state.enemyDist <= 9 || state.objWithin(8);
        var preReach = c.ru ? riledDisDist : baseDisDist;
        return state.enemyDist <= preReach || state.objWithin(preReach);
      }
      return c.name === 'Burna Boyz' && (state.enemyDist <= 15 || state.objWithin(10));
    },

    /* ---- Movement: Da Jump Staging, Mek Escort, Gut Hatch Delivery & 2-Wave Rush ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var mvCfg = (profile && profile.movement) || {};
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (AI.visT(u, 0, curCtx).length > 0);
      var uRole = state.role || AI.unitRole11e(u, C);
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;
      var canAdvCh = canAdvanceAndCharge(u, C);

      if (u.name === 'Boyz Mob' && !state.isAnchor) {
        var jumpCand = findWeirdboyJumpCandidate(C, liveCur);
        if (jumpCand && jumpCand.boyz.id === u.id) return { stay: true };
      }

      if (!state.isAnchor && AI.hasU(u, 'Mek') && !/Walker|Vehicle/i.test(u.kw || '')) {
        var bestV = C.units
          .filter(function (v) { return v.p === C.p && v.id !== u.id && v.status === 'placed' && /Vehicle/i.test(v.kw || '') && (v.models || []).length && v.name !== "Big'ed Bossbunka"; })
          .sort(function (a, b) {
            return (AI.dmgOf(b) * 40 + b.cost + (/Titanic|Walker/i.test(b.kw || '') ? 120 : 0)) -
              (AI.dmgOf(a) * 40 + a.cost + (/Titanic|Walker/i.test(a.kw || '') ? 120 : 0));
          })[0];
        if (bestV) {
          var liveCen = G.cen({ models: AI.liveModelsOf(bestV, liveCur) });
          var stopD = mvCfg.escortVehiclesWithMekWithin || 2.8;
          return { target: liveCen, stopDist: stopD, skipStage: true, adv: G.dist(state.c0, liveCen) > Mv + stopD, label: bestV.label + ' (Mekaniak escort)' };
        }
      }

      var stickyDone = /^(Boyz Mob|Gretchin)$/.test(u.name || '') && AI.onStickySafeObj(u, curCtx, liveCur);

      if (u.name === "Big'ed Bossbunka") return { stay: true };
      if ((uRole === 'artillery' || u.name === 'Lootas' || u.name === 'Big Mek with Shokk Attack Gun') &&
          AI.minEnemyDist(u, C, liveCur) > 11 &&
          R.WPof && R.WPof(u, curCtx).some(function (w) { return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length; })) {
        return { stay: true };
      }

      if (state.hasCargo && ASSAULT_TRANSPORT_RE.test(u.name || '')) {
        var bestEn = pickPreferredEnemy(u, curCtx, state.c0, liveCur);
        var nearOpen = AI.nearestOpenObj(state.c0, state.openObjs);
        var dEn = bestEn ? bestEn.edgeD : 999, dOb = nearOpen ? G.dist(state.c0, nearOpen) : 999;
        var tgtObj = !!(nearOpen && dOb <= dEn * 1.15);
        var dest = tgtObj ? nearOpen : (bestEn ? bestEn.cen : null);
        if (dest) {
          var holdDeck = shouldHoldAdvanceForFiringDeck(u, C, Mv, liveCur);
          return {
            target: dest, toObj: tgtObj,
            adv: !holdDeck && (tgtObj ? dOb > (Mv + 13) : dEn > (Mv + 13)) && !hasMeaningfulDakka(u, C),
            stopDist: tgtObj ? 0 : 7.5, skipStage: true,
            label: tgtObj ? ('Objective ' + (objs.indexOf(dest) + 1) + ' (Assault Delivery)') : (bestEn.unit.label + ' (Assault Delivery)')
          };
        }
      }

      if (/^(Trukk|Battlewagon)$/.test(u.name || '') && !state.hasCargo && !state.hold) {
        var openO = AI.nearestOpenObj(state.c0, state.openObjs);
        if (openO) {
          var distToO = G.dist(state.c0, openO);
          return {
            target: openO, toObj: true,
            adv: isKultSpeedEligible(u, C) || (!canSeeEnemy && distToO > Mv) || (u.name === 'Trukk' && distToO > Mv),
            stopDist: 0, skipStage: true, label: 'Objective ' + (objs.indexOf(openO) + 1) + ' (empty transport grab)'
          };
        }
      }

      if ((isMeleeOrk(u, curCtx) || stickyDone) && !state.isAnchor && (!state.hold || stickyDone)) {
        var prefEn = pickPreferredEnemy(u, curCtx, state.c0, liveCur);
        var nearOpenObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var distEn = prefEn ? prefEn.edgeD : Infinity;
        var distObj = nearOpenObj ? G.dist(state.c0, nearOpenObj) : Infinity;
        var objBias = TRADE_WAVE_RE.test(u.name || '') ? (profile.objectiveBias || 1.25) * 1.2 : (profile.objectiveBias || 1.0) * 0.85;
        var goObj = !canSeeEnemy ? !!(nearOpenObj && distObj <= distEn) : !!(nearOpenObj && distObj <= distEn * objBias);
        var Q = goObj ? nearOpenObj : (prefEn ? prefEn.cen : null);
        if (!Q) return null;

        var chLim = HOOKS.chargeLimit(u, 10, curCtx, profile);
        var chargeNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prefEn ? prefEn.unit : null);
        var normalReachesCharge = !canAdvCh && chargeNeed <= (chLim - 1);
        var normalReachesDakka = hasMeaningfulDakka(u, curCtx) && !canAdvCh && canSeeEnemy && distEn <= (Mv + maxRangedReachOf(u, curCtx));

        var wantsAdvance = canAdvCh
          ? G.dist(state.c0, Q) > 4
          : (!normalReachesCharge && !normalReachesDakka && (!canSeeEnemy || (goObj ? distObj > Mv : chargeNeed > (chLim - 1))));
        if (hasTorrentWeapon(u, curCtx) && !canAdvCh && canSeeEnemy && distEn <= Mv + 12) wantsAdvance = false;

        return {
          target: Q, toObj: goObj, adv: wantsAdvance,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goObj
            ? ('Objective ' + (objs.indexOf(Q) + 1) + (stickyDone ? ' (leaving sticky obj)' : ''))
            : (prefEn.unit.label + (canAdvCh ? ' (Riled Up / Speed rush)' : ''))
        };
      }
      return null;
    },

    /* ---- Movement: Advance Tuning, Waaagh! Re-Roll & Ghaz 6" Aura ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;
      if (advState.hasCargo && shouldHoldAdvanceForFiringDeck(u, C, Mv, C.all)) return { adv: false };
      if (canAdvanceAndCharge(u, C) && advState.ne0 > 4) return { adv: true };
      if (isMeleeOrk(u, C)) {
        if (AI.estPostMoveChargeNeed(u, C, Mv, C.all, null) <= HOOKS.chargeLimit(u, 10, C, profile) - 1) return { adv: false };
        if (!hasMeaningfulDakka(u, C)) return { adv: true };
      }
      return null;
    },

    shouldRerollAdvance: function (u, rawRoll, C, A, profile) {
      var rerollMax = (profile && profile.movement && profile.movement.rerollAdvanceMax != null) ? profile.movement.rerollAdvanceMax : 3;
      return rawRoll <= rerollMax ? { label: 'Waaagh!' } : false;
    },

    filterMoveCandidates: function (u, cand, state, C, profile) {
      if (!isMeleeOrk(u, C) || AI.hasU(u, 'Ghazghkull Thraka')) return cand;
      var ghazModels = AI.findAuraModels(C, u.p, function (z) { return AI.hasU(z, 'Ghazghkull Thraka'); }, state.cur, u.id);
      var auraR = (profile && profile.movement && profile.movement.ghazAuraRange) || 6;
      return AI.keepWithinAura(u, cand, state, ghazModels, auraR, 2.0);
    },

    /* ---- End of Movement: Mekaniak Repair/+1 Hit & Weirdboy Da Jump ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var G = geo(), R = rules();
      var mine = C.units.filter(function (x) { return x.p === C.p && x.status === 'placed' && (x.models || []).length; });
      var armSide = C.arm && C.arm[C.p];

      // 11e Ghazghkull: Makari, Hoist Dat Banner! (once per battle in Movement)
      var ghazU = mine.find(function (x) { return AI.hasU(x, 'Ghazghkull Thraka'); });
      if (armSide && ghazU && !armSide.makariBannerUsed) {
        var unriled = mine
          .filter(function (x) { return !x.ru && x.name !== 'Stompa' && !/Fortification/i.test(x.kw || '') && AI.minEnemyDist(x, C, cur) <= 18; })
          .sort(function (a, b) { return (b.cost || 0) - (a.cost || 0); })
          .slice(0, C.bt.round || 1);
        if (unriled.length >= Math.min(2, C.bt.round || 1) || (C.bt.round >= 3 && unriled.length > 0)) {
          if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { makariBannerUsed: true }); });
          else armSide.makariBannerUsed = true;
          unriled.forEach(function (tu) {
            tu.ru = true;
            if (A.patchU) A.patchU(tu.id, function (q) { return Object.assign({}, q, { ru: true }); });
          });
          var mNames = unriled.map(function (z) { return z.label; }).join(', ');
          if (A.say) A.say(AI.pl(C.p) + ': Makari, Hoist Dat Banner! riles up ' + mNames + '!');
          info.lines.push('Makari, Hoist Dat Banner! (' + ghazU.label + ') riles up ' + mNames + '.');
        }
      }

      // 11e Movement-Phase Boss Motivations (1/battle round per army, 6", clears BS & grants Riled Up)
      var tryAiBossMotivate = function (bossRe, roundKey, abName, kwFilter) {
        if (!armSide || armSide[roundKey] === C.bt.round) return;
        var bosses = mine.filter(function (x) { return AI.hasU(x, bossRe); });
        for (var bi = 0; bi < bosses.length; bi++) {
          var bU = bosses[bi];
          var bestT = mine
            .filter(function (tU) {
              if (kwFilter && !kwFilter.test(tU.kw || '')) return false;
              if ((tU.ru || tU.name === 'Stompa') && !tU.bs) return false;
              if (/Fortification/i.test(tU.kw || '')) return false;
              return tU.id === bU.id || (R.edU ? R.edU(bU, tU, Object.assign({}, C, { all: cur })) <= 6 + 1e-9 : AI.unitDist(bU, tU) <= 6.5);
            })
            .sort(function (a, b) { return ((b.bs ? 200 : 0) + (b.cost || 0)) - ((a.bs ? 200 : 0) + (a.cost || 0)); })[0];
          if (bestT) {
            var patchObj = {};
            patchObj[roundKey] = C.bt.round;
            if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, patchObj); });
            else armSide[roundKey] = C.bt.round;
            bestT.bs = false;
            bestT.ru = true;
            if (A.patchU) A.patchU(bestT.id, function (q) { return Object.assign({}, q, { bs: false, ru: true }); });
            if (A.say) A.say(AI.pl(C.p) + ': ' + abName + ' (' + bU.label + ' → ' + bestT.label + ') clears Battle-shock & grants Riled Up!');
            info.lines.push(abName + ' (' + bU.label + ') riles up ' + bestT.label + '.');
            break;
          }
        }
      };
      tryAiBossMotivate(/^(Warboss|Warboss in Mega Armour|Nazdreg|Bigboss)$/, 'orkIntimRound', 'Intimidating Motivation', null);
      tryAiBossMotivate(/^(Beastboss|Beastboss on Squigosaur)$/, 'orkKeepHuntinRound', "Keep Huntin'!", /Beast Snagga/i);
      tryAiBossMotivate('Deffkilla Wartrike', 'orkGetBackRound', 'Get Back in da Race!', /Speed Freeks/i);
      var isOkV = function (t) { return C.arm[t.p] && (C.arm[t.p].f === 'orcs' || C.arm[t.p].f === 'orks') && /Vehicle/i.test(t.kw || ''); };

      if (typeof A.mekAct === 'function') {
        mine
          .filter(function (x) { return AI.hasU(x, 'Mek') && x.mkn !== C.tNo; })
          .forEach(function (x) {
            var t = AI.nearOf(x, isOkV, C, cur).sort(function (a, b) {
              return (AI.dmgOf(b) * 40 + b.cost + (/Titanic|Walker/i.test(b.kw || '') ? 100 : 0)) -
                (AI.dmgOf(a) * 40 + a.cost + (/Titanic|Walker/i.test(a.kw || '') ? 100 : 0));
            })[0];
            if (t) {
              A.mekAct(x, t);
              info.lines.push('Mekaniak (' + x.label + ') repairs and buffs ' + t.label + ' (+1 to Hit).');
            }
          });
      }

      var jumpPair = findWeirdboyJumpCandidate(C, cur);
      if (jumpPair && typeof A.arrive === 'function' && G.autoLayout && R.resOk) {
        var wb = jumpPair.wb, boyz = jumpPair.boyz;
        var movedAlready = Array.isArray(info.trails) && info.trails.some(function (tr) { return tr.uid === boyz.id; });
        if (!movedAlready) {
          var objs = (C.terrain && C.terrain.obj) || [];
          var cc0 = AI.ctrlOf(C);
          var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== C.p; });
          var curCen = G.cen({ models: AI.liveModelsOf(boyz, cur) });
          var prefEn = pickPreferredEnemy(boyz, C, curCen, cur);
          var jumpAnchor = openObjs.length
            ? openObjs.sort(function (a, b) { return G.dist(curCen, b) - G.dist(curCen, a); })[0]
            : (prefEn ? prefEn.cen : null);

          if (jumpAnchor && G.dist(curCen, jumpAnchor) >= 10) {
            var ownIds = new Set(boyz.models.map(function (m) { return m.id; }));
            var otherCur = (cur || C.all).filter(function (m) { return !ownIds.has(m.id); });
            var jumpBoyz = Object.assign({}, boyz, { js: { by: wb.id } });
            var jumpCtx = Object.assign({}, C, { all: otherCur });
            var layout = G.autoLayout(
              null, C.p, boyz.models.length, otherCur,
              { rect: [0, 0, C.board.W, C.board.H], pm: function (q) { return !R.resOk(q.x, q.y, jumpBoyz, jumpCtx); } },
              boyz.models[0].r, boyz.kw, jumpAnchor, boyz.models[0], C.board, C.terrain
            );
            if (layout) {
              var placedModels = boyz.models.map(function (m, idx) {
                return Object.assign({}, m, { placed: true, x: layout[idx].x, y: layout[idx].y });
              });
              A.arrive(jumpBoyz, placedModels);
              placedModels.forEach(function (pm) {
                var q = cur.find(function (z) { return z.id === pm.id; });
                if (q) { q.x = pm.x; q.y = pm.y; q.placed = true; }
              });
              if (Array.isArray(info.trails)) {
                info.trails.push({
                  uid: boyz.id, label: boyz.label,
                  oldModels: AI.liveModelsOf(boyz, C.all).map(function (m) { return { x: m.x, y: m.y, r: m.r }; }),
                  fromCen: curCen, toCen: G.cen({ models: placedModels }),
                  note: boyz.label + ' teleports via Da Jump (>8" from all enemies).'
                });
              }
              if (A.setOv) A.setOv(boyz.id);
              info.lines.push('Da Jump (' + wb.label + ') teleports ' + boyz.label + ' across the battlefield (>8" from enemies).');
            }
          }
        }
      }
    },

    /* ---- Shooting Phase: Detachment- & List-Aware Ork Target Selection ---- */
    scoreShoot: function (c, baseScore, C, profile) {
      var R = rules();
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0, tKw = t.kw || '', wKw = w.kw || '';
      var shCfg = (profile && profile.shooting) || {};
      var armSide = C.arm && C.arm[u.p];

      if (u.name === 'Flash Gitz' && w.n === 'Snazzgun') {
        var dThis = AI.unitDist(u, t);
        var isClosest = !C.units.some(function (other) {
          return other.p !== u.p && other.id !== t.id && other.status === 'placed' && (other.models || []).length && AI.unitDist(u, other) < dThis - 0.1;
        });
        if (isClosest) mult *= 1.35;
      }
      if (ANTI_TANK_SHOOT_RE.test(u.name || '') && /Vehicle|Monster|Titanic/i.test(tKw)) {
        mult *= (u.name === 'Tankbustas' && AI.hasDet(armSide, 'Wreckas')) ? 1.65 : 1.35;
      }
      if (u.name === 'Rukkatrukk Squigbuggies' && w.n === 'Squig Launchas' && !/Monster|Vehicle/i.test(tKw) && t.squigged == null) {
        mult *= (t.cost >= 110 ? 1.6 : 1.3);
      }
      if (/\bTorrent\b/i.test(wKw) && /Infantry/i.test(tKw)) mult *= 1.35;

      var nearOurHammer = C.units.some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' && (ally.models || []).length && SCALPEL_RE.test(ally.name || '') && AI.unitDist(ally, t) <= 13;
      });
      if (nearOurHammer && /Infantry/i.test(tKw)) mult *= (shCfg.clearScreensMultiplier || 1.4);

      var tTough = R.Tn ? R.Tn(t, C) : (R.Tof ? R.Tof(t, C) : 4);
      if (AI.hasDet(armSide, 'Dread Mob') && /Vehicle|Walker/i.test(u.kw || '') && AI.remW(u) <= 2 && w.S <= 5 && (w.AP || 0) === 0) {
        mult *= 0.2;
      }
      if (w.S <= 5 && (w.AP || 0) === 0 && tTough >= 10 && !/\b(LH|DW)\b/.test(wKw)) mult *= 0.45;

      return baseScore * mult;
    },

    /* ---- Charge Phase: Impact Mortals, Green Tide 1s Re-Roll, Dynamic Reach & Priority ---- */
    hasImpactMortals: function (u) {
      return AI.hasU(u, 'Warboss in Mega Armour');
    },

    rerollChargeDice: function (u, a, b, calc, primaryCand, C) {
      var R = rules();
      if (!AI.hasDet(C.arm && C.arm[u.p], 'Green Tide') || (a !== 1 && b !== 1)) return null;
      var na = a === 1 ? R.r6() : a;
      var nb = b === 1 ? R.r6() : b;
      return {
        rerolled: true,
        a: na,
        b: nb,
        note: 'Green Tide re-rolled 1s (' + a + '+' + b + ' \u2192 ' + na + '+' + nb + ').'
      };
    },

    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var armSide = C.arm && C.arm[u.p];
      var isGreenTide = AI.hasDet(armSide, 'Green Tide');
      var isBigHunt = AI.hasDet(armSide, 'Da Big Hunt') && /Beast Snagga/i.test(u.kw || '');

      var lim = isGreenTide && ch.greenTideMaxDist != null ? ch.greenTideMaxDist
        : ch.maxChargeDist != null ? ch.maxChargeDist
        : ch.defaultMaxDist != null ? ch.defaultMaxDist
        : (isGreenTide ? 11 : 10);

      if (AI.hasU(u, PLUS_ONE_CHARGE_RE) || isBigHunt) lim = Math.min(12, lim + 1);
      if (u.ru && SCALPEL_RE.test(u.name || '')) lim = Math.min(12, Math.max(lim, 11));
      return lim;
    },

    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) return ch.priorityOrder;
      return [
        'Warboss in Mega Armour', 'Ghazghkull Thraka', 'Mozrog Skragbad', 'Beastboss on Squigosaur',
        'Breaka Boyz', 'Meganobz', 'Nobz', 'Squighog Boyz', 'Kill Rig', 'Hunta Rig',
        'Stompa', 'Gorkanaut', 'Morkanaut', 'Deff Dread', 'Warboss', 'Beastboss', 'Boyz Mob', 'Beast Snagga Boyz'
      ];
    },

    /* ---- Post-Fight Consolidation Objective Filter (falls through to shared runConsolidate) ---- */
    wantsConsolidateObj: function (u, objIdx, dist, C) {
      return AI.isObjContested(objIdx, C, u.p) || (u.name === 'Boyz Mob' && (!C.stk || C.stk[objIdx] !== u.p));
    }
  };

  if (WH.aiProfiles && WH.aiProfiles.orcs && WH.aiProfiles.orcs['dread-mob']) {
    delete WH.aiProfiles.orcs['dread-mob'];
  }

  WH.registerFactionAI('orcs', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
