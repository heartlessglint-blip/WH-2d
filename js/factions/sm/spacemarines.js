// js/factions/sm/spacemarines.js
// Warhammer 40,000 (11th Edition) — Codex: Space Marines (Generic Adeptus Astartes)
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/spacemarines.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/spacemarines.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var FALLBACK_PROFILES = {
    'gladius-strike': {
      label: 'Gladius Strike Force (Combined Arms & Codex Discipline)',
      preferredDetachments: ['Gladius Task Force'],
      roleWeights: { hybrid: 1.45, gunline: 1.4, melee: 1.3, transport: 1.25, screen: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.25,
      objectiveBias: 1.4
    },
    'ironstorm-armour': {
      label: 'Ironstorm Armoured Spearhead (Lancers, Dreadnoughts & Techmarine Forge)',
      preferredDetachments: ['Ironstorm Spearhead', 'Ironclad Champions', 'Devastator Brethren'],
      roleWeights: { gunline: 1.65, hybrid: 1.35, transport: 1.3, artillery: 1.2, screen: 1.15, melee: 1.05, aircraft: 0.85 },
      advanceBias: 0.95,
      stageInCover: 1.3,
      objectiveBias: 1.25
    },
    'stormlance-blitz': {
      label: 'Stormlance Blitz (Outriders, Jump Packs & Speeder Hunters)',
      preferredDetachments: ['Stormlance Task Force', 'Assault Brethren', 'Tacticus Attack Force'],
      roleWeights: { melee: 1.6, hybrid: 1.35, transport: 1.25, gunline: 1.2, screen: 1.15, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.45,
      stageInCover: 1.05,
      objectiveBias: 1.35
    },
    'vanguard-phobos': {
      label: 'Phobos Shadow Spearhead (Infiltrators, Warsuits & Precision Recon)',
      preferredDetachments: ['Phobos Shadow Force', 'Tacticus Firestorm Force', 'Tactical Brethren'],
      roleWeights: { screen: 1.5, gunline: 1.45, hybrid: 1.4, melee: 1.1, transport: 1.15, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.5,
      objectiveBias: 1.5
    },
    'first-company-terminators': {
      label: '1st Company & Gravis Anvil (Terminator Storm & Land Raider Hammer)',
      preferredDetachments: ['Terminator Storm Force', 'Gravis Linebreaker Force', 'Assault Brethren'],
      roleWeights: { melee: 1.5, hybrid: 1.45, transport: 1.35, gunline: 1.3, screen: 1.1, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.15,
      objectiveBias: 1.4
    }
  };

  var spec = WH.smCombined.applyTo({
    id: 'spacemarines',
    name: 'Space Marines',
    units: [],
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['gladius-strike']
  }, {
    chapterId: 'spacemarines',
    addKeywords: 'Imperium, Adeptus Astartes',
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true
  });

  WH.registerFaction('spacemarines', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
