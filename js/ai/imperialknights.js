// js/ai/imperialknights.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  var D = (WH.data = WH.data || {});
  D.PRESETS = D.PRESETS || {};

  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  var QUESTORIS_BONDSMAN_MAP = {
    'Knight Paladin': 'paladin',
    'Knight Errant': 'errant',
    'Knight Crusader': 'crusader',
    'Knight Gallant': 'gallant',
    'Knight Warden': 'warden',
    'Knight Preceptor': 'preceptor',
    'Knight Defender': 'defender'
  };

  var valourstrikeProfile = {
    label: 'Valourstrike Lance (Aggressive Knight & Armiger Push)',
    preferredDetachments: ['Valourstrike Lance', 'Freeblade Company', 'Questoris Companions'],
    roleWeights: { hybrid: 1.5, melee: 1.45, gunline: 1.25, transport: 1.0, screen: 1.0, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.3,
    stageInCover: 0.35,
    objectiveBias: 1.4,
    deploy: {
      forwardUnits: ['Canis Rex', 'Knight Gallant', 'Knight Errant', 'Knight Paladin', 'Knight Destrier', 'Knight Valiant', 'Armiger Warglaive'],
      backlineUnits: ['Knight Castellan', 'Knight Crusader', 'Knight Defender', 'Armiger Helverin'],
      screenUnits: [],
      reservesUnits: []
    },
    movement: { kiteGunlineBelowDist: 6, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Vehicle', 'Monster', 'Titanic', 'Elite', 'Character', 'Infantry'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Knight Gallant', 'Canis Rex', 'Armiger Warglaive', 'Knight Errant', 'Knight Paladin', 'Knight Warden', 'Knight Preceptor']
    }
  };

  var spearheadAtArmsProfile = {
    label: 'Spearhead-At-Arms (Armiger Wolfpack & Bondsman Net)',
    preferredDetachments: ['Spearhead-At-Arms', 'Throne-Bonded Outriders'],
    roleWeights: { hybrid: 1.55, gunline: 1.38, melee: 1.35, transport: 1.0, screen: 1.0, artillery: 1.0, aircraft: 0.9 },
    advanceBias: 1.2,
    stageInCover: 0.5,
    objectiveBias: 1.5,
    deploy: {
      forwardUnits: ['Armiger Warglaive', 'Knight Paladin', 'Knight Warden', 'Canis Rex'],
      backlineUnits: ['Armiger Helverin', 'Knight Crusader', 'Knight Defender'],
      screenUnits: [],
      reservesUnits: []
    },
    movement: { kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.5, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Armiger Warglaive', 'Canis Rex', 'Knight Paladin', 'Knight Warden']
    }
  };

  var dominusBastionProfile = {
    label: 'Dominus Foebreakers & Gate Warden Bastion',
    preferredDetachments: ['Dominus Foebreakers', 'Gate Warden Lance', 'Questor Forgepact'],
    roleWeights: { gunline: 1.55, hybrid: 1.38, melee: 1.25, artillery: 1.2, transport: 1.0, screen: 1.0, aircraft: 0.9 },
    advanceBias: 0.9,
    stageInCover: 0.4,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: ['Armiger Warglaive', 'Knight Valiant', 'Knight Paladin', 'Canis Rex'],
      backlineUnits: ['Knight Castellan', 'Knight Crusader', 'Knight Defender', 'Armiger Helverin'],
      screenUnits: [],
      reservesUnits: []
    },
    movement: { kiteGunlineBelowDist: 8, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Titanic', 'Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Armiger Warglaive', 'Canis Rex', 'Knight Valiant', 'Knight Paladin']
    }
  };

  var PROFILES = {
    'default': valourstrikeProfile,
    'valourstrike-lance': valourstrikeProfile,
    'spearhead-at-arms': spearheadAtArmsProfile,
    'dominus-bastion': dominusBastionProfile
  };

  var HOOKS = {
    pickAnchor: function (L) {
      return AI.pickAnchorByPriority(L, ['Armiger Helverin', 'Knight Castellan', 'Knight Crusader', 'Knight Defender']);
    },

    deployAnchor: function (u, rect, C) {
      if (/^(Knight Castellan|Knight Crusader|Knight Defender|Armiger Helverin)$/.test(u.name || '')) {
        return AI.backlineSlotAnchor(u, rect, C, /^(Knight Castellan|Knight Crusader|Knight Defender|Armiger Helverin)$/, { baseSpread: 8, stepSpread: 5, inset: 3.5 });
      }
      return AI.forwardRuinOrEdgeAnchor(u, rect, C, { edgeInset: 2.8, useRuins: false });
    },

    onCommand: function (C, A, info) {
      var side = C.arm && C.arm[C.p];
      var R = rules();
      if (!side || side.f !== 'imperialknights') return;
      var round = (C.bt && C.bt.round) || 1;

      if (!side.ikDeed) {
        var hasEnemyChar = (info.enemies || []).some(function () { return true; }) &&
          (C.units || []).some(function (e) { return e.p !== C.p && (/Character/i.test(e.kw || '') || !!e.ldr); });
        side.ikDeed = hasEnemyChar ? 'lay_low_tyrant' : 'reclaim_realm';
        side.ikQuality = AI.hasDet(side, 'Valourstrike Lance') ? 'eager_challenge' : 'martial_valour';
        info.lines.push('Code Chivalric Oath sworn: Deed "' + side.ikDeed.replace(/_/g, ' ') + '" & Quality "' + side.ikQuality.replace(/_/g, ' ') + '".');
      }

      // Questor Forgepact: Cogbound Alliance (heal 1 lost wound in Command phase)
      if (AI.hasDet(side, 'Questor Forgepact') && A && A.patchU) {
        (info.mine || []).forEach(function (u) {
          if (AI.dmgOf(u) > 0 && u.models && u.models[0]) {
            var mx = R.Wof ? R.Wof(u, 0) : 26;
            A.patchU(u.id, function (x) {
              var m0 = x.models[0];
              return Object.assign({}, x, {
                models: [Object.assign({}, m0, { w: Math.min(mx, (m0.w != null ? m0.w : mx) + 1) })]
              });
            });
            info.lines.push('Cogbound Alliance (Questor Forgepact): ' + u.label + ' repairs 1 lost wound.');
          }
        });
      }

      // Canis Rex — Chainbreaker: once/battle clear Battle-shock within 12"
      var canis = (info.mine || []).find(function (u) { return u.name === 'Canis Rex' && !u.chainbreakerUsed; });
      if (canis && A && A.patchU) {
        var shocked = (info.mine || []).find(function (u) { return u.bs && AI.unitDist(canis, u) <= 12 + 1e-9; });
        if (shocked) {
          canis.chainbreakerUsed = true;
          shocked.bs = false;
          A.patchU(canis.id, function (x) { return Object.assign({}, x, { chainbreakerUsed: true }); });
          A.patchU(shocked.id, function (x) { return Object.assign({}, x, { bs: false }); });
          info.lines.push('Chainbreaker (' + canis.label + '): clears Battle-shock on ' + shocked.label + '!');
        }
      }

      // Bondsman Assignment (12", or 15" & up to 2 targets in Spearhead-At-Arms)
      var bRange = AI.hasDet(side, 'Spearhead-At-Arms') ? 15 : 12;
      var bCap = AI.hasDet(side, 'Spearhead-At-Arms') ? 2 : 1;
      var armigers = (info.mine || []).filter(function (u) { return /Armiger/i.test(u.kw || '') && u.bondsmanRound !== round; });
      (info.mine || []).forEach(function (q) {
        var bmKey = QUESTORIS_BONDSMAN_MAP[q.name];
        if (!bmKey || !armigers.length) return;
        var assigned = 0;
        for (var i = 0; i < armigers.length && assigned < bCap; i++) {
          var armU = armigers[i];
          if (armU.bondsmanRound === round) continue;
          if (AI.unitDist(q, armU) <= bRange + 1e-9) {
            armU.bondsmanRound = round;
            armU.bondsmanType = bmKey;
            if (A && A.patchU) {
              (function (aid, bk) {
                A.patchU(aid, function (x) { return Object.assign({}, x, { bondsmanRound: round, bondsmanType: bk }); });
              })(armU.id, bmKey);
            }
            assigned++;
            info.lines.push('Bondsman (' + q.label + ' \u2192 ' + armU.label + '): ' + bmKey + ' duty active (' + bRange + '").');
          }
        }
      });
    },

    moveOrder: function (a, b) {
      var rank = function (u) {
        if (/Armiger Warglaive/.test(u.name || '')) return 1;
        if (/Questoris|Canis Rex|Knight Gallant|Knight Destrier/.test(u.kw || u.name || '')) return 2;
        if (/Dominus/.test(u.kw || '')) return 3;
        return 4;
      };
      return rank(a) - rank(b);
    },

    pickMoveTarget: function (u, state, C, profile) {
      var G = geo(), R = rules();
      var liveCur = state.cur || C.all;
      var curCtx = Object.assign({}, C, { all: liveCur });
      var objs = (C.terrain && C.terrain.obj) || [];
      var Mv = R.Mof ? (R.Mof(u, curCtx) || 10) : 10;
      var side = C.arm && C.arm[u.p];

      // Knight Crusader stays stationary when targets are already in LoS to trigger Punishing Salvoes ([SH1])
      if (u.name === 'Knight Crusader' && state.canSeeEnemy && AI.minEnemyDist(u, curCtx, liveCur) > 8 && !state.openObjs.length) {
        return { stay: true };
      }

      if (!state.isAnchor && !state.hold && u.name !== 'Knight Castellan' && u.name !== 'Armiger Helverin') {
        var prey = AI.pickWeightedPrey(u, curCtx, state.c0, liveCur, function (t, onObj) {
          var mult = /Vehicle|Monster|Titanic/i.test(t.kw || '') ? 0.76 : 1.0;
          return onObj ? mult * 0.8 : mult;
        });
        var openObj = AI.nearestOpenObj(state.c0, state.openObjs);
        var dO = openObj ? G.dist(state.c0, openObj) : Infinity;
        var dE = prey ? prey.edgeD : Infinity;
        var goObj = !!(openObj && dO <= dE * (profile.objectiveBias || 1.35));
        var Q = goObj ? openObj : (prey ? prey.cen : null);
        if (!Q) return null;

        var chNeed = AI.estPostMoveChargeNeed(u, curCtx, Mv, liveCur, prey ? prey.unit : null);
        var valourAssault = AI.hasDet(side, 'Valourstrike Lance') && u.name !== 'Knight Gallant';
        var wantsAdv = (valourAssault && chNeed > 9.5 && dO > Mv) || (!state.canSeeEnemy && chNeed > 9.5);

        return {
          target: Q,
          toObj: goObj,
          adv: wantsAdv,
          stopDist: goObj ? 0 : 2.6,
          skipStage: true,
          label: goObj ? ('Objective ' + (objs.indexOf(openObj) + 1) + ' (OC ' + (R.ocU ? R.ocU(u, u.models[0], curCtx) : 10) + ' stride)') : (prey.unit.label)
        };
      }
      return null;
    },

    filterMoveCandidates: function (u, cand, state, C) {
      var liveCur = state.cur || C.all;
      if (/Armiger/i.test(u.kw || '')) {
        var domModels = AI.findAuraModels(C, u.p, function (z) { return /Dominus/i.test(z.kw || ''); }, liveCur, u.id);
        var res = AI.keepWithinAura(u, cand, state, domModels, 6, 1.5);
        if (res !== cand) return res;
      }
      return cand;
    },

    scoreShoot: function (c, baseScore, C) {
      var u = C.units.find(function (x) { return x.id === c.uid; });
      var t = C.units.find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;
      var mult = 1.0;
      if ((w.S >= 12 || /Anti-Vehicle|Anti-Monster/i.test(w.kw || '')) && /Vehicle|Monster|Titanic/i.test(t.kw || '')) {
        mult *= 1.45;
      }
      if (u.name === 'Armiger Helverin' && /Fly/i.test(t.kw || '')) mult *= 1.5;
      return baseScore * mult;
    },

    beforeFight: function (C, A) {
      return AI.tryCounterOffensive(C, A, {
        requireThreat: true,
        unitFilter: function (x) { return /Titanic/i.test(x.kw || '') || x.name === 'Armiger Warglaive'; }
      });
    },

    onBeforeUnitFight: function (u, t, best, C, A) {
      AI.tryEpicChallenge(u, t, best, C, A, {
        minCp: 2,
        unitFilter: function (unit) { return /^(Canis Rex|Knight Gallant|Knight Paladin|Knight Errant)$/.test(unit.name || ''); }
      });
    }
  };

  WH.registerFactionAI('imperialknights', {
    profiles: PROFILES,
    hooks: HOOKS
  });

  D.PRESETS.imperialknights = [
    {
      id: 'ik_500_armiger_lance',
      name: '500 pts \u2014 Spearhead Armiger Outriders',
      faction: 'imperialknights',
      dets: ['Spearhead-At-Arms'],
      points: 500,
      items: [
        { name: 'Armiger Warglaive', count: 2 },
        { name: 'Armiger Helverin', count: 1 }
      ]
    },
    {
      id: 'ik_1000_valourstrike',
      name: '1000 pts \u2014 Valourstrike Noble Household',
      faction: 'imperialknights',
      dets: ['Valourstrike Lance'],
      points: 1000,
      items: [
        { name: 'Knight Paladin', count: 1 },
        { name: 'Armiger Warglaive', count: 2 },
        { name: 'Armiger Helverin', count: 2 }
      ]
    }
  ];
})(typeof globalThis !== 'undefined' ? globalThis : window);