// js/ai/sm/imperialfists.js
// Warhammer 40,000 (11th Edition) — Imperial Fists Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/imperialfists.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;

  var PROFILES = {
    'ceramite-sentinels': {
      label: 'Ceramite Sentinels Siege Wall (Tor Garadon, Heavy Intercessors, Eradicators & Lancers)',
      preferredDetachments: ['Ceramite Sentinels', 'Gravis Siege Force'],
      roleWeights: { gunline: 1.6, hybrid: 1.4, melee: 1.25, screen: 1.2, artillery: 1.15, transport: 1.1, aircraft: 0.85 },
      advanceBias: 0.95,
      stageInCover: 1.55,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Tor Garadon', 'Heavy Intercessor Squad', 'Aggressor Squad', 'Redemptor Dreadnought'],
        backlineUnits: ['Eradicator Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Hellblaster Squad', 'Vindicator'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad', 'Eradicator Squad', 'Terminator Squad'],
        preferRuinsFor: ['Heavy Intercessor Squad', 'Eradicator Squad', 'Hellblaster Squad', 'Sternguard Veteran Squad'],
        transportPairs: {
          'Land Raider': ['Aggressor Squad', 'Eradicator Squad'],
          'Repulsor': ['Heavy Intercessor Squad', 'Eradicator Squad']
        }
      },
      movement: { disembarkEnemyDist: 15, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 8,
        priorityOrder: ['Darnath Lysander', 'Terminator Assault Squad', 'Aggressor Squad', 'Tor Garadon', 'Redemptor Dreadnought']
      }
    },

    'emperors-shield-terminators': {
      label: "Emperor's Shield 1st Company (Darnath Lysander, Assault Terminators & Land Raider)",
      preferredDetachments: ["Emperor's Shield", 'Terminator Storm Force'],
      roleWeights: { melee: 1.55, hybrid: 1.4, gunline: 1.3, transport: 1.25, screen: 1.15, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.2,
      stageInCover: 1.35,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Darnath Lysander', 'Terminator Assault Squad', 'Terminator Squad', 'Land Raider Redeemer', 'Bladeguard Veteran Squad'],
        backlineUnits: ['Sternguard Veteran Squad', 'Ballistus Dreadnought', 'Gladiator Lancer', 'Heavy Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Terminator Squad', 'Terminator Assault Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Heavy Intercessor Squad'],
        transportPairs: {
          'Land Raider Redeemer': ['Terminator Assault Squad', 'Bladeguard Veteran Squad'],
          'Impulsor': ['Bladeguard Veteran Squad', 'Sternguard Veteran Squad']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Darnath Lysander', 'Terminator Assault Squad', 'Terminator Squad', 'Bladeguard Veteran Squad', 'Redemptor Dreadnought']
      }
    },

    'crimson-fists-kantor': {
      label: "Crimson Fists Rynn's World Veterans (Pedro Kantor, Sternguard & Redemptors)",
      preferredDetachments: ['Ceramite Sentinels', 'Tacticus Firestorm Force'],
      roleWeights: { hybrid: 1.55, gunline: 1.45, melee: 1.3, transport: 1.2, screen: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.45,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Pedro Kantor', 'Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Company Heroes', 'Redemptor Dreadnought', 'Impulsor'],
        backlineUnits: ['Hellblaster Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad', 'Sternguard Veteran Squad'],
        preferRuinsFor: ['Sternguard Veteran Squad', 'Hellblaster Squad', 'Intercessor Squad', 'Company Heroes'],
        transportPairs: {
          'Impulsor': ['Bladeguard Veteran Squad', 'Company Heroes'],
          'Land Raider': ['Sternguard Veteran Squad', 'Bladeguard Veteran Squad']
        }
      },
      movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Elite', 'Infantry', 'Vehicle', 'Monster', 'Character'] },
      charge: {
        maxChargeDist: 8,
        priorityOrder: ['Pedro Kantor', 'Bladeguard Veteran Squad', 'Redemptor Dreadnought', 'Company Heroes']
      }
    },

    'dornian-gravis-breach': {
      label: 'Dornian Gravis Linebreakers (Tor Garadon, Aggressors, Biologis & Centurions)',
      preferredDetachments: ['Ceramite Sentinels', 'Gravis Linebreaker Force'],
      roleWeights: { gunline: 1.55, melee: 1.35, hybrid: 1.4, transport: 1.2, screen: 1.15, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.45,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Tor Garadon', 'Aggressor Squad', 'Heavy Intercessor Squad', 'Land Raider Redeemer', 'Centurion Assault Squad'],
        backlineUnits: ['Eradicator Squad', 'Centurion Devastator Squad', 'Ballistus Dreadnought', 'Gladiator Lancer'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad', 'Eradicator Squad'],
        preferRuinsFor: ['Heavy Intercessor Squad', 'Centurion Devastator Squad', 'Eradicator Squad'],
        transportPairs: {
          'Land Raider Redeemer': ['Aggressor Squad', 'Centurion Assault Squad']
        }
      },
      movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 8,
        priorityOrder: ['Centurion Assault Squad', 'Aggressor Squad', 'Tor Garadon', 'Redemptor Dreadnought']
      }
    },

    'fortress-dreadnought-anvil': {
      label: 'Praetorian Armoured Anvil (Ballistus, Vindicators, Lancers & Techmarines)',
      preferredDetachments: ['Ceramite Sentinels', 'Ironstorm Spearhead'],
      roleWeights: { gunline: 1.65, artillery: 1.2, hybrid: 1.25, melee: 1.2, screen: 1.2, transport: 1.05, aircraft: 0.85 },
      advanceBias: 0.95,
      stageInCover: 1.5,
      objectiveBias: 1.4,
      deploy: {
        forwardUnits: ['Vindicator', 'Redemptor Dreadnought', 'Tor Garadon', 'Heavy Intercessor Squad'],
        backlineUnits: ['Gladiator Lancer', 'Ballistus Dreadnought', 'Whirlwind', 'Techmarine', 'Firestrike Servo-turrets'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad'],
        preferRuinsFor: ['Heavy Intercessor Squad', 'Infiltrator Squad'],
        transportPairs: {}
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 8,
        priorityOrder: ['Redemptor Dreadnought', 'Tor Garadon']
      }
    }
  };

  PROFILES.default = PROFILES['ceramite-sentinels'];

  var HOOKS = WH.smAICore.buildHooks({
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, [
        'Heavy Intercessor Squad',
        'Centurion Devastator Squad',
        'Infiltrator Squad',
        'Intercessor Squad',
        'Ballistus Dreadnought'
      ]);
    },

    onCommand: function (C, A, state) {
      var round = (C.bt && C.bt.round) || 1;
      var curT = C.tNo;
      var lines = [];

      // Pedro Kantor — Oath of Rynn (once per battle: +1 Attack on all weapons in unit until end of turn)
      var kantor = (state.mine || []).find(function (u) { return AI.hasU(u, 'Pedro Kantor') && !u.kantorOathUsed; });
      if (kantor && (round >= 2 || (state.enemies || []).some(function (e) { return AI.unitDist(kantor, e) <= 22; }))) {
        kantor.kantorOathUsed = true;
        kantor.kantorOathRound = round;
        kantor.kantorOathTurn = curT;
        if (A.patchU) {
          A.patchU(kantor.id, function (q) {
            return Object.assign({}, q, { kantorOathUsed: true, kantorOathRound: round, kantorOathTurn: curT });
          });
        }
        lines.push('Oath of Rynn (Pedro Kantor): ' + kantor.label + ' gains +1 Attack on all ranged & melee weapons this turn!');
      }

      return { lines: lines };
    },

    onBeforeUnitShoot: function (u, t, w, C, A) {
      if (!u || !t) return;
      var curT = C.tNo;
      // Tor Garadon — Signum Array (18" visible enemy loses Benefit of Cover this phase)
      if (AI.hasU(u, 'Tor Garadon') && u.garadonSignumShotTurn !== curT && AI.unitDist(u, t) <= 18 + 1e-9) {
        u.garadonSignumShotTurn = curT;
        t.garadonSignumTurn = curT;
        if (A.patchU) {
          A.patchU(u.id, function (q) { return Object.assign({}, q, { garadonSignumShotTurn: curT }); });
          A.patchU(t.id, function (q) { return Object.assign({}, q, { garadonSignumTurn: curT }); });
        }
        if (A.say) A.say(AI.pl(C.p) + ': Signum Array (' + u.label + ') locks onto ' + t.label + ' (strips Benefit of Cover)!');
      }
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if (!u || !t) return;
      var curT = C.tNo;
      // Darnath Lysander — Rampart (once per battle: 2+ Invulnerable Save this phase)
      if (AI.hasU(u, 'Darnath Lysander') && !u.lysanderRampartUsed &&
          (t.cost >= 130 || /\b(Monster|Vehicle|Terminator|Character)\b/i.test(t.kw || ''))) {
        u.lysanderRampartUsed = true;
        u.lysanderRampartTurn = curT;
        if (A.patchU) {
          A.patchU(u.id, function (q) { return Object.assign({}, q, { lysanderRampartUsed: true, lysanderRampartTurn: curT }); });
        }
        if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' activates RAMPART (2+ Invulnerable Save this phase)!');
      }
    }
  });

  WH.registerFactionAI('imperialfists', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
