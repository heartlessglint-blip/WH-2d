// js/ai/sm/deathwatch.js
// Warhammer 40,000 (11th Edition) — Deathwatch Tactical AI Profiles & Ordo Xenos Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/deathwatch.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;
  function rules() { return WH.rules || {}; }

  var PROFILES = {
    'black-spear-kill-teams': {
      label: 'Black Spear Task Force (Watch Master, Artemis, Indomitor, Talonstrike & DW Terminators)',
      preferredDetachments: ['Black Spear Task Force'],
      roleWeights: { gunline: 1.55, hybrid: 1.55, melee: 1.4, screen: 1.25, transport: 1.2, artillery: 0.9, aircraft: 1.0 },
      advanceBias: 1.25,
      stageInCover: 1.35,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Watch Master', 'Watch Captain Artemis', 'Deathwatch Veterans', 'Decimus Kill Team', 'Indomitor Kill Team'],
        backlineUnits: ['Fortis Kill Team', 'Gladiator Lancer', 'Ballistus Dreadnought'],
        screenUnits: ['Spectrus Kill Team', 'Infiltrator Squad'],
        reservesUnits: ['Talonstrike Kill Team', 'Deathwatch Terminator Squad'],
        preferRuinsFor: ['Indomitor Kill Team', 'Fortis Kill Team', 'Deathwatch Veterans', 'Decimus Kill Team'],
        transportPairs: {
          'Corvus Blackstar': ['Deathwatch Veterans', 'Decimus Kill Team', 'Fortis Kill Team'],
          'Impulsor': ['Decimus Kill Team']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Monster', 'Vehicle', 'Elite', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Talonstrike Kill Team', 'Deathwatch Terminator Squad', 'Deathwatch Veterans', 'Watch Master', 'Decimus Kill Team']
      }
    },

    'corvus-air-cavalry': {
      label: 'Ordo Xenos Air Wing (Double Corvus Blackstars, Watch Masters & Hammer Veterans)',
      preferredDetachments: ['Black Spear Task Force'],
      roleWeights: { transport: 1.55, hybrid: 1.55, melee: 1.45, gunline: 1.35, screen: 1.2, aircraft: 1.35, artillery: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.25,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Corvus Blackstar', 'Watch Master', 'Watch Captain Artemis', 'Deathwatch Veterans', 'Decimus Kill Team'],
        backlineUnits: ['Gladiator Lancer', 'Ballistus Dreadnought'],
        screenUnits: ['Spectrus Kill Team', 'Infiltrator Squad'],
        reservesUnits: ['Deathwatch Terminator Squad', 'Talonstrike Kill Team'],
        preferRuinsFor: ['Deathwatch Veterans', 'Decimus Kill Team'],
        transportPairs: {
          'Corvus Blackstar': ['Deathwatch Veterans', 'Decimus Kill Team']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 13, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Deathwatch Veterans', 'Watch Master', 'Talonstrike Kill Team', 'Deathwatch Terminator Squad']
      }
    },

    'indomitor-heavy-anvil': {
      label: 'Indomitor & Cyclone Anvil (Biologis Indomitors, Triple-CML DW Terminators & Lancers)',
      preferredDetachments: ['Black Spear Task Force'],
      roleWeights: { gunline: 1.65, hybrid: 1.5, melee: 1.3, screen: 1.25, transport: 1.1, artillery: 0.95, aircraft: 0.9 },
      advanceBias: 1.15,
      stageInCover: 1.45,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Deathwatch Terminator Squad', 'Indomitor Kill Team', 'Captain in Gravis Armour', 'Apothecary Biologis'],
        backlineUnits: ['Fortis Kill Team', 'Decimus Kill Team', 'Gladiator Lancer', 'Ballistus Dreadnought'],
        screenUnits: ['Spectrus Kill Team', 'Infiltrator Squad'],
        reservesUnits: ['Deathwatch Terminator Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Indomitor Kill Team', 'Deathwatch Terminator Squad', 'Fortis Kill Team'],
        transportPairs: {}
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.6, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Deathwatch Terminator Squad', 'Indomitor Kill Team', 'Decimus Kill Team']
      }
    },

    'talonstrike-teleport': {
      label: 'Teleportarium Strike Force (Talonstrike Jump Teams, Spectrus Recon & DW Terminators)',
      preferredDetachments: ['Black Spear Task Force'],
      roleWeights: { melee: 1.55, gunline: 1.5, hybrid: 1.45, screen: 1.35, transport: 1.1, artillery: 0.85, aircraft: 0.9 },
      advanceBias: 1.35,
      stageInCover: 1.3,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Watch Master', 'Decimus Kill Team', 'Talonstrike Kill Team', 'Captain with Jump Pack'],
        backlineUnits: ['Gladiator Lancer', 'Ballistus Dreadnought', 'Deathwatch Veterans'],
        screenUnits: ['Spectrus Kill Team', 'Infiltrator Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Talonstrike Kill Team', 'Deathwatch Terminator Squad'],
        preferRuinsFor: ['Talonstrike Kill Team', 'Decimus Kill Team', 'Spectrus Kill Team'],
        transportPairs: {}
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Elite', 'Monster', 'Vehicle', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Talonstrike Kill Team', 'Deathwatch Terminator Squad', 'Watch Master', 'Decimus Kill Team']
      }
    },

    'ordo-xenos-brethren': {
      label: 'Xenos-Hunter Firestorm (Decimus & Fortis Kill Teams, Cassius & Executioner)',
      preferredDetachments: ['Deathwatch Support', 'Tacticus Firestorm Force', 'Devastator Brethren'],
      roleWeights: { gunline: 1.55, hybrid: 1.55, transport: 1.25, melee: 1.3, screen: 1.25, artillery: 0.95, aircraft: 0.9 },
      advanceBias: 1.2,
      stageInCover: 1.4,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Kill Team Cassius', 'Watch Master', 'Watch Captain Artemis', 'Deathwatch Veterans', 'Decimus Kill Team'],
        backlineUnits: ['Fortis Kill Team', 'Repulsor Executioner', 'Gladiator Lancer'],
        screenUnits: ['Infiltrator Squad', 'Spectrus Kill Team'],
        reservesUnits: ['Deathwatch Terminator Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Fortis Kill Team', 'Decimus Kill Team', 'Deathwatch Veterans'],
        transportPairs: {
          'Repulsor Executioner': ['Deathwatch Veterans', 'Decimus Kill Team']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Monster', 'Vehicle', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Kill Team Cassius', 'Deathwatch Veterans', 'Deathwatch Terminator Squad', 'Watch Master']
      }
    }
  };

  PROFILES.default = PROFILES['black-spear-kill-teams'];

  var HOOKS = WH.smAICore.buildHooks({
    onCommand: function (C, A, state) {
      var side = (C.arm && C.arm[C.p]) || {};
      var round = (C.bt && C.bt.round) || 1;
      var lines = [];

      // 1. Watch Master — Purgatus Quarry (nominate highest-cost enemy Hunted unit; re-pick if slain)
      var hasWm = (state.mine || []).some(function (u) { return AI.hasU(u, 'Watch Master'); });
      if (hasWm && (state.enemies || []).length) {
        var curHunted = (state.enemies || []).find(function (e) { return e.id === side.dwHuntedId; });
        if (!curHunted) {
          var bestH = (state.enemies || []).slice().sort(function (a, b) { return (b.cost || 80) - (a.cost || 80); })[0];
          if (bestH) {
            side.dwHuntedId = bestH.id;
            if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { dwHuntedId: bestH.id }); });
            lines.push('Purgatus Quarry (Watch Master): marks ' + bestH.label + ' as Hunted Quarry (re-roll Wound 1s)!');
          }
        }
      }

      // 2. Black Spear Task Force — Tome of Ectoclades (Round 2+: grant ALL 3 Doctrines & Mission Tactics to flagship Kill Team!)
      if (AI.hasDet(side, 'Black Spear Task Force') && !side.ectocladesUsed && round >= 2) {
        var bestKt = (state.mine || []).filter(function (u) { return /\bKill Team\b/i.test(u.kw || ''); })
          .sort(function (a, b) { return (b.cost || 100) - (a.cost || 100); })[0];
        if (bestKt && AI.minEnemyDist(bestKt, C) <= 24) {
          side.ectocladesUsed = true;
          bestKt.ectocladesRound = round;
          if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { ectocladesUsed: true }); });
          if (A.patchU) A.patchU(bestKt.id, function (q) { return Object.assign({}, q, { ectocladesRound: round }); });
          lines.push('Tome of Ectoclades: ' + bestKt.label + ' gains ALL THREE Combat Doctrines & Mission Tactics ([Sustained 1] + [Lethal] + [Precision <=9"]) this round!');
        }
      }

      return { lines: lines };
    },

    modifyAdvance: function (u, advState) {
      if (AI.hasU(u, 'Watch Master') && advState.ne0 > 8) return { adv: true };
      return null;
    },

    onAfterCharge: function (u, C, A) {
      if (!u || u.name !== 'Deathwatch Terminator Squad') return;
      var R = rules();
      var engEnemies = R.engU ? R.engU(u, C) : [];
      engEnemies.forEach(function (et) {
        if (et.bs) return;
        var d1 = R.r6 ? R.r6() : 3, d2 = R.r6 ? R.r6() : 3;
        var isXenos = !/\b(Imperium|Chaos)\b/i.test(et.kw || '');
        var ldNeed = (R.Ldn ? R.Ldn(et, C) : 6) + (isXenos ? 1 : 0);
        if (d1 + d2 < ldNeed) {
          et.bs = true;
          if (A.patchU) A.patchU(et.id, function (q) { return Object.assign({}, q, { bs: true }); });
          if (A.say) A.say(AI.pl(C.p) + ': Terminatus Assault (' + u.label + ') Battle-shocks ' + et.label + '!');
        }
      });
    }
  });

  WH.registerFactionAI('deathwatch', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
