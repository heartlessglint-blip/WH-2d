// js/factions/sm/ravenguard.js
// Warhammer 40,000 (11th Edition) — Raven Guard (Codex: Space Marines)
// Pulls shared Adeptus Astartes pools from WH.smCombined + Shadowmark Talon, Aethon Shaan & Kayvaan Shrike.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/ravenguard.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/ravenguard.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var UNITS = [
    'Aethon Shaan|105|1|Infantry, Character, Epic Hero, Fly, Jump Pack, Grenades, Smoke, Imperium, Tacticus, Chapter Master, Adeptus Astartes, Raven Guard|M14 T5 Sv3+ W6 Ld6+ OC1',
    'Kayvaan Shrike|95|1|Infantry, Character, Epic Hero, Fly, Jump Pack, Grenades, Smoke, Imperium, Phobos, Tacticus, Captain, Adeptus Astartes, Raven Guard|M12 T5 Sv3+ W5 Ld6+ OC1'
  ];

  var WEAPONS = {
    'Aethon Shaan': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Claws of Severax', t: 'm', R: 0, A: '7', k: 2, S: 5, AP: -2, D: '2', kw: 'TL' }
    ],
    'Kayvaan Shrike': [
      { n: 'Blackout', t: 'r', R: 18, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'PIS PREC' },
      { n: "The Raven's Talons", t: 'm', R: 0, A: '8', k: 2, S: 5, AP: -2, D: '2', kw: 'LH TL' }
    ]
  };

  var INVL = {
    'Aethon Shaan': 4,
    'Kayvaan Shrike': 4
  };

  var DEEP_STRIKE = ['Aethon Shaan', 'Kayvaan Shrike'];

  var AB = {
    'Aethon Shaan': [
      'Deep Strike, Lone Operative (12"), Stealth (-1 to Hit vs ranged) & Transhuman Strategist (+1 CP).',
      'Master of Shadows (11e): In your Command phase, select 1 friendly Adeptus Astartes Infantry unit; you can re-roll Charge rolls for that unit until your next Command phase. Grants 0 CP Into Darkness extraction once per round in Shadowmark Talon.',
      'Blackwing Mantle: Target this model\'s unit with Heroic Intervention for -1 CP (0 CP), even if already used on another unit.',
      'Claws of Severax (11e): Gains [Sustained Hits 2] against non-Monster/Vehicle units.'
    ],
    'Kayvaan Shrike': [
      'Deep Strike, Stealth (-1 to Hit vs ranged), Transhuman Strategist (+1 CP) & Strategic Acumen.',
      'Trifold Path of Shadow (11e): Models in this unit have Stealth and cannot be targeted by ranged attacks beyond 12" (or beyond 9" while in Ruins in Shadowmark Talon).',
      'Echo of the Ravenspire (11e): At the end of the Fight phase, if this unit is not within Engagement Range of any enemy units, it may relocate into Strategic Reserves (0 CP).'
    ]
  };

  var EPIC = {
    'Aethon Shaan': [],
    'Kayvaan Shrike': [
      'Assault Intercessors with Jump Packs',
      'Vanguard Veteran Squad with Jump Packs'
    ]
  };

  var AI_ROLE = {
    'Aethon Shaan': 'melee',
    'Kayvaan Shrike': 'melee'
  };

  var FALLBACK_PROFILES = {
    'shadowmark-talon': {
      label: 'Shadowmark Talon Guerrilla Host (Aethon Shaan, Kayvaan Shrike, VanVets & Inceptors)',
      preferredDetachments: ['Shadowmark Talon', 'Assault Brethren'],
      roleWeights: { melee: 1.55, gunline: 1.45, screen: 1.4, hybrid: 1.35, transport: 1.1, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.3,
      stageInCover: 1.5,
      objectiveBias: 1.5
    },
    'trifold-jump-assault': {
      label: 'Ravenspire Jump Pack Wing (Shaan, Shrike, Jump Captains & Double Vanguard Vets)',
      preferredDetachments: ['Shadowmark Talon', 'Assault Brethren'],
      roleWeights: { melee: 1.65, screen: 1.35, gunline: 1.3, hybrid: 1.3, transport: 1.0, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.45,
      stageInCover: 1.4,
      objectiveBias: 1.45
    },
    'mor-deythan-snipers': {
      label: 'Deliverance Shadow Ambush (Eliminators, Infiltrators, Warsuits & Lancers)',
      preferredDetachments: ['Shadowmark Talon', 'Devastator Brethren'],
      roleWeights: { gunline: 1.6, screen: 1.45, hybrid: 1.35, melee: 1.25, transport: 1.1, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.55,
      objectiveBias: 1.45
    },
    'darkwing-dread-ambush': {
      label: 'Shadowclad Dreadnought Talon (Shaan, Stealth Redemptors, Brutalis & Inceptors)',
      preferredDetachments: ['Shadowmark Talon', 'Ironclad Champions'],
      roleWeights: { gunline: 1.5, melee: 1.5, screen: 1.35, hybrid: 1.35, transport: 1.0, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.4,
      objectiveBias: 1.45
    },
    'blackwing-drop-strike': {
      label: 'Into Darkness Reserves Strike (Shaan, Plasma Inceptors, Eradicators & Sternguard)',
      preferredDetachments: ['Shadowmark Talon', 'Tacticus Firestorm Force'],
      roleWeights: { gunline: 1.6, hybrid: 1.45, melee: 1.3, screen: 1.35, transport: 1.1, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.2,
      stageInCover: 1.5,
      objectiveBias: 1.5
    }
  };

  function onRavenGuardAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var defSide = ctx.arm && ctx.arm[t.p];
    var isShoot = c.kind === 'shoot';
    var isMelee = c.kind === 'melee';

    if (attSide && attSide.f === 'ravenguard') {
      // Aethon Shaan — Claws of Severax: [Sustained Hits 2] vs non-Monster/Vehicle
      if (isMelee && u.name === 'Aethon Shaan' && /Claws of Severax/i.test(w.n || '') && !/\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
        S.sh = Math.max(S.sh || 0, 2);
        S.ch.push(['ok', 'Claws of Severax (Aethon Shaan): [Sustained Hits 2] vs non-Monster/Vehicle!']);
      }
      // Shadowmark Talon — Surgical Ambush: Phobos/Scout/Jump Pack units in Ruins or arriving from Reserves re-roll Hit 1s
      if (U.hasDet(attSide, 'Shadowmark Talon') && /\b(Phobos|Scout|Jump Pack)\b/i.test(u.kw || '')) {
        S.r1 = true;
        S.ch.push(['ok', 'Shadow Tactics (Shadowmark Talon): Phobos/Scout/Jump Pack unit re-rolls Hit rolls of 1.']);
      }
    }

    if (defSide && defSide.f === 'ravenguard') {
      // Stealth (-1 to Hit against ranged attacks): army-wide in Shadowmark Talon, or innate on Shaan & Shrike's unit
      var hasStealth = isShoot && (
        U.hasDet(defSide, 'Shadowmark Talon') ||
        t.name === 'Aethon Shaan' ||
        U.hasUnitOrLeader(t, 'Kayvaan Shrike') ||
        t.name === 'Eliminator Squad' ||
        t.name === 'Lieutenant with Combi-weapon'
      );
      if (hasStealth) {
        S.hm -= 1;
        S.ch.push(['bad', (U.hasDet(defSide, 'Shadowmark Talon') ? 'Shadow Tactics (Shadowmark Talon Stealth)' : 'Stealth (Raven Guard)') + ': -1 to ranged Hit rolls.']);
      }
    }

    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'ravenguard',
    name: 'Raven Guard',
    dets: ['Shadowmark Talon'],
    DET: {
      'Shadowmark Talon': 'Shadow Tactics'
    },
    DPC: {
      'Shadowmark Talon': 2
    },
    DB: {
      'Shadowmark Talon': '2 DP [Phobos] (Raven Guard): Friendly Adeptus Astartes units gain Stealth (-1 to ranged Hit rolls at all ranges). Phobos & Scout units in Ruins reduce detection range by 3" (untargetable beyond 12", or 9" with Kayvaan Shrike) and keep Hidden when shooting; Phobos/Scout/Jump Pack units re-roll Hit rolls of 1. Cannot combine with Phobos Shadow/Shock Force.'
    },
    units: UNITS,
    weapons: WEAPONS,
    INVL: INVL,
    deepStrike: DEEP_STRIKE,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['shadowmark-talon'],
    hooks: {
      keepsHiddenOnShoot: function (u, ctx) {
        var side = ctx && ctx.arm && ctx.arm[u.p];
        return !!(side && U.hasDet(side, 'Shadowmark Talon') && /\b(Phobos|Scout)\b/i.test(u.kw || ''));
      },
      canChargeReroll: function (u, ctx) {
        if (!u || !ctx) return false;
        var round = U.roundOf(ctx);
        return u.shaanChargeRound === round;
      },
      onTargetRangeCap: function (att, defU, w, ctx) {
        if (!defU || !ctx) return null;
        var side = ctx.arm && ctx.arm[defU.p];
        if (!side || side.f !== 'ravenguard') return null;
        var G = WH.geometry || {};
        var best = null;
        var inRuinAll = G.inRuin && U.placedModels(defU).length > 0 &&
          U.placedModels(defU).every(function (m) { return G.inRuin(m, ctx.terrain); });

        // Aethon Shaan — Lone Operative (12", or 9" in Ruins with Shadowmark Talon)
        if (defU.name === 'Aethon Shaan') {
          best = U.minVal(best, (U.hasDet(side, 'Shadowmark Talon') && inRuinAll) ? 9 : 12);
        }
        // Kayvaan Shrike — Trifold Path of Shadow (12" cap, or 9" in Ruins with Shadowmark Talon)
        if (U.hasUnitOrLeader(defU, 'Kayvaan Shrike')) {
          best = U.minVal(best, (U.hasDet(side, 'Shadowmark Talon') && inRuinAll) ? 9 : 12);
        }
        // Shadowmark Talon [Phobos] — -3" detection range for Phobos & Scout units in Ruins (15" -> 12")
        if (U.hasDet(side, 'Shadowmark Talon') && /\b(Phobos|Scout)\b/i.test(defU.kw || '') && inRuinAll) {
          best = U.minVal(best, 12);
        }
        return best;
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (stratId === 'hi' && u.name === 'Aethon Shaan') {
          return Math.max(0, baseCost - 1);
        }
        if (!u.freeStratUsed && (u.name === 'Aethon Shaan' || U.hasUnitOrLeader(u, 'Kayvaan Shrike'))) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'ravenguard',
    chapterKeyword: 'Raven Guard',
    addKeywords: 'Imperium, Adeptus Astartes, Raven Guard',
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onRavenGuardAttackMod
  });

  WH.registerFaction('ravenguard', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
