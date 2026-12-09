// js/ai/sm/ironhands.js
// Warhammer 40,000 (11th Edition) — Iron Hands Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/ironhands.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;
  function rules() { return WH.rules || {}; }

  var PROFILES = {
    'medusas-wrath-armour': {
      label: "Medusa's Wrath Armoured Spearhead (Feirros, Redemptors, Lancers & Executioner)",
      preferredDetachments: ["Medusa's Wrath", 'Devastator Brethren'],
      roleWeights: { gunline: 1.65, hybrid: 1.35, melee: 1.25, transport: 1.15, screen: 1.2, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 1.05,
      stageInCover: 1.4,
      objectiveBias: 1.4,
      deploy: {
        forwardUnits: ['Iron Father Feirros', 'Heavy Intercessor Squad', 'Redemptor Dreadnought', 'Brutalis Dreadnought'],
        backlineUnits: ['Repulsor Executioner', 'Gladiator Lancer', 'Gladiator Reaper', 'Ballistus Dreadnought', 'Techmarine'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad', 'Eradicator Squad'],
        preferRuinsFor: ['Heavy Intercessor Squad', 'Eradicator Squad', 'Infiltrator Squad'],
        transportPairs: {
          'Repulsor Executioner': ['Eradicator Squad', 'Intercessor Squad']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Brutalis Dreadnought', 'Redemptor Dreadnought', 'Caanok Var', 'Iron Father Feirros']
      }
    },

    'hammer-of-avernii': {
      label: 'Hammer of Avernii Clan Veterans (Caanok Var, Terminators & Brutalis Dreadnoughts)',
      preferredDetachments: ['Hammer of Avernii', 'Terminator Storm Force'],
      roleWeights: { melee: 1.55, hybrid: 1.4, gunline: 1.35, transport: 1.25, screen: 1.15, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.2,
      stageInCover: 1.3,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Caanok Var', 'Terminator Assault Squad', 'Terminator Squad', 'Land Raider Redeemer', 'Redemptor Dreadnought', 'Brutalis Dreadnought'],
        backlineUnits: ['Ballistus Dreadnought', 'Gladiator Lancer', 'Heavy Intercessor Squad', 'Techmarine'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Terminator Squad', 'Terminator Assault Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Heavy Intercessor Squad', 'Infiltrator Squad'],
        transportPairs: {
          'Land Raider Redeemer': ['Terminator Assault Squad', 'Aggressor Squad']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Caanok Var', 'Terminator Assault Squad', 'Brutalis Dreadnought', 'Terminator Squad', 'Redemptor Dreadnought']
      }
    },

    'iron-father-gravis': {
      label: 'Gorgon Gravis Phalanx (Feirros, Heavy Intercessors, Eradicators & Aggressors)',
      preferredDetachments: ["Medusa's Wrath", 'Gravis Linebreaker Force'],
      roleWeights: { gunline: 1.55, hybrid: 1.45, melee: 1.3, screen: 1.2, transport: 1.15, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.4,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Iron Father Feirros', 'Heavy Intercessor Squad', 'Aggressor Squad', 'Redemptor Dreadnought'],
        backlineUnits: ['Eradicator Squad', 'Gladiator Lancer', 'Ballistus Dreadnought'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad', 'Eradicator Squad'],
        preferRuinsFor: ['Heavy Intercessor Squad', 'Eradicator Squad', 'Aggressor Squad'],
        transportPairs: {
          'Land Raider': ['Aggressor Squad', 'Eradicator Squad']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 8,
        priorityOrder: ['Aggressor Squad', 'Redemptor Dreadnought', 'Iron Father Feirros']
      }
    },

    'march-of-the-ancients': {
      label: 'March of the Ancients Dreadnought Wall (Redemptor, Brutalis, Ballistus & Techmarines)',
      preferredDetachments: ["Medusa's Wrath", 'Ironclad Champions'],
      roleWeights: { gunline: 1.55, melee: 1.45, hybrid: 1.3, screen: 1.2, transport: 1.0, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.35,
      objectiveBias: 1.4,
      deploy: {
        forwardUnits: ['Brutalis Dreadnought', 'Redemptor Dreadnought', 'Iron Father Feirros', 'Heavy Intercessor Squad'],
        backlineUnits: ['Ballistus Dreadnought', 'Dreadnought', 'Gladiator Lancer', 'Techmarine'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad'],
        preferRuinsFor: ['Heavy Intercessor Squad', 'Infiltrator Squad'],
        transportPairs: {}
      },
      movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Brutalis Dreadnought', 'Redemptor Dreadnought', 'Dreadnought']
      }
    },

    'cogitated-firestorm': {
      label: 'Cogitated Mechanised Firestorm (Caanok Var, Impulsor Hellblasters & Gladiators)',
      preferredDetachments: ['Hammer of Avernii', 'Tacticus Firestorm Force'],
      roleWeights: { gunline: 1.55, hybrid: 1.45, melee: 1.3, transport: 1.25, screen: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.35,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Caanok Var', 'Terminator Squad', 'Impulsor', 'Redemptor Dreadnought'],
        backlineUnits: ['Hellblaster Squad', 'Sternguard Veteran Squad', 'Gladiator Lancer', 'Techmarine'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Terminator Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Hellblaster Squad', 'Sternguard Veteran Squad', 'Intercessor Squad'],
        transportPairs: {
          'Impulsor': ['Hellblaster Squad', 'Sternguard Veteran Squad']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Caanok Var', 'Terminator Squad', 'Redemptor Dreadnought']
      }
    }
  };

  PROFILES.default = PROFILES['medusas-wrath-armour'];

  var HOOKS = WH.smAICore.buildHooks({
    onCommand: function (C, A, state) {
      var side = (C.arm && C.arm[C.p]) || {};
      var round = (C.bt && C.bt.round) || 1;
      var lines = [];

      // Caanok Var — Strategic Acumen into Tactical Doctrine to unlock dual Cold and Calculating protocols
      var varU = (state.mine || []).find(function (u) { return AI.hasU(u, 'Caanok Var'); });
      if (varU && side.smDoctrine !== 'tactical') {
        varU.unitDoctrine = 'tactical';
        varU.unitDoctrineRound = round;
        if (A.patchU) {
          A.patchU(varU.id, function (q) { return Object.assign({}, q, { unitDoctrine: 'tactical', unitDoctrineRound: round }); });
        }
        lines.push('Strategic Acumen (Caanok Var): enters TACTICAL Doctrine to activate dual Cold and Calculating ([Lethal Hits] & [Sustained Hits 1])!');
      }
      return { lines: lines };
    },

    onEndOfMovement: function (cur, C, A) {
      var R = rules();
      var curT = C.tNo;
      var lines = [];
      var mine = (C.units || []).filter(function (u) {
        return u && u.p === C.p && u.status === 'placed' && (u.models || []).length;
      });

      // Iron Father Feirros — Master of the Forge (11e): flat 3W repair + ignore BS/Hit/Wound penalties on friendly Vehicle within 3"
      mine.filter(function (u) { return AI.hasU(u, 'Iron Father Feirros') && u.feirrosActTurn !== curT; }).forEach(function (iff) {
        var vehs = mine.filter(function (v) {
          return /\bVehicle\b/i.test(v.kw || '') && AI.unitDist(iff, v) <= 3 + 1e-9;
        }).sort(function (a, b) {
          return (AI.dmgOf(b) * 40 + b.cost) - (AI.dmgOf(a) * 40 + a.cost);
        });
        if (!vehs.length) return;
        var tgtV = vehs[0];
        var healed = 0;
        if (tgtV.models && tgtV.models.length) {
          var m0 = tgtV.models[0];
          var mxW = m0.mx != null ? m0.mx : (R.Wof ? R.Wof(tgtV, 0) : 12);
          var curW = m0.w != null ? m0.w : mxW;
          healed = Math.min(3, Math.max(0, mxW - curW));
          var nextModels = [Object.assign({}, m0, { w: curW + healed })].concat(tgtV.models.slice(1));
          tgtV.models = nextModels;
        }
        iff.feirrosActTurn = curT;
        tgtV.feirrosBuffTurn = curT;
        if (A.patchU) {
          A.patchU(iff.id, function (q) { return Object.assign({}, q, { feirrosActTurn: curT }); });
          A.patchU(tgtV.id, function (q) {
            var m0p = q.models && q.models[0];
            var mxWp = m0p && m0p.mx != null ? m0p.mx : (R.Wof ? R.Wof(q, 0) : 12);
            var curWp = m0p && m0p.w != null ? m0p.w : mxWp;
            return Object.assign({}, q, {
              feirrosBuffTurn: curT,
              models: m0p ? [Object.assign({}, m0p, { w: Math.min(mxWp, curWp + 3) })].concat(q.models.slice(1)) : q.models
            });
          });
        }
        lines.push('Master of the Forge (' + iff.label + '): repairs ' + healed + 'W on ' + tgtV.label + ' and grants +1 Hit & ignore BS/Hit/Wound penalties!');
      });

      return { lines: lines };
    }
  });

  WH.registerFactionAI('ironhands', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
