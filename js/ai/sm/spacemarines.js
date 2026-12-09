// js/ai/sm/spacemarines.js
// Warhammer 40,000 (11th Edition) — Codex: Space Marines AI Archetypes & Tactical Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore) {
    throw new Error('js/ai/sm/spacemarines.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var PROFILES = {
    'gladius-strike': {
      label: 'Gladius Strike Force (Combined Arms & Codex Discipline)',
      preferredDetachments: ['Gladius Task Force'],
      roleWeights: { hybrid: 1.45, gunline: 1.4, melee: 1.35, transport: 1.25, screen: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.25,
      objectiveBias: 1.4,
      deploy: {
        forwardUnits: ['Impulsor', 'Redemptor Dreadnought', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad', 'Incursor Squad', 'Outrider Squad'],
        backlineUnits: ['Hellblaster Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Eradicator Squad', 'Sternguard Veteran Squad', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Inceptor Squad', 'Terminator Squad', 'Assault Intercessors with Jump Packs'],
        preferRuinsFor: ['Hellblaster Squad', 'Sternguard Veteran Squad', 'Intercessor Squad', 'Eliminator Squad'],
        transportPairs: {
          'Impulsor': ['Bladeguard Veteran Squad', 'Hellblaster Squad', 'Assault Intercessor Squad', 'Sternguard Veteran Squad'],
          'Repulsor': ['Eradicator Squad', 'Aggressor Squad', 'Hellblaster Squad'],
          'Land Raider Redeemer': ['Aggressor Squad', 'Bladeguard Veteran Squad', 'Terminator Squad']
        }
      },
      movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Brutalis Dreadnought', 'Bladeguard Veteran Squad', 'Terminator Assault Squad', 'Assault Intercessors with Jump Packs', 'Redemptor Dreadnought', 'Outrider Squad', 'Assault Intercessor Squad']
      }
    },

    'ironstorm-armour': {
      label: 'Ironstorm Armoured Spearhead (Lancers, Dreadnoughts & Techmarine Forge)',
      preferredDetachments: ['Ironstorm Spearhead', 'Ironclad Champions', 'Devastator Brethren'],
      roleWeights: { gunline: 1.65, hybrid: 1.4, transport: 1.3, artillery: 1.2, screen: 1.15, melee: 1.1, aircraft: 0.85 },
      advanceBias: 0.95,
      stageInCover: 1.3,
      objectiveBias: 1.25,
      deploy: {
        forwardUnits: ['Redemptor Dreadnought', 'Brutalis Dreadnought', 'Repulsor', 'Vindicator', 'Techmarine'],
        backlineUnits: ['Gladiator Lancer', 'Repulsor Executioner', 'Ballistus Dreadnought', 'Gladiator Reaper', 'Predator Annihilator', 'Whirlwind'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad', 'Intercessor Squad'],
        reservesUnits: ['Inceptor Squad', 'Storm Speeder Thunderstrike'],
        preferRuinsFor: ['Intercessor Squad', 'Infiltrator Squad'],
        transportPairs: {
          'Repulsor': ['Eradicator Squad', 'Heavy Intercessor Squad'],
          'Impulsor': ['Intercessor Squad', 'Hellblaster Squad']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 12, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 8,
        priorityOrder: ['Brutalis Dreadnought', 'Redemptor Dreadnought', 'Dreadnought']
      }
    },

    'stormlance-blitz': {
      label: 'Stormlance Blitz (Outriders, Jump Packs & Speeder Hunters)',
      preferredDetachments: ['Stormlance Task Force', 'Assault Brethren', 'Tacticus Attack Force'],
      roleWeights: { melee: 1.6, hybrid: 1.35, transport: 1.25, gunline: 1.25, screen: 1.15, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.45,
      stageInCover: 1.05,
      objectiveBias: 1.35,
      deploy: {
        forwardUnits: ['Outrider Squad', 'Chaplain on Bike', 'Invader ATV', 'Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs', 'Brutalis Dreadnought', 'Impulsor'],
        backlineUnits: ['Storm Speeder Thunderstrike', 'Storm Speeder Hammerstrike', 'Gladiator Lancer', 'Intercessor Squad'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Inceptor Squad', 'Vanguard Veteran Squad with Jump Packs'],
        preferRuinsFor: ['Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs', 'Intercessor Squad'],
        transportPairs: {
          'Impulsor': ['Bladeguard Veteran Squad', 'Assault Intercessor Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Elite', 'Vehicle', 'Infantry', 'Character', 'Monster'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Outrider Squad', 'Vanguard Veteran Squad with Jump Packs', 'Assault Intercessors with Jump Packs', 'Brutalis Dreadnought', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad']
      }
    },

    'vanguard-phobos': {
      label: 'Phobos Shadow Spearhead (Infiltrators, Warsuits & Precision Recon)',
      preferredDetachments: ['Phobos Shadow Force', 'Tacticus Firestorm Force', 'Tactical Brethren'],
      roleWeights: { screen: 1.5, gunline: 1.45, hybrid: 1.4, melee: 1.15, transport: 1.15, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.5,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Invictor Tactical Warsuit', 'Infiltrator Squad', 'Incursor Squad', 'Scout Squad', 'Lieutenant with Combi-weapon'],
        backlineUnits: ['Eliminator Squad', 'Sternguard Veteran Squad', 'Hellblaster Squad', 'Gladiator Lancer', 'Ballistus Dreadnought'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Inceptor Squad', 'Suppressor Squad'],
        preferRuinsFor: ['Eliminator Squad', 'Infiltrator Squad', 'Incursor Squad', 'Sternguard Veteran Squad', 'Hellblaster Squad'],
        transportPairs: {
          'Impulsor': ['Sternguard Veteran Squad', 'Hellblaster Squad']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 11, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Character', 'Elite', 'Infantry', 'Vehicle', 'Monster'] },
      charge: {
        maxChargeDist: 8,
        priorityOrder: ['Invictor Tactical Warsuit', 'Assault Intercessor Squad', 'Incursor Squad']
      }
    },

    'first-company-terminators': {
      label: '1st Company & Gravis Anvil (Terminator Storm & Land Raider Hammer)',
      preferredDetachments: ['Terminator Storm Force', 'Gravis Linebreaker Force', 'Assault Brethren'],
      roleWeights: { melee: 1.5, hybrid: 1.45, transport: 1.35, gunline: 1.3, screen: 1.15, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.15,
      objectiveBias: 1.4,
      deploy: {
        forwardUnits: ['Land Raider Redeemer', 'Land Raider', 'Aggressor Squad', 'Bladeguard Veteran Squad', 'Heavy Intercessor Squad', 'Redemptor Dreadnought'],
        backlineUnits: ['Eradicator Squad', 'Sternguard Veteran Squad', 'Ballistus Dreadnought', 'Gladiator Lancer', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Terminator Squad', 'Terminator Assault Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Sternguard Veteran Squad', 'Eradicator Squad', 'Bladeguard Veteran Squad'],
        transportPairs: {
          'Land Raider Redeemer': ['Aggressor Squad', 'Terminator Assault Squad', 'Bladeguard Veteran Squad'],
          'Land Raider': ['Terminator Squad', 'Terminator Assault Squad', 'Aggressor Squad'],
          'Repulsor': ['Eradicator Squad', 'Aggressor Squad']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Terminator Assault Squad', 'Terminator Squad', 'Aggressor Squad', 'Bladeguard Veteran Squad', 'Redemptor Dreadnought']
      }
    }
  };

  PROFILES.default = PROFILES['gladius-strike'];

  WH.registerFactionAI('spacemarines', {
    profiles: PROFILES,
    hooks: WH.smAICore.buildHooks({})
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
