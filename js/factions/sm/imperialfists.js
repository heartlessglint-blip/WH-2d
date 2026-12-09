// js/factions/sm/imperialfists.js
// Warhammer 40,000 (11th Edition) — Imperial Fists (Codex: Space Marines)
// Pulls shared Adeptus Astartes pools from WH.smCombined + Ceramite Sentinels, Emperor's Shield & 3 Epic Heroes.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/imperialfists.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/imperialfists.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var UNITS = [
    'Darnath Lysander|160|1|Infantry, Character, Epic Hero, Imperium, Terminator, Captain, Adeptus Astartes, Imperial Fists|M5 T6 Sv2+ W7 Ld6+ OC1',
    'Tor Garadon|90|1|Infantry, Character, Epic Hero, Imperium, Gravis, Captain, Adeptus Astartes, Imperial Fists|M5 T6 Sv3+ W6 Ld6+ OC1',
    'Pedro Kantor|90|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Chapter Master, Adeptus Astartes, Imperial Fists|M6 T5 Sv2+ W5 Ld6+ OC1'
  ];

  var WEAPONS = {
    'Darnath Lysander': [
      { n: 'Fist of Dorn (Strike)', t: 'm', R: 0, A: '5', k: 2, S: 10, AP: -3, D: '3', kw: 'DW' },
      { n: 'Fist of Dorn (Cleave)', t: 'm', R: 0, A: '8', k: 2, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Tor Garadon': [
      { n: 'Artificer grav-gun', t: 'r', R: 18, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'Anti-Vehicle 2+' },
      { n: 'Hand of Defiance', t: 'm', R: 0, A: '5', k: 2, S: 12, AP: -2, D: '2', kw: '' }
    ],
    'Pedro Kantor': [
      { n: "Dorn's Arrow", t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'RF 2, SH1' },
      { n: 'Fist of Retribution', t: 'm', R: 0, A: '5', k: 2, S: 8, AP: -3, D: '3', kw: '' }
    ]
  };

  var INVL = {
    'Darnath Lysander': 4,
    'Tor Garadon': 4,
    'Pedro Kantor': 4
  };

  var FNP = {
    'Pedro Kantor': 6
  };

  var DEEP_STRIKE = ['Darnath Lysander'];

  var AB = {
    'Darnath Lysander': [
      'Deep Strike, Transhuman Strategist (+1 CP) & Strategic Acumen.',
      'Icon of Obstinacy (11e): Incoming attacks targeting this unit suffer -1 to Hit rolls.',
      'Rampart (once per battle): At the start of any phase, this model gains a 2+ Invulnerable Save until the end of the phase.',
      'Defensive Mastery (Ceramite Sentinels): Darnath Lysander\'s unit is always Entrenched regardless of movement or terrain.'
    ],
    'Tor Garadon': [
      'Transhuman Strategist (+1 CP) & Strategic Acumen.',
      'Siege Captain (11e): Tor Garadon\'s attacks targeting a Monster, Vehicle, or Fortification unit gain +2 Strength, +2 AP, and +2 Damage.',
      'Signum Array (11e): In your Shooting phase, select 1 visible enemy unit within 18"; that enemy unit cannot have the Benefit of Cover this phase.',
      'Defensive Mastery (Ceramite Sentinels): Tor Garadon\'s unit is always Entrenched regardless of movement or terrain.'
    ],
    'Pedro Kantor': [
      'Chapter Master of the Crimson Fists (Feel No Pain 6+, Transhuman Strategist +1 CP & -1 CP Stratagem discount).',
      'Oath of Rynn (once per battle): At the start of either Command phase, add +1 to the Attacks characteristic of all weapons in this unit until end of turn.',
      'To the Last: While leading a unit, add +1 to Hit rolls if below Starting Strength, and +1 to Wound rolls as well if Below Half-strength.'
    ]
  };

  var EPIC = {
    'Darnath Lysander': ['Terminator Assault Squad', 'Terminator Squad'],
    'Tor Garadon': ['Aggressor Squad', 'Eradicator Squad', 'Heavy Intercessor Squad'],
    'Pedro Kantor': [
      'Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Company Heroes',
      'Tactical Squad', 'Intercessor Squad', 'Assault Intercessor Squad'
    ]
  };

  var AI_ROLE = {
    'Darnath Lysander': 'melee',
    'Tor Garadon': 'gunline',
    'Pedro Kantor': 'hybrid'
  };

  var FALLBACK_PROFILES = {
    'ceramite-sentinels': {
      label: 'Ceramite Sentinels Siege Wall (Tor Garadon, Heavy Intercessors, Eradicators & Lancers)',
      preferredDetachments: ['Ceramite Sentinels', 'Gravis Siege Force'],
      roleWeights: { gunline: 1.6, hybrid: 1.4, melee: 1.25, screen: 1.2, artillery: 1.15, transport: 1.1, aircraft: 0.85 },
      advanceBias: 0.95,
      stageInCover: 1.55,
      objectiveBias: 1.5
    },
    'emperors-shield-terminators': {
      label: "Emperor's Shield 1st Company (Darnath Lysander, Assault Terminators & Land Raider)",
      preferredDetachments: ["Emperor's Shield", 'Terminator Storm Force'],
      roleWeights: { melee: 1.55, hybrid: 1.4, gunline: 1.3, transport: 1.25, screen: 1.15, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.2,
      stageInCover: 1.35,
      objectiveBias: 1.45
    },
    'crimson-fists-kantor': {
      label: "Crimson Fists Rynn's World Veterans (Pedro Kantor, Sternguard & Redemptors)",
      preferredDetachments: ['Ceramite Sentinels', 'Tacticus Firestorm Force'],
      roleWeights: { hybrid: 1.55, gunline: 1.45, melee: 1.3, transport: 1.2, screen: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.45,
      objectiveBias: 1.5
    },
    'dornian-gravis-breach': {
      label: 'Dornian Gravis Linebreakers (Tor Garadon, Aggressors, Biologis & Centurions)',
      preferredDetachments: ['Ceramite Sentinels', 'Gravis Linebreaker Force'],
      roleWeights: { gunline: 1.55, melee: 1.35, hybrid: 1.4, transport: 1.2, screen: 1.15, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.45,
      objectiveBias: 1.45
    },
    'fortress-dreadnought-anvil': {
      label: 'Praetorian Armoured Anvil (Ballistus, Vindicators, Lancers & Techmarines)',
      preferredDetachments: ['Ceramite Sentinels', 'Ironstorm Spearhead'],
      roleWeights: { gunline: 1.65, artillery: 1.2, hybrid: 1.25, melee: 1.2, screen: 1.2, transport: 1.05, aircraft: 0.85 },
      advanceBias: 0.95,
      stageInCover: 1.5,
      objectiveBias: 1.4
    }
  };

  function isUnitInTerrainArea(u, ctx) {
    if (!u || !ctx) return false;
    var G = WH.geometry || {};
    var terrain = ctx.terrain;
    var ms = U.placedModels(u);
    if (!ms.length) return false;
    var inTerr = ms.some(function (m) {
      return (G.inRuin && G.inRuin(m, terrain)) || (G.inCr && G.inCr(m, terrain));
    });
    return inTerr || U.unitOnObj(u, ctx);
  }

  function isUnitEntrenched(u, ctx) {
    if (!u || !ctx) return false;
    // Defensive Mastery (11e): Darnath Lysander's and Tor Garadon's units are always Entrenched
    if (U.hasUnitOrLeader(u, /^(Darnath Lysander|Tor Garadon)$/)) return true;
    if (!isUnitInTerrainArea(u, ctx)) return false;
    if (!u.mv || !u.mv.moved) return true;
    if (u.mv.type === 'Advance' || u.mv.type === 'Fall Back') return false;
    var G = WH.geometry || {};
    var ms = U.placedModels(u);
    return ms.length > 0 && ms.every(function (m) {
      if (m.distMoved != null) return m.distMoved <= 3 + 1e-6;
      if (u.mv && u.mv.start && u.mv.start[m.id] && G.dist) {
        return G.dist(u.mv.start[m.id], m) <= 3 + 1e-6;
      }
      return false;
    });
  }

  function isVeteranOrTerminator(u) {
    if (!u) return false;
    if (/\bTerminator\b/i.test(u.kw || '')) return true;
    return /^(Sternguard Veteran Squad|Bladeguard Veteran Squad|Vanguard Veteran Squad with Jump Packs|Company Heroes)$/.test(u.name || '');
  }

  function onImperialFistsAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var defSide = ctx.arm && ctx.arm[t.p];
    var isShoot = c.kind === 'shoot';
    var curT = U.tNo(ctx);
    var round = U.roundOf(ctx);

    if (attSide && attSide.f === 'imperialfists') {
      // 1. Ceramite Sentinels (2 DP) — Adaptive Defence: re-roll Wound 1s while in a terrain area / Entrenched
      if (U.hasDet(attSide, 'Ceramite Sentinels') && (isUnitInTerrainArea(u, ctx) || isUnitEntrenched(u, ctx))) {
        S.wr1 = true;
        S.cw.push(['ok', 'Adaptive Defence (Ceramite Sentinels): re-roll Wound rolls of 1 from fortified position.']);
      }

      // 2. Emperor's Shield (2 DP) — Wrath of Dorn: Terminators & Veterans re-roll Hit 1s (and Wound 1s on/against Objectives)
      if (U.hasDet(attSide, "Emperor's Shield") && isVeteranOrTerminator(u)) {
        S.r1 = true;
        S.ch.push(['ok', "Wrath of Dorn (Emperor's Shield): 1st Company Veterans/Terminators re-roll Hit rolls of 1."]);
        if (U.unitOnObj(u, ctx) || U.unitOnObj(t, ctx)) {
          S.wr1 = true;
          S.cw.push(['ok', "Wrath of Dorn (Emperor's Shield): re-roll Wound rolls of 1 on/against Objectives."]);
        }
      }

      // 3. Tor Garadon — Siege Captain (+2 S, +2 AP, +2 D vs Monster/Vehicle/Fortification) & Signum Array (strip Cover)
      if (isShoot && t.garadonSignumTurn === curT) {
        U.stripCover(S, 'Signum Array (Tor Garadon): target cannot have the Benefit of Cover.');
      }
      if (U.hasUnitOrLeader(u, 'Tor Garadon') && (!u.ldr || w.own === 'ld') &&
          /\b(Monster|Vehicle|Fortification)\b/i.test(t.kw || '')) {
        S.S += 2;
        S.ap += 2;
        S.dmgMod = (S.dmgMod || 0) + 2;
        S.cw.push(['ok', 'Siege Captain (Tor Garadon): +2 Strength, +2 AP, and +2 Damage vs Monster/Vehicle/Fortification!']);
      }

      // 4. Pedro Kantor — Oath of Rynn (+1 Attack on all weapons) & To the Last (+1 Hit below Starting, +1 Wound Below Half)
      if (U.hasUnitOrLeader(u, 'Pedro Kantor')) {
        if (u.kantorOathRound === round || u.kantorOathTurn === curT) {
          S.models = U.addBonusAttacks(S.models, 1);
          S.ch.push(['ok', 'Oath of Rynn (Pedro Kantor): +1 Attack on all weapons this turn!']);
        }
        if (U.isBelowStarting(u, ctx)) {
          S.hm += 1;
          S.ch.push(['ok', 'To the Last (Pedro Kantor): +1 to Hit rolls while below Starting Strength.']);
          if (U.isBelowHalf(u, ctx)) {
            S.wm += 1;
            S.cw.push(['ok', 'To the Last (Pedro Kantor): +1 to Wound rolls while Below Half-strength!']);
          }
        }
      }
    }

    if (defSide && defSide.f === 'imperialfists') {
      // 1. Ceramite Sentinels — Entrenched non-Monster/Vehicle units suffer -1 to incoming Wound rolls
      if (U.hasDet(defSide, 'Ceramite Sentinels') && !/\b(Monster|Vehicle)\b/i.test(t.kw || '') && isUnitEntrenched(t, ctx)) {
        S.wm -= 1;
        S.cw.push(['bad', 'Entrenched (Ceramite Sentinels): -1 to Wound rolls against entrenched Imperial Fists!']);
      }

      // 2. Emperor's Shield — 1st Company Bulwark: Terminators/Veterans on Objectives worsen incoming AP by 1 vs D1 attacks
      if (U.hasDet(defSide, "Emperor's Shield") && isVeteranOrTerminator(t) && U.unitOnObj(t, ctx) && (w.D === '1' || +w.D === 1)) {
        S.ap = Math.max(0, (S.ap || 0) - 1);
        S.cs.push(['ok', "Wrath of Dorn (Emperor's Shield): worsen incoming AP by 1 against Damage 1 attacks on Objectives."]);
      }

      // 3. Darnath Lysander — Icon of Obstinacy (-1 to Hit rolls) & Rampart (once/battle 2+ Invulnerable Save)
      if (U.hasUnitOrLeader(t, 'Darnath Lysander')) {
        S.hm -= 1;
        S.ch.push(['bad', 'Icon of Obstinacy (Darnath Lysander): -1 to Hit rolls targeting this unit.']);
        if (t.lysanderRampartTurn === curT && (!t.ldr || S.lo || !(t.models || []).some(function (m) { return !m.ld; }))) {
          S.inv = Math.min(S.inv || 4, 2);
          S.cs.push(['ok', 'Rampart (Darnath Lysander): 2+ Invulnerable Save active this phase!']);
        }
      }
    }

    return S;
  }

  function radiusFn(kw, nm) {
    if (nm === 'Darnath Lysander') return 0.98; // 50mm 11e base
    return WH.smCombined.radiusOf(kw, nm);
  }

  var spec = WH.smCombined.applyTo({
    id: 'imperialfists',
    name: 'Imperial Fists',
    dets: ['Ceramite Sentinels', "Emperor's Shield"],
    DET: {
      'Ceramite Sentinels': 'Adaptive Defence',
      "Emperor's Shield": 'Wrath of Dorn'
    },
    DPC: {
      'Ceramite Sentinels': 2,
      "Emperor's Shield": 2
    },
    DB: {
      'Ceramite Sentinels': '2 DP (Imperial Fists): Friendly units within a terrain area or Objective re-roll Wound rolls of 1. Units in terrain/Objectives that moved <=3" are Entrenched (-1 to incoming Wound rolls vs non-Monster/Vehicle). Darnath Lysander and Tor Garadon units are always Entrenched.',
      "Emperor's Shield": '2 DP (Imperial Fists 1st Company): Friendly Terminator and Veteran units re-roll Hit rolls of 1 (and Wound rolls of 1 on/against Objectives), and worsen incoming AP by 1 against Damage 1 attacks while holding an Objective.'
    },
    units: UNITS,
    weapons: WEAPONS,
    INVL: INVL,
    fnp: FNP,
    deepStrike: DEEP_STRIKE,
    AB: AB,
    EPIC: EPIC,
    radiusFn: radiusFn,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['ceramite-sentinels'],
    hooks: {
      isUnitEntrenched: isUnitEntrenched,
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (!u.freeStratUsed && U.hasUnitOrLeader(u, /^(Darnath Lysander|Tor Garadon|Pedro Kantor)$/)) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'imperialfists',
    chapterKeyword: 'Imperial Fists',
    addKeywords: 'Imperium, Adeptus Astartes, Imperial Fists',
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onImperialFistsAttackMod
  });

  WH.registerFaction('imperialfists', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
