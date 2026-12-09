// js/ai/sm/spacewolves.js
// Warhammer 40,000 (11th Edition) — Space Wolves Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/spacewolves.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;
  function rules() { return WH.rules || {}; }

  var PROFILES = {
    'champions-of-russ': {
      label: 'Champions of Russ (Logan, Ragnar, Blood Claws, Headtakers & Bjorn)',
      preferredDetachments: ['Champions of Russ', 'Saga of the Bold'],
      roleWeights: { melee: 1.7, hybrid: 1.4, transport: 1.25, gunline: 1.25, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.3,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Ragnar Blackmane', 'Blood Claws', 'Wolf Guard Headtakers', 'Bjorn the Fell-Handed', 'Wolf Priest', 'Land Raider Redeemer', 'Impulsor'],
        backlineUnits: ['Grey Hunters', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Njal Stormcaller'],
        screenUnits: ['Fenrisian Wolves', 'Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Logan Grimnar', 'Wolf Guard Terminators', 'Wulfen'],
        preferRuinsFor: ['Blood Claws', 'Wolf Guard Headtakers', 'Wulfen'],
        transportPairs: {
          'Land Raider Redeemer': ['Blood Claws', 'Wolf Guard Terminators'],
          'Impulsor': ['Wolf Guard Headtakers', 'Grey Hunters']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Monster', 'Vehicle', 'Character', 'Elite', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Ragnar Blackmane', 'Blood Claws', 'Wolf Guard Headtakers', 'Logan Grimnar', 'Wolf Guard Terminators', 'Bjorn the Fell-Handed']
      }
    },

    'thunderwolf-stormlance': {
      label: 'Thunderwolf Stormpack (Wolf Lords, Double Thunderwolves, Wulfen & Speeders)',
      preferredDetachments: ['Stormlance Task Force', 'Saga of the Hunter', 'Assault Brethren'],
      roleWeights: { melee: 1.75, hybrid: 1.3, screen: 1.3, gunline: 1.25, transport: 1.0, artillery: 0.8, aircraft: 0.85 },
      advanceBias: 1.55,
      stageInCover: 1.2,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Wolf Lord on Thunderwolf', 'Thunderwolf Cavalry', 'Wulfen', 'Outrider Squad', 'Fenrisian Wolves'],
        backlineUnits: ['Storm Speeder Thunderstrike', 'Gladiator Lancer', 'Grey Hunters'],
        screenUnits: ['Fenrisian Wolves', 'Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Wulfen', 'Inceptor Squad'],
        preferRuinsFor: ['Wulfen', 'Grey Hunters'],
        transportPairs: {}
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 11,
        priorityOrder: ['Thunderwolf Cavalry', 'Wolf Lord on Thunderwolf', 'Wulfen', 'Outrider Squad']
      }
    },

    'great-wolf-terminators': {
      label: 'Kingsguard Terminator Anvil (Logan, Arjac, Wolf Guard Terminators & Land Raider)',
      preferredDetachments: ['Champions of Russ', 'Terminator Storm Force'],
      roleWeights: { melee: 1.65, hybrid: 1.4, transport: 1.3, gunline: 1.3, screen: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.35,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Logan Grimnar', 'Arjac Rockfist', 'Wolf Guard Terminators', 'Land Raider', 'Land Raider Redeemer', 'Bjorn the Fell-Handed'],
        backlineUnits: ['Grey Hunters', 'Ballistus Dreadnought', 'Gladiator Lancer'],
        screenUnits: ['Fenrisian Wolves', 'Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Wolf Guard Terminators', 'Terminator Assault Squad'],
        preferRuinsFor: ['Wolf Guard Terminators', 'Grey Hunters'],
        transportPairs: {
          'Land Raider': ['Wolf Guard Terminators'],
          'Land Raider Redeemer': ['Wolf Guard Terminators']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Elite', 'Monster', 'Vehicle', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Wolf Guard Terminators', 'Logan Grimnar', 'Arjac Rockfist', 'Bjorn the Fell-Handed']
      }
    },

    'ancients-of-fenris': {
      label: 'Ancients of the Fang (Bjorn, Murderfang, Venerable & Redemptor Dreadnoughts)',
      preferredDetachments: ['Champions of Russ', 'Ironclad Champions'],
      roleWeights: { melee: 1.6, gunline: 1.45, hybrid: 1.4, screen: 1.2, transport: 1.1, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.3,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Bjorn the Fell-Handed', 'Murderfang', 'Space Wolves Venerable Dreadnought', 'Brutalis Dreadnought', 'Redemptor Dreadnought'],
        backlineUnits: ['Techmarine', 'Ballistus Dreadnought', 'Grey Hunters'],
        screenUnits: ['Fenrisian Wolves', 'Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Wulfen'],
        preferRuinsFor: ['Murderfang', 'Grey Hunters'],
        transportPairs: {}
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Murderfang', 'Brutalis Dreadnought', 'Space Wolves Venerable Dreadnought', 'Bjorn the Fell-Handed', 'Redemptor Dreadnought']
      }
    },

    'saga-of-the-hunter': {
      label: 'Pack Hunters & Headtakers (Ragnar, Wolf Priest, Headtakers, Wulfen & Impulsors)',
      preferredDetachments: ['Saga of the Hunter', 'Saga of the Bold', 'Assault Brethren'],
      roleWeights: { melee: 1.7, transport: 1.35, hybrid: 1.35, screen: 1.25, gunline: 1.25, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.45,
      stageInCover: 1.25,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Ragnar Blackmane', 'Wolf Priest', 'Wolf Guard Battle Leader', 'Wolf Guard Headtakers', 'Blood Claws', 'Wulfen', 'Impulsor', 'Land Raider Crusader'],
        backlineUnits: ['Grey Hunters', 'Gladiator Lancer', 'Ballistus Dreadnought'],
        screenUnits: ['Fenrisian Wolves', 'Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Wulfen'],
        preferRuinsFor: ['Wolf Guard Headtakers', 'Blood Claws', 'Wulfen'],
        transportPairs: {
          'Impulsor': ['Wolf Guard Headtakers', 'Grey Hunters'],
          'Land Raider Crusader': ['Blood Claws', 'Wulfen']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Character', 'Elite', 'Monster', 'Vehicle', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Wolf Guard Headtakers', 'Ragnar Blackmane', 'Blood Claws', 'Wulfen']
      }
    }
  };

  PROFILES.default = PROFILES['champions-of-russ'];

  var HOOKS = WH.smAICore.buildHooks({
    onCommand: function (C, A, state) {
      var R = rules();
      var side = (C.arm && C.arm[C.p]) || {};
      var round = (C.bt && C.bt.round) || 1;
      var curT = C.tNo;
      var lines = [];

      // 1. Champions of Russ — Auto-initialize starting Saga & check completed Deeds
      if (AI.hasDet(side, 'Champions of Russ')) {
        var sagas = Object.assign({}, side.swSagas || {});
        if (!Object.keys(sagas).length) {
          var hasHeavy = (state.enemies || []).some(function (e) { return /\b(Monster|Vehicle)\b/i.test(e.kw || ''); });
          var startSaga = hasHeavy ? 'beastslayer' : 'warrior_born';
          sagas[startSaga] = true;
          lines.push('Champions of Russ: swears ' + (startSaga === 'beastslayer' ? 'Saga of the Beastslayer ([Lethal Hits])' : 'Saga of the Warrior Born ([Sustained Hits 1])') + '!');
        }
        // Auto-unlock Saga of the Bear if any Space Wolves Character survived Below Half-strength
        var bloodiedChar = (state.mine || []).some(function (u) {
          return (/\bCharacter\b/i.test(u.kw || '') || !!u.ldr) && R.half && R.half(u);
        });
        if (bloodiedChar && !sagas.bear) {
          sagas.bear = true;
          lines.push('Deed Completed: Saga of the Bear unlocked (army-wide 6+ Feel No Pain)!');
        }
        side.swSagas = sagas;
        if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { swSagas: sagas }); });
      }

      // 2. Wolf Guard Headtakers — Nominate priority enemy Character/Elite Quarry
      var hasHeadtakers = (state.mine || []).some(function (u) { return u.name === 'Wolf Guard Headtakers'; });
      if (hasHeadtakers && (state.enemies || []).length) {
        var curQ = (state.enemies || []).find(function (e) { return e.id === side.swQuarryId; });
        if (!curQ) {
          var bestQ = (state.enemies || []).slice().sort(function (a, b) {
            var ca = (/\bCharacter\b/i.test(a.kw || '') || !!a.ldr) ? 100 : 0;
            var cb = (/\bCharacter\b/i.test(b.kw || '') || !!b.ldr) ? 100 : 0;
            return (cb + (b.cost || 80)) - (ca + (a.cost || 80));
          })[0];
          if (bestQ) {
            side.swQuarryId = bestQ.id;
            if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { swQuarryId: bestQ.id }); });
            lines.push("Headhunters' Quarry: Wolf Guard Headtakers mark " + bestQ.label + ' for death!');
          }
        }
      }

      // 3. Logan Grimnar — High King of Fenris (trigger in Round 2+ when 2+ chargers are within 18")
      var logan = (state.mine || []).find(function (u) { return AI.hasU(u, 'Logan Grimnar'); });
      if (logan && !side.loganHighKingUsed && round >= 2) {
        var poised = (state.mine || []).filter(function (u) { return AI.minEnemyDist(u, C) <= 16; }).length;
        if (poised >= 2) {
          side.loganHighKingUsed = true;
          side.loganHighKingRound = round;
          if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { loganHighKingUsed: true, loganHighKingRound: round }); });
          lines.push('High King of Fenris (Logan Grimnar): unleashes army-wide Charge & melee Hit re-rolls this turn!');
        }
      }

      // 4. Wolf Priest — Healing Balms (return 1 destroyed Bodyguard Infantry model)
      (state.mine || []).filter(function (u) {
        return u.ldr === 'Wolf Priest' && u.wpBalmTurn !== curT && AI.bgAliveOf(u) < AI.bgStartOf(u);
      }).forEach(function (wpU) {
        var refM = (wpU.models || []).find(function (m) { return !m.ld; }) || wpU.models[0];
        if (!refM) return;
        var r0 = refM.r || 0.63;
        var wMax = R.Wof ? R.Wof(wpU, 0) : 2;
        var revived = Object.assign({}, refM, {
          id: wpU.id + '-wpb' + curT, n: wpU.name + ' (Returned)', ld: false, placed: true,
          x: Math.min(C.board.W - r0, Math.max(r0, refM.x + r0 * 2.1)),
          y: Math.min(C.board.H - r0, Math.max(r0, refM.y)),
          w: wMax, mx: wMax
        });
        wpU.wpBalmTurn = curT;
        if (A.patchU) A.patchU(wpU.id, function (q) { return Object.assign({}, q, { wpBalmTurn: curT, models: (q.models || []).concat([revived]) }); });
        lines.push('Healing Balms (' + wpU.label + '): Wolf Priest returns 1 fallen ' + wpU.name + ' model!');
      });

      return { lines: lines };
    },

    modifyAdvance: function (u, advState) {
      if (AI.hasU(u, 'Ragnar Blackmane') && advState.ne0 > 8 && advState.ne0 <= 20) return { adv: true };
      return null;
    }
  });

  WH.registerFactionAI('spacewolves', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
