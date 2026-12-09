// js/factions/sm/whitescars.js
// Warhammer 40,000 (11th Edition) — White Scars (Codex: Space Marines)
// Pulls shared Adeptus Astartes pools from WH.smCombined + Spearpoint Task Force, Suboden Khan, Kor'sarro Khan & Outrider Battleline.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/whitescars.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/whitescars.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var UNITS = [
    'Suboden Khan|105|1|Mounted, Character, Epic Hero, Grenades, Imperium, Captain, Adeptus Astartes, White Scars|M12 T6 Sv3+ W8 Ld6+ OC2',
    "Kor'sarro Khan|80|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Captain, Adeptus Astartes, White Scars|M6 T5 Sv3+ W5 Ld6+ OC1"
  ];

  var WEAPONS = {
    'Suboden Khan': [
      { n: 'Onslaught gatling cannon', t: 'r', R: 24, A: '8', k: 2, S: 5, AP: 0, D: '1', kw: 'DW' },
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Stormtooth', t: 'm', R: 0, A: '6', k: 2, S: 7, AP: -2, D: '2', kw: 'Lance' },
      { n: 'Power sword', t: 'm', R: 0, A: '8', k: 2, S: 5, AP: -2, D: '1', kw: 'SH1' }
    ],
    "Kor'sarro Khan": [
      { n: 'Anzuq', t: 'r', R: 12, A: '2', k: 2, S: 4, AP: -1, D: '1', kw: 'Anti-Infantry 4+, DW, PREC' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Moonfang', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: 'DW PREC' }
    ]
  };

  var INVL = {
    'Suboden Khan': 4,
    "Kor'sarro Khan": 4
  };

  var AB = {
    'Suboden Khan': [
      'Spear of Chogoris (11e): Led unit is eligible to Shoot and declare a Charge after Advancing or Falling Back (+1 to Advance & Charge rolls when combined with Spearpoint/Stormlance or Doctrines).',
      'Wind-swift Withdrawal: At the end of the Fight phase, if unengaged, this unit may relocate into Strategic Reserves.',
      'Transhuman Strategist (+1 CP) & -1 CP Stratagem discount.'
    ],
    "Kor'sarro Khan": [
      'For the Khan!: Ranged weapons in led unit gain [ASSAULT] and melee weapons gain [LANCE].',
      'Trophy Taker: Re-roll Hit rolls of 1 and Wound rolls of 1 when targeting CHARACTER units (+1 CP when destroying an enemy Character).',
      'Transhuman Strategist (+1 CP) & -1 CP Stratagem discount.'
    ]
  };

  var EPIC = {
    'Suboden Khan': ['Outrider Squad'],
    "Kor'sarro Khan": [
      'Assault Intercessor Squad', 'Bladeguard Veteran Squad', 'Company Heroes',
      'Intercessor Squad', 'Sternguard Veteran Squad', 'Infernus Squad'
    ]
  };

  var AI_ROLE = {
    'Suboden Khan': 'melee',
    "Kor'sarro Khan": 'melee'
  };

  var FALLBACK_PROFILES = {
    'spearpoint-outriders': {
      label: 'Spearpoint Outrider Brotherhood (Suboden Khan, Battleline Bikes & Speeders)',
      preferredDetachments: ['Spearpoint Task Force', 'Assault Brethren'],
      roleWeights: { melee: 1.65, hybrid: 1.35, gunline: 1.3, transport: 1.2, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.5,
      stageInCover: 1.05,
      objectiveBias: 1.4
    },
    'stormlance-thunder': {
      label: 'Chogorian Stormlance (Triple Outriders, ATVs & Jump Pack Blitz)',
      preferredDetachments: ['Spearpoint Task Force', 'Stormlance Task Force'],
      roleWeights: { melee: 1.65, gunline: 1.3, hybrid: 1.3, screen: 1.15, transport: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.55,
      stageInCover: 1.0,
      objectiveBias: 1.35
    },
    'korsarro-assault-lance': {
      label: "Kor'sarro's Headhunters (Impulsor Bladeguard, Suboden & Tacticus Rush)",
      preferredDetachments: ['Spearpoint Task Force', 'Tacticus Attack Force'],
      roleWeights: { melee: 1.55, hybrid: 1.4, transport: 1.35, gunline: 1.25, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.15,
      objectiveBias: 1.45
    },
    'chogorian-speeders': {
      label: 'Sky-Hunter Speeder Wing (Thunderstrikes, Hammerstrikes, Inceptors & Bikes)',
      preferredDetachments: ['Spearpoint Task Force', 'Ironstorm Spearhead'],
      roleWeights: { gunline: 1.55, melee: 1.4, hybrid: 1.3, screen: 1.2, transport: 1.15, artillery: 0.9, aircraft: 0.9 },
      advanceBias: 1.35,
      stageInCover: 1.2,
      objectiveBias: 1.35
    },
    'lightning-recon': {
      label: 'Steppe Recon & Ambush (Phobos Scouts, Reivers, Warsuits & Outriders)',
      preferredDetachments: ['Spearpoint Task Force', 'Phobos Shock Force'],
      roleWeights: { screen: 1.45, melee: 1.45, hybrid: 1.4, gunline: 1.3, transport: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.35,
      objectiveBias: 1.5
    }
  };

  function isFastSpearpointUnit(u) {
    if (!u) return false;
    var kw = u.kw || '';
    return /\b(Mounted|Jump Pack)\b/i.test(kw) || (/\bVehicle\b/i.test(kw) && /\bFly\b/i.test(kw));
  }

  function hasSubodenSynergyBonus(u, ctx) {
    if (!U.hasUnitOrLeader(u, 'Suboden Khan')) return false;
    var side = ctx && ctx.arm && ctx.arm[u.p];
    var SM = WH.smCombined || {};
    var hasExternal = (side && (U.hasDet(side, 'Spearpoint Task Force') || U.hasDet(side, 'Stormlance Task Force'))) ||
      (SM.unitHasDoctrine && (SM.unitHasDoctrine(u, 'assault', ctx) || SM.unitHasDoctrine(u, 'devastator', ctx)));
    return !!hasExternal;
  }

  function onWhiteScarsAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var isMelee = c.kind === 'melee';

    if (attSide && attSide.f === 'whitescars') {
      // Spearpoint Task Force: Mounted & Jump Pack units gain [Lance] on the charge; Quarry of the Khan Wound 1s re-roll
      if (U.hasDet(attSide, 'Spearpoint Task Force')) {
        if (isMelee && u.chg && /\b(Mounted|Jump Pack)\b/i.test(u.kw || '')) {
          S.wm += 1;
          S.cw.push(['ok', 'Spearpoint Task Force: Mounted/Jump Pack unit gains [Lance] (+1 to Wound on the charge).']);
        }
        if (attSide.wsQuarryId && attSide.wsQuarryId === t.id && isFastSpearpointUnit(u)) {
          S.wr1 = true;
          S.cw.push(['ok', 'Quarry of the Khan (Spearpoint): re-roll Wound rolls of 1 against marked Quarry.']);
        }
      }

      // Kor'sarro Khan — For the Khan! ([Lance] in melee) & Trophy Taker (re-roll Hit/Wound 1s vs Character units)
      if (U.hasUnitOrLeader(u, "Kor'sarro Khan")) {
        if (isMelee && u.chg && !(U.hasDet(attSide, 'Spearpoint Task Force') && /\b(Mounted|Jump Pack)\b/i.test(u.kw || ''))) {
          S.wm += 1;
          S.cw.push(['ok', "For the Khan! (Kor'sarro Khan): melee [Lance] (+1 to Wound on the charge)."]);
        }
        if (/\bCharacter\b/i.test(t.kw || '') || !!t.ldr) {
          S.r1 = true;
          S.wr1 = true;
          S.ch.push(['ok', "Trophy Taker (Kor'sarro Khan): re-roll Hit & Wound rolls of 1 vs Character unit."]);
        }
      }
    }
    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'whitescars',
    name: 'White Scars',
    dets: ['Spearpoint Task Force'],
    DET: {
      'Spearpoint Task Force': 'Lightning-fast Hunters'
    },
    DPC: {
      'Spearpoint Task Force': 2
    },
    DB: {
      'Spearpoint Task Force': '2 DP (White Scars): Outrider Squads gain Battleline. Friendly Mounted, Jump Pack, and Fly Vehicle (Speeder) units can declare a Charge after Advancing or Falling Back, gain melee [Lance] on the charge, and re-roll Wound rolls of 1 against your Quarry of the Khan.'
    },
    units: UNITS,
    weapons: WEAPONS,
    INVL: INVL,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['spearpoint-outriders'],
    hooks: {
      onAdvanceMod: function (u, ctx) {
        return hasSubodenSynergyBonus(u, ctx) ? 1 : 0;
      },
      onChargeMod: function (u, ctx) {
        var bonus = hasSubodenSynergyBonus(u, ctx) ? 1 : 0;
        var side = ctx && ctx.arm && ctx.arm[u.p];
        if (side && U.hasDet(side, 'Spearpoint Task Force') && /\bMounted\b/i.test(u.kw || '') && !bonus) {
          bonus += 1;
        }
        return bonus;
      },
      canShootAfterAdvance: function (u) {
        return U.hasUnitOrLeader(u, 'Suboden Khan') || U.hasUnitOrLeader(u, "Kor'sarro Khan");
      },
      canShootAfterFallBack: function (u) {
        return U.hasUnitOrLeader(u, 'Suboden Khan');
      },
      canChargeAfterAdvance: function (u, ctx) {
        if (U.hasUnitOrLeader(u, 'Suboden Khan')) return true;
        var side = ctx && ctx.arm && ctx.arm[u.p];
        return !!(side && U.hasDet(side, 'Spearpoint Task Force') && isFastSpearpointUnit(u));
      },
      canChargeAfterFallBack: function (u, ctx) {
        if (U.hasUnitOrLeader(u, 'Suboden Khan')) return true;
        var side = ctx && ctx.arm && ctx.arm[u.p];
        return !!(side && U.hasDet(side, 'Spearpoint Task Force') && isFastSpearpointUnit(u));
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (!u.freeStratUsed && (U.hasUnitOrLeader(u, 'Suboden Khan') || U.hasUnitOrLeader(u, "Kor'sarro Khan"))) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'whitescars',
    chapterKeyword: 'White Scars',
    addKeywords: 'Imperium, Adeptus Astartes, White Scars',
    overrides: {
      'Outrider Squad': { kw: 'Mounted, Battleline, Grenades' }
    },
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onWhiteScarsAttackMod
  });

  WH.registerFaction('whitescars', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
