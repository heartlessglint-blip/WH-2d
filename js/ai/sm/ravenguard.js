// js/ai/sm/ravenguard.js
// Warhammer 40,000 (11th Edition) — Raven Guard Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/ravenguard.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;

  var PROFILES = {
    'shadowmark-talon': {
      label: 'Shadowmark Talon Guerrilla Host (Aethon Shaan, Kayvaan Shrike, VanVets & Inceptors)',
      preferredDetachments: ['Shadowmark Talon', 'Assault Brethren'],
      roleWeights: { melee: 1.55, gunline: 1.45, screen: 1.4, hybrid: 1.35, transport: 1.1, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.3,
      stageInCover: 1.5,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Kayvaan Shrike', 'Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Incursor Squad', 'Invictor Tactical Warsuit'],
        backlineUnits: ['Aethon Shaan', 'Eliminator Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Sternguard Veteran Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Inceptor Squad', 'Vanguard Veteran Squad with Jump Packs', 'Eradicator Squad'],
        preferRuinsFor: ['Aethon Shaan', 'Kayvaan Shrike', 'Vanguard Veteran Squad with Jump Packs', 'Infiltrator Squad', 'Eliminator Squad', 'Sternguard Veteran Squad'],
        transportPairs: {
          'Impulsor': ['Sternguard Veteran Squad', 'Bladeguard Veteran Squad']
        }
      },
      movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Character', 'Elite', 'Vehicle', 'Monster', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Kayvaan Shrike', 'Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Aethon Shaan', 'Invictor Tactical Warsuit']
      }
    },

    'trifold-jump-assault': {
      label: 'Ravenspire Jump Pack Wing (Shaan, Shrike, Jump Captains & Double Vanguard Vets)',
      preferredDetachments: ['Shadowmark Talon', 'Assault Brethren'],
      roleWeights: { melee: 1.65, screen: 1.35, gunline: 1.3, hybrid: 1.3, transport: 1.0, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.45,
      stageInCover: 1.4,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Kayvaan Shrike', 'Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Captain with Jump Pack', 'Chaplain with Jump Pack'],
        backlineUnits: ['Aethon Shaan', 'Storm Speeder Thunderstrike', 'Gladiator Lancer'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Inceptor Squad'],
        preferRuinsFor: ['Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Aethon Shaan'],
        transportPairs: {}
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Character', 'Elite', 'Infantry', 'Vehicle', 'Monster'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Kayvaan Shrike', 'Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Aethon Shaan']
      }
    },

    'mor-deythan-snipers': {
      label: 'Deliverance Shadow Ambush (Eliminators, Infiltrators, Warsuits & Lancers)',
      preferredDetachments: ['Shadowmark Talon', 'Devastator Brethren'],
      roleWeights: { gunline: 1.6, screen: 1.45, hybrid: 1.35, melee: 1.25, transport: 1.1, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.55,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Invictor Tactical Warsuit', 'Incursor Squad', 'Reiver Squad', 'Lieutenant with Combi-weapon'],
        backlineUnits: ['Aethon Shaan', 'Eliminator Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Suppressor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Inceptor Squad', 'Kayvaan Shrike', 'Assault Intercessors with Jump Packs'],
        preferRuinsFor: ['Eliminator Squad', 'Infiltrator Squad', 'Incursor Squad', 'Aethon Shaan'],
        transportPairs: {}
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 11, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Character', 'Vehicle', 'Monster', 'Elite', 'Infantry'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Kayvaan Shrike', 'Invictor Tactical Warsuit', 'Reiver Squad', 'Aethon Shaan']
      }
    },

    'darkwing-dread-ambush': {
      label: 'Shadowclad Dreadnought Talon (Shaan, Stealth Redemptors, Brutalis & Inceptors)',
      preferredDetachments: ['Shadowmark Talon', 'Ironclad Champions'],
      roleWeights: { gunline: 1.5, melee: 1.5, screen: 1.35, hybrid: 1.35, transport: 1.0, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.4,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Brutalis Dreadnought', 'Redemptor Dreadnought', 'Invictor Tactical Warsuit', 'Kayvaan Shrike', 'Vanguard Veteran Squad with Jump Packs'],
        backlineUnits: ['Aethon Shaan', 'Ballistus Dreadnought', 'Techmarine'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad'],
        preferRuinsFor: ['Aethon Shaan', 'Vanguard Veteran Squad with Jump Packs', 'Infiltrator Squad'],
        transportPairs: {}
      },
      movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Brutalis Dreadnought', 'Kayvaan Shrike', 'Vanguard Veteran Squad with Jump Packs', 'Redemptor Dreadnought', 'Invictor Tactical Warsuit']
      }
    },

    'blackwing-drop-strike': {
      label: 'Into Darkness Reserves Strike (Shaan, Plasma Inceptors, Eradicators & Sternguard)',
      preferredDetachments: ['Shadowmark Talon', 'Tacticus Firestorm Force'],
      roleWeights: { gunline: 1.6, hybrid: 1.45, melee: 1.3, screen: 1.35, transport: 1.1, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.2,
      stageInCover: 1.5,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Kayvaan Shrike', 'Assault Intercessors with Jump Packs', 'Sternguard Veteran Squad', 'Lieutenant with Combi-weapon'],
        backlineUnits: ['Aethon Shaan', 'Hellblaster Squad', 'Gladiator Lancer'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Inceptor Squad', 'Eradicator Squad', 'Sternguard Veteran Squad'],
        preferRuinsFor: ['Sternguard Veteran Squad', 'Hellblaster Squad', 'Infiltrator Squad', 'Aethon Shaan'],
        transportPairs: {
          'Impulsor': ['Hellblaster Squad', 'Sternguard Veteran Squad']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Kayvaan Shrike', 'Assault Intercessors with Jump Packs', 'Aethon Shaan']
      }
    }
  };

  PROFILES.default = PROFILES['shadowmark-talon'];

  var HOOKS = WH.smAICore.buildHooks({
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        'Aethon Shaan',
        'Infiltrator Squad',
        'Lieutenant with Combi-weapon',
        'Intercessor Squad',
        'Eliminator Squad'
      ]);
    },

    onCommand: function (C, A, state) {
      var round = (C.bt && C.bt.round) || 1;
      var lines = [];
      var shaan = (state.mine || []).find(function (u) { return u.name === 'Aethon Shaan'; });

      // Master of Shadows (Aethon Shaan): select 1 friendly Infantry unit to re-roll Charge rolls this round
      if (shaan) {
        var infCands = (state.mine || []).filter(function (u) {
          return /\bInfantry\b/i.test(u.kw || '');
        }).sort(function (a, b) {
          var aMelee = AI.unitRole11e(a, C) === 'melee' ? 1 : 0;
          var bMelee = AI.unitRole11e(b, C) === 'melee' ? 1 : 0;
          return (bMelee * 300 + b.cost) - (aMelee * 300 + a.cost);
        });
        if (infCands.length) {
          var pick = infCands[0];
          pick.shaanChargeRound = round;
          if (A.patchU) A.patchU(pick.id, function (q) { return Object.assign({}, q, { shaanChargeRound: round }); });
          lines.push('Master of Shadows (Aethon Shaan): grants Charge re-rolls to ' + pick.label + '!');
        }
      }
      return { lines: lines };
    }
  });

  WH.registerFactionAI('ravenguard', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
