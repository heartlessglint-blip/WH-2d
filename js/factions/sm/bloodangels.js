// js/factions/sm/bloodangels.js
// Warhammer 40,000 (11th Edition) — Blood Angels (Codex: Space Marines)
// Pulls shared Adeptus Astartes pools from WH.smCombined + Angelic Inheritors, Encarmine Speartip, Wrath of the Doomed & 14 BA Datasheets.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/bloodangels.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/bloodangels.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var UNITS = [
    // Epic Heroes & Chapter Characters
    'Commander Dante|140|1|Infantry, Character, Epic Hero, Fly, Jump Pack, Grenades, Imperium, Tacticus, Chapter Master, Adeptus Astartes, Blood Angels|M12 T5 Sv2+ W6 Ld6+ OC1',
    'Chief Librarian Mephiston|175|1|Infantry, Character, Epic Hero, Psyker, Librarius, Grenades, Imperium, Tacticus, Adeptus Astartes, Blood Angels|M7 T6 Sv2+ W6 Ld6+ OC1',
    'The Sanguinor|120|1|Infantry, Character, Epic Hero, Fly, Jump Pack, Imperium, Tacticus, Adeptus Astartes, Blood Angels|M12 T5 Sv2+ W6 Ld6+ OC1',
    'Lemartes|110|1|Infantry, Character, Epic Hero, Fly, Jump Pack, Grenades, Imperium, Tacticus, Chaplain, Death Company, Adeptus Astartes, Blood Angels|M12 T5 Sv3+ W5 Ld5+ OC1',
    'Astorath|90|1|Infantry, Character, Epic Hero, Fly, Jump Pack, Grenades, Imperium, Tacticus, Chaplain, Adeptus Astartes, Blood Angels|M12 T5 Sv2+ W5 Ld5+ OC1',
    'Blood Angels Captain|90|1|Infantry, Character, Grenades, Imperium, Tacticus, Captain, Adeptus Astartes, Blood Angels|M6 T5 Sv3+ W5 Ld6+ OC1',
    'Death Company Captain|80|1|Infantry, Character, Grenades, Imperium, Tacticus, Captain, Death Company, Adeptus Astartes, Blood Angels|M6 T5 Sv3+ W5 Ld6+ OC1',
    'Death Company Captain with Jump Pack|85|1|Infantry, Character, Fly, Jump Pack, Grenades, Imperium, Tacticus, Captain, Death Company, Adeptus Astartes, Blood Angels|M12 T5 Sv3+ W5 Ld6+ OC1',
    'Sanguinary Priest|60|1|Infantry, Character, Grenades, Imperium, Tacticus, Apothecary, Adeptus Astartes, Blood Angels|M6 T5 Sv3+ W4 Ld6+ OC1',

    // Sanguinary Guard, Death Company & Baal Armour
    'Sanguinary Guard|135|3|Infantry, Fly, Jump Pack, Grenades, Imperium, Tacticus, Adeptus Astartes, Blood Angels|M12 T5 Sv2+ W3 Ld6+ OC2',
    'Death Company Marines|90|5|Infantry, Grenades, Imperium, Tacticus, Death Company, Adeptus Astartes, Blood Angels|M6 T5 Sv3+ W2 Ld6+ OC1',
    'Death Company Marines with Jump Packs|130|5|Infantry, Fly, Jump Pack, Grenades, Imperium, Tacticus, Death Company, Adeptus Astartes, Blood Angels|M12 T5 Sv3+ W2 Ld6+ OC1',
    'Death Company Dreadnought|165|1|Vehicle, Walker, Smoke, Dreadnought, Imperium, Death Company, Adeptus Astartes, Blood Angels|M8 T10 Sv2+ W12 Ld6+ OC4',
    'Baal Predator|135|1|Vehicle, Smoke, Imperium, Adeptus Astartes, Blood Angels|M12 T10 Sv3+ W11 Ld6+ OC3'
  ];

  var WEAPONS = {
    'Commander Dante': [
      { n: 'Perdition Pistol', t: 'r', R: 6, A: '1', k: 2, S: 9, AP: -4, D: 'D6', kw: 'Melta 2, PIS, SH D3' },
      { n: 'The Axe Mortalis', t: 'm', R: 0, A: '8', k: 2, S: 8, AP: -3, D: '2', kw: 'LH' }
    ],
    'Chief Librarian Mephiston': [
      { n: 'Fury of the Ancients (Focused)', t: 'r', R: 18, A: '3', k: 2, S: 6, AP: -2, D: 'D3', kw: 'HZ PIS Psychic SH3' },
      { n: 'Plasma pistol (Supercharge)', t: 'r', R: 12, A: '1', k: 2, S: 8, AP: -3, D: '2', kw: 'HZ PIS' },
      { n: 'Vitarus', t: 'm', R: 0, A: '6', k: 2, S: 9, AP: -3, D: 'D3', kw: 'LH Psychic' }
    ],
    'The Sanguinor': [
      { n: 'Encarmine broadsword', t: 'm', R: 0, A: '8', k: 2, S: 6, AP: -3, D: '2', kw: 'DW' }
    ],
    'Lemartes': [
      { n: 'Absolvor bolt pistol', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -1, D: '2', kw: 'PIS' },
      { n: 'The Blood Crozius', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -2, D: '2', kw: 'LH' }
    ],
    'Astorath': [
      { n: "The Executioner's Axe", t: 'm', R: 0, A: '5', k: 2, S: 7, AP: -3, D: '2', kw: 'DW PREC' }
    ],
    'Blood Angels Captain': [
      { n: 'Inferno pistol', t: 'r', R: 6, A: '1', k: 2, S: 8, AP: -4, D: 'D3', kw: 'Melta 2, PIS' },
      { n: 'Power fist', t: 'm', R: 0, A: '5', k: 2, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Death Company Captain': [
      { n: 'Inferno pistol', t: 'r', R: 6, A: '1', k: 2, S: 8, AP: -4, D: 'D3', kw: 'Melta 2, PIS' },
      { n: 'Power fist', t: 'm', R: 0, A: '5', k: 2, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Death Company Captain with Jump Pack': [
      { n: 'Plasma pistol (Supercharge)', t: 'r', R: 12, A: '1', k: 2, S: 8, AP: -3, D: '2', kw: 'HZ PIS' },
      { n: 'Power fist', t: 'm', R: 0, A: '5', k: 2, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Sanguinary Priest': [
      { n: 'Absolvor bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '2', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '5', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Sanguinary Guard': [
      { n: 'Angelus boltgun', t: 'r', R: 12, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Encarmine blade', t: 'm', R: 0, A: '4', k: 2, S: 6, AP: -3, D: '2', kw: '' }
    ],
    'Death Company Marines': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Death Company Marines with Jump Packs': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Death Company Dreadnought': [
      { n: 'Twin multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 3, TL' },
      { n: 'Twin Icarus ironhail heavy stubber', t: 'r', R: 36, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: 'Anti-Fly 4+, RF 3, TL' },
      { n: 'Blood talons', t: 'm', R: 0, A: '8', k: 3, S: 7, AP: -2, D: '2', kw: 'TL' }
    ],
    'Baal Predator': [
      { n: 'Baal flamestorm cannon', t: 'r', R: 18, A: '6', k: null, S: 6, AP: -2, D: '2', kw: 'Assault, Ignores Cover, Torrent' },
      { n: 'Heavy flamer (x2 Sponsons)', t: 'r', R: 12, A: '2D6', k: null, S: 5, AP: -1, D: '1', kw: 'Assault, Ignores Cover, Torrent' },
      { n: 'Hunter-killer missile', t: 'r', R: 48, A: '1', k: 2, S: 14, AP: -3, D: 'D6', kw: 'Assault, One Shot' },
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'Assault, RF 2' },
      { n: 'Armoured tracks', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ]
  };

  var MAXM = {
    'Sanguinary Guard': 2,
    'Death Company Marines': 2,
    'Death Company Marines with Jump Packs': 2
  };

  var SZ = {
    'Sanguinary Guard': [[3, 135], [6, 275]],
    'Death Company Marines': [[5, 90], [10, 180]],
    'Death Company Marines with Jump Packs': [[5, 130], [10, 260]]
  };

  var ALT = {
    'Blood Angels Captain': {
      sq: [
        { n: 'Relic Weapon & Inferno Pistol', rep: ['Power fist'], w: ['Relic weapon|m||6|2|5|-2|2|'] }
      ]
    },
    'Death Company Captain with Jump Pack': {
      sq: [
        { n: 'Thunder Hammer & Relic Shield (+1 W)', rep: ['Plasma pistol (Supercharge)', 'Power fist'], w: ['Thunder hammer|m||5|3|8|-2|2|DW'] }
      ]
    },
    'Sanguinary Guard': {
      sq: [
        { n: 'Encarmine Spears (Lance)', rep: ['Encarmine blade'], w: ['Encarmine spear|m||3|2|6|-2|2|LANCE'] }
      ],
      md: [
        { g: 'Inferno pistol (1 per 3 models)', cap: 2, o: [{ n: 'Inferno pistol', slot: 'r', w: ['Inferno pistol|r|6|1|3|8|-4|D3|Melta 2, PIS'] }] }
      ]
    },
    'Death Company Marines': {
      md: [
        { g: 'Eviscerator (1 per 5 models)', cap: 2, o: [{ n: 'Eviscerator', slot: 'm', w: ['Eviscerator|m||3|4|7|-2|2|SH1'] }] },
        { g: 'Power fist (1 per 5 models)', cap: 2, o: [{ n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] }] }
      ]
    },
    'Death Company Marines with Jump Packs': {
      md: [
        { g: 'Eviscerator (1 per 5 models)', cap: 2, o: [{ n: 'Eviscerator', slot: 'm', w: ['Eviscerator|m||3|4|7|-2|2|SH1'] }] },
        { g: 'Power fist (2 per 5 models)', cap: 4, o: [{ n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] }] },
        { g: 'Plasma pistol (1 per 5 models)', cap: 2, o: [{ n: 'Plasma pistol', slot: 'r', w: ['Plasma pistol (Supercharge)|r|12|1|3|8|-3|2|HZ PIS'] }] }
      ]
    },
    'Death Company Dreadnought': {
      sq: [
        { n: 'Blood Fists & Heavy Flamers', rep: ['Blood talons'], w: ['Blood fists|m||6|3|12|-3|D3+3|TL', 'Heavy flamer (x2)|r|12|2D6|?|5|-1|1|Ignores Cover, Torrent'] }
      ]
    },
    'Baal Predator': {
      sq: [
        { n: 'Twin Assault Cannon & Heavy Bolter Sponsons', rep: ['Baal flamestorm cannon', 'Heavy flamer (x2 Sponsons)'], w: ['Twin assault cannon|r|24|6|3|6|0|1|Assault, DW, TL', 'Heavy bolter (x2 Sponsons)|r|36|6|3|5|-1|2|Assault, SH1'] }
      ]
    }
  };

  var INVL = {
    'Commander Dante': 4,
    'Chief Librarian Mephiston': 5,
    'The Sanguinor': 4,
    'Lemartes': 4,
    'Astorath': 4,
    'Blood Angels Captain': 4,
    'Death Company Captain': 4,
    'Death Company Captain with Jump Pack': 4,
    'Sanguinary Guard': 4
  };

  var FNP = {
    'Chief Librarian Mephiston': 5,
    'Lemartes': 6,
    'Death Company Captain': 6,
    'Death Company Captain with Jump Pack': 6,
    'Death Company Marines': 6,
    'Death Company Marines with Jump Packs': 6,
    'Death Company Dreadnought': 6
  };

  var DEEP_STRIKE = [
    'Commander Dante',
    'The Sanguinor',
    'Lemartes',
    'Astorath',
    'Death Company Captain with Jump Pack',
    'Sanguinary Guard',
    'Death Company Marines with Jump Packs'
  ];

  var V_DIM = {
    'Baal Predator': { L: 4.5, W: 3.1 }
  };

  var AB = {
    'Commander Dante': [
      'Deep Strike, Transhuman Strategist (+1 CP) & -1 CP Stratagem discount.',
      'Warden of the Imperium Nihilus (11e): Assault Doctrine AND Tactical Doctrine are always active for this unit!',
      'Death Mask of Sanguinius: Start of Fight phase, enemy units within 6" take a Battle-shock test at -1.'
    ],
    'Chief Librarian Mephiston': [
      'Lone Operative (12"), Fights First, Feel No Pain 5+ & Psyker Level 3.',
      'The Quickening (11e, Command Phase 1D6: 2+): Gains stacking Assault Doctrine (Advance & Charge) until next turn; 1 = Battle-shocked.',
      'Transfixing Gaze: Non-Monster/Vehicle enemies Falling Back from Mephiston must make a Desperate Escape test.'
    ],
    'The Sanguinor': [
      'Deep Strike, Lone Operative (12") & Fights First.',
      'Miraculous Saviour: Once per battle, may counter-drop from Reserves into Engagement Range of an enemy that finished a Charge.',
      'Aura of Fervour (12"): Friendly Blood Angels units within 12" improve Leadership by 1.'
    ],
    'Lemartes': [
      'Deep Strike, Feel No Pain 6+ & Chaplain (Black Rage tether within 12").',
      'Fury Unbound: Melee weapons in led Death Company unit gain [Lethal Hits].',
      'Guardian of the Lost: Subtract 1 from the Damage characteristic of incoming attacks (min 1).'
    ],
    'Astorath': [
      'Deep Strike, Devastating Wounds & Chaplain (Black Rage tether within 12").',
      'Redeemer of the Lost: Models in led Death Company unit fight on death on a 4+ in melee.',
      'Mass of Doom: Led unit gains +1 to Charge rolls.'
    ],
    'Blood Angels Captain': [
      'Transhuman Strategist (+1 CP), Strategic Acumen & Finest Hour (+3 Attacks & [Devastating Wounds] once/battle).'
    ],
    'Death Company Captain': [
      'Black Rage (melee Hit 1s re-roll; OC 0 & no Fall Back unless tethered within 6" of a BA Character or 12" of a Chaplain).',
      'Death Visions of Sanguinius: Inflicts D3 Mortal Wounds on a 2+ to an engaged enemy when destroyed in melee.'
    ],
    'Death Company Captain with Jump Pack': [
      'Deep Strike, Black Rage, Feel No Pain 6+ & Lost to Fury (led unit melee weapons gain [Sustained Hits 1]).'
    ],
    'Sanguinary Priest': [
      'Blood Chalice (11e): Models in this unit add +1 to their Toughness characteristic!',
      'Narthecium (11e): In your Command phase, heal D3+1 lost wounds on a model in this unit.'
    ],
    'Sanguinary Guard': [
      'Deep Strike & Angelic Visage (-1 to incoming melee Hit rolls).',
      'Heirs of Azkaellon (11e): Incoming attacks targeting this unit suffer -1 to Wound rolls when S > T.'
    ],
    'Death Company Marines': [
      'Feel No Pain 6+ & Black Rage (melee Hit 1s re-roll; OC 0 & no Fall Back unless within 6" of BA Character / 12" of Chaplain).',
      'An Honourable Death in Combat: Melee weapons gain [Sustained Hits 1] below Starting Strength, or [Sustained Hits 2] Below Half-strength.'
    ],
    'Death Company Marines with Jump Packs': [
      'Deep Strike, Feel No Pain 6+ & Black Rage (melee Hit 1s re-roll; OC 0 & no Fall Back unless tethered).',
      'An Honourable Death in Combat: Melee weapons gain [Sustained Hits 1] below Starting Strength, or [Sustained Hits 2] Below Half-strength.'
    ],
    'Death Company Dreadnought': [
      'Feel No Pain 6+, Black Rage & Blood Talons ([Sustained Hits 1] vs non-Monster/Vehicle).',
      'Driven by Fury: After an enemy finishes shooting at this model, it may surge D6+1" toward the closest enemy.'
    ],
    'Baal Predator': [
      'Overcharged Engines: All ranged weapons have [ASSAULT] and this model re-rolls Advance rolls.'
    ]
  };

  var EPIC = {
    'Commander Dante': ['Sanguinary Guard', 'Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs'],
    'Chief Librarian Mephiston': [],
    'The Sanguinor': [],
    'Lemartes': ['Death Company Marines with Jump Packs'],
    'Astorath': ['Death Company Marines with Jump Packs'],
    'Blood Angels Captain': ['Assault Intercessor Squad', 'Bladeguard Veteran Squad', 'Company Heroes', 'Intercessor Squad', 'Sternguard Veteran Squad', 'Infernus Squad'],
    'Death Company Captain': ['Death Company Marines'],
    'Death Company Captain with Jump Pack': ['Death Company Marines with Jump Packs'],
    'Sanguinary Priest': ['Assault Intercessor Squad', 'Bladeguard Veteran Squad', 'Devastator Squad', 'Intercessor Squad', 'Sternguard Veteran Squad', 'Tactical Squad'],
    'Captain with Jump Pack': ['Sanguinary Guard', 'Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs'],
    'Chaplain': ['Death Company Marines'],
    'Chaplain with Jump Pack': ['Death Company Marines with Jump Packs']
  };

  var AI_ROLE = {
    'Commander Dante': 'melee',
    'Chief Librarian Mephiston': 'melee',
    'The Sanguinor': 'melee',
    'Lemartes': 'melee',
    'Astorath': 'melee',
    'Blood Angels Captain': 'melee',
    'Death Company Captain': 'melee',
    'Death Company Captain with Jump Pack': 'melee',
    'Sanguinary Priest': 'hybrid',
    'Sanguinary Guard': 'melee',
    'Death Company Marines': 'melee',
    'Death Company Marines with Jump Packs': 'melee',
    'Death Company Dreadnought': 'melee',
    'Baal Predator': 'hybrid'
  };

  var FALLBACK_PROFILES = {
    'angelic-inheritors': {
      label: 'Angelic Inheritors (Dante, Mephiston, Sanguinary Guard & Character Scalpels)',
      preferredDetachments: ['Angelic Inheritors'],
      roleWeights: { melee: 1.65, hybrid: 1.35, gunline: 1.3, screen: 1.25, transport: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.3,
      objectiveBias: 1.45
    },
    'encarmine-speartip': {
      label: 'Encarmine Speartip (Dante, Double Sanguinary Guard & Baal Predators)',
      preferredDetachments: ['Encarmine Speartip', 'Assault Brethren', 'Tacticus Attack Force'],
      roleWeights: { melee: 1.7, hybrid: 1.35, gunline: 1.3, screen: 1.2, transport: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.45,
      stageInCover: 1.3,
      objectiveBias: 1.45
    },
    'wrath-of-the-doomed': {
      label: 'Wrath of the Doomed (Lemartes, Astorath & Jump Death Company Horde)',
      preferredDetachments: ['Wrath of the Doomed', 'Assault Brethren', 'Ironclad Champions'],
      roleWeights: { melee: 1.75, hybrid: 1.25, gunline: 1.2, screen: 1.2, transport: 1.15, artillery: 0.8, aircraft: 0.8 },
      advanceBias: 1.5,
      stageInCover: 1.25,
      objectiveBias: 1.4
    },
    'baal-flamestorm': {
      label: 'Baal Flamestorm Spearhead (Baal Predators, Impulsor Bladeguard & Sanguinary Priest)',
      preferredDetachments: ['Encarmine Speartip', 'Gauntlet Task Force', 'Ironstorm Spearhead'],
      roleWeights: { melee: 1.5, gunline: 1.45, transport: 1.35, hybrid: 1.4, screen: 1.2, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.25,
      objectiveBias: 1.45
    },
    'crimson-terminators': {
      label: '1st Company Archangels (Mephiston, Sanguinor, Assault Terminators & Land Raider)',
      preferredDetachments: ['Terminator Storm Force', 'Assault Brethren', 'Encarmine Speartip'],
      roleWeights: { melee: 1.65, transport: 1.3, gunline: 1.35, hybrid: 1.35, screen: 1.2, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.35,
      stageInCover: 1.3,
      objectiveBias: 1.45
    }
  };

  function isDeathCompanyTethered(u, ctx) {
    if (!u || !/\bDeath Company\b/i.test(u.kw || '')) return true;
    if (u.ldr && /\b(Chaplain|Character)\b/i.test(u.ldk || '')) return true;
    if (!ctx) return false;
    // Within 12" of a friendly Chaplain OR within 6" of any friendly Blood Angels Character
    if (U.hasFriendlyWithin(u, 12, function (z) { return /\bChaplain\b/i.test(z.kw || '') || /\bChaplain\b/i.test(z.ldk || ''); }, ctx, true)) {
      return true;
    }
    if (U.hasFriendlyWithin(u, 6, function (z) {
      return (/\bCharacter\b/i.test(z.kw || '') || !!z.ldr) && !/\bDeath Company\b/i.test(z.kw || '');
    }, ctx, false)) {
      return true;
    }
    return false;
  }

  function onBloodAngelsAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var defSide = ctx.arm && ctx.arm[t.p];
    var isMelee = c.kind === 'melee';

    if (attSide && attSide.f === 'bloodangels') {
      // 1. Angelic Inheritors (3 DP) — Legacy of the Angel: Blood Angels CHARACTER units re-roll Hit 1s & Wound 1s
      if (U.hasDet(attSide, 'Angelic Inheritors') && (/\bCharacter\b/i.test(u.kw || '') || !!u.ldr)) {
        S.r1 = true;
        S.wr1 = true;
        S.ch.push(['ok', 'Legacy of the Angel (Angelic Inheritors): CHARACTER unit re-rolls Hit & Wound rolls of 1.']);
      }

      // 2. Black Rage — Death Company melee re-roll Hit rolls of 1
      if (isMelee && /\bDeath Company\b/i.test(u.kw || '')) {
        S.r1 = true;
        S.ch.push(['ok', 'Black Rage: Death Company re-rolls melee Hit rolls of 1.']);
      }

      // 3. Death Company Marines — An Honourable Death in Combat ([Sustained Hits 1] below Starting, [Sustained Hits 2] Below Half)
      if (isMelee && /^Death Company Marines/.test(u.name || '')) {
        if (U.isBelowHalf(u, ctx)) {
          S.sh = Math.max(S.sh || 0, 2);
          S.ch.push(['ok', 'An Honourable Death in Combat: [Sustained Hits 2] while Below Half-strength!']);
        } else if (U.isBelowStarting(u, ctx)) {
          S.sh = Math.max(S.sh || 0, 1);
          S.ch.push(['ok', 'An Honourable Death in Combat: [Sustained Hits 1] while below Starting Strength.']);
        }
      }

      // 4. Lemartes — Fury Unbound: led Death Company unit gains melee [Lethal Hits]
      if (isMelee && U.hasUnitOrLeader(u, 'Lemartes')) {
        S.lh = true;
        S.ch.push(['ok', 'Fury Unbound (Lemartes): melee weapons gain [Lethal Hits]!']);
      }

      // 5. Death Company Captain with Jump Pack — Lost to Fury: melee [Sustained Hits 1]
      if (isMelee && U.hasUnitOrLeader(u, 'Death Company Captain with Jump Pack')) {
        S.sh = Math.max(S.sh || 0, 1);
        S.ch.push(['ok', 'Lost to Fury (DC Jump Captain): melee weapons gain [Sustained Hits 1].']);
      }

      // 6. Death Company Dreadnought — Blood Talons ([Sustained Hits 1] vs non-Monster/Vehicle)
      if (isMelee && u.name === 'Death Company Dreadnought' && /Blood talons/i.test(w.n || '') && !/\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
        S.sh = Math.max(S.sh || 0, 1);
        S.ch.push(['ok', 'Blood Talons (DC Dreadnought): [Sustained Hits 1] against non-Monster/Vehicle!']);
      }
    }

    if (defSide && defSide.f === 'bloodangels') {
      // 1. Sanguinary Guard — Angelic Visage (-1 to incoming melee Hit) & Heirs of Azkaellon (-1 to Wound when S > T)
      if (t.name === 'Sanguinary Guard') {
        if (isMelee) {
          S.hm -= 1;
          S.ch.push(['bad', 'Angelic Visage (Sanguinary Guard): -1 to incoming melee Hit rolls.']);
        }
        if (S.S > S.T) {
          S.wm -= 1;
          S.cw.push(['bad', 'Heirs of Azkaellon (Sanguinary Guard): -1 to Wound rolls when S > T!']);
        }
      }

      // 2. Lemartes — Guardian of the Lost: -1 incoming Damage (min 1)
      if (U.hasUnitOrLeader(t, 'Lemartes')) {
        S.dmgMod = (S.dmgMod || 0) - 1;
        S.cs.push(['ok', 'Guardian of the Lost (Lemartes): -1 incoming Damage (min 1).']);
      }
    }

    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'bloodangels',
    name: 'Blood Angels',
    dets: ['Angelic Inheritors', 'Encarmine Speartip', 'Wrath of the Doomed'],
    DET: {
      'Angelic Inheritors': 'Legacy of the Angel',
      'Encarmine Speartip': 'Wrath of Angels',
      'Wrath of the Doomed': "Sanguinius' Fury"
    },
    DPC: {
      'Angelic Inheritors': 3,
      'Encarmine Speartip': 1,
      'Wrath of the Doomed': 1
    },
    DB: {
      'Angelic Inheritors': '3 DP (runs solo, Blood Angels): Friendly BLOOD ANGELS CHARACTER units (including their attached squads) re-roll Hit rolls of 1 and Wound rolls of 1.',
      'Encarmine Speartip': '1 DP (Blood Angels): Friendly Sanguinary Guard units always benefit from Tactical Doctrine (Shoot & Charge after Falling Back) in addition to any other active Combat Doctrine.',
      'Wrath of the Doomed': '1 DP (Blood Angels): Friendly DEATH COMPANY units always have Assault Doctrine active (Advance & Charge), and cannot use Devastator or Tactical Doctrine.'
    },
    units: UNITS,
    weapons: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    INVL: INVL,
    fnp: FNP,
    deepStrike: DEEP_STRIKE,
    V_DIM: V_DIM,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['angelic-inheritors'],
    hooks: {
      isDeathCompanyTethered: isDeathCompanyTethered,
      hasFightsFirst: function (u) {
        return !!(u && (u.name === 'Chief Librarian Mephiston' || u.name === 'The Sanguinor'));
      },
      canAdvanceReroll: function (u) {
        return !!(u && u.name === 'Baal Predator');
      },
      canShootAfterAdvance: function (u) {
        return !!(u && u.name === 'Baal Predator');
      },
      cannotFallBack: function (u, ctx) {
        if (!u || !/\bDeath Company\b/i.test(u.kw || '')) return false;
        return !isDeathCompanyTethered(u, ctx);
      },
      forcesDesperateEscape: function (u, ctx) {
        if (!u || /\b(Monster|Vehicle)\b/i.test(u.kw || '')) return false;
        return U.hasEnemyWithin(u, 2.0, 'Chief Librarian Mephiston', ctx);
      },
      onChargeMod: function (u) {
        return U.hasUnitOrLeader(u, 'Astorath') ? 1 : 0;
      },
      onTargetToughnessMod: function (u) {
        return U.hasUnitOrLeader(u, 'Sanguinary Priest') ? 1 : 0;
      },
      onTargetLdMod: function (u, ctx) {
        if (!u || !ctx) return 0;
        var side = ctx.arm && ctx.arm[u.p];
        if (side && side.f === 'bloodangels' && U.hasFriendlyWithin(u, 12, 'The Sanguinor', ctx, true)) {
          return -1; // Improves Leadership by 1 (e.g. 6+ -> 5+)
        }
        return 0;
      },
      onTargetOcMod: function (u, oc, ctx) {
        if (!u || oc <= 0) return oc;
        if (/\bDeath Company\b/i.test(u.kw || '') && !isDeathCompanyTethered(u, ctx)) {
          return 0;
        }
        return oc;
      },
      onTargetRangeCap: function (att, defU) {
        if (defU && (defU.name === 'Chief Librarian Mephiston' || defU.name === 'The Sanguinor')) return 12;
        return null;
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (!u.freeStratUsed && U.hasUnitOrLeader(u, /^(Commander Dante|Blood Angels Captain|Death Company Captain|Death Company Captain with Jump Pack)$/)) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      }
    }
  }, {
    chapterId: 'bloodangels',
    chapterKeyword: 'Blood Angels',
    addKeywords: 'Imperium, Adeptus Astartes, Blood Angels',
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onBloodAngelsAttackMod
  });

  WH.registerFaction('bloodangels', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
