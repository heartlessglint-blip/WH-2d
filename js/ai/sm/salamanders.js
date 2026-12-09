// js/ai/sm/salamanders.js
// Warhammer 40,000 (11th Edition) — Salamanders Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/salamanders.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;

  var PROFILES = {
    'forgefathers-seekers': {
      label: "Forgefather's Seekers Pyroclast Host (Vulkan He'stan, Adrax, Infernus & Eradicators)",
      preferredDetachments: ["Forgefather's Seekers", 'Gravis Linebreaker Force'],
      roleWeights: { gunline: 1.55, melee: 1.45, hybrid: 1.45, transport: 1.35, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.25,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ["Vulkan He'stan", 'Adrax Agatone', 'Infernus Squad', 'Bladeguard Veteran Squad', 'Company Heroes', 'Land Raider Redeemer', 'Impulsor'],
        backlineUnits: ['Eradicator Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Eradicator Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Infernus Squad', 'Eradicator Squad', 'Bladeguard Veteran Squad', 'Company Heroes'],
        transportPairs: {
          'Land Raider Redeemer': ['Bladeguard Veteran Squad', 'Aggressor Squad', 'Infernus Squad'],
          'Impulsor': ['Infernus Squad', 'Bladeguard Veteran Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Adrax Agatone', 'Bladeguard Veteran Squad', 'Aggressor Squad', 'Brutalis Dreadnought', "Vulkan He'stan"]
      }
    },

    'redeemer-anvil-assault': {
      label: 'Nocturne Land Raider Redeemer Anvil (Adrax Bladeguard, Aggressors & Redeemer)',
      preferredDetachments: ["Forgefather's Seekers", 'Assault Brethren'],
      roleWeights: { melee: 1.6, transport: 1.4, gunline: 1.4, hybrid: 1.35, screen: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.2,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Adrax Agatone', 'Bladeguard Veteran Squad', 'Aggressor Squad', 'Land Raider Redeemer', 'Brutalis Dreadnought', "Vulkan He'stan", 'Infernus Squad'],
        backlineUnits: ['Eradicator Squad', 'Gladiator Lancer', 'Intercessor Squad'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Terminator Assault Squad', 'Eradicator Squad'],
        preferRuinsFor: ['Bladeguard Veteran Squad', 'Aggressor Squad', 'Infernus Squad'],
        transportPairs: {
          'Land Raider Redeemer': ['Bladeguard Veteran Squad', 'Aggressor Squad'],
          'Impulsor': ['Infernus Squad', 'Assault Intercessor Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Adrax Agatone', 'Bladeguard Veteran Squad', 'Terminator Assault Squad', 'Aggressor Squad', 'Brutalis Dreadnought']
      }
    },

    'eradicator-melta-wall': {
      label: 'Promethium Melta Linebreakers (Vulkan, Double Eradicators, ATVs & Valiant)',
      preferredDetachments: ["Forgefather's Seekers", 'Gravis Linebreaker Force'],
      roleWeights: { gunline: 1.65, hybrid: 1.35, melee: 1.3, transport: 1.25, screen: 1.2, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.3,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ["Vulkan He'stan", 'Company Heroes', 'Aggressor Squad', 'Invader ATV', 'Heavy Intercessor Squad'],
        backlineUnits: ['Eradicator Squad', 'Gladiator Valiant', 'Gladiator Lancer', 'Repulsor'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Eradicator Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Eradicator Squad', 'Company Heroes', 'Heavy Intercessor Squad'],
        transportPairs: {
          'Repulsor': ['Eradicator Squad', 'Infernus Squad']
        }
      },
      movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 8,
        priorityOrder: ['Aggressor Squad', "Vulkan He'stan", 'Brutalis Dreadnought']
      }
    },

    'pyroclast-drop-assault': {
      label: 'Drop Pod & Impulsor Pyroclast Blitz (Infernus Squads, Warsuits & Hammerstrikes)',
      preferredDetachments: ["Forgefather's Seekers", 'Gauntlet Task Force'],
      roleWeights: { gunline: 1.55, transport: 1.45, hybrid: 1.4, melee: 1.3, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.2,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ["Vulkan He'stan", 'Adrax Agatone', 'Infernus Squad', 'Invictor Tactical Warsuit', 'Impulsor', 'Storm Speeder Hammerstrike'],
        backlineUnits: ['Eradicator Squad', 'Gladiator Lancer', 'Intercessor Squad'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Drop Pod', 'Infernus Squad', 'Eradicator Squad'],
        preferRuinsFor: ['Infernus Squad', 'Bladeguard Veteran Squad'],
        transportPairs: {
          'Drop Pod': ['Infernus Squad'],
          'Impulsor': ['Infernus Squad', 'Bladeguard Veteran Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Adrax Agatone', 'Invictor Tactical Warsuit', 'Bladeguard Veteran Squad']
      }
    },

    'drakescale-terminators': {
      label: 'Firedrake Terminator & Brutalis Hammer (Assault Terminators, Brutalis & Vulkan)',
      preferredDetachments: ["Forgefather's Seekers", 'Terminator Storm Force'],
      roleWeights: { melee: 1.6, gunline: 1.4, hybrid: 1.35, transport: 1.25, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.3,
      stageInCover: 1.25,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ["Vulkan He'stan", 'Terminator Assault Squad', 'Brutalis Dreadnought', 'Land Raider Redeemer', 'Infernus Squad'],
        backlineUnits: ['Eradicator Squad', 'Ballistus Dreadnought', 'Heavy Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Terminator Assault Squad', 'Terminator Squad'],
        preferRuinsFor: ['Infernus Squad', 'Eradicator Squad', 'Heavy Intercessor Squad'],
        transportPairs: {
          'Land Raider Redeemer': ['Terminator Assault Squad', 'Infernus Squad']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Terminator Assault Squad', 'Brutalis Dreadnought', 'Adrax Agatone', "Vulkan He'stan"]
      }
    }
  };

  PROFILES.default = PROFILES['forgefathers-seekers'];

  var HOOKS = WH.smAICore.buildHooks({
    onCommand: function (C, A, state) {
      var side = (C.arm && C.arm[C.p]) || {};
      var lines = [];
      var vulkan = (state.mine || []).find(function (u) { return AI.hasU(u, "Vulkan He'stan"); });
      var objs = (C.terrain && C.terrain.obj) || [];

      // Seeker of the Unfound: nominate central/contested No Man's Land Objective once at start of battle
      if (vulkan && vulkan.vulkanObjIdx == null && side.vulkanObjIdx == null && objs.length) {
        var cx = C.board.W / 2, cy = C.board.H / 2;
        var bestIdx = 0, bestD = 1e9;
        objs.forEach(function (o, idx) {
          var d = Math.hypot(o.x - cx, o.y - cy);
          if (d < bestD) { bestD = d; bestIdx = idx; }
        });
        vulkan.vulkanObjIdx = bestIdx;
        side.vulkanObjIdx = bestIdx;
        if (A.patchU) A.patchU(vulkan.id, function (q) { return Object.assign({}, q, { vulkanObjIdx: bestIdx }); });
        if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { vulkanObjIdx: bestIdx }); });
        lines.push("Seeker of the Unfound (Vulkan He'stan): claims Objective " + (bestIdx + 1) + ' as Vulkan\'s Relic Objective (OC 10, Ld 5+, 4+ FNP)!');
      }
      return { lines: lines };
    },

    modifyAdvance: function (u, advState, C) {
      var side = (C.arm && C.arm[u.p]) || {};
      if (AI.hasDet(side, "Forgefather's Seekers") &&
          /^(Infernus Squad|Eradicator Squad|Aggressor Squad|Invader ATV)$/.test(u.name || '') &&
          advState.ne0 > 12 && advState.ne0 <= 22) {
        return { adv: true };
      }
      return null;
    },

    onBeforeUnitShoot: function (u, t, w, C, A) {
      if (!u || !t) return;
      var curT = C.tNo;
      var mine = (C.units || []).filter(function (z) {
        return z && z.p === C.p && z.status === 'placed' && (z.models || []).length;
      });
      var vulkan = mine.find(function (z) { return AI.hasU(z, "Vulkan He'stan") && z.vulkanForgeShotTurn !== curT; });
      if (!vulkan) return;
      var vis24 = AI.visT(vulkan, 24, C);
      if (!vis24.length) return;
      // Pick highest-value visible enemy within 24" (preferring current target if in 24")
      var markT = vis24.find(function (v) { return v.id === t.id; }) ||
        vis24.slice().sort(function (a, b) { return b.cost - a.cost; })[0];
      if (markT) {
        vulkan.vulkanForgeShotTurn = curT;
        markT.vulkanForgefatherTurn = curT;
        if (A.patchU) {
          A.patchU(vulkan.id, function (q) { return Object.assign({}, q, { vulkanForgeShotTurn: curT }); });
          A.patchU(markT.id, function (q) { return Object.assign({}, q, { vulkanForgefatherTurn: curT }); });
        }
        if (A.say) A.say(AI.pl(C.p) + ": Forgefather (" + vulkan.label + ') marks ' + markT.label + ' (+2 Strength on friendly [Melta] & [Torrent] attacks)!');
      }
    }
  });

  WH.registerFactionAI('salamanders', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
