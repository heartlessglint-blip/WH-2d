// js/ai/orks.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function') return;

  /* ---- Live Namespace Getters & Defensive Helpers (Load-Order Safe) ---- */

  function geo() { return WH.geometry || {}; }
  function maps() { return WH.mapsAPI || {}; }
  function rules() { return WH.rules || {}; }
  function ai() { return WH.ai || {}; }
  function data() { return WH.data || {}; }

  function pl(p) {
    var A = ai();
    return A.pl ? A.pl(p) : ('Player ' + (p ? 'B' : 'A'));
  }

  function hasU(u, name) {
    var A = ai();
    return A.hasU ? A.hasU(u, name) : !!(u && (u.name === name || u.ldr === name));
  }

  function hasDet(armSide, detName) {
    var A = ai();
    if (A.hasDet) return A.hasDet(armSide, detName);
    return !!(armSide && Array.isArray(armSide.dets) && armSide.dets.indexOf(detName) >= 0);
  }

  function clampZ(p, x0, y0, x1, y1) {
    var A = ai();
    if (A.clampZ) return A.clampZ(p, x0, y0, x1, y1);
    return p ? { x: Math.max(x0 + 1, Math.min(x1 - 1, p.x)), y: Math.max(y0 + 1, Math.min(y1 - 1, p.y)) } : null;
  }

  function dmgOf(v) {
    var A = ai();
    if (A.dmgOf) return A.dmgOf(v);
    var R = rules();
    return ((v && v.models) || []).reduce(function (s, m) {
      var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(v, m.j) : 1);
      return s + (mx > 1 ? mx - (m.w != null ? m.w : mx) : 0);
    }, 0);
  }

  function remWoundsOf(u) {
    var A = ai();
    if (A.remW) return A.remW(u);
    var R = rules();
    return ((u && u.models) || []).reduce(function (s, m) {
      return s + (m.w != null ? m.w : (R.Wof ? R.Wof(u, m.j) : 1));
    }, 0);
  }

  function nearOf(x, pred, C, curAll) {
    var A = ai();
    if (A.nearOf) return A.nearOf(x, pred, C, curAll);
    var R = rules();
    var altCtx = curAll ? Object.assign({}, C, { all: curAll }) : C;
    return ((C && C.units) || []).filter(function (t) {
      return t.p === x.p && t.status === 'placed' && (t.models || []).length &&
        pred(t) && R.edU && R.edU(x, t, altCtx) <= 3;
    });
  }

  function visT(u, maxR, C) {
    var A = ai();
    if (A.visT) return A.visT(u, maxR, C);
    var G = geo();
    return ((C && C.units) || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length &&
        G.los && G.los(u, t, C.tNo, C.terrain) &&
        (!maxR || (u.models || []).some(function (m) {
          return (t.models || []).some(function (o) { return G.ed(m, o) <= maxR; });
        }));
    });
  }

  function unitRole(u, C) {
    var A = ai();
    return A.unitRole11e ? A.unitRole11e(u, C) : 'melee';
  }

  function ctrlOf(C) {
    var A = ai();
    return A.ctrlOf ? A.ctrlOf(C) : [];
  }

  function homeObjOf(C) {
    var A = ai();
    return A.homeObj ? A.homeObj(C) : null;
  }

  /* ============================================================================
   * 1. COMPLETE 11TH EDITION ORKS ROLE CLASSIFICATION
   * Aligned with js/factions/orks.js (all 56 datasheets & 11 detachments).
   * Painboy & Painboss stay MELEE (never gunline) so attached squads charge freely.
   * ============================================================================ */

  var ROLES = {
    screen: [
      'Gretchin',
      'Runtherd',
      'Zodgrod Wortsnagga'
    ],
    artillery: [
      'Mek Gunz'
    ],
    gunline: [
      'Lootas',
      'Tankbustas',
      'Flash Gitz',
      'Big Mek with Shokk Attack Gun',
      'Big Mek Dakkarig',
      'Mek',
      'Weirdboy',
      'Wurrboy',
      'Rukkatrukk Squigbuggies',
      'Megatrakk Scrapjet',
      'Warbuggies',
      'Gunwagon',
      'Dakkajet',
      'Burna-bommer',
      'Blitza-bommer',
      "Big'ed Bossbunka"
    ]
  };

  // Ensure Kill Rig & Hunta Rig can declare Charges as melee/shooting Monster Transports while Trukk/Battlewagon stay dedicated Transports
  if (WH.factions && WH.factions.orcs && WH.factions.orcs.aiRole) {
    WH.factions.orcs.aiRole['Kill Rig'] = 'hybrid';
    WH.factions.orcs.aiRole['Hunta Rig'] = 'hybrid';
  }

  /* ---- Tactical Unit Buckets (Competitive 11e Ork Play) ---- */

  // Wave 2 "Scalpels" & Hammer Units: protect in Transports or Ruins until strike turn
  var SCALPEL_RE = /^(Ghazghkull Thraka|Mozrog Skragbad|Beastboss on Squigosaur|Nobz|Meganobz|Breaka Boyz|Squighog Boyz|Warboss|Warboss in Mega Armour|Beastboss|Deff Dread|Gorkanaut|Morkanaut|Stompa|Kill Rig|Hunta Rig)$/;

  // High-priority Infantry hammers that deserve Transport seats before cheap Battleline Boyz when seats are scarce
  var PRIORITY_CARGO_RE = /^(Ghazghkull Thraka|Meganobz|Nobz|Breaka Boyz|Warboss in Mega Armour|Big Mek in Mega Armour)$/;

  // Wave 1 Trade, Objective Flood & Screening Pieces: push early to force opponent trades
  var TRADE_WAVE_RE = /^(Boyz Mob|Beast Snagga Boyz|Warbikers|Kommandos|Boss Snikrot|Stormboyz|Deffkoptas|Wartrakks|Burna Boyz|Gretchin)$/;

  // Dedicated Monster / Vehicle Hunters
  var ANTI_TANK_MELEE_RE = /^(Breaka Boyz|Beast Snagga Boyz|Squighog Boyz|Mozrog Skragbad|Beastboss on Squigosaur|Beastboss|Ghazghkull Thraka|Meganobz|Nobz|Deff Dread|Gorkanaut|Morkanaut|Stompa|Kill Rig)$/;
  var ANTI_TANK_SHOOT_RE = /^(Tankbustas|Mek Gunz|Big Mek with Shokk Attack Gun|Killa Kans|Megatrakk Scrapjet|Deffkoptas|Morkanaut|Stompa|Big'ed Bossbunka)$/;

  // Beast Snagga Infantry eligible for Kill Rig / Hunta Rig
  var BEAST_SNAGGA_INF_RE = /^(Beast Snagga Boyz|Beastboss|Painboss|Wurrboy)$/;

  // Units with genuine ranged threat (worth holding Firing Deck or Normal Moving to shoot)
  var REAL_SHOOTERS_RE = /^(Lootas|Tankbustas|Flash Gitz|Big Mek with Shokk Attack Gun|Big Mek Dakkarig|Mek Gunz|Rukkatrukk Squigbuggies|Gunwagon|Burna Boyz|Killa Kans|Morkanaut|Gorkanaut|Stompa|Dakkajet|Burna-bommer|Blitza-bommer|Nazdreg)$/;

  // Assault-Disembark ("Gut Hatch") Heavy Transports
  var ASSAULT_TRANSPORT_RE = /^(Battlewagon|Gorkanaut|Morkanaut|Stompa)$/;

  // Beast Snagga Rigs
  var RIG_TRANSPORT_RE = /^(Kill Rig|Hunta Rig)$/;

  // Units with built-in +1 to Charge rolls
  var PLUS_ONE_CHARGE_RE = /^(Breaka Boyz|Beastboss on Squigosaur)$/;

  /* ============================================================================
   * 2. COMPETITIVE HUMAN-STYLE AI PROFILES (ALL 11 DETACHMENTS COVERED)
   * ============================================================================ */

  var greenTideProfile = {
    label: 'Green Tide & War Horde (2-Wave Pressure & Sticky Flood)',
    preferredDetachments: ['Green Tide', 'War Horde'],
    roleWeights: {
      melee: 1.45,
      hybrid: 1.2,
      transport: 1.25,
      screen: 1.1,
      gunline: 0.78,
      artillery: 0.75,
      aircraft: 0.9
    },
    advanceBias: 1.45,
    stageInCover: 1.05,
    objectiveBias: 1.3,
    deploy: {
      preferRuinsFor: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Big Mek with Shokk Attack Gun', 'Nobz', 'Breaka Boyz'],
      reservesUnits: ['Stormboyz', 'Deffkoptas'],
      screenUnits: ['Gretchin', 'Runtherd', 'Kommandos', 'Boss Snikrot'],
      backlineUnits: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Mek Gunz', 'Big Mek with Shokk Attack Gun'],
      forwardUnits: [
        'Boyz Mob', 'Beast Snagga Boyz', 'Nobz', 'Meganobz', 'Breaka Boyz',
        'Ghazghkull Thraka', 'Warboss', 'Warboss in Mega Armour', 'Painboy',
        'Trukk', 'Battlewagon', 'Gorkanaut', 'Warbikers'
      ],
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
      prioritizeGretchinHomeObjective: true,
      riledUpMaxEnemyDist: 20,
      riledUpDefensiveSave: true,
      riledUpTargets: [
        'Boyz Mob', 'Beast Snagga Boyz', 'Nobz', 'Meganobz', 'Breaka Boyz',
        'Burna Boyz', 'Kommandos', 'Squighog Boyz', 'Warbikers'
      ]
    },
    movement: {
      disembarkEnemyDist: 12,
      riledUpDisembarkDist: 16,
      battlewagonAssaultDisembarkDist: 13,
      advanceInfantryAboveDist: 8,
      rerollAdvanceMax: 3,
      stageInRuinsAboveDist: 10,
      holdFiringDeckUntilDist: 22,
      ghazAuraRange: 6,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.4,
      clearScreensMultiplier: 1.45,
      targetPriority: ['Infantry', 'Battleline', 'Character', 'Vehicle', 'Monster']
    },
    charge: {
      greenTideMaxDist: 11,
      defaultMaxDist: 10,
      maxChargeDist: 11,
      priorityOrder: [
        'Warboss in Mega Armour', 'Ghazghkull Thraka', 'Mozrog Skragbad',
        'Breaka Boyz', 'Meganobz', 'Nobz', 'Warboss', 'Beastboss',
        'Squighog Boyz', 'Boyz Mob', 'Beast Snagga Boyz', 'Stormboyz'
      ]
    }
  };

  var bullyBoyzProfile = {
    label: 'Bully Boyz & Wreckas (Elite Scalpels & Assault Wagons)',
    preferredDetachments: ['Bully Boyz', 'Brute Bosses', 'Wreckas'],
    roleWeights: {
      melee: 1.5,
      hybrid: 1.25,
      transport: 1.3,
      screen: 1.0,
      gunline: 0.85,
      artillery: 0.75,
      aircraft: 0.85
    },
    advanceBias: 1.35,
    stageInCover: 1.15,
    objectiveBias: 1.15,
    deploy: {
      preferRuinsFor: ['Nobz', 'Meganobz', 'Breaka Boyz', 'Tankbustas', 'Flash Gitz', 'Lootas'],
      reservesUnits: ['Stormboyz', 'Deffkoptas'],
      screenUnits: ['Gretchin', 'Runtherd', 'Kommandos'],
      backlineUnits: ['Tankbustas', 'Lootas', 'Mek Gunz', 'Big Mek with Shokk Attack Gun'],
      forwardUnits: [
        'Ghazghkull Thraka', 'Warboss in Mega Armour', 'Warboss', 'Meganobz',
        'Nobz', 'Breaka Boyz', 'Battlewagon', 'Trukk', 'Gorkanaut', 'Morkanaut'
      ],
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
      prioritizeGretchinHomeObjective: true,
      riledUpMaxEnemyDist: 21,
      riledUpDefensiveSave: true,
      riledUpTargets: [
        'Meganobz', 'Nobz', 'Breaka Boyz', 'Boyz Mob', 'Beast Snagga Boyz', 'Flash Gitz'
      ]
    },
    movement: {
      disembarkEnemyDist: 12,
      riledUpDisembarkDist: 16,
      battlewagonAssaultDisembarkDist: 13,
      advanceInfantryAboveDist: 8,
      rerollAdvanceMax: 3,
      stageInRuinsAboveDist: 9,
      holdFiringDeckUntilDist: 24,
      ghazAuraRange: 6,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.1,
      clearScreensMultiplier: 1.5,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry']
    },
    charge: {
      greenTideMaxDist: 11,
      defaultMaxDist: 10,
      maxChargeDist: 11,
      priorityOrder: [
        'Warboss in Mega Armour', 'Ghazghkull Thraka', 'Breaka Boyz',
        'Meganobz', 'Nobz', 'Warboss', 'Deff Dread', 'Boyz Mob'
      ]
    }
  };

  var dreadMobProfile = {
    label: 'Dread Mob & Dakka (Walkers, Nauts & Mek Support)',
    preferredDetachments: ['Dread Mob', 'Madcap Meks', 'Shoota Boyz'],
    roleWeights: {
      gunline: 1.35,
      hybrid: 1.3,
      transport: 1.1,
      melee: 1.15,
      screen: 1.05,
      artillery: 1.25,
      aircraft: 0.95
    },
    advanceBias: 0.9,
    stageInCover: 1.15,
    objectiveBias: 1.05,
    deploy: {
      preferRuinsFor: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Big Mek with Shokk Attack Gun', 'Nazdreg'],
      reservesUnits: ['Stormboyz', 'Deffkoptas'],
      screenUnits: ['Gretchin', 'Runtherd', 'Zodgrod Wortsnagga'],
      backlineUnits: [
        'Lootas', 'Tankbustas', 'Flash Gitz', 'Mek Gunz',
        'Big Mek with Shokk Attack Gun', 'Gunwagon', "Big'ed Bossbunka"
      ],
      forwardUnits: [
        'Stompa', 'Gorkanaut', 'Morkanaut', 'Deff Dread', 'Killa Kans',
        'Big Mek Dakkarig', 'Battlewagon', 'Trukk', 'Meganobz', 'Mek', 'Boyz Mob'
      ],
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
      prioritizeGretchinHomeObjective: true,
      riledUpMaxEnemyDist: 20,
      riledUpDefensiveSave: true,
      riledUpTargets: [
        'Meganobz', 'Flash Gitz', 'Tankbustas', 'Lootas', 'Boyz Mob', 'Nobz', 'Breaka Boyz'
      ]
    },
    movement: {
      escortVehiclesWithMekWithin: 3,
      disembarkEnemyDist: 11,
      riledUpDisembarkDist: 14,
      battlewagonAssaultDisembarkDist: 12,
      advanceInfantryAboveDist: 10,
      rerollAdvanceMax: 3,
      stageInRuinsAboveDist: 10,
      holdFiringDeckUntilDist: 24,
      kiteGunlineBelowDist: 10,
      kiteArtilleryBelowDist: 12,
      ghazAuraRange: 6,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 2.9,
      clearScreensMultiplier: 1.25,
      targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      greenTideMaxDist: 10,
      defaultMaxDist: 9,
      maxChargeDist: 10,
      priorityOrder: [
        'Stompa', 'Gorkanaut', 'Morkanaut', 'Deff Dread', 'Killa Kans',
        'Ghazghkull Thraka', 'Warboss in Mega Armour', 'Meganobz', 'Breaka Boyz', 'Nobz'
      ]
    }
  };

  var squigStampedeProfile = {
    label: 'Da Big Hunt & Kult of Speed (Fast Monster-Hunter Stampede)',
    preferredDetachments: ['Da Big Hunt', 'Kult of Speed'],
    roleWeights: {
      melee: 1.45,
      hybrid: 1.3,
      transport: 1.35,
      screen: 0.95,
      gunline: 0.85,
      artillery: 0.7,
      aircraft: 1.05
    },
    advanceBias: 1.55,
    stageInCover: 0.8,
    objectiveBias: 1.15,
    deploy: {
      preferRuinsFor: ['Lootas', 'Tankbustas', 'Flash Gitz'],
      reservesUnits: ['Deffkoptas', 'Stormboyz'],
      screenUnits: ['Gretchin', 'Runtherd', 'Kommandos'],
      backlineUnits: ['Rukkatrukk Squigbuggies', 'Lootas', 'Tankbustas', 'Mek Gunz'],
      forwardUnits: [
        'Mozrog Skragbad', 'Beastboss on Squigosaur', 'Squighog Boyz',
        'Kill Rig', 'Hunta Rig', 'Beast Snagga Boyz', 'Beastboss', 'Painboss',
        'Deffkilla Wartrike', 'Warbikers', 'Wartrakks', 'Megatrakk Scrapjet',
        'Warbuggies', 'Trukk', 'Battlewagon'
      ],
      transportPairs: {
        'Kill Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Wurrboy'],
        'Hunta Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Wurrboy'],
        Battlewagon: ['Nobz', 'Meganobz', 'Breaka Boyz', 'Ghazghkull Thraka', 'Warboss in Mega Armour'],
        Trukk: ['Meganobz', 'Nobz', 'Breaka Boyz', 'Boyz Mob', 'Warboss', 'Painboy']
      }
    },
    command: {
      prioritizeGretchinHomeObjective: true,
      riledUpMaxEnemyDist: 22,
      riledUpDefensiveSave: true,
      riledUpTargets: [
        'Squighog Boyz', 'Beast Snagga Boyz', 'Warbikers', 'Nobz', 'Boyz Mob', 'Meganobz', 'Breaka Boyz'
      ]
    },
    movement: {
      advanceCavalryAndVehicles: true,
      disembarkEnemyDist: 12,
      riledUpDisembarkDist: 16,
      battlewagonAssaultDisembarkDist: 13,
      advanceInfantryAboveDist: 7,
      rerollAdvanceMax: 3,
      stageInRuinsAboveDist: 12,
      holdFiringDeckUntilDist: 20,
      ghazAuraRange: 6,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 2.8,
      clearScreensMultiplier: 1.4,
      targetPriority: ['Monster', 'Vehicle', 'Transport', 'Character', 'Infantry']
    },
    charge: {
      greenTideMaxDist: 11,
      defaultMaxDist: 11,
      maxChargeDist: 12,
      priorityOrder: [
        'Mozrog Skragbad', 'Beastboss on Squigosaur', 'Squighog Boyz',
        'Deffkilla Wartrike', 'Kill Rig', 'Hunta Rig', 'Beastboss',
        'Beast Snagga Boyz', 'Warbikers', 'Ghazghkull Thraka', 'Breaka Boyz', 'Nobz'
      ]
    }
  };

  var runtSwarmProfile = {
    label: 'Runt Swarm (Grot Flood, Kans & Objective Denial)',
    preferredDetachments: ['Runt Swarm'],
    roleWeights: {
      screen: 1.4,
      hybrid: 1.3,
      artillery: 1.3,
      gunline: 1.15,
      melee: 1.05,
      transport: 1.0,
      aircraft: 0.85
    },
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
      prioritizeGretchinHomeObjective: true,
      riledUpMaxEnemyDist: 20,
      riledUpDefensiveSave: true,
      riledUpTargets: ['Gretchin', 'Boyz Mob', 'Nobz', 'Meganobz']
    },
    movement: {
      escortVehiclesWithMekWithin: 3,
      disembarkEnemyDist: 11,
      riledUpDisembarkDist: 14,
      advanceInfantryAboveDist: 8,
      rerollAdvanceMax: 3,
      stageInRuinsAboveDist: 10,
      holdFiringDeckUntilDist: 24,
      kiteArtilleryBelowDist: 12,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.5,
      clearScreensMultiplier: 1.25,
      targetPriority: ['Infantry', 'Battleline', 'Vehicle', 'Monster', 'Character']
    },
    charge: {
      greenTideMaxDist: 10,
      defaultMaxDist: 9,
      maxChargeDist: 10,
      priorityOrder: ['Killa Kans', 'Deff Dread', 'Meganobz', 'Nobz', 'Boyz Mob']
    }
  };

  // Use 'dread-mech' (matches js/factions/orks.js ID so UI dropdown has zero duplicate entries)
  var PROFILES = {
    'default': greenTideProfile,
    'green-tide': greenTideProfile,
    'bully-boyz': bullyBoyzProfile,
    'dread-mech': dreadMobProfile,
    'squig-stampede': squigStampedeProfile,
    'runt-swarm': runtSwarmProfile
  };

  /* ============================================================================
   * 3. INTERNAL TACTICAL & LIST-ADAPTIVE HELPERS
   * ============================================================================ */

  function isKultSpeedEligible(u, C) {
    return !!(u && C.arm && hasDet(C.arm[u.p], 'Kult of Speed') &&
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
    if (!u) return false;
    var r = unitRole(u, C);
    return r === 'melee' || r === 'hybrid';
  }

  function isAssaultTransport(u) {
    return !!(u && ASSAULT_TRANSPORT_RE.test(u.name || ''));
  }

  // Dedicated light/box transports (excludes Nauts, Stompa, and Rigs which are combat monsters in their own right)
  function isDedicatedTaxi(u) {
    return !!(u && /^(Trukk|Battlewagon)$/.test(u.name || ''));
  }

  function hasTorrentWeapon(u, C) {
    var R = rules();
    var ws = R.WPof ? R.WPof(u, C) : [];
    return ws.some(function (w) { return w.t === 'r' && /\bTorrent\b/i.test(w.kw || ''); });
  }

  // Detects whether a unit has meaningful ranged firepower (including Shoota Boyz swaps or attached SAG Big Mek)
  function hasMeaningfulDakka(u, C) {
    if (!u) return false;
    if (REAL_SHOOTERS_RE.test(u.name || '')) return true;
    if (u.ldr === 'Big Mek with Shokk Attack Gun' || u.ldr === 'Nazdreg' || u.ldr === 'Big Mek') return true;
    var R = rules();
    var ws = R.WPof ? R.WPof(u, C) : (u.wps || []);
    if (u.name === 'Boyz Mob' && ws.some(function (w) { return w.n === 'Shoota' || w.n === 'Rokkit Launcha'; })) {
      var armSide = C.arm && C.arm[u.p];
      if (hasDet(armSide, 'Shoota Boyz')) return true;
    }
    return false;
  }

  function maxRangedReachOf(u, C) {
    var R = rules();
    var ws = R.WPof ? R.WPof(u, C) : (u.wps || []);
    var r = 0;
    ws.forEach(function (w) {
      if (w.t === 'r' && w.R > r && !/\bPIS\b/.test(w.kw || '')) r = w.R;
    });
    return r;
  }

  function liveModelsOf(u, cur) {
    if (!u || !Array.isArray(u.models)) return [];
    if (!Array.isArray(cur)) return u.models.filter(function (m) { return m.placed !== false; });
    return u.models
      .map(function (m) {
        var found = cur.find(function (z) { return z.id === m.id; });
        return found ? Object.assign({}, m, found) : m;
      })
      .filter(function (m) { return m.placed !== false; });
  }

  function unitMinDistToUnit(a, b, cur) {
    var G = geo();
    var ma = liveModelsOf(a, cur);
    var mb = liveModelsOf(b, cur);
    if (!ma.length || !mb.length) return 999;
    var best = 999;
    ma.forEach(function (m) {
      mb.forEach(function (o) {
        var d = G.ed ? G.ed(m, o) : G.dist(m, o);
        if (d < best) best = d;
      });
    });
    return best;
  }

  function minEnemyEdgeDist(u, C, cur) {
    var G = geo();
    var myModels = liveModelsOf(u, cur);
    var enemies = ((cur || C.all) || []).filter(function (o) { return o.placed !== false && o.p !== u.p; });
    if (!myModels.length || !enemies.length) return 999;
    var best = 999;
    myModels.forEach(function (m) {
      enemies.forEach(function (e) {
        var d = G.ed ? G.ed(m, e) : G.dist(m, e);
        if (d < best) best = d;
      });
    });
    return best;
  }

  // Accurate post-Normal-Move required 2D6 Charge roll (prevents Advancing when already in easy Charge range!)
  function estPostMoveChargeNeed(u, C, Mv, cur, targetUnit) {
    var G = geo();
    var R = rules();
    var edgeD = targetUnit ? unitMinDistToUnit(u, targetUnit, cur) : minEnemyEdgeDist(u, C, cur);
    if (edgeD >= 900) return 999;
    var er = G.ENGAGEMENT_RANGE || 2;
    var shPen = R.isShaken && R.isShaken(u, C) ? 2 : 0;
    var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
    var chBonus = mvMod.chargeBonus || 0;
    return Math.max(0, edgeD - (Mv || 0) - er + shPen - chBonus);
  }

  // Checks if a Firing Deck transport has embarked shooters that can shoot after a Normal Move
  function shouldHoldAdvanceForFiringDeck(tr, C, Mv, cur) {
    if (!tr || tr.ard || isKultSpeedEligible(tr, C) || tr.ru) return false;
    var D = data();
    var fdeck = (D.FDECK && D.FDECK[tr.name]) || 0;
    if (!fdeck) return false;
    var cargo = (C.units || []).filter(function (c) {
      return c.inT === tr.id && c.status === 'embarked' && hasMeaningfulDakka(c, C);
    });
    if (!cargo.length) return false;
    var bestGunRange = cargo.reduce(function (mx, c) { return Math.max(mx, maxRangedReachOf(c, C)); }, 0);
    if (!bestGunRange) return false;
    var edgeD = minEnemyEdgeDist(tr, C, cur);
    return edgeD <= (Mv + bestGunRange);
  }

  function findGhaz(C, p, cur) {
    var ghaz = (C.units || []).find(function (z) {
      return z.p === p && z.status === 'placed' && (z.models || []).length &&
        (z.name === 'Ghazghkull Thraka' || z.ldr === 'Ghazghkull Thraka');
    });
    if (!ghaz) return null;
    if (!cur) return ghaz;
    return Object.assign({}, ghaz, { models: liveModelsOf(ghaz, cur) });
  }

  function isUnitExposedToEnemy(u, C) {
    var G = geo();
    if (!u || !(u.models && u.models.length)) return false;
    var enemies = (C.units || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length;
    });
    return enemies.some(function (e) {
      return unitMinDistToUnit(u, e) <= 30 && G.los && G.los(e, u, C.tNo, C.terrain);
    });
  }

  function isObjContestedOrUnheld(objIdx, C, p) {
    var cc = ctrlOf(C);
    return !cc[objIdx] || cc[objIdx].h !== p;
  }

  function unitOnStickySafeObj(u, C) {
    var G = geo();
    var M = maps();
    if (!u || !(u.models && u.models.length)) return false;
    var objs = (C.terrain && C.terrain.obj) || [];
    var E = (C.all || []).filter(function (o) { return o.placed !== false && o.p !== u.p; });
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      var onIt = u.models.some(function (m) { return M.objIn && M.objIn(m, o, C.terrain); });
      if (onIt && C.stk && C.stk[i] === u.p) {
        var threat = E.some(function (e) { return G.dist(e, o) <= 12; });
        if (!threat) return true;
      }
    }
    return false;
  }

  function isSoleNonStickyHolder(u, C) {
    var M = maps();
    var objs = (C.terrain && C.terrain.obj) || [];
    for (var i = 0; i < objs.length; i++) {
      var o = objs[i];
      var onIt = (u.models || []).some(function (m) { return m.placed !== false && M.objIn && M.objIn(m, o, C.terrain); });
      if (!onIt) continue;
      if (C.stk && C.stk[i] === u.p) continue;
      var allyAlsoOn = (C.units || []).some(function (z) {
        return z.p === u.p && z.id !== u.id && z.status === 'placed' && !z.bs &&
          (z.models || []).some(function (m) { return m.placed !== false && M.objIn && M.objIn(m, o, C.terrain); });
      });
      if (!allyAlsoOn) return true;
    }
    return false;
  }

  // Finds a legal Weirdboy + Boyz Mob pair within 6" eligible for Da Jump when far from the front
  function findWeirdboyJumpCandidate(C, cur) {
    var G = geo();
    var R = rules();
    var p = C.p;
    var wbs = (C.units || []).filter(function (x) {
      return x.p === p && x.status === 'placed' && !x.dj && !x.bs &&
        (x.name === 'Weirdboy' || x.ldr === 'Weirdboy');
    });
    if (!wbs.length) return null;

    var curCtx = cur ? Object.assign({}, C, { all: cur }) : C;
    for (var wi = 0; wi < wbs.length; wi++) {
      var wb = wbs[wi];
      var wbModels = liveModelsOf(wb, cur).filter(function (m) { return m.n === 'Weirdboy' || wb.name === 'Weirdboy'; });
      if (!wbModels.length) continue;

      var boyzCandidates = (C.units || []).filter(function (b) {
        if (b.p !== p || b.status !== 'placed' || b.name !== 'Boyz Mob') return false;
        if (R.eng && R.eng(b, curCtx)) return false;
        if (isSoleNonStickyHolder(b, curCtx)) return false;
        // Only jump Boyz that are currently slogging far behind the action (>15" edge-to-edge from enemies)
        if (minEnemyEdgeDist(b, C, cur) <= 15) return false;
        var bModels = liveModelsOf(b, cur);
        var minD = 999;
        wbModels.forEach(function (wm) {
          bModels.forEach(function (bm) {
            var d = G.ed ? G.ed(wm, bm) : G.dist(wm, bm);
            if (d < minD) minD = d;
          });
        });
        return minD <= 6 + 1e-9;
      });

      if (boyzCandidates.length) {
        return { wb: wb, boyz: boyzCandidates[0] };
      }
    }
    return null;
  }

  function pickPreferredEnemy(u, C, c0, cur) {
    var G = geo();
    var M = maps();
    var enemies = (C.units || []).filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length;
    });
    if (!enemies.length) return null;

    var armSide = C.arm && C.arm[u.p];
    var wantsBigTarget = ANTI_TANK_MELEE_RE.test(u.name || '') ||
      (/Beast Snagga/i.test(u.kw || '') && hasDet(armSide, 'Da Big Hunt')) ||
      (/^(Breaka Boyz|Tankbustas)$/.test(u.name || '') && hasDet(armSide, 'Wreckas'));
    var wantsCharacters = u.name === 'Boss Snikrot' || u.ldr === 'Boss Snikrot';
    var wantsInfantry = /^(Boyz Mob|Burna Boyz|Kommandos|Warbikers|Stormboyz)$/.test(u.name || '');
    var objs = (C.terrain && C.terrain.obj) || [];

    var best = null;
    enemies.forEach(function (t) {
      var liveT = cur ? Object.assign({}, t, { models: liveModelsOf(t, cur) }) : t;
      if (!liveT.models.length) return;
      var cen = G.cen(liveT);
      var d = G.dist(c0, cen);
      var edgeD = unitMinDistToUnit(u, liveT, cur);
      var kw = t.kw || '';
      var mult = 1.0;

      if (wantsCharacters && (/Character/i.test(kw) || t.ldr)) {
        mult *= 0.65;
      } else if (wantsBigTarget && /Vehicle|Monster|Titanic/i.test(kw)) {
        mult *= 0.72;
      } else if (wantsInfantry) {
        if (/Infantry/i.test(kw) && !/Vehicle|Monster|Titanic/i.test(kw)) mult *= 0.8;
        else if (/Titanic/i.test(kw)) mult *= 1.45;
      }

      var onObj = liveT.models.some(function (m) {
        return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
      });
      if (onObj) mult *= 0.82;

      var effDist = edgeD * mult;
      if (!best || effDist < best.effDist) {
        best = { unit: t, cen: cen, d: d, edgeD: edgeD, effDist: effDist };
      }
    });
    return best;
  }

  /* ============================================================================
   * 4. FACTION AI HOOKS (PLUGS DIRECTLY INTO general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Gretchin CP Farm) ---- */
    pickAnchor: function (L, C, profile) {
      var cmdCfg = (profile && profile.command) || {};
      if (cmdCfg.prioritizeGretchinHomeObjective !== false) {
        // Prefer standard Gretchin over Zodgrod's Super Runts so Zodgrod can push forward
        var plainGrot = L.find(function (x) { return x.name === 'Gretchin' && !x.ldr; });
        if (plainGrot) return plainGrot;
        var anyGrot = L.find(function (x) { return x.name === 'Gretchin'; });
        if (anyGrot) return anyGrot;
      }
      return null;
    },

    /* ---- Deployment: List-Aware Transport Embarkation Matching ---- */
    canEmbark: function (u, t, C, profile) {
      if (!u || !t) return false;
      var uName = u.name || '';
      var tName = t.name || '';
      var uKw = u.kw || '';
      var D = data();
      var capMap = D.CAP || {};

      // Kill Rig & Hunta Rig can ONLY carry Beast Snagga Infantry
      if (RIG_TRANSPORT_RE.test(tName)) {
        return BEAST_SNAGGA_INF_RE.test(uName) || (/Beast Snagga/i.test(uKw) && /Infantry/i.test(uKw));
      }

      // Big'ed Bossbunka is an immobile gun bunker -> load ranged specialists only
      if (tName === "Big'ed Bossbunka") {
        return /^(Flash Gitz|Lootas|Tankbustas|Burna Boyz)$/.test(uName);
      }

      // Reserve general transport capacity for slow/fragile Elite Scalpels (Meganobz M5, Nobz, Breaka Boyz, Ghaz) before loading cheap Boyz
      if (uName === 'Boyz Mob' && C && Array.isArray(C.units)) {
        var genTransportSeats = C.units
          .filter(function (tr) {
            return tr.p === u.p && /Transport/.test(tr.kw || '') &&
              !RIG_TRANSPORT_RE.test(tr.name) && tr.name !== "Big'ed Bossbunka";
          })
          .reduce(function (s, tr) { return s + (capMap[tr.name] || 0); }, 0);
        var priorityDemand = C.units
          .filter(function (z) {
            return z.p === u.p && z.status === 'pending' && PRIORITY_CARGO_RE.test(z.name || '');
          })
          .reduce(function (s, z) { return s + (z.models ? z.models.length : z.n || 0); }, 0);
        if (priorityDemand > 0 && priorityDemand + (u.models ? u.models.length : u.n || 10) > genTransportSeats) {
          return false;
        }
      }

      // Assault Transports (Gut Hatch): prioritize melee hammers & Firing Deck shooters
      if (ASSAULT_TRANSPORT_RE.test(tName)) {
        return /^(Ghazghkull Thraka|Meganobz|Nobz|Breaka Boyz|Warboss in Mega Armour|Big Mek in Mega Armour|Flash Gitz|Tankbustas|Warboss|Boyz Mob)$/.test(uName);
      }

      // Trukk: versatile taxi for Meganobz (M5!), Nobz, Breaka Boyz, Burna Boyz, Boyz, or Drive-by Dakka
      if (tName === 'Trukk') {
        var armSide = C && C.arm && C.arm[u.p];
        var isDakkaList = (profile && (profile.id === 'dread-mob' || profile.id === 'dread-mech')) ||
          hasDet(armSide, 'Dread Mob') || hasDet(armSide, 'Madcap Meks');
        if (isDakkaList) {
          return /^(Flash Gitz|Tankbustas|Lootas|Burna Boyz|Meganobz|Nobz|Breaka Boyz|Boyz Mob|Mek|Warboss|Warboss in Mega Armour|Big Mek in Mega Armour|Painboy)$/.test(uName);
        }
        return /^(Meganobz|Nobz|Breaka Boyz|Boyz Mob|Burna Boyz|Flash Gitz|Tankbustas|Warboss|Warboss in Mega Armour|Big Mek in Mega Armour|Painboy|Bigboss|Bannernob|Mek)$/.test(uName);
      }

      return false;
    },

    /* ---- Deployment: Ruins Staging for Fragile Shooters & Scalpels ---- */
    deployAnchor: function (u, rect, C) {
      var G = geo();
      var ruins = (C.terrain && C.terrain.ruin) || [];
      if (!ruins.length) return null;

      var wantsForwardRuin = /^(Nobz|Meganobz|Breaka Boyz|Ghazghkull Thraka|Boyz Mob|Beast Snagga Boyz|Kommandos)$/.test(u.name || '');
      var wantsBackRuin = /^(Lootas|Tankbustas|Flash Gitz|Big Mek with Shokk Attack Gun|Nazdreg)$/.test(u.name || '');
      if (!wantsForwardRuin && !wantsBackRuin) return null;

      var dw = C.cfg && C.cfg.map === 'dow';
      var ref = wantsForwardRuin
        ? (dw ? { x: (rect.x0 + rect.x1) / 2, y: rect.y1 - 1.5 } : { x: rect.x1 - 1.5, y: (rect.y0 + rect.y1) / 2 })
        : { x: (rect.x0 + rect.x1) / 2, y: (rect.y0 + rect.y1) / 2 };

      var bestRuin = ruins
        .map(function (z) { return { x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 }; })
        .reduce(function (b, p) { return !b || G.dist(p, ref) < G.dist(b, ref) ? p : b; }, null);

      return bestRuin && clampZ(bestRuin, rect.x0, rect.y0, rect.x1, rect.y1);
    },

    /* ---- Command Phase: Legal On-Board "Riled Up" & Gretchin Economy ---- */
    onCommand: function (C, A, info) {
      var M = maps();
      var R = rules();
      var profile = info.profile || {};
      var cmdCfg = profile.command || {};
      var baseMaxDist = cmdCfg.riledUpMaxEnemyDist != null ? cmdCfg.riledUpMaxEnemyDist : 20;
      var targets = Array.isArray(cmdCfg.riledUpTargets) ? cmdCfg.riledUpTargets : null;
      var armSide = C.arm && C.arm[C.p];
      var isBully = hasDet(armSide, 'Bully Boyz') || hasDet(armSide, 'Brute Bosses');
      var isShoota = hasDet(armSide, 'Shoota Boyz');
      var isRunt = hasDet(armSide, 'Runt Swarm');
      var objs = (C.terrain && C.terrain.obj) || [];

      C.units
        .filter(function (z) {
          // Strict 11e legality (matches human UI): only placed on-board units with an attached Character may activate Riled Up
          if (z.p !== C.p || z.status !== 'placed' || !(z.models || []).length) return false;
          if (!z.ldr || !/Character/.test(z.ldk || '') || z.ru) return false;
          if (targets && targets.indexOf(z.name) < 0 && !SCALPEL_RE.test(z.name) &&
              !(isRunt && z.name === 'Gretchin') && !(isShoota && /Boyz/i.test(z.kw || ''))) {
            return false;
          }

          var dE = minEnemyEdgeDist(z, C);
          var Mv = R.Mof ? (R.Mof(z, C) || 6) : 6;
          var strikeReach = Math.max(baseMaxDist, Mv + 13);

          var offensiveTrigger = dE <= strikeReach;

          var onObj = z.models.some(function (m) {
            return objs.some(function (o) { return M.objIn && M.objIn(m, o, C.terrain); });
          });
          var defensiveTrigger = cmdCfg.riledUpDefensiveSave !== false &&
            (onObj || isUnitExposedToEnemy(z, C)) &&
            (SCALPEL_RE.test(z.name) || z.cost >= 110 || (isBully && /Elite|Character/i.test(z.kw || '')));

          var dakkaTrigger = (z.ldr === 'Big Mek with Shokk Attack Gun' || (isShoota && /Boyz/i.test(z.kw || ''))) &&
            visT(z, 0, C).length > 0;

          var runtTrigger = isRunt && z.name === 'Gretchin' && (onObj || dE <= 16);

          return offensiveTrigger || defensiveTrigger || dakkaTrigger || runtTrigger;
        })
        .forEach(function (x) {
          if (A.patchU) A.patchU(x.id, function (q) { return Object.assign({}, q, { ru: true }); });
          if (A.say) A.say(pl(C.p) + ': ' + x.ldr + ' makes ' + x.label + ' Riled Up.');
          info.lines.push(
            'Riled Up: ' + x.ldr + ' makes ' + x.label +
            ' Riled Up until Player B\u2019s next Command Phase (Charge after Advancing, Assault on ranged weapons, 5+ Invulnerable Save).'
          );
        });

      // Log home Gretchin anchor
      if (cmdCfg.prioritizeGretchinHomeObjective !== false) {
        var home = homeObjOf(C);
        var grot = home && info.mine.find(function (x) {
          return x.name === 'Gretchin' && (x.models || []).some(function (m) {
            return M.objIn && M.objIn(m, home, C.terrain);
          });
        });
        if (grot) {
          info.lines.push('Home Anchor: ' + grot.label + ' holds the home Objective (Thievin\u2019 Scavengers CP farm).');
        }
      }
    },

    /* ---- Movement Ordering: Transports & Ghaz First, Meks After Vehicles ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Transport/i.test(u.kw || '')) return 1;
        if (u.name === 'Ghazghkull Thraka' || u.ldr === 'Ghazghkull Thraka') return 2;
        if (/Vehicle|Monster/i.test(u.kw || '') && !hasU(u, 'Mek')) return 3;
        if (TRADE_WAVE_RE.test(u.name || '')) return 4;
        if (SCALPEL_RE.test(u.name || '')) return 5;
        if (hasU(u, 'Mek')) return 7;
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

      // Post-move disembark (Transport already moved)
      if (state.moved) {
        // Assault Transports (Battlewagon, Gorkanaut, Morkanaut, Stompa) with Gut Hatch
        if ((state.assaultDisembark || isAssaultTransport(tr)) && !isPureShooter) {
          var reach = c.ru ? (assaultDisDist + 4) : assaultDisDist;
          if (state.enemyDist <= reach || state.objWithin(reach)) return true;
        }
        // Ranged specialists: disembark to claim an objective, or if Transport lacks Firing Deck ('Ard Case / Naut),
        // or if Tankbustas/Flash Gitz unlock datasheet buffs (+1 Hit/Wound vs Vehicles, +1A vs closest) safely
        if (isPureShooter) {
          var shootReach = c.name === 'Burna Boyz' ? 14 : 24;
          var hasNoDeck = !!tr.ard || /^(Gorkanaut|Morkanaut|Stompa)$/.test(tr.name || '');
          var wantsDatasheetBuff = (c.name === 'Tankbustas' && hasDet(armSide, 'Wreckas') && state.enemyDist <= 24 && state.enemyDist > 10) ||
            (c.name === 'Flash Gitz' && state.enemyDist <= 18 && state.enemyDist > 9 && dmgOf(tr) >= 3);
          if (state.objWithin(3) || (state.enemyDist <= shootReach && (hasNoDeck || dmgOf(tr) >= 5 || wantsDatasheetBuff))) {
            return true;
          }
        }
        if (state.objWithin(3.2) && !isPureShooter) return true;
        return false;
      }

      // Pre-move disembark (Transport has NOT moved -> cargo gets 3" disembark + full M + Advance/Charge!)
      if (!isPureShooter) {
        if (isAssaultTransport(tr)) {
          return state.enemyDist <= 9 || state.objWithin(8);
        }
        var preReach = c.ru ? riledDisDist : baseDisDist;
        return state.enemyDist <= preReach || state.objWithin(preReach);
      }

      // Burna Boyz love pre-move disembark to close within 12" Torrent / 6" Pyromaniaks range
      if (c.name === 'Burna Boyz' && (state.enemyDist <= 15 || state.objWithin(10))) {
        return true;
      }

      return false;
    },

    /* ---- Movement: High-Level Target & Aggression Selection ---- */
    pickMoveTarget: function (u, state, C, profile) {
      var G = geo();
      var R = rules();
      var mvCfg = (profile && profile.movement) || {};
      var objs = (C.terrain && C.terrain.obj) || [];
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var visEnemies = state.visibleEnemies || visT(u, 0, curCtx);
      var canSeeEnemy = typeof state.canSeeEnemy === 'boolean' ? state.canSeeEnemy : (visEnemies.length > 0);
      var uRole = state.role || unitRole(u, C);
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;
      var canAdvCh = canAdvanceAndCharge(u, C);

      // 0. Weirdboy Da Jump staging: keep a backfield Boyz Mob stationary so Weirdboy can teleport it at end of Movement
      if (u.name === 'Boyz Mob' && !state.isAnchor) {
        var jumpCand = findWeirdboyJumpCandidate(C, liveCur);
        if (jumpCand && jumpCand.boyz.id === u.id) {
          return { stay: true };
        }
      }

      // 1. Mek shadows the highest-value / most-damaged friendly Ork Vehicle for Mekaniak (+1 Hit & D3 Heal)
      if (!state.isAnchor && hasU(u, 'Mek') && !/Walker|Vehicle/i.test(u.kw || '')) {
        var vehs = C.units.filter(function (v) {
          return v.p === C.p && v.id !== u.id && v.status === 'placed' &&
            /Vehicle/i.test(v.kw || '') && (v.models || []).length && v.name !== "Big'ed Bossbunka";
        });
        var bestV = vehs.sort(function (a, b) {
          var scoreA = dmgOf(a) * 40 + a.cost + (/Titanic|Walker/i.test(a.kw || '') ? 120 : 0);
          var scoreB = dmgOf(b) * 40 + b.cost + (/Titanic|Walker/i.test(b.kw || '') ? 120 : 0);
          return scoreB - scoreA;
        })[0];
        if (bestV) {
          var liveCen = G.cen({ models: liveModelsOf(bestV, liveCur) });
          return {
            target: liveCen,
            stopDist: mvCfg.escortVehiclesWithMekWithin || 2.8,
            skipStage: true,
            adv: G.dist(state.c0, liveCen) > Mv + 2.8,
            label: bestV.label + ' (Mekaniak escort)'
          };
        }
      }

      // 2. Boyz Mob with "Get Da Good Bitz": once their objective is already sticky & safe, push forward!
      var stickyDone = u.name === 'Boyz Mob' && unitOnStickySafeObj(u, curCtx);

      // 3. Stationary Heavy Shooters (Lootas, Mek Gunz, SAG Big Mek, Bossbunka): preserve Heavy +1 Hit when targets exist
      if (u.name === "Big'ed Bossbunka") {
        return { stay: true };
      }
      if (uRole === 'artillery' || u.name === 'Lootas' || u.name === 'Big Mek with Shokk Attack Gun') {
        var hasShot = R.WPof && R.WPof(u, curCtx).some(function (w) {
          return w.t === 'r' && R.usable(w) && R.tgts(u, w, curCtx).length;
        });
        if (hasShot && minEnemyEdgeDist(u, C, liveCur) > 11) {
          return { stay: true };
        }
      }

      // 4. Transports with Assault Disembark carrying cargo: Normal Move (NOT Advance) when within Gut-Hatch delivery range
      if (state.hasCargo && isAssaultTransport(u)) {
        var bestEn = pickPreferredEnemy(u, curCtx, state.c0, liveCur);
        var nearOpen = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        var dEn = bestEn ? bestEn.edgeD : 999;
        var dOb = nearOpen ? G.dist(state.c0, nearOpen) : 999;
        var tgtObj = !!(nearOpen && dOb <= dEn * 1.15);
        var dest = tgtObj ? nearOpen : (bestEn ? bestEn.cen : null);
        if (dest) {
          var holdDeck = shouldHoldAdvanceForFiringDeck(u, C, Mv, liveCur);
          // Do NOT Advance if a Normal Move lets cargo Gut-Hatch disembark into charge range (~13") or shoot Firing Deck
          var shouldAdv = !holdDeck && (tgtObj ? dOb > (Mv + 13) : dEn > (Mv + 13)) && !hasMeaningfulDakka(u, C);
          return {
            target: dest,
            toObj: tgtObj,
            adv: shouldAdv,
            stopDist: tgtObj ? 0 : 7.5,
            skipStage: true,
            label: tgtObj ? ('Objective ' + (objs.indexOf(dest) + 1) + ' (Assault Delivery)') : (bestEn.unit.label + ' (Assault Delivery)')
          };
        }
      }

      // 5. Empty Dedicated Taxis ONLY (Trukk / Battlewagon — NEVER Stompa, Nauts, or Rigs!): grab open objectives or screen
      if (isDedicatedTaxi(u) && !state.hasCargo && !state.hold) {
        var openO = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);
        if (openO) {
          var distToO = G.dist(state.c0, openO);
          return {
            target: openO,
            toObj: true,
            adv: isKultSpeedEligible(u, C) || (!canSeeEnemy && distToO > Mv) || (u.name === 'Trukk' && distToO > Mv),
            stopDist: 0,
            skipStage: true,
            label: 'Objective ' + (objs.indexOf(openO) + 1) + ' (empty transport grab)'
          };
        }
      }

      // 6. Aggressive Melee & Hybrid Orks (including Nauts, Stompa, Rigs, and Sticky-Done Boyz)
      if ((isMeleeOrk(u, curCtx) || stickyDone) && !state.isAnchor && (!state.hold || stickyDone)) {
        var prefEn = pickPreferredEnemy(u, curCtx, state.c0, liveCur);
        var nearOpenObj = (state.openObjs || []).reduce(function (b, o) {
          return !b || G.dist(state.c0, o) < G.dist(state.c0, b) ? o : b;
        }, null);

        var distEn = prefEn ? prefEn.edgeD : Infinity;
        var distObj = nearOpenObj ? G.dist(state.c0, nearOpenObj) : Infinity;

        var objBias = TRADE_WAVE_RE.test(u.name || '')
          ? (profile.objectiveBias || 1.25) * 1.2
          : (profile.objectiveBias || 1.0) * 0.85;

        var goObj = !canSeeEnemy
          ? !!(nearOpenObj && distObj <= distEn)
          : !!(nearOpenObj && distObj <= distEn * objBias);

        var Q = goObj ? nearOpenObj : (prefEn ? prefEn.cen : null);
        if (!Q) return null;

        var chLim = HOOKS.chargeLimit(u, 10, curCtx, profile);
        var chargeNeed = estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prefEn ? prefEn.unit : null);
        var normalReachesCharge = !canAdvCh && chargeNeed <= (chLim - 1);
        var hasBigGuns = hasMeaningfulDakka(u, curCtx);
        var gunReach = maxRangedReachOf(u, curCtx);
        var normalReachesDakka = hasBigGuns && !canAdvCh && canSeeEnemy && distEn <= (Mv + gunReach);

        var wantsAdvance;
        if (canAdvCh) {
          wantsAdvance = G.dist(state.c0, Q) > 4;
        } else if (normalReachesCharge || normalReachesDakka) {
          // Preserve Charge eligibility or Heavy Naut/Stompa/Shoota shooting!
          wantsAdvance = false;
        } else if (!canSeeEnemy) {
          wantsAdvance = true;
        } else if (goObj) {
          wantsAdvance = distObj > Mv;
        } else {
          wantsAdvance = chargeNeed > (chLim - 1);
        }

        // Torrent units (Burna Boyz, Kill Rig Wurrtower, Skorcha Dreads) never Advance out of a 12" roast + charge
        if (hasTorrentWeapon(u, curCtx) && !canAdvCh && canSeeEnemy && distEn <= Mv + 12) {
          wantsAdvance = false;
        }

        return {
          target: Q,
          toObj: goObj,
          adv: wantsAdvance,
          stopDist: goObj ? 0 : ((G.ENGAGEMENT_RANGE || 2) + 0.5),
          overrideHold: stickyDone,
          label: goObj
            ? ('Objective ' + (objs.indexOf(Q) + 1) + (stickyDone ? ' (leaving sticky obj)' : ''))
            : (prefEn.unit.label + (canAdvCh ? ' (Riled Up / Speed rush)' : ''))
        };
      }

      return null;
    },

    /* ---- Movement: Advance Tuning (True Edge-to-Edge Charge & Firing Deck Protection) ---- */
    modifyAdvance: function (u, advState, C, A, profile) {
      if (advState.kiteMode || advState.isAnchor) return null;
      var R = rules();
      var Mv = R.Mof ? (R.Mof(u, C) || 6) : 6;

      // Never Advance a Firing Deck transport when its embarked shooters have targets in Normal Move range
      if (advState.hasCargo && shouldHoldAdvanceForFiringDeck(u, C, Mv, C.all)) {
        return { adv: false };
      }

      // Riled Up or Kult of Speed units can Advance, shoot AND charge
      if (canAdvanceAndCharge(u, C) && advState.ne0 > 4) {
        return { adv: true };
      }

      if (isMeleeOrk(u, C)) {
        var chLim = HOOKS.chargeLimit(u, 10, C, profile);
        var chargeNeed = estPostMoveChargeNeed(u, C, Mv, C.all, null);
        if (chargeNeed <= chLim - 1) {
          return { adv: false }; // Preserve Charge eligibility!
        }
        if (!hasMeaningfulDakka(u, C)) {
          return { adv: true }; // Too far to charge & no real guns -> sprint with Waaagh! re-roll
        }
      }

      return null;
    },

    /* ---- Movement: Battle-Long Waaagh! Advance Re-Roll ---- */
    shouldRerollAdvance: function (u, rawRoll, C, A, profile) {
      var mvCfg = (profile && profile.movement) || {};
      var rerollMax = mvCfg.rerollAdvanceMax != null ? mvCfg.rerollAdvanceMax : 3;
      if (rawRoll <= rerollMax) {
        return { label: 'Waaagh!' };
      }
      return false;
    },

    /* ---- Movement: Candidate Filtering (Ghazghkull 6" Aura Synergy) ---- */
    filterMoveCandidates: function (u, cand, state, C, profile) {
      var G = geo();
      if (!cand || cand.length <= 1) return cand;
      if (!isMeleeOrk(u, C) || u.name === 'Ghazghkull Thraka' || u.ldr === 'Ghazghkull Thraka') return cand;

      var ghaz = findGhaz(C, u.p, state.cur);
      if (!ghaz || !ghaz.models.length) return cand;

      var auraR = (profile && profile.movement && profile.movement.ghazAuraRange) || 6;
      var inAura = cand.filter(function (o) {
        return (u.models || []).some(function (m) {
          var shifted = Object.assign({}, m, { x: m.x + o.dx, y: m.y + o.dy });
          return ghaz.models.some(function (gm) {
            return (G.ed ? G.ed(shifted, gm) : G.dist(shifted, gm)) <= auraR;
          });
        });
      });

      if (inAura.length && state.target) {
        var bestOverall = cand.reduce(function (b, o) {
          var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
          return !b || d < b.d ? { o: o, d: d } : b;
        }, null);
        var viableAura = inAura.filter(function (o) {
          var d = G.dist({ x: state.c0.x + o.dx, y: state.c0.y + o.dy }, state.target);
          return !bestOverall || d <= bestOverall.d + 2.0;
        });
        if (viableAura.length) return viableAura;
      }
      return cand;
    },

    /* ---- End of Movement: Mekaniak Vehicle Repair/+1 Hit & Native Weirdboy Da Jump ---- */
    onEndOfMovement: function (cur, C, A, info) {
      var G = geo();
      var R = rules();
      var mine = C.units.filter(function (x) {
        return x.p === C.p && x.status === 'placed' && (x.models || []).length;
      });
      var isOkV = function (t) {
        return C.arm[t.p] && (C.arm[t.p].f === 'orcs' || C.arm[t.p].f === 'orks') && /Vehicle/i.test(t.kw || '');
      };

      // 1. Mekaniak: Heal D3 + grant +1 to Hit on the highest-impact Vehicle within 3"
      mine
        .filter(function (x) { return hasU(x, 'Mek') && x.mkn !== C.tNo; })
        .forEach(function (x) {
          var t = nearOf(x, isOkV, C, cur).sort(function (a, b) {
            var sa = dmgOf(a) * 40 + a.cost + (/Titanic|Walker/i.test(a.kw || '') ? 100 : 0);
            var sb = dmgOf(b) * 40 + b.cost + (/Titanic|Walker/i.test(b.kw || '') ? 100 : 0);
            return sb - sa;
          })[0];
          if (t && A.mekAct) {
            A.mekAct(x, t);
            info.lines.push('Mekaniak (' + x.label + ') repairs and buffs ' + t.label + ' (+1 to Hit).');
          }
        });

      // 2. Weirdboy Da Jump: native execution via G.autoLayout + R.resOk + A.arrive
      var jumpPair = findWeirdboyJumpCandidate(C, cur);
      if (jumpPair && typeof A.arrive === 'function' && G.autoLayout && R.resOk) {
        var wb = jumpPair.wb;
        var boyz = jumpPair.boyz;
        var movedAlready = Array.isArray(info.trails) && info.trails.some(function (tr) { return tr.uid === boyz.id; });
        if (!movedAlready) {
          var objs = (C.terrain && C.terrain.obj) || [];
          var cc0 = ctrlOf(C);
          var openObjs = objs.filter(function (o, idx) { return !cc0[idx] || cc0[idx].h !== C.p; });
          var curCen = G.cen({ models: liveModelsOf(boyz, cur) });
          var prefEn = pickPreferredEnemy(boyz, C, curCen, cur);
          // Aim for the furthest unheld mid/enemy objective or enemy backline flank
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
              {
                rect: [0, 0, C.board.W, C.board.H],
                pm: function (q) { return !R.resOk(q.x, q.y, jumpBoyz, jumpCtx); }
              },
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
                  uid: boyz.id,
                  label: boyz.label,
                  oldModels: liveModelsOf(boyz, C.all).map(function (m) { return { x: m.x, y: m.y, r: m.r }; }),
                  fromCen: curCen,
                  toCen: G.cen({ models: placedModels }),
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

      var mult = 1.0;
      var tKw = t.kw || '';
      var wKw = w.kw || '';
      var shCfg = (profile && profile.shooting) || {};
      var armSide = C.arm && C.arm[u.p];

      // 1. Flash Gitz ("Gun-crazy Show-offs"): +1 Attack into the closest eligible target
      if (u.name === 'Flash Gitz' && w.n === 'Snazzgun') {
        var dThis = unitMinDistToUnit(u, t);
        var isClosest = !C.units.some(function (other) {
          return other.p !== u.p && other.id !== t.id && other.status === 'placed' &&
            (other.models || []).length && unitMinDistToUnit(u, other) < dThis - 0.1;
        });
        if (isClosest) mult *= 1.35;
      }

      // 2. Anti-Vehicle / Anti-Monster specialists (extra boost for Tankbustas in Wreckas)
      if (ANTI_TANK_SHOOT_RE.test(u.name || '') && /Vehicle|Monster|Titanic/i.test(tKw)) {
        mult *= (u.name === 'Tankbustas' && hasDet(armSide, 'Wreckas')) ? 1.65 : 1.35;
      }

      // 3. Rukkatrukk Squigbuggies ("Squig Barrage"): tag dangerous non-Monster/Vehicle shooters not yet debuffed
      if (u.name === 'Rukkatrukk Squigbuggies' && w.n === 'Squig Launchas' && !/Monster|Vehicle/i.test(tKw) && t.squigged == null) {
        mult *= (t.cost >= 110 ? 1.6 : 1.3);
      }

      // 4. Torrent / Burna weapons shred Infantry in cover
      if (/\bTorrent\b/i.test(wKw) && /Infantry/i.test(tKw)) {
        mult *= 1.35;
      }

      // 5. Screen-Clearing Priority: clear cheap enemy screens blocking our melee Scalpels
      var nearOurHammer = C.units.some(function (ally) {
        return ally.p === u.p && ally.status === 'placed' && (ally.models || []).length &&
          SCALPEL_RE.test(ally.name || '') && unitMinDistToUnit(ally, t) <= 13;
      });
      if (nearOurHammer && /Infantry/i.test(tKw)) {
        mult *= (shCfg.clearScreensMultiplier || 1.4);
      }

      // 6. Dread Mob self-preservation: don't risk 1 MW on a 1D6 firing low-value plink guns when a Walker is at <= 2 Wounds
      var tTough = R.Tn ? R.Tn(t, C) : (R.Tof ? R.Tof(t, C) : 4);
      if (hasDet(armSide, 'Dread Mob') && /Vehicle|Walker/i.test(u.kw || '') && remWoundsOf(u) <= 2 && w.S <= 5 && (w.AP || 0) === 0) {
        mult *= 0.2;
      }

      // 7. Anti-overkill: don't waste non-Lethal/non-Devastating S4/S5 AP0 shots into T10+ hulls when soft targets exist
      if (w.S <= 5 && (w.AP || 0) === 0 && tTough >= 10 && !/\b(LH|DW)\b/.test(wKw)) {
        mult *= 0.45;
      }

      return baseScore * mult;
    },

    /* ---- Fight Phase: Enable [PRECISION] Leader Sniping (Boss Snikrot, Ghazghkull, Painboy) ---- */
    onBeforeUnitFight: function (u, t, best) {
      if (!t || !t.ldr || !(t.models || []).some(function (m) { return m.ld; })) return;
      if (!best || !Array.isArray(best.cs)) return;
      best.cs.forEach(function (c) {
        if (c && c.w && /\bPREC\b/.test(c.w.kw || '')) {
          c.ld = true;
        }
      });
    },

    /* ---- Charge Phase: Dynamic Reach Based on Bonuses, Re-Rolls & Detachments ---- */
    chargeLimit: function (u, baseLim, C, profile) {
      var ch = (profile && profile.charge) || {};
      var armSide = C.arm && C.arm[u.p];
      var isGreenTide = hasDet(armSide, 'Green Tide');
      var isBigHunt = hasDet(armSide, 'Da Big Hunt') && /Beast Snagga/i.test(u.kw || '');

      var lim;
      if (isGreenTide && ch.greenTideMaxDist != null) lim = ch.greenTideMaxDist;
      else if (ch.maxChargeDist != null) lim = ch.maxChargeDist;
      else if (ch.defaultMaxDist != null) lim = ch.defaultMaxDist;
      else lim = isGreenTide ? 11 : 10;

      // Units with +1 to Charge (Breaka Boyz, Beastboss on Squigosaur) or Da Big Hunt re-rolls push 1" deeper
      if (PLUS_ONE_CHARGE_RE.test(u.name || '') || PLUS_ONE_CHARGE_RE.test(u.ldr || '') || isBigHunt) {
        lim = Math.min(12, lim + 1);
      }

      if (u.ru && SCALPEL_RE.test(u.name || '')) {
        lim = Math.min(12, Math.max(lim, 11));
      }

      return lim;
    },

    /* ---- Charge & Fight Priority Order ---- */
    priorityOrder: function (C, profile) {
      var ch = profile && profile.charge;
      if (ch && Array.isArray(ch.priorityOrder) && ch.priorityOrder.length) {
        return ch.priorityOrder;
      }
      return [
        'Warboss in Mega Armour',
        'Ghazghkull Thraka',
        'Mozrog Skragbad',
        'Beastboss on Squigosaur',
        'Breaka Boyz',
        'Meganobz',
        'Nobz',
        'Squighog Boyz',
        'Kill Rig',
        'Hunta Rig',
        'Stompa',
        'Gorkanaut',
        'Morkanaut',
        'Deff Dread',
        'Warboss',
        'Beastboss',
        'Boyz Mob',
        'Beast Snagga Boyz'
      ];
    },

    /* ---- Post-Fight Consolidation (11e 12.08): Strictly Legal via R.pileErr ---- */
    onConsolidate: function (u, C, A) {
      var G = geo();
      var R = rules();
      if (!u || !(u.models && u.models.length) || !R.pileErr) return false;

      var ens = (C.all || []).filter(function (o) { return o.placed !== false && o.p !== u.p; });
      var objs = (C.terrain && C.terrain.obj) || [];
      var nearEnemy = u.models.some(function (m) {
        return m.placed !== false && ens.some(function (o) { return G.ed(m, o) <= 3 + 1e-9; });
      });

      // 11e 12.08: If an enemy is within 3", models MUST consolidate toward their closest enemy model;
      // otherwise they may consolidate toward the closest Objective Marker.
      var targetObjIdx = -1;
      if (!nearEnemy) {
        if (!objs.length) return false;
        var cen = G.cen(u);
        var bestObjDist = Infinity;
        objs.forEach(function (o, idx) {
          var d = G.dist(cen, o);
          if (d < bestObjDist) {
            bestObjDist = d;
            targetObjIdx = idx;
          }
        });
        if (targetObjIdx < 0 || bestObjDist > 7.5) return false;
        var wantsObj = isObjContestedOrUnheld(targetObjIdx, C, u.p) ||
          (u.name === 'Boyz Mob' && (!C.stk || C.stk[targetObjIdx] !== u.p));
        if (!wantsObj) return false;
      }

      var start = {};
      u.models.forEach(function (m) {
        if (nearEnemy) {
          var b = null;
          ens.forEach(function (o) {
            var d = G.ed(m, o);
            if (!b || d < b.d) b = { o: o, d: d };
          });
          start[m.id] = b
            ? { x: m.x, y: m.y, tid: b.o.id, d0: b.d }
            : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'position', d0: 0 };
        } else {
          var q = null;
          objs.forEach(function (o, i) {
            var d = G.dist(m, o);
            if (!q || d < q.d) q = { o: o, d: d, i: i };
          });
          start[m.id] = q
            ? { x: m.x, y: m.y, tid: null, tx: q.o.x, ty: q.o.y, tn: 'Objective ' + (q.i + 1), d0: q.d }
            : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'position', d0: 0 };
        }
      });

      var build = function (frac) {
        var cur = (C.all || []).filter(function (o) { return o.placed !== false; }).map(function (o) {
          return start[o.id] ? Object.assign({}, o, { x: start[o.id].x, y: start[o.id].y }) : o;
        });
        var pos = {};
        u.models.forEach(function (m) {
          var s = start[m.id];
          var T = s.tid ? (C.all || []).find(function (z) { return z.id === s.tid; }) : { x: s.tx, y: s.ty };
          var d = s.d0;
          var stop = s.tid ? 0.05 : 0;
          pos[m.id] = { x: m.x, y: m.y };
          var cDist = T ? G.dist(s, T) : 0;
          if (T && d > stop + 1e-4 && cDist > 1e-6) {
            for (var step = Math.min(3, d - stop) * frac; step > 0.04; step -= 0.1) {
              var n = { x: s.x + (T.x - s.x) / cDist * step, y: s.y + (T.y - s.y) / cDist * step };
              if (!R.pileErr(u, m, s, n, cur.filter(function (z) { return z.id !== m.id; }), C)) {
                pos[m.id] = n;
                break;
              }
            }
          }
          cur = cur.map(function (z) { return z.id === m.id ? Object.assign({}, z, pos[m.id]) : z; });
        });
        return pos;
      };

      var fracs = [1, 0.75, 0.5, 0.25];
      for (var fi = 0; fi < fracs.length; fi++) {
        var pos = build(fracs[fi]);
        var nm = u.models.map(function (m) { return Object.assign({}, m, pos[m.id]); });
        var movedAny = u.models.some(function (m) { return G.dist(m, pos[m.id]) > 0.08; });
        if (movedAny && (!G.coh || G.coh(nm).ok)) {
          if (A.patchU) {
            A.patchU(u.id, function (x) {
              return Object.assign({}, x, {
                models: x.models.map(function (m) { return Object.assign({}, m, pos[m.id]); })
              });
            });
          }
          if (A.say) {
            A.say(
              pl(u.p) + ': ' + u.label + ' consolidates up to 3 Units toward ' +
              (nearEnemy ? 'the nearest enemy' : ('Objective ' + (targetObjIdx + 1))) + '.'
            );
          }
          return true;
        }
      }
      return false;
    }
  };

  // Remove any legacy duplicate alias before registering clean 5-archetype profile set
  if (WH.aiProfiles && WH.aiProfiles.orcs && WH.aiProfiles.orcs['dread-mob']) {
    delete WH.aiProfiles.orcs['dread-mob'];
  }

  WH.registerFactionAI('orcs', {
    roles: ROLES,
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
