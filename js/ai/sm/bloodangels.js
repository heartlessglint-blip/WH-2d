// js/ai/sm/bloodangels.js
// Warhammer 40,000 (11th Edition) — Blood Angels Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/bloodangels.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;
  function rules() { return WH.rules || {}; }

  var PROFILES = {
    'angelic-inheritors': {
      label: 'Angelic Inheritors (Dante, Mephiston, Sanguinary Guard & Character Scalpels)',
      preferredDetachments: ['Angelic Inheritors'],
      roleWeights: { melee: 1.65, hybrid: 1.35, gunline: 1.3, screen: 1.25, transport: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.3,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Commander Dante', 'Sanguinary Guard', 'Chief Librarian Mephiston', 'Blood Angels Captain', 'Assault Intercessor Squad', 'Impulsor'],
        backlineUnits: ['Gladiator Lancer', 'Ballistus Dreadnought', 'Baal Predator', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['The Sanguinor', 'Sanguinary Guard', 'Inceptor Squad'],
        preferRuinsFor: ['Sanguinary Guard', 'Chief Librarian Mephiston', 'Death Company Marines with Jump Packs'],
        transportPairs: {
          'Impulsor': ['Assault Intercessor Squad', 'Bladeguard Veteran Squad', 'Death Company Marines']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Commander Dante', 'Sanguinary Guard', 'Chief Librarian Mephiston', 'The Sanguinor', 'Blood Angels Captain']
      }
    },

    'encarmine-speartip': {
      label: 'Encarmine Speartip (Dante, Double Sanguinary Guard & Baal Predators)',
      preferredDetachments: ['Encarmine Speartip', 'Assault Brethren', 'Tacticus Attack Force'],
      roleWeights: { melee: 1.7, hybrid: 1.35, gunline: 1.3, screen: 1.2, transport: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.45,
      stageInCover: 1.3,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Commander Dante', 'Sanguinary Guard', 'Captain with Jump Pack', 'Baal Predator', 'Assault Intercessors with Jump Packs'],
        backlineUnits: ['Gladiator Lancer', 'Ballistus Dreadnought', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Sanguinary Guard', 'The Sanguinor', 'Inceptor Squad'],
        preferRuinsFor: ['Sanguinary Guard', 'Assault Intercessors with Jump Packs'],
        transportPairs: {
          'Impulsor': ['Bladeguard Veteran Squad', 'Assault Intercessor Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Elite', 'Infantry', 'Vehicle', 'Monster', 'Character'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Commander Dante', 'Sanguinary Guard', 'Assault Intercessors with Jump Packs', 'The Sanguinor']
      }
    },

    'wrath-of-the-doomed': {
      label: 'Wrath of the Doomed (Lemartes, Astorath & Jump Death Company Horde)',
      preferredDetachments: ['Wrath of the Doomed', 'Assault Brethren', 'Ironclad Champions'],
      roleWeights: { melee: 1.75, hybrid: 1.25, gunline: 1.2, screen: 1.2, transport: 1.15, artillery: 0.8, aircraft: 0.8 },
      advanceBias: 1.5,
      stageInCover: 1.25,
      objectiveBias: 1.4,
      deploy: {
        forwardUnits: ['Lemartes', 'Astorath', 'Death Company Marines with Jump Packs', 'Death Company Dreadnought', 'Death Company Marines', 'Impulsor'],
        backlineUnits: ['Baal Predator', 'Gladiator Lancer', 'Ballistus Dreadnought'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Death Company Marines with Jump Packs', 'The Sanguinor'],
        preferRuinsFor: ['Death Company Marines with Jump Packs', 'Death Company Marines'],
        transportPairs: {
          'Impulsor': ['Death Company Marines'],
          'Land Raider Redeemer': ['Death Company Marines']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Elite', 'Infantry', 'Vehicle', 'Monster', 'Character'] },
      charge: {
        maxChargeDist: 11,
        priorityOrder: ['Death Company Marines with Jump Packs', 'Lemartes', 'Astorath', 'Death Company Dreadnought', 'Death Company Marines']
      }
    },

    'baal-flamestorm': {
      label: 'Baal Flamestorm Spearhead (Baal Predators, Impulsor Bladeguard & Sanguinary Priest)',
      preferredDetachments: ['Encarmine Speartip', 'Gauntlet Task Force', 'Ironstorm Spearhead'],
      roleWeights: { melee: 1.5, gunline: 1.45, transport: 1.35, hybrid: 1.4, screen: 1.2, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.25,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Baal Predator', 'Impulsor', 'Blood Angels Captain', 'Sanguinary Priest', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad'],
        backlineUnits: ['Gladiator Lancer', 'Ballistus Dreadnought', 'Hellblaster Squad'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Sanguinary Guard', 'Inceptor Squad'],
        preferRuinsFor: ['Bladeguard Veteran Squad', 'Assault Intercessor Squad', 'Hellblaster Squad'],
        transportPairs: {
          'Impulsor': ['Bladeguard Veteran Squad', 'Assault Intercessor Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Bladeguard Veteran Squad', 'Assault Intercessor Squad', 'Sanguinary Guard', 'Commander Dante']
      }
    },

    'crimson-terminators': {
      label: '1st Company Archangels (Mephiston, Sanguinor, Assault Terminators & Land Raider)',
      preferredDetachments: ['Terminator Storm Force', 'Assault Brethren', 'Encarmine Speartip'],
      roleWeights: { melee: 1.65, transport: 1.3, gunline: 1.35, hybrid: 1.35, screen: 1.2, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.3,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Chief Librarian Mephiston', 'Terminator Assault Squad', 'Land Raider Redeemer', 'Sanguinary Guard', 'Commander Dante'],
        backlineUnits: ['Ballistus Dreadnought', 'Gladiator Lancer', 'Baal Predator'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['The Sanguinor', 'Terminator Squad', 'Sanguinary Guard'],
        preferRuinsFor: ['Chief Librarian Mephiston', 'Sanguinary Guard', 'Terminator Assault Squad'],
        transportPairs: {
          'Land Raider Redeemer': ['Terminator Assault Squad', 'Bladeguard Veteran Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Terminator Assault Squad', 'Chief Librarian Mephiston', 'Commander Dante', 'Sanguinary Guard', 'The Sanguinor']
      }
    }
  };

  PROFILES.default = PROFILES['angelic-inheritors'];

  var HOOKS = WH.smAICore.buildHooks({
    onCommand: function (C, A, state) {
      var R = rules();
      var round = (C.bt && C.bt.round) || 1;
      var curT = C.tNo;
      var lines = [], dice = [];

      // 1. Chief Librarian Mephiston — The Quickening (1D6: 2+ stacking Assault Doctrine; 1 = Battle-shocked)
      var meph = (state.mine || []).find(function (u) {
        return u.name === 'Chief Librarian Mephiston' && u.mephistonQuickCast !== round && !u.bs;
      });
      if (meph) {
        var roll = R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
        meph.mephistonQuickCast = round;
        dice.push({ l: 'The Quickening (Mephiston)', v: [roll], ok: roll >= 2 });
        if (roll >= 2) {
          meph.mephistonQuickRound = round;
          if (A.patchU) A.patchU(meph.id, function (q) { return Object.assign({}, q, { mephistonQuickCast: round, mephistonQuickRound: round }); });
          lines.push('The Quickening (Mephiston): rolled ' + roll + ' -> gains stacking Assault Doctrine (Advance & Charge)!');
        } else {
          meph.bs = true;
          if (A.patchU) A.patchU(meph.id, function (q) { return Object.assign({}, q, { mephistonQuickCast: round, bs: true }); });
          lines.push('The Quickening (Mephiston): rolled 1 -> Psychic backlash (Battle-shocked).');
        }
      }

      // 2. Sanguinary Priest — Narthecium (11e: heal D3+1 wounds on a wounded model in his unit)
      (state.mine || []).filter(function (u) {
        return AI.hasU(u, 'Sanguinary Priest') && u.spHealTurn !== curT && AI.dmgOf(u) > 0;
      }).forEach(function (spU) {
        var h = (R.rx ? R.rx('D3').t : 2) + 1;
        spU.spHealTurn = curT;
        var healedAny = false;
        spU.models = (spU.models || []).map(function (m) {
          var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(spU, m.j || 0) : 2);
          var cw = m.w != null ? m.w : mx;
          if (!healedAny && cw < mx) {
            healedAny = true;
            return Object.assign({}, m, { w: Math.min(mx, cw + h) });
          }
          return m;
        });
        if (A.patchU) A.patchU(spU.id, function (q) { return Object.assign({}, q, { spHealTurn: curT, models: spU.models }); });
        lines.push('Narthecium (' + spU.label + '): Sanguinary Priest heals up to ' + h + ' lost wound(s)!');
      });

      return { lines: lines, dice: dice };
    },

    modifyAdvance: function (u, advState) {
      if (u.name === 'Baal Predator' && advState.ne0 > 12) return { adv: true };
      if ((/\bDeath Company\b/i.test(u.kw || '') || u.name === 'Sanguinary Guard' || u.name === 'Chief Librarian Mephiston') &&
          advState.ne0 > 9 && advState.ne0 <= 21) {
        return { adv: true };
      }
      return null;
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if (!u || !t) return;
      var R = rules();
      var curT = C.tNo;
      // Commander Dante — Death Mask of Sanguinius (6" enemy Battle-shock at -1)
      if (AI.hasU(u, 'Commander Dante') && u.danteMaskTurn !== curT && !t.bs && AI.unitDist(u, t) <= 6 + 1e-9) {
        u.danteMaskTurn = curT;
        var d1 = R.r6 ? R.r6() : 3, d2 = R.r6 ? R.r6() : 3;
        var ldNeed = (R.Ldn ? R.Ldn(t, C) : 6) + 1; // -1 penalty
        if (d1 + d2 < ldNeed) {
          t.bs = true;
          if (A.patchU) A.patchU(t.id, function (q) { return Object.assign({}, q, { bs: true }); });
          if (A.say) A.say(AI.pl(C.p) + ': Death Mask of Sanguinius (' + u.label + ') Battle-shocks ' + t.label + ' (rolled ' + (d1 + d2) + ' vs Ld ' + ldNeed + '+)!');
        }
        if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { danteMaskTurn: curT }); });
      }
    }
  });

  WH.registerFactionAI('bloodangels', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
