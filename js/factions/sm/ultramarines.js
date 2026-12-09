// js/factions/sm/ultramarines.js
// Warhammer 40,000 (11th Edition) — Ultramarines (Codex: Space Marines)
// Pulls shared Adeptus Astartes pools from WH.smCombined + Blade of Ultramar & 9 Ultramarines Datasheets.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/ultramarines.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/ultramarines.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var UNITS = [
    // Primarch & Epic Heroes
    'Roboute Guilliman|415|1|Monster, Character, Epic Hero, Imperium, Primarch, Adeptus Astartes, Ultramarines|M8 T9 Sv2+ W12 Ld5+ OC4',
    'Marneus Calgar|180|1|Infantry, Character, Epic Hero, Imperium, Gravis, Chapter Master, Adeptus Astartes, Ultramarines|M6 T6 Sv2+ W6 Ld6+ OC2',
    'Chief Librarian Tigurius|115|1|Infantry, Character, Epic Hero, Psyker, Librarius, Grenades, Imperium, Tacticus, Adeptus Astartes, Ultramarines|M6 T5 Sv3+ W5 Ld6+ OC1',
    'Cato Sicarius|105|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Captain, Adeptus Astartes, Ultramarines|M6 T5 Sv2+ W5 Ld6+ OC1',
    'Kaius Konorius|100|1|Infantry, Character, Epic Hero, Imperium, Tacticus, Adeptus Astartes, Ultramarines|M6 T5 Sv2+ W5 Ld6+ OC1',
    'Uriel Ventris|95|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Captain, Adeptus Astartes, Ultramarines|M6 T5 Sv3+ W5 Ld6+ OC1',
    'Captain Titus|90|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Captain, Adeptus Astartes, Ultramarines|M6 T5 Sv3+ W5 Ld6+ OC1',

    // Ultramarines Honour Guard & Support Veterans
    'Victrix Honour Guard|135|3|Infantry, Grenades, Imperium, Tacticus, Adeptus Astartes, Ultramarines|M6 T5 Sv2+ W3 Ld6+ OC2',
    'Wardens of Ultramar|110|4|Infantry, Grenades, Imperium, Tacticus, Adeptus Astartes, Ultramarines|M6 T5 Sv3+ W3 Ld6+ OC2'
  ];

  var WEAPONS = {
    'Roboute Guilliman': [
      { n: 'Hand of Dominion (Ranged)', t: 'r', R: 30, A: '2', k: 2, S: 6, AP: -2, D: '2', kw: 'RF 2' },
      { n: 'Hand of Dominion (Melee)', t: 'm', R: 0, A: '7', k: 2, S: 14, AP: -4, D: '4', kw: 'LH' },
      { n: "The Emperor's Sword", t: 'm', R: 0, A: '14', k: 2, S: 8, AP: -3, D: '2', kw: 'DW' }
    ],
    'Marneus Calgar': [
      { n: 'Gauntlets of Ultramar (Ranged)', t: 'r', R: 18, A: '4', k: 2, S: 5, AP: -1, D: '2', kw: 'PIS TL' },
      { n: 'Gauntlets of Ultramar (Melee)', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -3, D: '3', kw: 'TL' }
    ],
    'Chief Librarian Tigurius': [
      { n: "Storm of the Emperor's Wrath", t: 'r', R: 18, A: 'D3+6', k: 2, S: 6, AP: -2, D: '2', kw: 'BL Psychic' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Rod of Tigurius', t: 'm', R: 0, A: '5', k: 3, S: 7, AP: -2, D: 'D3', kw: 'Psychic' }
    ],
    'Cato Sicarius': [
      { n: 'Artisan plasma pistol', t: 'r', R: 12, A: '1', k: 2, S: 8, AP: -3, D: '2', kw: 'PIS' },
      { n: 'Talassarian Tempest Blade (Strike)', t: 'm', R: 0, A: '4', k: 2, S: 6, AP: -3, D: '3', kw: 'DW PREC' },
      { n: 'Talassarian Tempest Blade (Sweep)', t: 'm', R: 0, A: '8', k: 2, S: 5, AP: -2, D: '1', kw: 'SH1' }
    ],
    'Kaius Konorius': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Severance and Rebuke (Strike)', t: 'm', R: 0, A: '5', k: 2, S: 10, AP: -3, D: '3', kw: 'PREC' },
      { n: 'Severance and Rebuke (Sweep)', t: 'm', R: 0, A: '7', k: 2, S: 6, AP: -3, D: '2', kw: '' }
    ],
    'Uriel Ventris': [
      { n: 'Invictus', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: '' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Sword of Idaeus', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: 'SH1' }
    ],
    'Captain Titus': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Master-crafted chainsword', t: 'm', R: 0, A: '8', k: 2, S: 5, AP: -1, D: '2', kw: 'Anti-Infantry 2+' }
    ],
    'Victrix Honour Guard': [
      { n: 'Master-crafted bolt carbine', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: '' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Wardens of Ultramar': [
      { n: 'Master-crafted bolt rifle', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'Assault, HV' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '4', k: 2, S: 5, AP: -2, D: '2', kw: '' }
    ]
  };

  var MAXM = {
    'Victrix Honour Guard': 2
  };

  var SZ = {
    'Victrix Honour Guard': [[3, 135], [6, 275]]
  };

  var ALT = {
    'Victrix Honour Guard': {
      md: [
        {
          g: 'Chapter Champion Blades of Honour (max 1)',
          cap: 1,
          o: [{ n: 'Blades of Honour', slot: 'm', w: ['Blades of Honour|m||6|2|6|-3|2|PREC TL'] }]
        }
      ]
    }
  };

  var INVL = {
    'Roboute Guilliman': 4,
    'Marneus Calgar': 4,
    'Chief Librarian Tigurius': 4,
    'Cato Sicarius': 4,
    'Kaius Konorius': 4,
    'Uriel Ventris': 4,
    'Captain Titus': 4,
    'Victrix Honour Guard': 4
  };

  var SCOUTS = {
    'Cato Sicarius': 6,
    'Wardens of Ultramar': 6
  };

  var AB = {
    'Roboute Guilliman': [
      'Primarch of the XIII (11e): Always benefits from all three Combat Doctrines simultaneously.',
      'Author of the Codex: In Command Phase, select 1 friendly unit to gain an additional stacking Combat Doctrine; 6" Aura re-rolls Hit rolls of 1 & Wound rolls of 1.',
      'Ultramarines Bodyguard (Lone Operative within 3" of friendly Infantry) & Armour of Fate (once/battle 3+ revive with 6 W).'
    ],
    'Marneus Calgar': [
      'Master Tactician (11e): Led unit always benefits from all three Combat Doctrines; in Command Phase grant a Combat Doctrine to 1 friendly unit within 9"; grants Deep Strike to 1 non-Terminator Infantry unit.',
      'Transhuman Strategist (+1 CP) & -1 CP Stratagem discount.'
    ],
    'Chief Librarian Tigurius': [
      'Chief Librarian (Psyker Level 3) & Hood of Hellfire (led unit has 4+ FNP vs Psychic/MW & -1 to Hit incoming).',
      'Prescience (Movement, 2+): +1 to Saving Throws until next turn. Telepathic Assault (Shooting, 2+): 2D3 Mortal Wounds within 24".'
    ],
    'Cato Sicarius': [
      'Lead From the Front: Led unit gains [ASSAULT] on ranged weapons and [LANCE] on melee weapons. Scouts 6" & -1 CP Heroic Intervention.'
    ],
    'Kaius Konorius': [
      'Veteran Bodyguard: While attached, CHARACTER models in this unit have Feel No Pain 4+.',
      "Calgar's Champion: Re-roll Hit rolls of 1 and Wound rolls of 1 when targeting CHARACTER units."
    ],
    'Uriel Ventris': [
      'Master of the Fleet: Grants Deep Strike to 1 friendly Ultramarines Infantry unit.',
      'Unorthodox Strategist & Transhuman Strategist (+1 CP & -1 CP Stratagem discount).'
    ],
    'Captain Titus': [
      'Press the Attack (11e): Melee weapons in led unit gain [Sustained Hits 1] vs non-Monster/Vehicle (or vs ALL targets while Assault Doctrine is active).',
      'Honour of Ultramar (once/battle): Regain D3 lost wounds in the Fight phase.'
    ],
    'Victrix Honour Guard': [
      'Honour Guard of Macragge: Incoming attacks targeting this unit suffer -1 to Wound rolls.',
      'Banner of Macragge: Objective Secured (sticky objectives) & once per battle +1 Attack and +1 Strength in melee.'
    ],
    'Wardens of Ultramar': [
      'Defenders of Ultramar: Scouts 6", Objective Secured (sticky objectives), and attached Character gains +1 Attack and +1 Damage in melee.'
    ]
  };

  var EPIC = {
    'Roboute Guilliman': [],
    'Marneus Calgar': [
      'Victrix Honour Guard', 'Wardens of Ultramar', 'Aggressor Squad', 'Bladeguard Veteran Squad',
      'Company Heroes', 'Eradicator Squad', 'Heavy Intercessor Squad', 'Sternguard Veteran Squad',
      'Assault Intercessor Squad', 'Intercessor Squad', 'Infernus Squad'
    ],
    'Chief Librarian Tigurius': [
      'Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad',
      'Intercessor Squad', 'Infernus Squad', 'Desolation Squad', 'Vanguard Veteran Squad with Jump Packs'
    ],
    'Cato Sicarius': [
      'Victrix Honour Guard', 'Wardens of Ultramar', 'Company Heroes', 'Bladeguard Veteran Squad',
      'Sternguard Veteran Squad', 'Assault Intercessor Squad', 'Intercessor Squad'
    ],
    'Kaius Konorius': [
      'Victrix Honour Guard', 'Bladeguard Veteran Squad', 'Sternguard Veteran Squad', 'Assault Intercessor Squad'
    ],
    'Uriel Ventris': [
      'Company Heroes', 'Victrix Honour Guard', 'Wardens of Ultramar', 'Bladeguard Veteran Squad',
      'Sternguard Veteran Squad', 'Assault Intercessor Squad', 'Intercessor Squad'
    ],
    'Captain Titus': [
      'Wardens of Ultramar', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad',
      'Intercessor Squad', 'Sternguard Veteran Squad', 'Infernus Squad', 'Company Heroes'
    ],
    'Captain': ['Victrix Honour Guard', 'Wardens of Ultramar'],
    'Lieutenant': ['Victrix Honour Guard', 'Wardens of Ultramar'],
    'Apothecary': ['Victrix Honour Guard', 'Wardens of Ultramar']
  };

  var AI_ROLE = {
    'Roboute Guilliman': 'melee',
    'Marneus Calgar': 'melee',
    'Chief Librarian Tigurius': 'hybrid',
    'Cato Sicarius': 'melee',
    'Kaius Konorius': 'melee',
    'Uriel Ventris': 'hybrid',
    'Captain Titus': 'melee',
    'Victrix Honour Guard': 'melee',
    'Wardens of Ultramar': 'hybrid'
  };

  var FALLBACK_PROFILES = {
    'blades-of-ultramar': {
      label: 'Blade of Ultramar (Calgar, Victrix Honour Guard & Mastered Doctrines)',
      preferredDetachments: ['Blade of Ultramar'],
      roleWeights: { melee: 1.5, hybrid: 1.45, gunline: 1.35, transport: 1.25, screen: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.25,
      objectiveBias: 1.45
    },
    'primarch-gunline': {
      label: 'Avenging Son Spearhead (Guilliman, Lancers & Redemptor Anvil)',
      preferredDetachments: ['Blade of Ultramar'],
      roleWeights: { gunline: 1.55, hybrid: 1.45, melee: 1.35, transport: 1.2, screen: 1.2, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.3,
      objectiveBias: 1.4
    },
    'calgar-victrix-spearhead': {
      label: 'Macragge Honour Phalanx (Calgar, Cato Sicarius, Konorius & Victrix)',
      preferredDetachments: ['Assault Brethren', 'Tacticus Attack Force', 'Terminator Storm Force'],
      roleWeights: { melee: 1.6, hybrid: 1.4, transport: 1.3, gunline: 1.25, screen: 1.15, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.2,
      objectiveBias: 1.45
    },
    'ventris-deep-strike': {
      label: '4th Company Strike Force (Uriel Ventris Deep-Strike Eradicators & Wardens)',
      preferredDetachments: ['Gravis Linebreaker Force', 'Tacticus Firestorm Force', 'Devastator Brethren'],
      roleWeights: { gunline: 1.55, hybrid: 1.45, melee: 1.25, screen: 1.25, transport: 1.2, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.35,
      objectiveBias: 1.45
    },
    'tigurius-librarius': {
      label: 'Librarius Prescience Castle (Tigurius, Sternguard & Terminator Storm)',
      preferredDetachments: ['Terminator Storm Force', 'Tactical Brethren', 'Devastator Brethren'],
      roleWeights: { gunline: 1.45, hybrid: 1.5, melee: 1.35, screen: 1.2, transport: 1.15, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.4,
      objectiveBias: 1.45
    }
  };

  function onUltramarinesAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var defSide = ctx.arm && ctx.arm[t.p];
    var isShoot = c.kind === 'shoot';
    var isMelee = c.kind === 'melee';
    var curT = U.tNo(ctx);
    var SM = WH.smCombined || {};

    if (attSide && attSide.f === 'ultramarines') {
      // Blade of Ultramar (3 DP): re-roll Hit 1s on/against Objectives, +1 Hit after Falling Back
      if (U.hasDet(attSide, 'Blade of Ultramar')) {
        if (U.unitOnObj(u, ctx) || U.unitOnObj(t, ctx)) {
          S.r1 = true;
          S.ch.push(['ok', 'Blade of Ultramar: re-roll Hit rolls of 1 on/against Objectives.']);
        }
        if (u.mv && u.mv.type === 'Fall Back') {
          S.hm += 1;
          S.ch.push(['ok', 'Practical Tactics (Blade of Ultramar): +1 to Hit after Falling Back.']);
        }
      }

      // Roboute Guilliman — Master of Battle (6" Aura: re-roll Hit 1s and Wound 1s)
      if (U.hasFriendlyWithin(u, 6, 'Roboute Guilliman', ctx, true)) {
        S.r1 = true;
        S.wr1 = true;
        S.ch.push(['ok', 'Master of Battle (Guilliman 6" Aura): re-roll Hit rolls of 1.']);
        S.cw.push(['ok', 'Master of Battle (Guilliman 6" Aura): re-roll Wound rolls of 1.']);
      }

      // Cato Sicarius — Lead From the Front ([Lance] in melee)
      if (isMelee && u.chg && U.hasUnitOrLeader(u, 'Cato Sicarius')) {
        S.wm += 1;
        S.cw.push(['ok', 'Lead From the Front (Cato Sicarius): [Lance] +1 to Wound on the charge.']);
      }

      // Kaius Konorius — Calgar's Champion (re-roll Hit 1s & Wound 1s vs Character units)
      if (U.hasUnitOrLeader(u, 'Kaius Konorius') && (/\bCharacter\b/i.test(t.kw || '') || !!t.ldr)) {
        S.r1 = true;
        S.wr1 = true;
        S.ch.push(['ok', "Calgar's Champion (Kaius Konorius): re-roll Hit & Wound rolls of 1 vs Character unit."]);
      }

      // Captain Titus — Press the Attack ([Sustained Hits 1] melee vs non-Monster/Vehicle, or ALL in Assault Doctrine)
      if (isMelee && U.hasUnitOrLeader(u, 'Captain Titus')) {
        var inAssault = SM.unitHasDoctrine ? SM.unitHasDoctrine(u, 'assault', ctx) : false;
        if (inAssault || !/\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
          S.sh = Math.max(S.sh || 0, 1);
          S.ch.push(['ok', 'Press the Attack (Captain Titus): melee [Sustained Hits 1].']);
        }
      }

      // Victrix Honour Guard — Banner of Macragge (once per battle: +1 A & +1 S in melee)
      if (isMelee && u.victrixBannerTurn === curT) {
        S.models = U.addBonusAttacks(S.models, 1);
        S.S += 1;
        S.ch.push(['ok', 'Banner of Macragge (Victrix Honour Guard): +1 Attack and +1 Strength!']);
      }

      // Wardens of Ultramar — Defenders of Ultramar (+1 A and +1 D on attached Leader melee weapons)
      if (isMelee && u.name === 'Wardens of Ultramar' && u.ldr && w.own === 'ld') {
        S.models = U.addBonusAttacks(S.models, 1);
        S.dmgMod = (S.dmgMod || 0) + 1;
        S.ch.push(['ok', 'Defenders of Ultramar (Wardens): attached Leader gains +1 Attack and +1 Damage!']);
      }
    }

    if (defSide && defSide.f === 'ultramarines') {
      // Victrix Honour Guard — Honour Guard of Macragge (-1 to Wound rolls)
      if (t.name === 'Victrix Honour Guard') {
        S.wm -= 1;
        S.cw.push(['bad', 'Honour Guard of Macragge (Victrix): -1 to Wound rolls against this unit.']);
      }
      // Chief Librarian Tigurius — Master of Prescience (-1 to Hit incoming)
      if (U.hasUnitOrLeader(t, 'Chief Librarian Tigurius')) {
        S.hm -= 1;
        S.ch.push(['bad', 'Master of Prescience (Tigurius): -1 to Hit rolls targeting this unit.']);
      }
    }
    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'ultramarines',
    name: 'Ultramarines',
    dets: ['Blade of Ultramar'],
    DET: {
      'Blade of Ultramar': 'Mastered Doctrines'
    },
    DPC: {
      'Blade of Ultramar': 3
    },
    DB: {
      'Blade of Ultramar': '3 DP (Ultramarines): Each Combat Doctrine (Devastator, Tactical, Assault) can be selected 1 additional time per battle. Ultramarines units re-roll Hit rolls of 1 on or against Objectives and gain +1 to Hit after Falling Back.'
    },
    units: UNITS,
    weapons: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    INVL: INVL,
    SCOUTS_11E: SCOUTS,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['blades-of-ultramar'],
    hooks: {
      canShootAfterAdvance: function (u) {
        return U.hasUnitOrLeader(u, 'Cato Sicarius');
      },
      hasDeepStrike: function (u, ctx) {
        if (!u) return false;
        if (u.umDeepStrike) return true;
        if (!ctx || !Array.isArray(ctx.units)) return false;
        // Master of the Fleet: Uriel Ventris / Marneus Calgar grants Deep Strike to 1 marked Infantry unit
        return false;
      },
      onTargetRangeCap: function (att, defU, w, ctx) {
        if (defU && defU.name === 'Roboute Guilliman' &&
            U.hasFriendlyWithin(defU, 3, function (z) { return /\bInfantry\b/i.test(z.kw || ''); }, ctx)) {
          return 12;
        }
        return null;
      },
      onTargetSaveMod: function (u, ctx) {
        if (u && u.tiguriusPrescienceTurn != null && U.tNo(ctx) <= u.tiguriusPrescienceTurn + 1) {
          return -1; // Improves Save characteristic by 1 (clamped at 2+ in combat-rules.js)
        }
        return 0;
      },
      onFnpMod: function (u, isMW, ctx, opts) {
        if (!u) return null;
        var best = null;
        var isPsy = !!(opts && opts.isPsychic);
        var m = opts && opts.model;
        var forLeader = m ? !!m.ld : !!(opts && opts.forLeader);
        if (U.hasUnitOrLeader(u, 'Chief Librarian Tigurius') && (isMW || isPsy)) {
          best = U.minVal(best, 4);
        }
        if (U.hasUnitOrLeader(u, 'Kaius Konorius') && (forLeader || !u.ldr)) {
          best = U.minVal(best, 4);
        }
        return best;
      },
      onStickyObjective: function (u) {
        if (!u) return '';
        if (u.name === 'Victrix Honour Guard') return 'Banner of Macragge (Victrix Honour Guard)';
        if (u.name === 'Wardens of Ultramar') return 'Defenders of Ultramar (Wardens of Ultramar)';
        return '';
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (stratId === 'hi' && U.hasUnitOrLeader(u, 'Cato Sicarius') && !u.sicariusHiUsed) {
          return Math.max(0, baseCost - 1);
        }
        if (!u.freeStratUsed && U.hasUnitOrLeader(u, /^(Marneus Calgar|Uriel Ventris|Captain Titus|Cato Sicarius)$/)) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'ultramarines',
    chapterKeyword: 'Ultramarines',
    addKeywords: 'Imperium, Adeptus Astartes, Ultramarines',
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onUltramarinesAttackMod
  });

  WH.registerFaction('ultramarines', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
