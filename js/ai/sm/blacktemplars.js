// js/ai/sm/blacktemplars.js
// Warhammer 40,000 (11th Edition) — Black Templars Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/blacktemplars.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;
  function rules() { return WH.rules || {}; }

  var PROFILES = {
    'righteous-crusaders': {
      label: 'Righteous Crusaders (Helbrecht Sword Brethren, Grimaldus 20-Crusader Brick & Lancers)',
      preferredDetachments: ['Righteous Crusaders', 'Wrathful Procession'],
      roleWeights: { melee: 1.7, transport: 1.35, gunline: 1.35, hybrid: 1.3, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.3,
      objectiveBias: 1.5,
      deploy: {
        forwardUnits: ['High Marshal Helbrecht', 'Chaplain Grimaldus', "The Emperor's Champion", 'Primaris Sword Brethren', 'Primaris Crusader Squad', 'Black Templars Impulsor', 'Land Raider Redeemer'],
        backlineUnits: ['Black Templars Gladiator Lancer', 'Ballistus Dreadnought', 'Crusader Squad'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad', 'Primaris Crusader Squad'],
        reservesUnits: ['Inceptor Squad', 'Terminator Assault Squad'],
        preferRuinsFor: ['Primaris Sword Brethren', 'Primaris Crusader Squad'],
        transportPairs: {
          'Black Templars Impulsor': ['Primaris Sword Brethren'],
          'Land Raider Redeemer': ['Primaris Sword Brethren', 'Primaris Crusader Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Psyker', 'Elite', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Primaris Sword Brethren', 'High Marshal Helbrecht', "The Emperor's Champion", 'Primaris Crusader Squad', 'Chaplain Grimaldus']
      }
    },

    'sword-brethren-armada': {
      label: "Sword Brethren Impulsor Armada (Helbrecht, Emperor's Champion, Marshals & Multi-Melta Impulsors)",
      preferredDetachments: ['Righteous Crusaders', 'Gauntlet Task Force'],
      roleWeights: { melee: 1.75, transport: 1.5, gunline: 1.35, hybrid: 1.3, screen: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.25,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Black Templars Impulsor', 'Primaris Sword Brethren', 'High Marshal Helbrecht', "The Emperor's Champion", 'Marshal', 'Castellan'],
        backlineUnits: ['Black Templars Gladiator Lancer', 'Black Templars Repulsor Executioner', 'Crusader Squad'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Inceptor Squad'],
        preferRuinsFor: ['Primaris Sword Brethren'],
        transportPairs: {
          'Black Templars Impulsor': ['Primaris Sword Brethren'],
          'Black Templars Repulsor Executioner': ['Primaris Sword Brethren']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Character', 'Elite', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Primaris Sword Brethren', 'High Marshal Helbrecht', "The Emperor's Champion", 'Marshal']
      }
    },

    'black-tide-horde': {
      label: 'Eternal Crusade Black Tide (Grimaldus, Triple Primaris Crusader Bricks & Land Raider Crusader)',
      preferredDetachments: ['Righteous Crusaders', 'Wrathful Procession'],
      roleWeights: { melee: 1.75, screen: 1.35, hybrid: 1.3, transport: 1.25, gunline: 1.25, artillery: 0.8, aircraft: 0.8 },
      advanceBias: 1.5,
      stageInCover: 1.25,
      objectiveBias: 1.55,
      deploy: {
        forwardUnits: ['Chaplain Grimaldus', 'High Marshal Helbrecht', 'Primaris Crusader Squad', 'Primaris Sword Brethren', 'Land Raider Crusader'],
        backlineUnits: ['Black Templars Gladiator Lancer', 'Ballistus Dreadnought', 'Crusader Squad'],
        screenUnits: ['Scout Squad', 'Primaris Crusader Squad'],
        reservesUnits: ['Primaris Crusader Squad'],
        preferRuinsFor: ['Primaris Crusader Squad', 'Primaris Sword Brethren'],
        transportPairs: {
          'Land Raider Crusader': ['Primaris Sword Brethren', 'Primaris Crusader Squad']
        }
      },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 12, stageInRuinsAboveDist: 8, kiteGunlineBelowDist: 7, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Elite', 'Infantry', 'Vehicle', 'Monster', 'Character'] },
      charge: {
        maxChargeDist: 11,
        priorityOrder: ['Primaris Crusader Squad', 'Chaplain Grimaldus', 'Primaris Sword Brethren', 'High Marshal Helbrecht']
      }
    },

    'sigismund-iron-crusade': {
      label: 'Armoured Crusade Spearhead (BT Lancers, BT Executioners, Redemptors & Techmarines)',
      preferredDetachments: ['Ironstorm Spearhead', 'Wrathful Procession', 'Devastator Brethren'],
      roleWeights: { gunline: 1.65, melee: 1.4, transport: 1.3, hybrid: 1.3, screen: 1.2, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.4,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Black Templars Impulsor', 'Primaris Sword Brethren', 'Redemptor Dreadnought', 'Brutalis Dreadnought'],
        backlineUnits: ['Techmarine', 'Black Templars Repulsor Executioner', 'Black Templars Gladiator Lancer', 'Ballistus Dreadnought', 'Crusader Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Inceptor Squad'],
        preferRuinsFor: ['Primaris Sword Brethren', 'Crusader Squad'],
        transportPairs: {
          'Black Templars Impulsor': ['Primaris Sword Brethren'],
          'Black Templars Repulsor Executioner': ['Primaris Sword Brethren']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Primaris Sword Brethren', 'Brutalis Dreadnought', 'Redemptor Dreadnought']
      }
    },

    'wrathful-terminators': {
      label: 'High Marshal Terminator Crusade (Assault Terminators, Helbrecht Redeemer & Sword Brethren)',
      preferredDetachments: ['Righteous Crusaders', 'Terminator Storm Force'],
      roleWeights: { melee: 1.7, transport: 1.35, gunline: 1.3, hybrid: 1.3, screen: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.3,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['High Marshal Helbrecht', 'Primaris Sword Brethren', 'Terminator Assault Squad', 'Chaplain in Terminator Armour', 'Land Raider Redeemer', 'Black Templars Impulsor'],
        backlineUnits: ['Black Templars Gladiator Lancer', 'Ballistus Dreadnought', 'Crusader Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Terminator Assault Squad', 'Terminator Squad'],
        preferRuinsFor: ['Primaris Sword Brethren', 'Terminator Assault Squad'],
        transportPairs: {
          'Land Raider Redeemer': ['Primaris Sword Brethren', 'Terminator Assault Squad'],
          'Black Templars Impulsor': ['Primaris Sword Brethren']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Primaris Sword Brethren', 'Terminator Assault Squad', 'High Marshal Helbrecht']
      }
    }
  };

  PROFILES.default = PROFILES['righteous-crusaders'];

  var HOOKS = WH.smAICore.buildHooks({
    onCommand: function (C, A, state) {
      var side = (C.arm && C.arm[C.p]) || {};
      var round = (C.bt && C.bt.round) || 1;
      var lines = [];

      // 1. Righteous Crusaders — Auto-select optimal Templar Vow on Round 1
      if (AI.hasDet(side, 'Righteous Crusaders') && !side.btVow) {
        var psykerCount = (state.enemies || []).filter(function (e) { return /\bPsyker\b/i.test(e.kw || ''); }).length;
        var heavyCount = (state.enemies || []).filter(function (e) { return /\b(Monster|Vehicle)\b/i.test(e.kw || ''); }).length;
        var vow = psykerCount >= 3 ? 'abhor_witch' : (heavyCount >= 2 ? 'suffer_not' : 'uphold_honour');
        side.btVow = vow;
        if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { btVow: vow }); });
        lines.push('Templar Vows: swears ' + vow.replace(/_/g, ' ').toUpperCase() + '!');
      }

      // 2. Wrathful Procession — Chant Zealous Litany for the round
      if (AI.hasDet(side, 'Wrathful Procession')) {
        var lit = round === 1 ? 'relentless_hate' : 'perfervid_wrath';
        side.btLitany = lit;
        if (A.upd) A.upd(C.p, function (x) { return Object.assign({}, x, { btLitany: lit }); });
        lines.push('Wrathful Procession: chants ' + (lit === 'relentless_hate' ? 'Chorus of Relentless Hate (+2" Move & +1 Advance)' : 'Rite of Perfervid Wrath (+1 melee Strength on charge)') + '!');
      }

      // 3. Chaplain Grimaldus — Temple Relics (Advance+Charge in R1-2 if unengaged; 5+ FNP or +1 AP once engaged)
      (state.mine || []).filter(function (u) { return AI.hasU(u, 'Chaplain Grimaldus'); }).forEach(function (gU) {
        var dE = AI.minEnemyDist(gU, C);
        var relic = (dE > 9 && dE <= 20) ? 'advance' : (dE <= 3 ? 'ap' : 'fnp');
        gU.grimaldusRelic = relic;
        gU.grimaldusRelicRound = round;
        if (A.patchU) A.patchU(gU.id, function (q) { return Object.assign({}, q, { grimaldusRelic: relic, grimaldusRelicRound: round }); });
        lines.push('Temple Relics (Grimaldus): activates ' + (relic === 'advance' ? 'Sceptre of Anointing (Advance/Fall-Back & Charge)' : relic === 'ap' ? 'Banner of Fallen Crusaders (+1 melee AP)' : 'Remnant of the Fallen Temple (5+ FNP)') + '!');
      });

      return { lines: lines };
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if (!u || !t) return;
      var R = rules();
      var curT = C.tNo;

      // 1. Primaris Sword Brethren — Pick +1 Attacks vs 1W hordes, +1 Damage vs 2W+ elites/vehicles
      if (u.name === 'Primaris Sword Brethren') {
        var tW = R.Wof ? R.Wof(t, 0) : 2;
        var mode = tW <= 1 ? 'attacks' : 'damage';
        u.swordBrethrenMode = mode;
        if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { swordBrethrenMode: mode }); });
      }

      // 2. High Marshal Helbrecht — High Marshal start-of-Fight Mortal Wounds!
      if (AI.hasU(u, 'High Marshal Helbrecht') && u.helbrechtMwTurn !== curT && AI.unitDist(u, t) <= 2.0 + 1e-6) {
        u.helbrechtMwTurn = curT;
        var roll = R.r6 ? R.r6() : 4;
        var mw = roll === 6 ? ((R.rx ? R.rx('D3').t : 2) + 3) : (roll >= 4 ? 3 : (roll >= 2 ? (R.rx ? R.rx('D3').t : 2) : 0));
        if (mw > 0 && R.applyDamagePackets11e && t.models && t.models.length) {
          var res = R.applyDamagePackets11e(t.models, [{ dmg: mw, isMW: true, cap1: false }], function (tm) {
            return R.fnpOf ? R.fnpOf(t, true, C, { model: tm }) : null;
          });
          if (A.patchU) {
            A.patchU(t.id, function (q) {
              return res.models.length
                ? (R.rv ? R.rv(q, res.models) : Object.assign({}, q, { models: res.models }))
                : Object.assign({}, q, { models: [], status: 'destroyed' });
            });
          }
          if (A.say) A.say(AI.pl(C.p) + ': High Marshal (' + u.label + ') rolled ' + roll + ' -> inflicts ' + res.lostWounds + ' Mortal Wound(s) on ' + t.label + '!');
        }
        if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { helbrechtMwTurn: curT }); });
      }
    }
  });

  WH.registerFactionAI('blacktemplars', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
