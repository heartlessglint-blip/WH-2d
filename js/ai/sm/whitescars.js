// js/ai/sm/whitescars.js
// Warhammer 40,000 (11th Edition) — White Scars Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/whitescars.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;
  function rules() { return WH.rules || {}; }

  var PROFILES = {
    'spearpoint-outriders': {
      label: 'Spearpoint Outrider Brotherhood (Suboden Khan, Battleline Bikes & Speeders)',
      preferredDetachments: ['Spearpoint Task Force', 'Assault Brethren'],
      roleWeights: { melee: 1.65, hybrid: 1.35, gunline: 1.3, transport: 1.2, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.5,
      stageInCover: 1.05,
      objectiveBias: 1.4,
      deploy: {
        forwardUnits: ['Suboden Khan', 'Outrider Squad', 'Chaplain on Bike', 'Captain on Bike', 'Invader ATV', 'Brutalis Dreadnought', 'Assault Intercessors with Jump Packs'],
        backlineUnits: ['Storm Speeder Thunderstrike', 'Storm Speeder Hammerstrike', 'Land Speeder', 'Gladiator Lancer', 'Intercessor Squad'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Inceptor Squad', 'Vanguard Veteran Squad with Jump Packs'],
        preferRuinsFor: ['Assault Intercessors with Jump Packs', 'Bladeguard Veteran Squad', 'Intercessor Squad'],
        transportPairs: {
          'Impulsor': ['Bladeguard Veteran Squad', 'Assault Intercessor Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Elite', 'Vehicle', 'Character', 'Infantry', 'Monster'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Suboden Khan', 'Outrider Squad', 'Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Brutalis Dreadnought', 'Bladeguard Veteran Squad']
      }
    },

    'stormlance-thunder': {
      label: 'Chogorian Stormlance (Triple Outriders, ATVs & Jump Pack Blitz)',
      preferredDetachments: ['Spearpoint Task Force', 'Stormlance Task Force'],
      roleWeights: { melee: 1.65, gunline: 1.3, hybrid: 1.3, screen: 1.15, transport: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.55,
      stageInCover: 1.0,
      objectiveBias: 1.35,
      deploy: {
        forwardUnits: ['Suboden Khan', 'Outrider Squad', 'Chaplain on Bike', 'Captain on Bike', 'Invader ATV', 'Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs'],
        backlineUnits: ['Storm Speeder Thunderstrike', 'Land Speeder', 'Gladiator Lancer'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Inceptor Squad', 'Storm Speeder Hammerstrike'],
        preferRuinsFor: ['Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs'],
        transportPairs: {
          'Impulsor': ['Assault Intercessor Squad', 'Bladeguard Veteran Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Vehicle', 'Elite', 'Infantry', 'Character', 'Monster'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Suboden Khan', 'Outrider Squad', 'Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs']
      }
    },

    'korsarro-assault-lance': {
      label: "Kor'sarro's Headhunters (Impulsor Bladeguard, Suboden & Tacticus Rush)",
      preferredDetachments: ['Spearpoint Task Force', 'Tacticus Attack Force'],
      roleWeights: { melee: 1.55, hybrid: 1.4, transport: 1.35, gunline: 1.25, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.15,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ["Kor'sarro Khan", 'Bladeguard Veteran Squad', 'Company Heroes', 'Impulsor', 'Land Raider Redeemer', 'Suboden Khan', 'Outrider Squad'],
        backlineUnits: ['Hellblaster Squad', 'Sternguard Veteran Squad', 'Gladiator Lancer', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad', 'Assault Intercessors with Jump Packs'],
        preferRuinsFor: ['Bladeguard Veteran Squad', 'Company Heroes', 'Assault Intercessor Squad'],
        transportPairs: {
          'Impulsor': ['Bladeguard Veteran Squad', 'Assault Intercessor Squad', 'Company Heroes'],
          'Land Raider Redeemer': ['Bladeguard Veteran Squad', 'Aggressor Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Character', 'Elite', 'Infantry', 'Vehicle', 'Monster'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Bladeguard Veteran Squad', "Kor'sarro Khan", 'Suboden Khan', 'Outrider Squad', 'Assault Intercessor Squad', 'Brutalis Dreadnought']
      }
    },

    'chogorian-speeders': {
      label: 'Sky-Hunter Speeder Wing (Thunderstrikes, Hammerstrikes, Inceptors & Bikes)',
      preferredDetachments: ['Spearpoint Task Force', 'Ironstorm Spearhead'],
      roleWeights: { gunline: 1.55, melee: 1.4, hybrid: 1.3, screen: 1.2, transport: 1.15, artillery: 0.9, aircraft: 0.9 },
      advanceBias: 1.35,
      stageInCover: 1.2,
      objectiveBias: 1.35,
      deploy: {
        forwardUnits: ['Suboden Khan', 'Outrider Squad', 'Invader ATV', 'Land Speeder'],
        backlineUnits: ['Storm Speeder Thunderstrike', 'Storm Speeder Hammerstrike', 'Storm Speeder Hailstrike', 'Gladiator Lancer'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Inceptor Squad', 'Storm Speeder Hammerstrike'],
        preferRuinsFor: ['Intercessor Squad', 'Infiltrator Squad'],
        transportPairs: {
          'Impulsor': ['Hellblaster Squad', 'Intercessor Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 13, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Suboden Khan', 'Outrider Squad', 'Assault Intercessors with Jump Packs']
      }
    },

    'lightning-recon': {
      label: 'Steppe Recon & Ambush (Phobos Scouts, Reivers, Warsuits & Outriders)',
      preferredDetachments: ['Spearpoint Task Force', 'Phobos Shock Force'],
      roleWeights: { screen: 1.45, melee: 1.45, hybrid: 1.4, gunline: 1.3, transport: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.35,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Invictor Tactical Warsuit', 'Incursor Squad', 'Reiver Squad', 'Suboden Khan', 'Outrider Squad', 'Lieutenant with Combi-weapon'],
        backlineUnits: ['Eliminator Squad', 'Storm Speeder Thunderstrike', 'Gladiator Lancer'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Reiver Squad', 'Inceptor Squad', 'Assault Intercessors with Jump Packs'],
        preferRuinsFor: ['Infiltrator Squad', 'Incursor Squad', 'Reiver Squad', 'Eliminator Squad'],
        transportPairs: {
          'Impulsor': ['Incursor Squad', 'Bladeguard Veteran Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Character', 'Infantry', 'Elite', 'Vehicle', 'Monster'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Suboden Khan', 'Outrider Squad', 'Invictor Tactical Warsuit', 'Reiver Squad', 'Assault Intercessors with Jump Packs']
      }
    }
  };

  PROFILES.default = PROFILES['spearpoint-outriders'];

  var HOOKS = WH.smAICore.buildHooks({
    onCommand: function (C, A) {
      var side = (C.arm && C.arm[C.p]) || {};
      var lines = [];
      if (AI.hasDet(side, 'Spearpoint Task Force')) {
        var quarry = WH.smAICore.pickOathTarget(C, side);
        if (quarry) {
          side.wsQuarryId = quarry.id;
          if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { wsQuarryId: quarry.id }); });
          lines.push('Quarry of the Khan (Spearpoint Task Force): marks ' + quarry.label + ' for the hunt (re-roll Wound rolls of 1)!');
        }
      }
      return { lines: lines };
    },

    modifyAdvance: function (u, advState, C) {
      var R = rules();
      var mvMod = R.getMoveMod ? R.getMoveMod(u, C) : {};
      if (mvMod.canChargeAfterAdvance && /\b(Mounted|Jump Pack)\b/i.test(u.kw || '') && advState.ne0 > 7 && advState.ne0 <= 25) {
        return { adv: true };
      }
      return null;
    },

    scoreShoot: function (c, score, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var side = (C.arm && u && C.arm[u.p]) || {};
      if (t && side.wsQuarryId && side.wsQuarryId === t.id) {
        return score * 1.25;
      }
      return score;
    }
  });

  WH.registerFactionAI('whitescars', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
