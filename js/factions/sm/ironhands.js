// js/factions/sm/ironhands.js
// Warhammer 40,000 (11th Edition) — Iron Hands (Codex: Space Marines)
// Pulls shared Adeptus Astartes pools from WH.smCombined + Medusa's Wrath, Hammer of Avernii, Iron Father Feirros & Caanok Var.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/ironhands.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/ironhands.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var UNITS = [
    'Iron Father Feirros|105|1|Infantry, Character, Epic Hero, Imperium, Gravis, Techmarine, Adeptus Astartes, Iron Hands|M5 T6 Sv2+ W6 Ld6+ OC1',
    'Caanok Var|100|1|Infantry, Character, Epic Hero, Imperium, Terminator, Captain, Adeptus Astartes, Iron Hands|M5 T6 Sv2+ W6 Ld6+ OC1'
  ];

  var WEAPONS = {
    'Iron Father Feirros': [
      { n: "Gorgon's Wrath", t: 'r', R: 36, A: '3', k: 2, S: 5, AP: -1, D: '2', kw: 'RF 2, SH 2' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Harrowhand', t: 'm', R: 0, A: '6', k: 3, S: 7, AP: -2, D: '2', kw: '' },
      { n: 'Medusan Manipuli', t: 'm', R: 0, A: '2', k: 3, S: 8, AP: -2, D: '3', kw: 'Extra Attacks' }
    ],
    'Caanok Var': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Axiom (Strike)', t: 'm', R: 0, A: '5', k: 2, S: 8, AP: -3, D: '2', kw: '' },
      { n: 'Axiom (Sweep)', t: 'm', R: 0, A: '10', k: 2, S: 5, AP: -2, D: '1', kw: '' }
    ]
  };

  var INVL = {
    'Caanok Var': 4
  };

  var FNP = {
    'Iron Father Feirros': 5,
    'Caanok Var': 5
  };

  var DEEP_STRIKE = ['Caanok Var'];

  var AB = {
    'Iron Father Feirros': [
      'Feel No Pain 5+ & Transhuman Strategist (+1 CP).',
      'Master of the Forge (11e): In your Movement phase, repair flat 3 lost wounds on a friendly Adeptus Astartes Vehicle within 3"; until your next Movement phase, that Vehicle gains +1 to Hit and ignores negative modifiers to BS, Hit rolls, and Wound rolls.',
      'Rites of Tempering (11e): Incoming attacks targeting this unit with Strength greater than its Toughness (S > T) suffer -1 to Wound rolls.',
      'Iron Father: Lone Operative (cannot be targeted beyond 12") while within 3" of a friendly Adeptus Astartes Vehicle.'
    ],
    'Caanok Var': [
      'Deep Strike, Feel No Pain 5+, Transhuman Strategist (+1 CP) & Strategic Acumen.',
      'Cold and Calculating (11e): Attacks by models in this unit gain [Lethal Hits] vs Monster/Vehicle OR [Sustained Hits 1] vs non-Monster/Vehicle (or BOTH while Tactical Doctrine is active for this unit!).',
      'Cerebrex Logic Engine: Grant Scouts 6" to 1 friendly Adeptus Astartes Infantry unit at the start of the battle, and redeploy 1 friendly unit (including into Strategic Reserves).'
    ]
  };

  var EPIC = {
    'Iron Father Feirros': ['Aggressor Squad', 'Eradicator Squad', 'Heavy Intercessor Squad'],
    'Caanok Var': ['Terminator Assault Squad', 'Terminator Squad']
  };

  var AI_ROLE = {
    'Iron Father Feirros': 'hybrid',
    'Caanok Var': 'melee'
  };

  var FALLBACK_PROFILES = {
    'medusas-wrath-armour': {
      label: "Medusa's Wrath Armoured Spearhead (Feirros, Redemptors, Lancers & Executioner)",
      preferredDetachments: ["Medusa's Wrath", 'Devastator Brethren'],
      roleWeights: { gunline: 1.65, hybrid: 1.35, melee: 1.25, transport: 1.15, screen: 1.2, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 1.05,
      stageInCover: 1.4,
      objectiveBias: 1.4
    },
    'hammer-of-avernii': {
      label: 'Hammer of Avernii Clan Veterans (Caanok Var, Terminators & Brutalis Dreadnoughts)',
      preferredDetachments: ['Hammer of Avernii', 'Terminator Storm Force'],
      roleWeights: { melee: 1.55, hybrid: 1.4, gunline: 1.35, transport: 1.25, screen: 1.15, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.2,
      stageInCover: 1.3,
      objectiveBias: 1.45
    },
    'iron-father-gravis': {
      label: 'Gorgon Gravis Phalanx (Feirros, Heavy Intercessors, Eradicators & Aggressors)',
      preferredDetachments: ["Medusa's Wrath", 'Gravis Linebreaker Force'],
      roleWeights: { gunline: 1.55, hybrid: 1.45, melee: 1.3, screen: 1.2, transport: 1.15, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.4,
      objectiveBias: 1.45
    },
    'march-of-the-ancients': {
      label: 'March of the Ancients Dreadnought Wall (Redemptor, Brutalis, Ballistus & Techmarines)',
      preferredDetachments: ["Medusa's Wrath", 'Ironclad Champions'],
      roleWeights: { gunline: 1.55, melee: 1.45, hybrid: 1.3, screen: 1.2, transport: 1.0, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.35,
      objectiveBias: 1.4
    },
    'cogitated-firestorm': {
      label: 'Cogitated Mechanised Firestorm (Caanok Var, Impulsor Hellblasters & Gladiators)',
      preferredDetachments: ['Hammer of Avernii', 'Tacticus Firestorm Force'],
      roleWeights: { gunline: 1.55, hybrid: 1.45, melee: 1.3, transport: 1.25, screen: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.35,
      objectiveBias: 1.45
    }
  };

  function onIronHandsAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var defSide = ctx.arm && ctx.arm[t.p];
    var isShoot = c.kind === 'shoot';
    var curT = U.tNo(ctx);
    var SM = WH.smCombined || {};

    if (attSide && attSide.f === 'ironhands') {
      // 1. Medusa's Wrath [Ironstorm] (2 DP) — Armoured Wrath: per-unit Hit & Wound 1s re-roll + Devastator Ignores Cover
      if (U.hasDet(attSide, "Medusa's Wrath")) {
        S.r1 = true;
        S.wr1 = true;
        S.ch.push(['ok', "Armoured Wrath (Medusa's Wrath): precision re-roll of Hit & Wound rolls of 1."]);
        if (isShoot && SM.unitHasDoctrine && SM.unitHasDoctrine(u, 'devastator', ctx)) {
          U.stripCover(S, "Methodical Brutality (Medusa's Wrath): Devastator Doctrine ranged attacks ignore Cover.");
        }
      }

      // 2. Hammer of Avernii (2 DP) — Calculated Annihilation: Terminators, Walkers & Gravis re-roll Hit 1s & Wound 1s vs high-value/Objective foes
      if (U.hasDet(attSide, 'Hammer of Avernii') && /\b(Terminator|Walker|Gravis)\b/i.test(u.kw || '')) {
        S.r1 = true;
        S.ch.push(['ok', 'Calculated Annihilation (Hammer of Avernii): re-roll Hit rolls of 1.']);
        if (/\b(Monster|Vehicle|Character)\b/i.test(t.kw || '') || !!t.ldr || U.unitOnObj(t, ctx)) {
          S.wr1 = true;
          S.cw.push(['ok', 'Calculated Annihilation (Hammer of Avernii): re-roll Wound rolls of 1 vs priority target.']);
        }
      }

      // 3. Iron Father Feirros — Master of the Forge Vehicle Blessing (+1 Hit & ignores BS, Hit & Wound penalties)
      if (u.feirrosBuffTurn != null && curT <= u.feirrosBuffTurn + 1) {
        S.hm = Math.max(1, (S.hm || 0) + 1);
        S.bg = false;
        S.bk = false;
        if ((S.wm || 0) < 0) S.wm = 0;
        if (isShoot) U.stripCover(S);
        S.ch.push(['ok', 'Master of the Forge (Iron Father Feirros): +1 to Hit & ignores BS, Hit, and Wound penalties!']);
      }

      // 4. Caanok Var — Cold and Calculating (11e)
      if (U.hasUnitOrLeader(u, 'Caanok Var')) {
        var inTactical = SM.unitHasDoctrine ? SM.unitHasDoctrine(u, 'tactical', ctx) : false;
        var isMV = /\b(Monster|Vehicle)\b/i.test(t.kw || '');
        var mode = u.caanokMode || 'auto';
        var grantLethal = inTactical || mode === 'lethal' || (mode === 'auto' && isMV);
        var grantSustained = inTactical || mode === 'sustained' || (mode === 'auto' && !isMV);

        if (grantLethal && isMV) {
          S.lh = true;
          S.ch.push(['ok', 'Cold and Calculating (Caanok Var): [Lethal Hits] against Monster/Vehicle' + (inTactical ? ' (Tactical Doctrine dual-protocol)' : '') + '.']);
        }
        if (grantSustained && !isMV) {
          S.sh = Math.max(S.sh || 0, 1);
          S.ch.push(['ok', 'Cold and Calculating (Caanok Var): [Sustained Hits 1] against non-Monster/Vehicle' + (inTactical ? ' (Tactical Doctrine dual-protocol)' : '') + '.']);
        }
      }
    }

    if (defSide && defSide.f === 'ironhands') {
      // Iron Father Feirros — Rites of Tempering (11e): -1 to Wound rolls when incoming S > T
      if (U.hasUnitOrLeader(t, 'Iron Father Feirros') && S.S > S.T) {
        S.wm -= 1;
        S.cw.push(['bad', 'Rites of Tempering (Iron Father Feirros): -1 to Wound rolls when S > T.']);
      }
    }

    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'ironhands',
    name: 'Iron Hands',
    dets: ["Medusa's Wrath", 'Hammer of Avernii'],
    DET: {
      "Medusa's Wrath": 'Armoured Wrath',
      'Hammer of Avernii': 'Calculated Annihilation'
    },
    DPC: {
      "Medusa's Wrath": 2,
      'Hammer of Avernii': 2
    },
    DB: {
      "Medusa's Wrath": '2 DP [Ironstorm] (Iron Hands): Friendly units re-roll Hit rolls of 1 and Wound rolls of 1; friendly Vehicles & Walkers gain Feel No Pain 6+; units in Devastator Doctrine ignore Benefit of Cover. Cannot combine with Ironstorm Spearhead.',
      'Hammer of Avernii': '2 DP (Iron Hands 1st Company): Friendly Terminator, Walker (Dreadnought), and Gravis units gain Feel No Pain 6+ (5+ on Objectives for Terminators) and re-roll Hit rolls of 1 & Wound rolls of 1 against Monsters, Vehicles, Characters, and enemies on Objectives.'
    },
    units: UNITS,
    weapons: WEAPONS,
    INVL: INVL,
    fnp: FNP,
    deepStrike: DEEP_STRIKE,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['medusas-wrath-armour'],
    hooks: {
      onTargetRangeCap: function (att, defU, w, ctx) {
        if (defU && defU.name === 'Iron Father Feirros' && !defU.ldr &&
            U.hasFriendlyWithin(defU, 3, function (z) { return /\bVehicle\b/i.test(z.kw || ''); }, ctx)) {
          return 12;
        }
        return null;
      },
      onFnpMod: function (u, isMW, ctx, opts) {
        if (!u || !ctx) return null;
        var side = ctx.arm && ctx.arm[u.p];
        if (!side || side.f !== 'ironhands') return null;
        var best = null;
        var m = opts && opts.model;
        var forLeader = m ? !!m.ld : !!(opts && opts.forLeader);

        if ((u.name === 'Iron Father Feirros' && !u.ldr) || (u.ldr === 'Iron Father Feirros' && forLeader)) {
          best = U.minVal(best, 5);
        }
        if ((u.name === 'Caanok Var' && !u.ldr) || (u.ldr === 'Caanok Var' && forLeader)) {
          best = U.minVal(best, 5);
        }
        if (U.hasDet(side, "Medusa's Wrath") && /\b(Vehicle|Walker)\b/i.test(u.kw || '')) {
          best = U.minVal(best, 6);
        }
        if (U.hasDet(side, 'Hammer of Avernii') && /\b(Terminator|Walker|Gravis)\b/i.test(u.kw || '')) {
          best = U.minVal(best, (/\bTerminator\b/i.test(u.kw || '') && U.unitOnObj(u, ctx)) ? 5 : 6);
        }
        return best;
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (!u.freeStratUsed && U.hasUnitOrLeader(u, 'Caanok Var')) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'ironhands',
    chapterKeyword: 'Iron Hands',
    addKeywords: 'Imperium, Adeptus Astartes, Iron Hands',
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onIronHandsAttackMod
  });

  WH.registerFaction('ironhands', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
