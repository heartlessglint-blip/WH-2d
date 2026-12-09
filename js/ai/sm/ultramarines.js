// js/ai/sm/ultramarines.js
// Warhammer 40,000 (11th Edition) — Ultramarines Tactical AI Profiles & Chapter Hooks
// Load AFTER js/ai/general.js and js/ai/sm/sm_ai_core.js.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.smAICore || !WH.ai) {
    throw new Error('js/ai/sm/ultramarines.js requires js/ai/general.js and js/ai/sm/sm_ai_core.js to be loaded first.');
  }

  var AI = WH.ai;
  function rules() { return WH.rules || {}; }

  var PROFILES = {
    'blades-of-ultramar': {
      label: 'Blade of Ultramar (Calgar, Victrix Honour Guard & Mastered Doctrines)',
      preferredDetachments: ['Blade of Ultramar'],
      roleWeights: { melee: 1.5, hybrid: 1.45, gunline: 1.35, transport: 1.25, screen: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.25,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Marneus Calgar', 'Victrix Honour Guard', 'Wardens of Ultramar', 'Impulsor', 'Redemptor Dreadnought', 'Bladeguard Veteran Squad'],
        backlineUnits: ['Gladiator Lancer', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Ballistus Dreadnought', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Inceptor Squad', 'Eradicator Squad', 'Terminator Squad'],
        preferRuinsFor: ['Victrix Honour Guard', 'Sternguard Veteran Squad', 'Hellblaster Squad', 'Wardens of Ultramar'],
        transportPairs: {
          'Impulsor': ['Bladeguard Veteran Squad', 'Wardens of Ultramar', 'Victrix Honour Guard', 'Hellblaster Squad'],
          'Land Raider': ['Victrix Honour Guard', 'Aggressor Squad', 'Bladeguard Veteran Squad'],
          'Land Raider Redeemer': ['Victrix Honour Guard', 'Aggressor Squad', 'Terminator Assault Squad']
        }
      },
      movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Roboute Guilliman', 'Victrix Honour Guard', 'Marneus Calgar', 'Bladeguard Veteran Squad', 'Wardens of Ultramar', 'Redemptor Dreadnought', 'Terminator Assault Squad']
      }
    },

    'primarch-gunline': {
      label: 'Avenging Son Spearhead (Guilliman, Lancers & Redemptor Anvil)',
      preferredDetachments: ['Blade of Ultramar'],
      roleWeights: { gunline: 1.55, hybrid: 1.45, melee: 1.35, transport: 1.2, screen: 1.2, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.3,
      objectiveBias: 1.4,
      deploy: {
        forwardUnits: ['Roboute Guilliman', 'Lieutenant with Combi-weapon', 'Redemptor Dreadnought', 'Victrix Honour Guard', 'Wardens of Ultramar'],
        backlineUnits: ['Gladiator Lancer', 'Ballistus Dreadnought', 'Repulsor Executioner', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad', 'Lieutenant with Combi-weapon'],
        reservesUnits: ['Inceptor Squad', 'Assault Intercessors with Jump Packs'],
        preferRuinsFor: ['Hellblaster Squad', 'Sternguard Veteran Squad', 'Victrix Honour Guard'],
        transportPairs: {
          'Impulsor': ['Hellblaster Squad', 'Sternguard Veteran Squad', 'Wardens of Ultramar']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 12, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Roboute Guilliman', 'Victrix Honour Guard', 'Redemptor Dreadnought', 'Bladeguard Veteran Squad']
      }
    },

    'calgar-victrix-spearhead': {
      label: 'Macragge Honour Phalanx (Calgar, Cato Sicarius, Konorius & Victrix)',
      preferredDetachments: ['Assault Brethren', 'Tacticus Attack Force', 'Terminator Storm Force'],
      roleWeights: { melee: 1.6, hybrid: 1.4, transport: 1.3, gunline: 1.25, screen: 1.15, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.2,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Victrix Honour Guard', 'Marneus Calgar', 'Cato Sicarius', 'Kaius Konorius', 'Captain Titus', 'Wardens of Ultramar', 'Land Raider Redeemer', 'Impulsor'],
        backlineUnits: ['Gladiator Lancer', 'Ballistus Dreadnought', 'Intercessor Squad'],
        screenUnits: ['Scout Squad', 'Infiltrator Squad'],
        reservesUnits: ['Terminator Assault Squad', 'Terminator Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Victrix Honour Guard', 'Bladeguard Veteran Squad', 'Wardens of Ultramar'],
        transportPairs: {
          'Land Raider Redeemer': ['Victrix Honour Guard', 'Bladeguard Veteran Squad', 'Terminator Assault Squad'],
          'Impulsor': ['Wardens of Ultramar', 'Bladeguard Veteran Squad', 'Victrix Honour Guard']
        }
      },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Elite', 'Character', 'Vehicle', 'Infantry', 'Monster'] },
      charge: {
        maxChargeDist: 10,
        priorityOrder: ['Victrix Honour Guard', 'Terminator Assault Squad', 'Bladeguard Veteran Squad', 'Wardens of Ultramar', 'Brutalis Dreadnought']
      }
    },

    'ventris-deep-strike': {
      label: '4th Company Strike Force (Uriel Ventris Deep-Strike Eradicators & Wardens)',
      preferredDetachments: ['Gravis Linebreaker Force', 'Tacticus Firestorm Force', 'Devastator Brethren'],
      roleWeights: { gunline: 1.55, hybrid: 1.45, melee: 1.25, screen: 1.25, transport: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.35,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Uriel Ventris', 'Company Heroes', 'Wardens of Ultramar', 'Aggressor Squad', 'Heavy Intercessor Squad'],
        backlineUnits: ['Hellblaster Squad', 'Sternguard Veteran Squad', 'Gladiator Lancer', 'Ballistus Dreadnought'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Eradicator Squad', 'Inceptor Squad', 'Aggressor Squad'],
        preferRuinsFor: ['Company Heroes', 'Sternguard Veteran Squad', 'Hellblaster Squad'],
        transportPairs: {
          'Impulsor': ['Company Heroes', 'Wardens of Ultramar', 'Sternguard Veteran Squad']
        }
      },
      movement: { disembarkEnemyDist: 13, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 9, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.4, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: {
        maxChargeDist: 8,
        priorityOrder: ['Aggressor Squad', 'Company Heroes', 'Wardens of Ultramar', 'Bladeguard Veteran Squad']
      }
    },

    'tigurius-librarius': {
      label: 'Librarius Prescience Castle (Tigurius, Sternguard & Terminator Storm)',
      preferredDetachments: ['Terminator Storm Force', 'Tactical Brethren', 'Devastator Brethren'],
      roleWeights: { gunline: 1.45, hybrid: 1.5, melee: 1.35, screen: 1.2, transport: 1.15, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.4,
      objectiveBias: 1.45,
      deploy: {
        forwardUnits: ['Chief Librarian Tigurius', 'Sternguard Veteran Squad', 'Victrix Honour Guard', 'Redemptor Dreadnought'],
        backlineUnits: ['Hellblaster Squad', 'Gladiator Lancer', 'Ballistus Dreadnought', 'Intercessor Squad'],
        screenUnits: ['Infiltrator Squad', 'Scout Squad'],
        reservesUnits: ['Terminator Squad', 'Terminator Assault Squad', 'Inceptor Squad'],
        preferRuinsFor: ['Sternguard Veteran Squad', 'Hellblaster Squad', 'Victrix Honour Guard'],
        transportPairs: {
          'Impulsor': ['Sternguard Veteran Squad', 'Bladeguard Veteran Squad']
        }
      },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Elite', 'Vehicle', 'Monster', 'Character', 'Infantry'] },
      charge: {
        maxChargeDist: 9,
        priorityOrder: ['Terminator Assault Squad', 'Terminator Squad', 'Victrix Honour Guard', 'Redemptor Dreadnought']
      }
    }
  };

  PROFILES.default = PROFILES['blades-of-ultramar'];

  var HOOKS = WH.smAICore.buildHooks({
    onCommand: function (C, A, state) {
      var R = rules();
      var side = (C.arm && C.arm[C.p]) || {};
      var round = (C.bt && C.bt.round) || 1;
      var lines = [], dice = [];

      // 1. Armour of Fate: Guilliman 3+ resurrection once per battle if destroyed
      var deadG = (C.units || []).find(function (u) {
        return u && u.p === C.p && u.name === 'Roboute Guilliman' &&
          (u.status === 'destroyed' || !(u.models && u.models.length)) && !u.armourOfFateUsed;
      });
      if (deadG) {
        var rollG = R.r6 ? R.r6() : 4;
        deadG.armourOfFateUsed = true;
        dice.push({ l: 'Armour of Fate (Guilliman 3+)', v: [rollG], ok: rollG >= 3 });
        if (rollG >= 3) {
          var anchorAlly = (state.mine || [])[0];
          var rx0 = anchorAlly && anchorAlly.models && anchorAlly.models[0] ? anchorAlly.models[0].x : (C.board.W / 2);
          var ry0 = anchorAlly && anchorAlly.models && anchorAlly.models[0] ? anchorAlly.models[0].y : (C.p ? 6 : C.board.H - 6);
          var revivedM = {
            id: deadG.id + '-aof', n: 'Roboute Guilliman', j: 0, placed: true,
            x: Math.min(C.board.W - 1.2, Math.max(1.2, rx0 + 2.2)),
            y: Math.min(C.board.H - 1.2, Math.max(1.2, ry0)),
            r: 0.98, w: 6, mx: 12
          };
          deadG.status = 'placed';
          deadG.models = [revivedM];
          if (A.patchU) {
            A.patchU(deadG.id, function (q) {
              return Object.assign({}, q, { status: 'placed', armourOfFateUsed: true, models: [revivedM] });
            });
          }
          lines.push('Armour of Fate: rolled ' + rollG + ' (3+) -> Roboute Guilliman rises back to fight with 6 Wounds!');
        } else {
          if (A.patchU) A.patchU(deadG.id, function (q) { return Object.assign({}, q, { armourOfFateUsed: true }); });
          lines.push('Armour of Fate: rolled ' + rollG + ' (needed 3+) -> Guilliman remains fallen.');
        }
      }

      // 2. Author of the Codex (Roboute Guilliman): grant stacking Combat Doctrine to best hammer unit
      var gman = (state.mine || []).find(function (u) { return u.name === 'Roboute Guilliman'; });
      if (gman) {
        var cands = (state.mine || []).filter(function (u) {
          return u.id !== gman.id && !AI.hasU(u, 'Marneus Calgar');
        }).sort(function (a, b) { return b.cost - a.cost; });
        if (cands.length) {
          var pickG = cands[0];
          var wantGDoc = side.smDoctrine === 'assault' ? 'devastator' : 'assault';
          pickG.guillimanDoc = wantGDoc;
          pickG.guillimanDocRound = round;
          if (A.patchU) A.patchU(pickG.id, function (q) { return Object.assign({}, q, { guillimanDoc: wantGDoc, guillimanDocRound: round }); });
          lines.push('Author of the Codex (Guilliman): grants stacking ' + wantGDoc.toUpperCase() + ' Doctrine to ' + pickG.label + '!');
        }
      }

      // 3. Master Tactician (Marneus Calgar): grant Combat Doctrine to 1 friendly unit within 9"
      var calgar = (state.mine || []).find(function (u) { return AI.hasU(u, 'Marneus Calgar'); });
      if (calgar) {
        var near9 = (state.mine || []).filter(function (u) {
          return u.id !== calgar.id && AI.unitDist(calgar, u) <= 9 + 1e-9;
        }).sort(function (a, b) { return b.cost - a.cost; });
        if (near9.length) {
          var pickC = near9[0];
          var isEngC = R.eng && R.eng(pickC, C);
          var wantCDoc = isEngC ? 'tactical' : (AI.unitRole11e(pickC, C) === 'melee' ? 'assault' : 'devastator');
          if (wantCDoc !== side.smDoctrine) {
            pickC.unitDoctrine = wantCDoc;
            pickC.unitDoctrineRound = round;
            if (A.patchU) A.patchU(pickC.id, function (q) { return Object.assign({}, q, { unitDoctrine: wantCDoc, unitDoctrineRound: round }); });
            lines.push('Master Tactician (Marneus Calgar): assigns ' + wantCDoc.toUpperCase() + ' Doctrine to ' + pickC.label + '!');
          }
        }
      }

      return { lines: lines, dice: dice };
    },

    onEndOfMovement: function (cur, C, A) {
      var R = rules();
      var curT = C.tNo;
      var lines = [];
      var mine = (C.units || []).filter(function (u) {
        return u && u.p === C.p && u.status === 'placed' && (u.models || []).length;
      });

      // Chief Librarian Tigurius — Prescience (Movement Phase, 2+ = +1 to Save until next turn)
      mine.filter(function (u) { return AI.hasU(u, 'Chief Librarian Tigurius') && !u.bs && u.tiguriusPrescienceCast !== curT; }).forEach(function (tig) {
        var roll = R.r6 ? R.r6() : 4;
        tig.tiguriusPrescienceCast = curT;
        if (roll >= 2) {
          tig.tiguriusPrescienceTurn = curT;
          if (A.patchU) A.patchU(tig.id, function (q) { return Object.assign({}, q, { tiguriusPrescienceCast: curT, tiguriusPrescienceTurn: curT }); });
          lines.push('Prescience (' + tig.label + '): rolled ' + roll + ' -> +1 to Saving Throws until next turn!');
        } else {
          tig.bs = true;
          if (A.patchU) A.patchU(tig.id, function (q) { return Object.assign({}, q, { tiguriusPrescienceCast: curT, bs: true }); });
          lines.push('Prescience (' + tig.label + '): rolled 1 -> Psychic backlash! Unit is Battle-shocked.');
        }
      });

      return { lines: lines };
    },

    onBeforeUnitShoot: function (u, t, w, C, A) {
      if (!u || !t) return;
      var R = rules();
      var curT = C.tNo;
      // Chief Librarian Tigurius — Telepathic Assault (Shooting Phase, 2+ = 2D3 Mortal Wounds within 24")
      if (AI.hasU(u, 'Chief Librarian Tigurius') && !u.bs && u.tiguriusTelepathicTurn !== curT && AI.unitDist(u, t) <= 24 + 1e-9) {
        var roll = R.r6 ? R.r6() : 4;
        u.tiguriusTelepathicTurn = curT;
        if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { tiguriusTelepathicTurn: curT }); });
        if (roll >= 2) {
          var mw = (R.rx ? R.rx('D3').t : 2) + (R.rx ? R.rx('D3').t : 2);
          if (R.applyDamagePackets11e && t.models && t.models.length) {
            var dmgRes = R.applyDamagePackets11e(t.models, [{ dmg: mw, isMW: true, cap1: false }], function (tm) {
              return R.fnpOf ? R.fnpOf(t, true, C, { model: tm, isPsychic: true }) : null;
            });
            if (A.patchU) {
              A.patchU(t.id, function (q) {
                if (!dmgRes.models.length) return Object.assign({}, q, { models: [], status: 'destroyed' });
                return R.rv ? R.rv(q, dmgRes.models) : Object.assign({}, q, { models: dmgRes.models });
              });
            }
            if (A.say) A.say(AI.pl(C.p) + ': Telepathic Assault (' + u.label + ' -> ' + t.label + ') rolled ' + roll + ' -> ' + dmgRes.lostWounds + ' Mortal Wounds!');
          }
        } else {
          u.bs = true;
          if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { bs: true }); });
          if (A.say) A.say(AI.pl(C.p) + ': Telepathic Assault (' + u.label + ') rolled 1 -> Unit is Battle-shocked!');
        }
      }
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      if (!u || !t) return;
      var R = rules();
      var curT = C.tNo;

      // Victrix Honour Guard — Banner of Macragge (once/battle: +1 A & +1 S in melee)
      if (u.name === 'Victrix Honour Guard' && !u.victrixBannerUsed && (t.cost >= 110 || /\b(Character|Terminator|Monster|Vehicle)\b/i.test(t.kw || ''))) {
        u.victrixBannerUsed = true;
        u.victrixBannerTurn = curT;
        if (A.patchU) A.patchU(u.id, function (q) { return Object.assign({}, q, { victrixBannerUsed: true, victrixBannerTurn: curT }); });
        if (A.say) A.say(AI.pl(C.p) + ': ' + u.label + ' raises the BANNER OF MACRAGGE (+1 Attack & +1 Strength)!');
      }

      // Captain Titus — Honour of Ultramar (once/battle: heal D3 Wounds)
      if (AI.hasU(u, 'Captain Titus') && !u.titusHealUsed && AI.dmgOf(u) > 0) {
        var heal = R.rx ? R.rx('D3').t : 2;
        u.titusHealUsed = true;
        if (A.patchU) {
          A.patchU(u.id, function (q) {
            return Object.assign({}, q, {
              titusHealUsed: true,
              models: (q.models || []).map(function (m) {
                if ((q.ldr && !m.ld)) return m;
                var mx = m.mx != null ? m.mx : 5;
                return Object.assign({}, m, { w: Math.min(mx, (m.w != null ? m.w : mx) + heal) });
              })
            });
          });
        }
        if (A.say) A.say(AI.pl(C.p) + ': Honour of Ultramar (' + u.label + ') regains up to ' + heal + ' lost wounds!');
      }
    }
  });

  WH.registerFactionAI('ultramarines', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
