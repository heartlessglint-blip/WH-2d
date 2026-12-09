// js/ai/sm/darkangels.js
// Warhammer 40,000 (11th Edition) — Dark Angels Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/darkangels.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;
  function rules() { return WH.rules || {}; }

  var PROFILES = {
    'wrath-of-the-rock': {
      label: "Wrath of the Rock (Lion El'Jonson, Azrael, Deathwing Knights & Companions)",
      preferredDetachments: ['Wrath of the Rock', 'Inner Circle Task Force'],
      roleWeights: { melee: 1.6, hybrid: 1.45, gunline: 1.35, screen: 1.2, transport: 1.15, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.4,
      objectiveBias: 1.55,
      deploy: {
        forwardUnits: ["Lion El'Jonson", 'Deathwing Knights', 'Inner Circle Companions', 'Azrael', 'Judiciar', 'Land Raider Redeemer'],
        backlineUnits: ['Hellblaster Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Deathwing Knights', 'Deathwing Terminator Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Inner Circle Companions', 'Hellblaster Squad', 'Deathwing Knights', "Lion El'Jonson"],
        transportPairs: {
          'Land Raider Redeemer': ['Deathwing Knights', 'Inner Circle Companions'],
          'Impulsor': ['Inner Circle Companions', 'Bladeguard Veteran Squad']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.6, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ["Lion El'Jonson", 'Deathwing Knights', 'Inner Circle Companions', 'Deathwing Terminator Squad', 'Azrael']
      }
    },

    'inner-circle-deathwing': {
      label: 'Inner Circle Deathwing Anvil (Belial, Double Deathwing Knights & Terminators)',
      preferredDetachments: ['Wrath of the Rock', 'Inner Circle Task Force'],
      roleWeights: { melee: 1.6, hybrid: 1.45, gunline: 1.35, transport: 1.2, screen: 1.15, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.4,
      objectiveBias: 1.6,
      deploy: {
        forwardUnits: ['Belial', 'Deathwing Knights', 'Deathwing Terminator Squad', 'Inner Circle Companions', 'Land Raider', 'Redemptor Dreadnought'],
        backlineUnits: ['Ballistus Dreadnought', 'Gladiator Lancer', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Deathwing Knights', 'Deathwing Terminator Squad'],
        preferRuinsFor: ['Deathwing Knights', 'Deathwing Terminator Squad', 'Inner Circle Companions'],
        transportPairs: {
          'Land Raider': ['Deathwing Knights', 'Inner Circle Companions']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.7, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Deathwing Knights', 'Belial', 'Inner Circle Companions', 'Deathwing Terminator Squad', 'Redemptor Dreadnought']
      }
    },

    'darkflight-ravenwing': {
      label: 'Darkflight Ravenwing Pursuit (Sammael, Black Knights, Outriders & Vengeance)',
      preferredDetachments: ['Darkflight Pursuit', 'Stormlance Task Force', 'Assault Brethren'],
      roleWeights: { melee: 1.55, gunline: 1.45, hybrid: 1.4, screen: 1.3, transport: 1.0, artillery: 0.85, aircraft: 0.9 },
      advanceBias: 1.5,
      stageInCover: 1.2,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Sammael', 'Ravenwing Command Squad', 'Ravenwing Black Knights', 'Outrider Squad', 'Ravenwing Darkshroud'],
        backlineUnits: ['Land Speeder Vengeance', 'Storm Speeder Thunderstrike', 'Invader ATV'],
        screenUnits: ['Ravenwing Darkshroud', 'Scout Squad', 'Outrider Squad'],
        reservesUnits: ['Ravenwing Black Knights', 'Inceptor Squad'],
        preferRuinsFor: ['Scout Squad', 'Infiltrator Squad'],
        transportPairs: {}
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Sammael', 'Ravenwing Black Knights', 'Ravenwing Command Squad', 'Outrider Squad']
      }
    },

    'azrael-hellblaster-castle': {
      label: 'Unforgiven Plasma Castle (Azrael Hellblasters, Darkshroud & Companions)',
      preferredDetachments: ['Wrath of the Rock', 'Devastator Brethren'],
      roleWeights: { gunline: 1.6, hybrid: 1.45, melee: 1.4, screen: 1.25, transport: 1.15, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.45,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['Deathwing Knights', 'Inner Circle Companions', 'Ravenwing Darkshroud', 'Redemptor Dreadnought'],
        backlineUnits: ['Azrael', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Land Speeder Vengeance', 'Gladiator Lancer', 'Ballistus Dreadnought'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Deathwing Knights', 'Inceptor Squad'],
        preferRuinsFor: ['Hellblaster Squad', 'Sternguard Veteran Squad', 'Inner Circle Companions'],
        transportPairs: {
          'Impulsor': ['Inner Circle Companions', 'Bladeguard Veteran Squad']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Deathwing Knights', 'Inner Circle Companions', 'Redemptor Dreadnought', 'Azrael']
      }
    },

    'lion-blade-vanguard': {
      label: "First Legion Primarch Spearhead (Lion El'Jonson, Asmodai, Companions & Land Raider)",
      preferredDetachments: ['Inner Circle Task Force', 'Assault Brethren', 'Tacticus Attack Force'],
      roleWeights: { melee: 1.65, hybrid: 1.4, transport: 1.25, gunline: 1.3, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.3,
      stageInCover: 1.3,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ["Lion El'Jonson", 'Asmodai', 'Ezekiel', 'Inner Circle Companions', 'Deathwing Knights', 'Land Raider Redeemer', 'Impulsor'],
        backlineUnits: ['Gladiator Lancer', 'Ballistus Dreadnought', 'Intercessor Squad'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Deathwing Knights', 'Deathwing Terminator Squad'],
        preferRuinsFor: ["Lion El'Jonson", 'Inner Circle Companions', 'Deathwing Knights'],
        transportPairs: {
          'Land Raider Redeemer': ['Deathwing Knights', 'Inner Circle Companions'],
          'Impulsor': ['Inner Circle Companions']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ["Lion El'Jonson", 'Deathwing Knights', 'Inner Circle Companions', 'Asmodai', 'Ezekiel']
      }
    }
  };

  PROFILES.default = PROFILES['wrath-of-the-rock'];

  var HOOKS = WH.smAICore.buildHooks({
    onCommand: function (C, A, state) {
      var R = rules();
      var side = (C.arm && C.arm[C.p]) || {};
      var round = (C.bt && C.bt.round) || 1;
      var curT = C.tNo;
      var lines = [];
      var objs = (C.terrain && C.terrain.obj) || [];

      // 1. Inner Circle Task Force — Vowed Objective (pick highest-value contested/enemy Objective)
      if (AI.hasDet(side, 'Inner Circle Task Force') && objs.length) {
        var cc = AI.ctrlOf(C);
        var bestIdx = 0, bestSc = -1e9;
        objs.forEach(function (o, idx) {
          var eOn = (state.enemies || []).filter(function (eu) {
            return (eu.models || []).some(function (m) { return WH.mapsAPI && WH.mapsAPI.objIn && WH.mapsAPI.objIn(m, o, C.terrain); });
          }).length;
          var sc = eOn * 60 + (cc[idx] && cc[idx].h !== C.p ? 30 : 10);
          if (sc > bestSc) { bestSc = sc; bestIdx = idx; }
        });
        side.vowedObjIdx = bestIdx;
        if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { vowedObjIdx: bestIdx }); });
        lines.push('Inner Circle Task Force: nominates Objective ' + (bestIdx + 1) + ' as Vowed Objective (+1 to Wound for Deathwing Infantry)!');
      }

      // 2. Lion El'Jonson — Primarch of the First Legion (Martial Exemplar + No Hiding From the Watchers) & Master Strategist
      var lion = (state.mine || []).find(function (u) { return u.name === "Lion El'Jonson"; });
      if (lion) {
        var auras = { martial: true, watchers: true };
        lion.lionAuras = auras;
        side.lionAuras = auras;
        if (A.patchU) A.patchU(lion.id, function (q) { return Object.assign({}, q, { lionAuras: auras }); });
        if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { lionAuras: auras }); });
        var targetU = (state.mine || []).find(function (u) {
          return u.id !== lion.id && (u.name === 'Deathwing Knights' || u.name === 'Inner Circle Companions');
        }) || (state.mine || []).find(function (u) { return u.id !== lion.id; });
        if (targetU) {
          var stackDoc = side.smDoctrine === 'assault' ? 'tactical' : 'assault';
          targetU.lionDoc = stackDoc;
          targetU.lionDocRound = round;
          if (A.patchU) A.patchU(targetU.id, function (q) { return Object.assign({}, q, { lionDoc: stackDoc, lionDocRound: round }); });
          lines.push("Master Strategist (Lion El'Jonson): grants stacking " + stackDoc.toUpperCase() + ' Doctrine to ' + targetU.label + '!');
        }
      }

      // 3. Azrael — Masterful Tactician (9" unit Doctrine override)
      var azrael = (state.mine || []).find(function (u) { return AI.hasU(u, 'Azrael'); });
      if (azrael) {
        var ally9 = (state.mine || []).find(function (u) {
          return u.id !== azrael.id && AI.unitDist(azrael, u) <= 9 + 1e-9 && (!u.unitDoctrine || u.unitDoctrineRound !== round);
        });
        if (ally9) {
          var azDoc = AI.unitRole11e(ally9, C) === 'melee' ? 'assault' : 'devastator';
          if (azDoc !== side.smDoctrine) {
            ally9.unitDoctrine = azDoc;
            ally9.unitDoctrineRound = round;
            if (A.patchU) A.patchU(ally9.id, function (q) { return Object.assign({}, q, { unitDoctrine: azDoc, unitDoctrineRound: round }); });
            lines.push('Masterful Tactician (Azrael): puts ' + ally9.label + ' into ' + azDoc.toUpperCase() + ' Doctrine!');
          }
        }
      }

      // 4. Ravenwing Command Squad — Narthecium bike revival
      (state.mine || []).filter(function (u) {
        return u.ldr === 'Ravenwing Command Squad' && u.rwNarthTurn !== curT && AI.bgAliveOf(u) < AI.bgStartOf(u);
      }).forEach(function (rwU) {
        var refM = (rwU.models || []).find(function (m) { return !m.ld; }) || rwU.models[0];
        if (!refM) return;
        var r0 = refM.r || 1.35;
        var wMax = R.Wof ? R.Wof(rwU, 0) : 3;
        var revived = Object.assign({}, refM, {
          id: rwU.id + '-rwn' + curT, n: rwU.name + ' (Returned)', ld: false, placed: true,
          x: Math.min(C.board.W - r0, Math.max(r0, refM.x + r0 * 2.1)),
          y: Math.min(C.board.H - r0, Math.max(r0, refM.y)),
          w: wMax, mx: wMax
        });
        rwU.rwNarthTurn = curT;
        if (A.patchU) A.patchU(rwU.id, function (q) { return Object.assign({}, q, { rwNarthTurn: curT, models: (q.models || []).concat([revived]) }); });
        lines.push('Narthecium (Ravenwing Command Squad): returns 1 fallen ' + rwU.name + ' model!');
      });

      return { lines: lines };
    },

    modifyAdvance: function (u, advState) {
      if (AI.hasU(u, 'Sammael') && advState.ne0 > 8) return { adv: true };
      return null;
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if (!u || !t) return;
      var R = rules();
      var curT = C.tNo;
      // Asmodai — Feared Interrogator (6" enemy Battle-shock at -1)
      if (AI.hasU(u, 'Asmodai') && u.asmodaiFearTurn !== curT && !t.bs && AI.unitDist(u, t) <= 6 + 1e-9) {
        u.asmodaiFearTurn = curT;
        var d1 = R.r6 ? R.r6() : 3, d2 = R.r6 ? R.r6() : 3;
        var ldNeed = (R.Ldn ? R.Ldn(t, C) : 6) + 1;
        if (d1 + d2 < ldNeed) {
          t.bs = true;
          if (A.patchU) A.patchU(t.id, function (q) { return Object.assign({}, q, { bs: true }); });
          if (A.say) A.say(AI.pl(C.p) + ': Feared Interrogator (' + u.label + ') Battle-shocks ' + t.label + '!');
        }
        if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { asmodaiFearTurn: curT }); });
      }
    }
  });

  WH.registerFactionAI('darkangels', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
