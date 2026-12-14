// js/factions/necrons.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/necrons.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var DETS = [
    'Awakened Dynasty',
    'Hand of the Dynasty',
    'Canoptek Court',
    'Cursed Legion',
    'Skyshroud Spearhead',
    'Hypercrypt Legion',
    'Obeisance Phalanx',
    'Annihilation Legion',
    'Cryptek Conclave',
    'Starshatter Arsenal'
  ];

  var UNITS = [
    // Epic Heroes
    'Imotekh the Stormlord|100|1|Infantry, Character, Epic Hero, Noble|M5 T5 Sv2+ W6 Ld6+ OC1',
    'Nekrosor Ammentar|195|1|Infantry, Character, Epic Hero, Destroyer Cult|M8 T6 Sv2+ W7 Ld6+ OC2',
    "C'tan Shard of the Nightbringer|305|1|Monster, Character, Epic Hero, Fly|M6 T11 Sv4+ W12 Ld6+ OC4",
    "C'tan Shard of the Void Dragon|300|1|Monster, Character, Epic Hero, Fly|M6 T11 Sv4+ W12 Ld6+ OC4",

    // Characters
    'Overlord|85|1|Infantry, Character, Noble|M5 T5 Sv2+ W6 Ld6+ OC1',
    'Royal Warden|50|1|Infantry, Character|M5 T5 Sv3+ W4 Ld6+ OC1',
    'Technomancer|80|1|Infantry, Character, Cryptek, Fly|M10 T4 Sv4+ W4 Ld6+ OC1',
    'Chronomancer|70|1|Infantry, Character, Cryptek|M5 T4 Sv4+ W4 Ld6+ OC1',
    'Plasmancer|60|1|Infantry, Character, Cryptek|M5 T4 Sv4+ W4 Ld6+ OC1',
    'Skorpekh Lord|90|1|Infantry, Character, Destroyer Cult|M8 T7 Sv3+ W7 Ld6+ OC2',
    'Lokhust Lord|80|1|Mounted, Character, Fly, Destroyer Cult|M8 T6 Sv3+ W6 Ld6+ OC2',
    'Hexmark Destroyer|75|1|Infantry, Character, Destroyer Cult|M8 T5 Sv3+ W5 Ld6+ OC1',

    // Battleline
    'Necron Warriors|85|10|Infantry, Battleline|M5 T4 Sv4+ W1 Ld7+ OC2',
    'Immortals|70|5|Infantry, Battleline|M5 T5 Sv3+ W1 Ld7+ OC2',

    // Infantry
    'Lychguard|80|5|Infantry, Elite|M5 T5 Sv3+ W2 Ld7+ OC1',
    'Skorpekh Destroyers|85|3|Infantry, Elite, Destroyer Cult|M8 T6 Sv3+ W3 Ld7+ OC2',
    'Ophydian Destroyers|85|3|Infantry, Destroyer Cult|M10 T5 Sv4+ W3 Ld7+ OC2',
    'Deathmarks|65|5|Infantry|M5 T5 Sv3+ W1 Ld7+ OC1',
    'Flayed Ones|60|5|Infantry|M5 T4 Sv4+ W1 Ld7+ OC1',

    // Beasts, Swarms & Mounted
    'Canoptek Wraiths|95|3|Beast, Fly, Canoptek|M10 T6 Sv3+ W4 Ld8+ OC2',
    'Canoptek Scarab Swarms|40|3|Swarm, Fly, Canoptek|M10 T2 Sv6+ W4 Ld8+ OC0',
    'Tomb Blades|75|3|Mounted, Fly|M12 T5 Sv3+ W2 Ld7+ OC2',
    'Lokhust Destroyers|80|3|Mounted, Fly, Destroyer Cult|M8 T6 Sv3+ W3 Ld7+ OC2',
    'Lokhust Heavy Destroyers|50|1|Mounted, Fly, Destroyer Cult|M8 T6 Sv3+ W4 Ld7+ OC2',

    // Walkers, Vehicles & Transports
    'Canoptek Reanimator|75|1|Vehicle, Walker, Canoptek|M8 T6 Sv3+ W6 Ld8+ OC3',
    'Canoptek Doomstalker|130|1|Vehicle, Walker, Canoptek|M8 T8 Sv3+ W12 Ld8+ OC4',
    'Ghost Ark|115|1|Vehicle, Transport, Fly|M10 T9 Sv3+ W14 Ld7+ OC3',
    'Doomsday Ark|200|1|Vehicle, Fly|M10 T9 Sv3+ W14 Ld7+ OC5',
    'Monolith|385|1|Vehicle, Titanic, Fly|M8 T13 Sv2+ W22 Ld7+ OC8'
  ].join('\n');

  var WEAPONS = [
    // Epic Heroes & Characters
    'Imotekh the Stormlord|Gauntlet of Fire|r|12|D6|?|5|-1|1|Torrent, Ignores Cover',
    'Imotekh the Stormlord|Staff of the Destroyer (Ranged)|r|18|3|2|6|-3|2|',
    'Imotekh the Stormlord|Staff of the Destroyer (Melee)|m||4|2|6|-3|2|DW',
    'Nekrosor Ammentar|Enmitic disintegrators|r|18|4|2|6|-2|1|PIS SH2 Ignores Cover',
    'Nekrosor Ammentar|Unmaker Gauntlet|m||6|2|10|-3|3|',
    'Nekrosor Ammentar|Blade tail and whip coils|m||6|2|6|-1|1|',
    "C'tan Shard of the Nightbringer|Gaze of death|r|18|D3|2|12|-3|D6+3|BL",
    "C'tan Shard of the Nightbringer|Scythe of the Nightbringer (Strike)|m||6|2|14|-4|D6+2|DW",
    "C'tan Shard of the Nightbringer|Scythe of the Nightbringer (Sweep)|m||14|2|8|-2|2|",
    "C'tan Shard of the Void Dragon|Spear of the Void Dragon (Ranged)|r|12|1|2|12|-3|D6+2|Anti-Vehicle 2+",
    "C'tan Shard of the Void Dragon|Voltaic storm|r|18|D6+3|2|7|-1|2|BL SH2",
    "C'tan Shard of the Void Dragon|Spear of the Void Dragon (Strike)|m||5|2|12|-3|D6+2|Anti-Vehicle 2+",
    "C'tan Shard of the Void Dragon|Spear of the Void Dragon (Sweep)|m||10|2|8|-1|2|",
    'Overlord|Staff of light (Ranged)|r|18|3|2|5|-2|1|',
    "Overlord|Overlord's blade|m||4|2|8|-3|2|DW",
    'Royal Warden|Relic gauss blaster|r|24|2|3|5|-1|2|RF LH HV',
    'Royal Warden|Close combat weapon|m||4|3|5|0|1|',
    'Technomancer|Staff of light (Ranged)|r|18|3|4|5|-2|1|',
    'Technomancer|Staff of light (Melee)|m||3|4|5|-2|1|',
    'Chronomancer|Aeonstave (Ranged)|r|18|D6|4|5|-1|1|BL',
    'Chronomancer|Aeonstave (Melee)|m||3|4|5|-1|1|',
    'Plasmancer|Plasmic lance (Ranged)|r|18|3|4|7|-3|2|',
    'Plasmancer|Plasmic lance (Melee)|m||2|4|7|-3|2|',
    'Skorpekh Lord|Enmitic annihilator|r|18|2|3|6|-1|1|RF',
    'Skorpekh Lord|Hyperphase harvester|m||4|2|10|-3|3|',
    'Skorpekh Lord|Flensing claw|m||4|2|6|-1|1|',
    "Lokhust Lord|Lord's blade|m||4|2|8|-3|2|DW",
    'Hexmark Destroyer|Enmitic disintegrator pistols|r|18|6|2|6|-2|1|PIS Ignores Cover',
    'Hexmark Destroyer|Close combat weapon|m||4|3|5|0|1|',

    // Battleline & Infantry
    'Necron Warriors|Gauss flayer|r|24|1|4|4|0|1|RF LH',
    'Necron Warriors|Close combat weapon|m||1|4|4|0|1|',
    'Immortals|Gauss blaster|r|24|2|3|5|-1|1|LH',
    'Immortals|Close combat weapon|m||2|3|4|0|1|',
    'Lychguard|Hyperphase sword|m||3|3|6|-2|1|',
    'Skorpekh Destroyers|Skorpekh hyperphase weapons|m||4|3|7|-2|2|',
    'Ophydian Destroyers|Ophydian hyperphase weapons|m||5|3|5|-2|2|',
    'Deathmarks|Synaptic disintegrator|r|36|1|3|5|-2|2|HV PREC',
    'Deathmarks|Close combat weapon|m||2|3|4|0|1|',
    'Flayed Ones|Flayer claws|m||4|3|4|-1|1|SH1',

    // Beasts, Swarms & Mounted
    'Canoptek Wraiths|Particle caster|r|12|3|4|5|0|1|PIS DW',
    'Canoptek Wraiths|Vicious claws|m||4|4|6|-1|2|',
    'Canoptek Scarab Swarms|Feeder mandibles|m||6|5|2|0|1|LH',
    'Tomb Blades|Particle beamer|r|18|D6|3|5|0|1|BL DW Ignores Cover',
    'Tomb Blades|Close combat weapon|m||2|4|4|0|1|',
    'Lokhust Destroyers|Gauss cannon|r|24|3|3|5|-2|2|LH',
    'Lokhust Destroyers|Close combat weapon|m||2|3|4|0|1|',
    'Lokhust Heavy Destroyers|Gauss destructor|r|48|1|3|14|-4|6|HV',
    'Lokhust Heavy Destroyers|Close combat weapon|m||2|3|4|0|1|',

    // Walkers & Vehicles
    'Canoptek Reanimator|Atomiser beams|r|12|6|4|6|-2|1|',
    "Canoptek Reanimator|Reanimator's claws|m||4|4|5|0|1|",
    'Canoptek Doomstalker|Doomsday blaster|r|48|D6+1|4|14|-3|3|BL HV',
    'Canoptek Doomstalker|Twin gauss flayer|r|24|1|4|4|0|1|RF LH',
    'Canoptek Doomstalker|Doomstalker limbs|m||3|4|6|0|1|',
    'Ghost Ark|Gauss flayer array (x2)|r|24|10|3|4|0|1|RF LH',
    'Ghost Ark|Armoured bulk|m||3|4|6|0|1|',
    'Doomsday Ark|Doomsday cannon|r|72|D6+1|3|18|-4|4|BL HV',
    'Doomsday Ark|Gauss flayer array (x2)|r|24|10|3|4|0|1|RF LH',
    'Doomsday Ark|Armoured bulk|m||3|4|6|0|1|',
    'Monolith|Death rays (x4)|r|24|4|3|12|-4|D6+1|SH D3',
    'Monolith|Particle whip|r|24|3D6|3|8|-1|2|BL DW',
    'Monolith|Portal of exile|m||6|2|8|-2|3|'
  ].join('\n');

  var INVL = {
    'Imotekh the Stormlord': 4,
    'Nekrosor Ammentar': 4,
    'Overlord': 4,
    'Chronomancer': 4,
    'Skorpekh Lord': 4,
    'Lokhust Lord': 4,
    'Lychguard': 4,
    'Canoptek Wraiths': 4,
    'Tomb Blades': 5,
    "C'tan Shard of the Nightbringer": 4,
    "C'tan Shard of the Void Dragon": 4,
    'Canoptek Doomstalker': 4,
    'Ghost Ark': 4,
    'Doomsday Ark': 4
  };

  var FNP = {
    'Canoptek Reanimator': 4,
    "C'tan Shard of the Nightbringer": 5,
    "C'tan Shard of the Void Dragon": 5
  };

  var AB = {
    'Imotekh the Stormlord': [
      'Grand Strategist: In your Command Phase, gain +1 CP.',
      'Lord of the Storm: Once per battle in your Command Phase, roll 1D6 per enemy within 12": 2\u20135 = D3 MW, 6 = D3+3 MW.'
    ],
    'Nekrosor Ammentar': [
      'Prophet of the Destroyer Madness (6" Aura): Friendly Destroyer Cult units within 6" re-roll Hit rolls of 1.',
      'Nullstone Field Generator: 4+ Invulnerable Save.'
    ],
    'Overlord': [
      'My Will Be Done: Once per battle round, reduce Stratagem CP cost on this unit by 1 CP.',
      'Implacable Resilience: Subtract 1 from incoming Damage allocated to the Overlord (min 1).',
      'Resurrection Orb (default): Once per battle at the end of either Command Phase, reanimate D6 wounds instead of D3.'
    ],
    'Royal Warden': [
      'Adaptive Strategy: Attached unit can Shoot and Charge in a turn in which it Fell Back.',
      'Engrammatic Logic: Once per battle, clear Battle-shock on this unit.'
    ],
    'Technomancer': [
      'Rites of Reanimation: Models in the attached unit gain Feel No Pain 5+.',
      'Technomancer: At the end of your Movement Phase, repair D3 lost wounds on 1 friendly Necrons model within 6".'
    ],
    'Chronomancer': [
      'Timesplinter Mantle: Subtract 1 from incoming Hit rolls against the attached unit.',
      'Chronometron: After shooting in your Shooting Phase, make up to a 5" Normal Move (cannot Charge).'
    ],
    'Plasmancer': [
      'Harbinger of Destruction: Unmodified Hit rolls of 5+ in the attached unit score a Critical Hit.',
      'Living Lightning: Once per Shooting Phase, roll 4D6 against 1 visible enemy within 18" (4+ = 1 MW).'
    ],
    'Skorpekh Lord': [
      'United in Destruction: Attached unit melee weapons gain [LETHAL HITS].',
      'Crimson Harvest: On finishing a Charge move, roll 1D6 vs 1 engaged enemy (2\u20135 = D3 MW, 6 = D3+3 MW).'
    ],
    'Lokhust Lord': [
      'Destroyer Cult: Attached unit ranged attacks score Critical Hits on unmodified 5+.',
      'Driven by Hatred: Re-roll Hit and Wound rolls vs Below Half-strength targets. Equipped with Resurrection Orb.'
    ],
    'Hexmark Destroyer': [
      'Lone Operative (12" targeting cap) & Deep Strike.',
      'Inescapable Death: Fire Overwatch costs -1 CP and hits on unmodified 2+.'
    ],
    'Necron Warriors': [
      'Their Number is Legion: Re-roll Reanimation Protocols dice.'
    ],
    'Immortals': [
      'Implacable Eradication: Re-roll Wound rolls of 1 (or all Wound rolls vs enemies on an Objective).'
    ],
    'Lychguard': [
      'Guardian Protocols: While led by a Character, subtract 1 from incoming Wound rolls when S > T.',
      'Dispersion Shield (default): 4+ Invulnerable Save.'
    ],
    'Skorpekh Destroyers': [
      'Whirling Onslaught: Re-roll melee Hit rolls of 1 (or all melee Hit rolls on the turn this unit charged).',
      'Plasmacyte: Once per battle in the Fight Phase, melee weapons gain [DEVASTATING WOUNDS].'
    ],
    'Ophydian Destroyers': [
      'Deep Strike & Tunnelling Horrors: End of opponent\u2019s turn, if unengaged, burrow into Strategic Reserves.'
    ],
    'Deathmarks': [
      'Deep Strike & [PRECISION] Heavy snipers.'
    ],
    'Flayed Ones': [
      'Infiltrators & Stealth (-1 to incoming ranged Hit rolls).',
      'Flesh Hunger: Melee attacks vs Below Half-strength targets re-roll Wound rolls and Crit Hit on 5+.'
    ],
    'Canoptek Wraiths': [
      'Wraith Form: 4+ Invulnerable Save; may move over enemy models during Normal or Advance moves.'
    ],
    'Canoptek Scarab Swarms': [
      'Chittering Swarm: +1 OC while within 6" of a friendly Cryptek.',
      'Self-Destruction: In the Fight Phase, destroy 1 base to inflict D3 MW (3 MW vs Vehicle) on an engaged enemy.'
    ],
    'Tomb Blades': [
      'Evasion Engrams: After shooting in your Shooting Phase, make up to a 6" move (cannot Charge).'
    ],
    'Lokhust Destroyers': [
      'Hard-wired for Destruction: Ranged attacks vs closest eligible enemy re-roll Hit 1s (all Hits if on an Objective).'
    ],
    'Lokhust Heavy Destroyers': [
      'Optimised for Slaughter: Gauss destructor re-rolls Wound 1s vs Monster/Vehicle; Enmitic re-rolls Wound 1s vs non-Monster/Vehicle.'
    ],
    "C'tan Shard of the Nightbringer": [
      'Necrodermis & Feel No Pain 5+: -1 incoming Damage (min 1); 4+ Invuln & 5+ FNP.',
      'Drain Life: In the Fight Phase, roll 1D6 per enemy within 6" (4+ = D3 MW).'
    ],
    "C'tan Shard of the Void Dragon": [
      'Necrodermis & Feel No Pain 5+: -1 incoming Damage (min 1); 4+ Invuln & 5+ FNP.',
      'Matter Absorption: In Shooting, roll 1D6 vs 1 enemy Vehicle within 12" (2+ = D3 MW & heal equal wounds).'
    ],
    'Canoptek Reanimator': [
      'Feel No Pain 4+.',
      'Nanoscarab Reanimation Beam (3" Aura): Friendly Necrons within 3" heal an extra +D3 wounds whenever Reanimation activates.'
    ],
    'Canoptek Doomstalker': [
      'Sentinel Construct: 4+ Invulnerable Save; Fire Overwatch hits on unmodified 5+ (4+ in Canoptek Court).'
    ],
    'Ghost Ark': [
      'Transport Capacity 11 (Necron Warriors + 1 Infantry Character).',
      'Repair Barge: Once per turn, trigger Reanimation Protocols on 1 friendly Necron Warriors unit within 3".'
    ],
    'Doomsday Ark': [
      'Overwhelming Obliteration: If Stationary this turn, Doomsday Cannon gains [DEVASTATING WOUNDS].'
    ],
    'Monolith': [
      'Deep Strike & Eternity Gate: In Movement, teleport 1 friendly Necrons Infantry unit wholly within 6" and >8" from enemies.'
    ]
  };

  var DB = {
    'Awakened Dynasty': 'Command Protocols: While a Necrons Character leads a unit, add +1 to Hit rolls made by models in that unit.',
    'Hand of the Dynasty': 'Hypermotility Protocols: Necron Warriors and Immortals ranged weapons gain [ASSAULT], and they may Advance and perform Actions.',
    'Canoptek Court': 'Power Matrix: Cryptek and Canoptek units re-roll Hit 1s (or all Hit rolls in your Deployment Zone / on controlled Objectives).',
    'Cursed Legion': 'Destroyer Madness: Destroyer Cult melee weapons gain +2 Strength (+2 melee Strength army-wide after a Destroyer kill/half).',
    'Skyshroud Spearhead': 'Transdimensional Deployment: Tomb Blades gain Deep Strike and +1 to Hit on the turn they arrive from Reserves.',
    'Hypercrypt Legion': 'Hyperphasing: End of opponent\u2019s turn, pick up unengaged Necrons units into Strategic Reserves (1/2/3 by battle size).',
    'Obeisance Phalanx': 'Worthy Foes: Command Phase mark 1 enemy unit; Overlord, Noble & Lychguard units add +1 to Wound against it.',
    'Annihilation Legion': 'Annihilation Protocol: Destroyer Cult & Flayed Ones re-roll Charge rolls (+1 vs Half-strength); Destroyer ranged +1 AP vs closest.',
    'Cryptek Conclave': 'Technosorcerous Augmentations: Cryptek units choose [IGNORES COVER], [ASSAULT], [HEAVY], or [ANTI-INFANTRY 3+] when shooting.',
    'Starshatter Arsenal': 'Relentless Onslaught: +1 to Hit against enemies on Objectives; Vehicle & Mounted ranged weapons gain [ASSAULT].'
  };

  var DET = {
    'Awakened Dynasty': 'Command Protocols',
    'Hand of the Dynasty': 'Hypermotility Protocols',
    'Canoptek Court': 'Power Matrix',
    'Cursed Legion': 'Destroyer Madness',
    'Skyshroud Spearhead': 'Transdimensional Deployment',
    'Hypercrypt Legion': 'Hyperphasing',
    'Obeisance Phalanx': 'Worthy Foes',
    'Annihilation Legion': 'Annihilation Protocol',
    'Cryptek Conclave': 'Technosorcerous Augmentations',
    'Starshatter Arsenal': 'Relentless Onslaught'
  };

  var DPC = {
    'Awakened Dynasty': 3,
    'Starshatter Arsenal': 3,
    'Canoptek Court': 2,
    'Cursed Legion': 2,
    'Hypercrypt Legion': 2,
    'Obeisance Phalanx': 2,
    'Annihilation Legion': 2,
    'Cryptek Conclave': 2,
    'Hand of the Dynasty': 1,
    'Skyshroud Spearhead': 1
  };

  var EPIC = {
    'Imotekh the Stormlord': ['Necron Warriors', 'Immortals', 'Lychguard'],
    'Nekrosor Ammentar': ['Skorpekh Destroyers', 'Ophydian Destroyers'],
    'Overlord': ['Necron Warriors', 'Immortals', 'Lychguard'],
    'Royal Warden': ['Necron Warriors', 'Immortals'],
    'Technomancer': ['Necron Warriors', 'Immortals', 'Canoptek Wraiths'],
    'Chronomancer': ['Necron Warriors', 'Immortals'],
    'Plasmancer': ['Necron Warriors', 'Immortals'],
    'Skorpekh Lord': ['Skorpekh Destroyers'],
    'Lokhust Lord': ['Lokhust Destroyers', 'Lokhust Heavy Destroyers']
  };

  var MAXM = {
    'Necron Warriors': 2,
    'Immortals': 2,
    'Lychguard': 2,
    'Skorpekh Destroyers': 2,
    'Ophydian Destroyers': 2,
    'Deathmarks': 2,
    'Flayed Ones': 2,
    'Canoptek Wraiths': 2,
    'Canoptek Scarab Swarms': 2,
    'Tomb Blades': 2,
    'Lokhust Destroyers': 2,
    'Lokhust Heavy Destroyers': 3
  };

  var SZ = {
    'Necron Warriors': [[10, 85], [20, 190]],
    'Immortals': [[5, 70], [10, 130]],
    'Canoptek Wraiths': [[3, 95], [6, 220]]
  };

  var ALT = {
    'Overlord': {
      sq: [
        {
          n: 'Voidscythe & Resurrection Orb',
          rep: ['Staff of light (Ranged)', "Overlord's blade"],
          w: ['Voidscythe|m||3|3|12|-3|3|DW']
        },
        {
          n: 'Tachyon Arrow & Overlord\u2019s Blade (replaces Orb)',
          rep: ['Staff of light (Ranged)'],
          w: ['Tachyon arrow (One Shot)|r|72|1|2|16|-5|D6+2|HV']
        }
      ]
    },
    'Lokhust Lord': {
      sq: [
        {
          n: 'Staff of Light & Resurrection Orb',
          rep: ["Lord's blade"],
          w: ['Staff of light (Ranged)|r|18|3|2|5|-2|1|', 'Staff of light (Melee)|m||4|2|5|-2|1|']
        }
      ]
    },
    'Necron Warriors': {
      sq: [
        { n: 'Gauss Reapers (12", A2, AP -1)', rep: ['Gauss flayer'], w: ['Gauss reaper|r|12|2|4|4|-1|1|LH'] }
      ]
    },
    'Immortals': {
      sq: [
        { n: 'Tesla Carbines (Assault, Sustained Hits 2)', rep: ['Gauss blaster'], w: ['Tesla carbine|r|24|2|3|5|0|1|Assault SH2'] }
      ]
    },
    'Lychguard': {
      sq: [
        { n: 'Warscythes (no Dispersion Shield 4++)', rep: ['Hyperphase sword'], ninv: true, w: ['Warscythe|m||2|3|8|-3|2|DW'] }
      ]
    },
    'Canoptek Wraiths': {
      sq: [
        {
          n: 'Transdimensional Beamers & Whip Coils',
          rep: ['Particle caster', 'Vicious claws'],
          w: ['Transdimensional beamer|r|12|1|4|4|-2|3|', 'Whip coils|m||8|4|4|0|1|']
        }
      ]
    },
    'Tomb Blades': {
      sq: [
        { n: 'Twin Gauss Blasters', rep: ['Particle beamer'], w: ['Twin gauss blaster|r|24|2|3|5|-1|1|LH Ignores Cover'] },
        { n: 'Twin Tesla Carbines', rep: ['Particle beamer'], w: ['Twin tesla carbine|r|24|2|3|5|0|1|Assault SH2 Ignores Cover'] }
      ]
    },
    'Lokhust Heavy Destroyers': {
      sq: [
        { n: 'Enmitic Exterminator (Anti-Infantry Volume)', rep: ['Gauss destructor'], w: ['Enmitic exterminator|r|36|6|3|6|-1|1|RF HV SH1'] }
      ]
    },
    'Monolith': {
      sq: [
        { n: 'Gauss Flux Arcs (x4)', rep: ['Death rays (x4)'], w: ['Gauss flux arcs (x4)|r|24|12|3|6|-1|1|RF LH'] }
      ]
    }
  };

  var CAP = { 'Ghost Ark': 11 };
  var FDECK = {};
  var V_DIM = {
    'Ghost Ark': { l: 6.0, w: 3.0 },
    'Doomsday Ark': { l: 6.0, w: 3.0 },
    'Monolith': { l: 5.5, w: 5.5 }
  };

  var DEEP_STRIKE = [
    'Hexmark Destroyer',
    'Ophydian Destroyers',
    'Deathmarks',
    "C'tan Shard of the Nightbringer",
    "C'tan Shard of the Void Dragon",
    'Monolith'
  ];

  var INFILTRATORS = ['Flayed Ones'];

  var ROLES = {
    screen: ['Canoptek Scarab Swarms', 'Flayed Ones'],
    artillery: ['Doomsday Ark', 'Canoptek Doomstalker'],
    gunline: [
      'Immortals',
      'Deathmarks',
      'Lokhust Destroyers',
      'Lokhust Heavy Destroyers',
      'Hexmark Destroyer',
      'Royal Warden',
      'Plasmancer',
      'Chronomancer',
      'Lokhust Lord'
    ]
  };

  var AI_ROLE = {
    'Imotekh the Stormlord': 'hybrid',
    'Nekrosor Ammentar': 'melee',
    "C'tan Shard of the Nightbringer": 'melee',
    "C'tan Shard of the Void Dragon": 'melee',
    'Overlord': 'hybrid',
    'Royal Warden': 'gunline',
    'Technomancer': 'hybrid',
    'Chronomancer': 'gunline',
    'Plasmancer': 'gunline',
    'Skorpekh Lord': 'melee',
    'Lokhust Lord': 'gunline',
    'Hexmark Destroyer': 'gunline',
    'Necron Warriors': 'hybrid',
    'Immortals': 'gunline',
    'Lychguard': 'melee',
    'Skorpekh Destroyers': 'melee',
    'Ophydian Destroyers': 'melee',
    'Deathmarks': 'gunline',
    'Flayed Ones': 'screen',
    'Canoptek Wraiths': 'melee',
    'Canoptek Scarab Swarms': 'screen',
    'Tomb Blades': 'hybrid',
    'Lokhust Destroyers': 'gunline',
    'Lokhust Heavy Destroyers': 'artillery',
    'Canoptek Reanimator': 'hybrid',
    'Canoptek Doomstalker': 'artillery',
    'Ghost Ark': 'transport',
    'Doomsday Ark': 'artillery',
    'Monolith': 'hybrid'
  };

  var ARMYRULE = {
    t: 'Reanimation Protocols',
    d: 'At the end of your Command Phase, each friendly Necrons unit on the battlefield activates its Reanimation Protocols and heals D3 wounds (11e 02.02.04: heals damaged models first, then revives destroyed models at 1 W in Coherency and continues healing multi-wound revived models). Click any glowing green Necron unit on the board to inspect and roll its Reanimation!',
    l: [
      ['Their Number is Legion (Warriors)', 'Necron Warriors automatically re-roll low Reanimation Protocols dice.'],
      ['Nanoscarab Beam (Canoptek Reanimator)', 'Friendly Necrons units within 3" heal an extra +D3 wounds whenever Reanimation activates.'],
      ['Resurrection Orb (Overlord / Lokhust Lord)', 'Once per battle (end of either Command Phase), reanimate D6 wounds instead of D3.']
    ]
  };

  /* ---- Helpers ---- */

  function necronsRadius(kw, nm) {
    if (nm === "C'tan Shard of the Void Dragon") return 1.57;
    if (nm === 'Canoptek Doomstalker') return 1.77;
    if (/^(Skorpekh Lord|Lokhust Lord|Lokhust Destroyers|Lokhust Heavy Destroyers|Canoptek Reanimator|C'tan Shard of the Nightbringer)$/.test(nm || '')) return 1.18;
    if (/^(Technomancer|Skorpekh Destroyers|Ophydian Destroyers|Canoptek Wraiths|Hexmark Destroyer|Nekrosor Ammentar)$/.test(nm || '')) return 0.98;
    if (/^(Imotekh the Stormlord|Overlord|Canoptek Scarab Swarms|Tomb Blades)$/.test(nm || '')) return 0.79;
    if (/Titanic/.test(kw || '')) return 2.75;
    if (/Vehicle|Transport|Walker/.test(kw || '')) return 1.5;
    return 0.63;
  }

  function isLedByChar(u) {
    return !!(u && u.ldr && (u.models || []).some(function (m) { return m.ld && m.placed !== false; }));
  }

  function hasResOrbEquipped(u) {
    if (!u || u.resOrbUsed) return false;
    if ((u.wps || []).some(function (w) { return /Tachyon arrow/i.test(w.n || ''); })) return false;
    if (u.name === 'Overlord' || u.name === 'Lokhust Lord') return true;
    return !!((u.ldr === 'Overlord' || u.ldr === 'Lokhust Lord') && isLedByChar(u));
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    onCommandPhaseCp: function (p, ctx) {
      return ((ctx && ctx.units) || []).some(function (z) {
        return z.p === p && z.status === 'placed' && (z.name === 'Imotekh the Stormlord' || z.ldr === 'Imotekh the Stormlord');
      }) ? 1 : 0;
    },

    canEmbark: function (u, tr) {
      if (!u || !tr) return false;
      if (tr.name === 'Ghost Ark') {
        if (u.name === 'Necron Warriors' && (u.models || []).length <= 11) return true;
        return /Infantry/i.test(u.kw || '') && /Character/i.test(u.kw || '') && (u.models || []).length <= 1;
      }
      return /Infantry/i.test(u.kw || '') && !/Mounted/i.test(u.kw || '');
    },

    hasDeepStrike: function (u, ctx) {
      if (!u) return false;
      if (DEEP_STRIKE.indexOf(u.name) >= 0) return true;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return !!(U.isFaction(A, 'necrons') && U.hasDet(A, 'Skyshroud Spearhead') && u.name === 'Tomb Blades');
    },

    onTargetRangeCap: function (attacker, target) {
      return target && target.name === 'Hexmark Destroyer' ? 12 : null;
    },

    onFnpMod: function (u) {
      if (!u) return null;
      if (u.name === 'Canoptek Reanimator') return 4;
      if (/^C'tan Shard/.test(u.name || '')) return 5;
      if (u.ldr === 'Technomancer' && isLedByChar(u)) return 5;
      return null;
    },

    onTargetOcMod: function (u, oc, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (u && U.isFaction(A, 'necrons') && u.name === 'Canoptek Scarab Swarms' &&
          U.hasFriendlyWithin(u, 6, function (z) { return /Cryptek/i.test(z.kw || ''); }, ctx, false)) {
        return oc + 1;
      }
      return oc;
    },

    canMoveThroughEnemies: function (u, ctx) {
      return !!(u && u.name === 'Canoptek Wraiths' && ctx && ctx.phase === 'Movement');
    },

    canShootAfterAdvance: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(A, 'necrons') || !u) return false;
      if (U.hasDet(A, 'Hand of the Dynasty') && /^(Necron Warriors|Immortals)$/.test(u.name || '')) return true;
      return !!(U.hasDet(A, 'Starshatter Arsenal') && /Vehicle|Mounted/i.test(u.kw || ''));
    },

    canShootAfterFallBack: function (u) {
      return !!(u && (u.name === 'Royal Warden' || (u.ldr === 'Royal Warden' && isLedByChar(u))));
    },

    canChargeAfterFallBack: function (u) {
      return !!(u && (u.name === 'Royal Warden' || (u.ldr === 'Royal Warden' && isLedByChar(u))));
    },

    canChargeReroll: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return !!(u && U.isFaction(A, 'necrons') && U.hasDet(A, 'Annihilation Legion') &&
        (/Destroyer Cult/i.test(u.kw || '') || u.name === 'Flayed Ones'));
    },

    onChargeMod: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (u && U.isFaction(A, 'necrons') && U.hasDet(A, 'Annihilation Legion') &&
          (/Destroyer Cult/i.test(u.kw || '') || u.name === 'Flayed Ones') &&
          U.hasEnemyWithin(u, 12, function (e) { return U.isBelowHalf(e, ctx); }, ctx)) {
        return 1;
      }
      return 0;
    },

    onStratCost: function (p, u, cost, ctx, stratCode) {
      var side = ctx && ctx.arm && ctx.arm[p];
      if (!U.isFaction(side, 'necrons') || !u || u.p !== p || cost <= 0) return 0;
      var round = U.roundOf ? U.roundOf(ctx) : ((ctx && ctx.bt && ctx.bt.round) || 1);
      if (stratCode === 'ow' && u.name === 'Hexmark Destroyer' && u.hexOwRound !== round) return -1;
      if ((u.name === 'Overlord' || (u.ldr === 'Overlord' && isLedByChar(u))) && side.mwbdRound !== round) return -1;
      return 0;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uNec = U.isFaction(uSide, 'necrons');
      var tNec = U.isFaction(tSide, 'necrons');
      if (!uNec && !tNec) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var dmin = U.unitDist(u, t, ctx);
      var curT = U.tNo(ctx);
      S.critHit = R.critHit || 6;

      if (uNec) {
        var led = isLedByChar(u);
        var tOnObj = U.unitOnObj(t, ctx);

        // Detachment Rules
        if (U.hasDet(uSide, 'Awakened Dynasty') && led) {
          S.hm += 1;
          S.ch.push(['ok', 'Command Protocols (Awakened Dynasty): +1 to Hit while led by a Character.']);
        }
        if (sh && U.hasDet(uSide, 'Hand of the Dynasty') && /^(Necron Warriors|Immortals)$/.test(u.name || '')) {
          S.kx = ((S.kx || '') + ' Assault').trim();
        }
        if (U.hasDet(uSide, 'Starshatter Arsenal')) {
          if (tOnObj) {
            S.hm += 1;
            S.ch.push(['ok', 'Relentless Onslaught (Starshatter Arsenal): +1 to Hit vs enemy on Objective.']);
          }
          if (sh && /Vehicle|Mounted/i.test(u.kw || '')) S.kx = ((S.kx || '') + ' Assault').trim();
        }
        if (U.hasDet(uSide, 'Canoptek Court') && /Canoptek|Cryptek/i.test(u.kw || '')) {
          if (U.unitOnObj(u, ctx) || uSide.powerMatrixNml) {
            S.rha = true;
            S.ch.push(['ok', 'Power Matrix (Canoptek Court): re-roll all Hit rolls.']);
          } else {
            S.r1 = true;
            S.ch.push(['ok', 'Power Matrix (Canoptek Court): re-roll Hit rolls of 1.']);
          }
        }
        if (me && U.hasDet(uSide, 'Cursed Legion') &&
            (/Destroyer Cult/i.test(u.kw || '') || (uSide.cursedFrenzyTurn === curT && !/Monster|Titanic/i.test(u.kw || '')))) {
          S.S = (S.S || w.S || 4) + 2;
          if (ctx.wnf) S.wn = ctx.wnf(S.S, S.T);
          S.cw.push(['ok', 'Destroyer Madness (Cursed Legion): +2 Strength in melee.']);
        }
        if (sh && U.hasDet(uSide, 'Skyshroud Spearhead') && u.name === 'Tomb Blades' && u.arrivedThisTurn) {
          S.hm += 1;
          S.ch.push(['ok', 'Transdimensional Deployment (Skyshroud Spearhead): +1 to Hit on arrival turn.']);
        }
        if (U.hasDet(uSide, 'Obeisance Phalanx') && (uSide.worthyFoeId === t.id || (t.worthyFoeBy && t.worthyFoeBy.p === u.p && t.worthyFoeBy.n === curT)) &&
            /Overlord|Noble|Lychguard/i.test((u.name || '') + ' ' + (u.ldr || '') + ' ' + (u.kw || ''))) {
          S.wm += 1;
          S.cw.push(['ok', 'Worthy Foes (Obeisance Phalanx): +1 to Wound vs marked enemy.']);
        }
        if (sh && U.hasDet(uSide, 'Cryptek Conclave') && /Cryptek/i.test(u.kw || '')) {
          var aug = u.cryptekAug || uSide.cryptekAug || 'ignores_cover';
          if (aug === 'ignores_cover') U.stripCover(S, 'Technosorcerous Augmentations: [IGNORES COVER].');
          else if (aug === 'anti_inf' && /Infantry/i.test(t.kw || '')) {
            S.anti = S.anti ? Math.min(S.anti, 3) : 3;
            S.cw.push(['ok', 'Technosorcerous Augmentations: [ANTI-INFANTRY 3+].']);
          } else if (aug === 'heavy' && !(u.mv && u.mv.moved) && !u.arrivedThisTurn) {
            S.hm += 1;
            S.ch.push(['ok', 'Technosorcerous Augmentations: [HEAVY] (+1 Hit stationary).']);
          } else if (aug === 'assault') {
            S.kx = ((S.kx || '') + ' Assault').trim();
          }
        }
        if (sh && U.hasDet(uSide, 'Annihilation Legion') && /Destroyer Cult/i.test(u.kw || '') && U.isClosestEligible(u, t, dmin, ctx)) {
          S.ap += 1;
          S.cs.push(['bad', 'Annihilation Protocol: +1 AP vs closest eligible target.']);
        }

        // Leader & Unit Datasheet Abilities
        if (U.hasUnitOrLeader(u, 'Plasmancer')) {
          S.critHit = Math.min(S.critHit, 5);
          S.ch.push(['ok', 'Harbinger of Destruction (Plasmancer): Critical Hits on unmodified 5+.']);
        }
        if (U.hasUnitOrLeader(u, 'Lokhust Lord')) {
          if (sh) {
            S.critHit = Math.min(S.critHit, 5);
            S.ch.push(['ok', 'Destroyer Cult (Lokhust Lord): ranged Critical Hits on unmodified 5+.']);
          }
          if (U.isBelowHalf(t, ctx)) {
            S.rha = true; S.wra = true;
            S.ch.push(['ok', 'Driven by Hatred (Lokhust Lord): full Hit & Wound re-rolls vs Half-strength target.']);
          }
        }
        if (me && U.hasUnitOrLeader(u, 'Skorpekh Lord')) {
          S.lh = true;
          S.ch.push(['ok', 'United in Destruction (Skorpekh Lord): melee weapons gain [LETHAL HITS].']);
        }
        if (/Destroyer Cult/i.test(u.kw || '') && U.hasFriendlyWithin(u, 6, 'Nekrosor Ammentar', ctx, false)) {
          S.r1 = true;
          S.ch.push(['ok', 'Prophet of the Destroyer Madness (Ammentar 6"): re-roll Hit rolls of 1.']);
        }
        if (u.name === 'Immortals') {
          if (tOnObj) {
            S.wra = true;
            S.cw.push(['ok', 'Implacable Eradication (Immortals): re-roll ALL Wound rolls vs enemy on Objective.']);
          } else {
            S.wr1 = true;
            S.cw.push(['ok', 'Implacable Eradication (Immortals): re-roll Wound rolls of 1.']);
          }
        }
        if (me && u.name === 'Skorpekh Destroyers') {
          if (u.chg) {
            S.rha = true;
            S.ch.push(['ok', 'Whirling Onslaught (Charged): re-roll all melee Hit rolls.']);
          } else {
            S.r1 = true;
            S.ch.push(['ok', 'Whirling Onslaught: re-roll melee Hit rolls of 1.']);
          }
          if (u.plasmacyteTurn === curT) {
            S.dw = true;
            S.cw.push(['ok', 'Plasmacyte Infused: melee weapons gain [DEVASTATING WOUNDS]!']);
          }
        }
        if (sh && u.name === 'Lokhust Destroyers' && U.isClosestEligible(u, t, dmin, ctx)) {
          if (tOnObj) {
            S.rha = true;
            S.ch.push(['ok', 'Hard-wired for Destruction: re-roll all Hit rolls vs closest target on Objective.']);
          } else {
            S.r1 = true;
            S.ch.push(['ok', 'Hard-wired for Destruction: re-roll Hit rolls of 1 vs closest target.']);
          }
        }
        if (sh && u.name === 'Lokhust Heavy Destroyers') {
          var isMV = /Monster|Vehicle/i.test(t.kw || '');
          if ((/Gauss destructor/i.test(w.n || '') && isMV) || (/Enmitic exterminator/i.test(w.n || '') && !isMV)) {
            S.wr1 = true;
            S.cw.push(['ok', 'Optimised for Slaughter: re-roll Wound rolls of 1.']);
          }
        }
        if (sh && u.name === 'Doomsday Ark' && /Doomsday cannon/i.test(w.n || '') &&
            !(u.mv && u.mv.moved) && !u.arrivedThisTurn) {
          S.dw = true;
          S.cw.push(['ok', 'Overwhelming Obliteration (Stationary): Doomsday Cannon gains [DEVASTATING WOUNDS]!']);
        }
        if (me && u.name === 'Flayed Ones' && U.isBelowHalf(t, ctx)) {
          S.wra = true;
          S.critHit = Math.min(S.critHit, 5);
          S.ch.push(['ok', 'Flesh Hunger: Crit Hits 5+ & re-roll Wounds vs Below Half-strength target.']);
        }
        if (S.ow && u.name === 'Hexmark Destroyer') {
          S.owMin = 2;
          S.ch.push(['ok', 'Inescapable Death (Hexmark): Fire Overwatch hits on unmodified 2+!']);
        }
        if (S.ow && u.name === 'Canoptek Doomstalker') {
          S.owMin = U.hasDet(uSide, 'Canoptek Court') ? 4 : 5;
          S.ch.push(['ok', 'Sentinel Construct (Doomstalker): Fire Overwatch hits on unmodified ' + S.owMin + '+.']);
        }
      }

      if (tNec) {
        var tLed = isLedByChar(t);
        if (t.name === 'Chronomancer' || (t.ldr === 'Chronomancer' && tLed)) {
          S.hm -= 1;
          S.ch.push(['bad', 'Timesplinter Mantle (Chronomancer): -1 to incoming Hit rolls.']);
        }
        if (sh && t.name === 'Flayed Ones') {
          S.hasStealth = true;
          if (!S.cannotHaveCover) S.cv = 1;
          S.ch.push(['bad', 'Stealth (Flayed Ones): Benefit of Cover (-1 BS) vs ranged attacks.']);
        }
        if (t.name === 'Lychguard' && tLed && S.S > S.T) {
          S.wm -= 1;
          S.cw.push(['bad', 'Guardian Protocols (Lychguard + Character): -1 to incoming Wound rolls (S > T).']);
        }
        if (/^C'tan Shard/.test(t.name || '')) {
          S.dmgMod = (S.dmgMod || 0) - 1;
          S.cs.push(['ok', "Necrodermis (C'tan Shard): -1 incoming Damage (min 1)."]);
        } else if (t.name === 'Overlord' || (R.lo && t.ldr === 'Overlord')) {
          S.dmgMod = (S.dmgMod || 0) - 1;
          S.cs.push(['ok', 'Implacable Resilience (Overlord): -1 incoming Damage (min 1).']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  /* ---- Register Faction & Fallback AI Profiles ---- */

  WH.registerFaction('necrons', {
    name: 'Necrons',
    dets: DETS,
    units: UNITS,
    weapons: WEAPONS,
    INVL: INVL,
    FNP: FNP,
    fnp: FNP,
    AB: AB,
    DB: DB,
    DET: DET,
    DPC: DPC,
    EPIC: EPIC,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    CAP: CAP,
    FDECK: FDECK,
    V_DIM: V_DIM,
    ARMYRULE: ARMYRULE,
    radiusFn: necronsRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  U.registerProfiles('necrons', 'undying-phalanx', {
    'undying-phalanx': {
      label: 'Undying Phalanx (Awakened Dynasty / Silver Tide)',
      preferredDetachments: ['Awakened Dynasty', 'Hand of the Dynasty', 'Obeisance Phalanx'],
      roleWeights: { hybrid: 1.45, gunline: 1.35, melee: 1.3, artillery: 1.2, screen: 1.15, transport: 1.2, aircraft: 0.9 },
      advanceBias: 1.05,
      stageInCover: 1.25,
      objectiveBias: 1.5
    },
    'canoptek-matrix': {
      label: 'Canoptek Power Matrix (Wraiths, Doomstalkers & Crypteks)',
      preferredDetachments: ['Canoptek Court', 'Cryptek Conclave', 'Starshatter Arsenal'],
      roleWeights: { artillery: 1.45, gunline: 1.4, melee: 1.35, hybrid: 1.3, screen: 1.2, transport: 1.0, aircraft: 0.9 },
      advanceBias: 1.0,
      stageInCover: 1.3,
      objectiveBias: 1.55
    },
    'destroyer-annihilation': {
      label: 'Destroyer Cult Onslaught (Annihilation & Cursed Legion)',
      preferredDetachments: ['Annihilation Legion', 'Cursed Legion', 'Hypercrypt Legion', 'Skyshroud Spearhead'],
      roleWeights: { melee: 1.55, gunline: 1.35, hybrid: 1.25, artillery: 1.15, screen: 1.15, transport: 0.9, aircraft: 0.9 },
      advanceBias: 1.35,
      stageInCover: 1.15,
      objectiveBias: 1.3
    }
  }, true);

  /* ============================================================================
   * SHARED 11E REANIMATION PROTOCOLS ENGINE & CLICK-TO-INSPECT BOARD HALOS
   * ============================================================================ */

  function bgMaxCount(u) {
    if (!u) return 1;
    var hasLd = isLedByChar(u);
    return Math.max(0, (u.n || 1) - (hasLd ? (u.ln || 0) : 0));
  }

  function modelMaxW(u, m) {
    var R = WH.rules || {};
    if (m && m.mx != null) return m.mx;
    if (m && m.ld && u.lst) {
      var mw = /W(\d+)/.exec(u.lst);
      if (mw) return +mw[1];
    }
    return R.Wof ? R.Wof(u, m ? m.j : 0) : 1;
  }

  function curTurnOf(ctx) {
    var R = WH.rules || {};
    return R.tNo ? R.tNo(ctx) : ((ctx && typeof ctx.tNo === 'number') ? ctx.tNo : 0);
  }

  function getReanimInfo(u, state, ctx) {
    var curT = curTurnOf(ctx);
    if (!u || u.status !== 'placed' || !(u.models && u.models.length)) {
      return { eligible: false, needsReanim: false, doneThisTurn: false, missingModels: 0, woundsLost: 0 };
    }
    var bgMax = bgMaxCount(u);
    var bgAlive = u.models.filter(function (m) { return !m.ld && m.placed !== false; }).length;
    var missingModels = Math.max(0, bgMax - bgAlive);
    var woundsLost = 0;
    u.models.forEach(function (m) {
      if (m.placed === false) return;
      var mx = modelMaxW(u, m);
      var cw = m.w != null ? m.w : mx;
      if (cw < mx) woundsLost += (mx - cw);
    });
    var needsReanim = missingModels > 0 || woundsLost > 0;
    var doneThisTurn = u.reanimTurn === curT;
    var R0 = WH.rules || {};
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var hasBeam = units.some(function (z) {
      return z && z.p === u.p && z.id !== u.id && z.status === 'placed' && z.name === 'Canoptek Reanimator' &&
        (R0.edU ? R0.edU(u, z, ctx) : 99) <= 3 + 1e-9;
    });
    var side = (ctx && ctx.arm && ctx.arm[u.p]) || (state && state.arm && state.arm[u.p]) || {};
    var orbReady = hasResOrbEquipped(u) && side.resOrbUsedTurn !== curT;
    var rerolls = u.name === 'Necron Warriors';
    var formula = (orbReady ? 'D3 (or D6 Orb)' : 'D3') +
      (hasBeam ? ' + D3 Beam' : '') +
      (rerolls ? ' [re-roll]' : '');

    return {
      eligible: true,
      needsReanim: needsReanim,
      doneThisTurn: doneThisTurn,
      missingModels: missingModels,
      woundsLost: woundsLost,
      bgAlive: bgAlive,
      bgMax: bgMax,
      totalAlive: u.models.length,
      totalMax: bgMax + (isLedByChar(u) ? (u.ln || 1) : 0),
      hasBeam: hasBeam,
      orbReady: orbReady,
      rerolls: rerolls,
      formula: formula,
      report: (u.reanimReport && u.reanimReport.tNo === curT) ? u.reanimReport : null
    };
  }

  function findReviveSpot(u, tpl, workingModels, ctx) {
    var G = WH.geometry || {}, R = WH.rules || {};
    var B = (ctx && ctx.board) || { W: 44, H: 44 };
    var T = (ctx && ctx.terrain) || { obj: [], ruin: [], crater: [], wall: [], tunnel: [] };
    var r = (G.rOf ? G.rOf(tpl) : tpl.r) || 0.63;
    var ownIds = new Set(workingModels.map(function (m) { return m.id; }));
    var allModels = (ctx && ctx.all) || [];
    var staticOthers = allModels.filter(function (o) { return o.placed !== false && !ownIds.has(o.id); });
    var enemyModels = staticOthers.filter(function (o) { return o.p !== u.p; });
    var alreadyEngIds = new Set(
      (R.engU ? R.engU(u, ctx) : []).reduce(function (acc, eu) {
        (eu.models || []).forEach(function (em) { acc.push(em.id); });
        return acc;
      }, [])
    );

    var anchors = workingModels.filter(function (m) { return !m.ld && m.placed !== false; });
    if (!anchors.length) anchors = workingModels.filter(function (m) { return m.placed !== false; });
    var dists = [2 * r + 0.14, 2 * r + 0.42, 1.55, 1.9];

    for (var pass = 0; pass < 2; pass++) {
      if (pass === 1 && !alreadyEngIds.size) break;
      for (var ai = 0; ai < anchors.length; ai++) {
        var an = anchors[ai];
        for (var di = 0; di < dists.length; di++) {
          var dd = dists[di];
          for (var deg = 0; deg < 360; deg += 20) {
            var radA = deg * Math.PI / 180;
            var cand = { x: Math.round((an.x + Math.cos(radA) * dd) * 100) / 100, y: Math.round((an.y + Math.sin(radA) * dd) * 100) / 100, r: r };
            if (cand.x < r || cand.x > B.W - r || cand.y < r || cand.y > B.H - r) continue;
            if (G.hitW && G.hitW(cand, cand, r, T)) continue;
            if (staticOthers.concat(workingModels).some(function (o) { return G.ovl && G.ovl(o, cand); })) continue;
            var badEr = enemyModels.some(function (em) {
              if (!G.inER || !G.inER(em, cand)) return false;
              return pass === 0 ? true : !alreadyEngIds.has(em.id);
            });
            if (badEr) continue;
            if (G.coh && !G.coh(workingModels.concat([cand])).ok) continue;
            return cand;
          }
        }
      }
    }
    return null;
  }

  function reanimateUnit11e(u, state, ctx, actions, opts) {
    var o = opts || {};
    var R = WH.rules || {};
    if (!u || u.status !== 'placed' || !(u.models && u.models.length)) return null;

    var curT = curTurnOf(ctx);
    var info = getReanimInfo(u, state, ctx);
    var useOrb = !!(o.useResOrb && info.orbReady);
    var r6Fn = function () { return R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6)); };
    var d3Fn = function () { return Math.ceil(r6Fn() / 2); };

    var baseRoll = useOrb ? r6Fn() : d3Fn();
    var rerolledFrom = null;
    if (info.rerolls && (useOrb ? baseRoll <= 3 : baseRoll === 1)) {
      rerolledFrom = baseRoll;
      baseRoll = useOrb ? r6Fn() : d3Fn();
    }

    var beamRoll = null, beamRerolledFrom = null;
    if (info.hasBeam) {
      beamRoll = d3Fn();
      if (info.rerolls && beamRoll === 1) {
        beamRerolledFrom = beamRoll;
        beamRoll = d3Fn();
      }
    }

    var flatBonus = (o.flatBonus || 0) + (o.undyingLegions && isLedByChar(u) ? 1 : 0);
    var pool = baseRoll + (beamRoll || 0) + flatBonus;

    var working = u.models.map(function (m) {
      var mx = modelMaxW(u, m);
      return Object.assign({}, m, { w: m.w != null ? m.w : mx, mx: mx });
    });

    var bgMax = bgMaxCount(u);
    var bgWMax = R.Wof ? R.Wof(u, 0) : 1;
    var bgPool = working.filter(function (m) { return !m.ld; });
    var tpl = bgPool[0] || Object.assign({}, working[0], { ld: false, r: necronsRadius(u.bgk || u.kw || '', u.name), mx: bgWMax });
    var usedIds = new Set(working.map(function (m) { return m.id; }));
    var nextReviveId = function () {
      for (var j = 0; j < 60; j++) {
        var cid = u.id + '-m' + j;
        if (!usedIds.has(cid)) { usedIds.add(cid); return { id: cid, j: j }; }
      }
      var fb = u.id + '-rp' + curT + '_' + usedIds.size;
      usedIds.add(fb);
      return { id: fb, j: usedIds.size };
    };

    var healedW = 0, revivedCount = 0;
    var revivedIds = [], healedIds = [];

    for (var step = 0; step < pool; step++) {
      var woundedBg = working.find(function (m) { return !m.ld && m.w < m.mx; });
      var woundedAny = woundedBg || working.find(function (m) { return m.w < m.mx; });
      if (woundedAny) {
        woundedAny.w += 1;
        healedW += 1;
        if (healedIds.indexOf(woundedAny.id) < 0) healedIds.push(woundedAny.id);
        continue;
      }
      var curBgCnt = working.filter(function (m) { return !m.ld; }).length;
      if (curBgCnt >= bgMax) break;
      var spot = findReviveSpot(u, tpl, working, ctx);
      if (!spot) break;
      var idObj = nextReviveId();
      var revivedM = Object.assign({}, tpl, {
        id: idObj.id,
        j: idObj.j,
        n: u.name + ' ' + (idObj.j + 1),
        ld: false,
        placed: true,
        x: spot.x,
        y: spot.y,
        r: spot.r,
        w: 1,
        mx: bgWMax
      });
      working.push(revivedM);
      revivedCount += 1;
      revivedIds.push(revivedM.id);
    }

    var diceParts = [
      (useOrb ? 'D6 Orb: ' : 'D3: ') + (rerolledFrom != null ? (rerolledFrom + '\u2192' + baseRoll) : baseRoll)
    ];
    if (beamRoll != null) {
      diceParts.push('+D3 Beam: ' + (beamRerolledFrom != null ? (beamRerolledFrom + '\u2192' + beamRoll) : beamRoll));
    }
    if (flatBonus > 0) diceParts.push('+' + flatBonus);

    var report = {
      tNo: curT,
      source: o.sourceLabel || (useOrb ? 'Resurrection Orb' : 'Reanimation Protocols'),
      pool: pool,
      baseRoll: baseRoll,
      beamRoll: beamRoll,
      flatBonus: flatBonus,
      diceText: diceParts.join(' '),
      healedW: healedW,
      revivedCount: revivedCount,
      revivedIds: revivedIds,
      healedIds: healedIds
    };

    u.models = working;
    if (!o.keepCmdAvail) u.reanimTurn = curT;
    u.reanimReport = report;
    if (useOrb) {
      u.resOrbUsed = true;
      var sideNow = (ctx && ctx.arm && ctx.arm[u.p]) || (state && state.arm && state.arm[u.p]);
      if (sideNow) sideNow.resOrbUsedTurn = curT;
      if (actions && actions.upd) actions.upd(u.p, function (x) { return Object.assign({}, x, { resOrbUsedTurn: curT }); });
    }

    if (actions && actions.patchU) {
      actions.patchU(u.id, function (x) {
        return Object.assign({}, x, {
          models: working,
          reanimTurn: o.keepCmdAvail ? x.reanimTurn : curT,
          reanimReport: report,
          resOrbUsed: useOrb ? true : x.resOrbUsed
        });
      });
    }

    var summary = 'Player ' + (u.p ? 'B' : 'A') + ': ' + report.source + ' on ' + u.label +
      ' [' + report.diceText + ' = ' + pool + ' W] \u2192 ' +
      (revivedCount || healedW
        ? (revivedCount + ' model(s) risen, ' + healedW + ' wound(s) healed!')
        : 'at full capacity (or no coherency space).');

    if (actions && actions.say) actions.say(summary);
    if (actions && actions.setMsg && !o.silentMsg) actions.setMsg('\u2714 ' + summary);
    return report;
  }

  function describeUnitReanimBanner(u, state, ctx) {
    var info = getReanimInfo(u, state, ctx);
    if (!info.eligible) return u.label + ': not on battlefield.';
    if (info.report) {
      return '\u2714 ' + u.label + ' \u2014 Reanimated (' + info.report.source + '): [' + info.report.diceText + ' = ' + info.report.pool + ' W] \u2192 ' +
        info.report.revivedCount + ' model(s) risen, ' + info.report.healedW + ' W healed (' + info.totalAlive + '/' + info.totalMax + ' models).';
    }
    if (info.needsReanim) {
      var lossParts = [];
      if (info.missingModels > 0) lossParts.push(info.missingModels + ' destroyed');
      if (info.woundsLost > 0) lossParts.push(info.woundsLost + ' W lost on damaged model(s)');
      return '\u26a1 ' + u.label + ' \u2014 READY TO REANIMATE (' + lossParts.join(', ') + ')! Rolls ' + info.formula + '. Click Activate Reanimation on the right!';
    }
    return '\u25cf ' + u.label + ' \u2014 At Full Strength (' + info.totalAlive + '/' + info.totalMax + ' models, all wounds full).';
  }

  var _phaseStartCounts = {};
  var _cmdSkipRemindedKey = '';

  function renderReanimInspector(params, opts) {
    var React = global.React;
    if (!React || !global.htm) return null;
    var html = global.htm.bind(React.createElement);
    var Shared = (WH.ui && WH.ui.shared) || {};
    var p = Shared.unpack ? Shared.unpack(params) : params;
    var state = p.state || {}, ctx = p.ctx || {}, actions = p.actions || {};
    var o = opts || {};
    var arm = ctx.arm || state.arm || [];
    var ap = state.ap != null ? state.ap : ctx.ap;
    var pIdx = o.playerIdx != null ? o.playerIdx : ap;
    var side = arm[pIdx] || {};
    if (side.f !== 'necrons') return null;

    var units = ctx.units || state.units || [];
    var phase = state.phase || ctx.phase || 'Command';
    var curT = curTurnOf(ctx);
    var isMyCmd = phase === 'Command' && ap === pIdx && !(state.ai && pIdx === 1);

    var placedNec = units.filter(function (u) {
      return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length;
    });

    var readyList = [], doneList = [], fullList = [];
    placedNec.forEach(function (u) {
      var inf = getReanimInfo(u, state, ctx);
      if (inf.report) doneList.push({ u: u, inf: inf });
      else if (inf.needsReanim) readyList.push({ u: u, inf: inf });
      else fullList.push({ u: u, inf: inf });
    });

    var focusedU = state.mu ? placedNec.find(function (u) { return u.id === state.mu; }) : null;
    var focusedInf = focusedU ? getReanimInfo(focusedU, state, ctx) : null;
    var imotekh = isMyCmd ? placedNec.find(function (u) { return u.name === 'Imotekh the Stormlord' || u.ldr === 'Imotekh the Stormlord'; }) : null;
    var enemiesPlaced = units.filter(function (e) { return e.p !== pIdx && e.status === 'placed' && (e.models || []).length; });

    var renderCard = function (u, inf, isFocused) {
      var borderCol = inf.report ? '#5fd186' : (inf.needsReanim ? '#00e676' : 'var(--line)');
      return html`<div key=${'rp_' + u.id + (isFocused ? '_foc' : '')}
        className="step"
        style=${{
          borderLeft: (isFocused ? '5px' : '3px') + ' solid ' + borderCol,
          outline: isFocused ? '2px solid #00e676' : 'none',
          margin: '5px 0',
          cursor: 'pointer'
        }}
        onClick=${function () {
          if (actions.setMu) actions.setMu(u.id);
          if (actions.setMsg) actions.setMsg(describeUnitReanimBanner(u, state, ctx));
        }}>
        <div className="row" style=${{ alignItems: 'center' }}>
          <b>${isFocused ? '\u25b6 ' : ''}${u.label}</b>
          <span className=${'chip' + ((inf.needsReanim || inf.report) ? ' y' : '')} style=${{ padding: '1px 6px', fontWeight: 700 }}>
            ${inf.report
              ? ('\u2714 +' + inf.report.pool + ' W')
              : inf.needsReanim
                ? ('\u26a1 ' + inf.formula)
                : ('Full ' + inf.totalAlive + '/' + inf.totalMax)}
          </span>
        </div>
        <small className="mute" style=${{ display: 'block', marginTop: '2px' }}>
          Models: ${inf.totalAlive}/${inf.totalMax}
          ${inf.missingModels ? (' (' + inf.missingModels + ' destroyed)') : ''}
          ${inf.woundsLost ? (' \u00b7 ' + inf.woundsLost + ' W lost on damaged model') : ''}
          ${inf.hasBeam ? ' \u00b7 Nanoscarab Beam (+D3)' : ''}
          ${inf.rerolls ? ' \u00b7 Their Number is Legion (re-roll)' : ''}
        </small>
        ${inf.report ? html`<small className="ok" style=${{ display: 'block', marginTop: '2px', fontWeight: 600 }}>
          Rolled [${inf.report.diceText}] \u2192 ${inf.report.revivedCount} risen, ${inf.report.healedW} W healed.
        </small>` : null}
        ${isMyCmd && inf.needsReanim && !inf.doneThisTurn ? html`<div className="btns" style=${{ marginTop: '4px' }} onClick=${function (e) { e.stopPropagation(); }}>
          <button className="go" onClick=${function () { reanimateUnit11e(u, state, ctx, actions, {}); }}>
            \u26a1 Activate Reanimation (${inf.hasBeam ? '2D3' : 'D3'})
          </button>
          ${inf.orbReady ? html`<button className="u sg" style=${{ width: 'auto', fontWeight: 700 }}
            onClick=${function () { reanimateUnit11e(u, state, ctx, actions, { useResOrb: true, sourceLabel: 'Resurrection Orb' }); }}>
            Resurrection Orb (${inf.hasBeam ? 'D6+D3' : 'D6'}, 1/battle)
          </button>` : null}
        </div>` : null}
      </div>`;
    };

    return html`<div>
      <div className="row" style=${{ alignItems: 'center' }}>
        <h3 style=${{ margin: 0 }}>Reanimation Protocols</h3>
        <span className=${'chip' + (readyList.length ? ' y' : '')} style=${{ padding: '1px 7px', fontWeight: 700 }}>
          ${readyList.length ? (readyList.length + ' Ready \u26a1') : (doneList.length ? (doneList.length + ' Risen \u2714') : 'All Full')}
        </span>
      </div>
      <small className="mute" style=${{ display: 'block', margin: '3px 0 6px' }}>
        Click any Necron unit on the board or below to inspect its Reanimation status${isMyCmd ? ' and roll its dice' : ''}.
      </small>

      ${imotekh && !imotekh.stormUsed ? html`<button className="u sg" style=${{ fontWeight: 700, marginBottom: '6px' }}
        onClick=${function () {
          var R0 = WH.rules || {};
          imotekh.stormUsed = true;
          if (actions.patchU) actions.patchU(imotekh.id, function (x) { return Object.assign({}, x, { stormUsed: true }); });
          var notes = [];
          enemiesPlaced.forEach(function (eu) {
            if ((R0.edU ? R0.edU(imotekh, eu, ctx) : 99) > 12 + 1e-9) return;
            var v = R0.r6 ? R0.r6() : 4;
            var mw = v === 6 ? ((R0.rx ? R0.rx('D3').t : 2) + 3) : (v >= 2 ? (R0.rx ? R0.rx('D3').t : 2) : 0);
            if (mw > 0 && R0.applyDamagePackets11e) {
              var res = R0.applyDamagePackets11e(eu.models, [{ dmg: mw, isMW: true, cap1: false }], function (tm) {
                return R0.fnpOf ? R0.fnpOf(eu, true, ctx, { model: tm }) : null;
              });
              eu.models = res.models;
              if (!res.models.length) eu.status = 'destroyed';
              if (actions.patchU) actions.patchU(eu.id, function (x) { return Object.assign({}, R0.rv ? R0.rv(x, res.models) : x, { models: res.models, status: res.models.length ? x.status : 'destroyed' }); });
              notes.push(eu.label + ' (' + v + ' \u2192 ' + res.lostWounds + ' MW)');
            } else {
              notes.push(eu.label + ' (' + v + ' \u2192 safe)');
            }
          });
          var msgS = 'Lord of the Storm (' + imotekh.label + '): ' + (notes.join('; ') || 'no enemy within 12"') + '.';
          if (actions.say) actions.say('Player ' + (pIdx ? 'B' : 'A') + ': ' + msgS);
          if (actions.setMsg) actions.setMsg(msgS);
        }}>\u26a1 Lord of the Storm (1/battle, 12" MW Storm)</button>` : null}

      ${isMyCmd && readyList.length > 1 ? html`<button className="go" style=${{ width: '100%', marginBottom: '6px' }}
        onClick=${function () {
          readyList.forEach(function (item) { reanimateUnit11e(item.u, state, ctx, actions, { silentMsg: true }); });
          if (actions.setMsg) actions.setMsg('\u2714 Activated Reanimation Protocols on all ' + readyList.length + ' damaged Necron units!');
        }}>
        \u26a1 Activate All Remaining Reanimation (${readyList.length} units)
      </button>` : null}

      ${focusedU && focusedInf ? html`<div style=${{ marginBottom: '6px' }}>
        <small className="ok sans" style=${{ fontWeight: 700 }}>Selected on Board:</small>
        ${renderCard(focusedU, focusedInf, true)}
      </div>` : null}

      ${readyList.filter(function (x) { return !focusedU || x.u.id !== focusedU.id; }).map(function (x) { return renderCard(x.u, x.inf, false); })}
      ${doneList.filter(function (x) { return !focusedU || x.u.id !== focusedU.id; }).map(function (x) { return renderCard(x.u, x.inf, false); })}

      ${fullList.length ? html`<details style=${{ marginTop: '4px' }} open=${!readyList.length && !doneList.length}>
        <summary className="sans mute" style=${{ fontSize: '11.5px', cursor: 'pointer', fontWeight: 600 }}>
          At Full Strength (${fullList.length} unit${fullList.length === 1 ? '' : 's'})
        </summary>
        ${fullList.filter(function (x) { return !focusedU || x.u.id !== focusedU.id; }).map(function (x) { return renderCard(x.u, x.inf, false); })}
      </details>` : null}

      ${U.hasDet(side, 'Obeisance Phalanx') && enemiesPlaced.length ? html`<div className="step" style=${{ marginTop: '6px' }}>
        <b>Worthy Foes (Obeisance Phalanx)</b>
        <select style=${{ marginTop: '3px' }} value=${side.worthyFoeId || ''} onChange=${function (e) {
          var v = e.target.value;
          side.worthyFoeId = v;
          if (actions.upd) actions.upd(pIdx, function (x) { return Object.assign({}, x, { worthyFoeId: v }); });
          if (actions.setMsg) actions.setMsg('Worthy Foes target updated (+1 to Wound for Overlord & Lychguard units).');
        }}>
          <option value="">(select Worthy Foes target)</option>
          ${enemiesPlaced.map(function (eu) { return html`<option key=${eu.id} value=${eu.id}>${eu.label}</option>`; })}
        </select>
      </div>` : null}

      ${U.hasDet(side, 'Cryptek Conclave') ? html`<div className="step" style=${{ marginTop: '6px' }}>
        <b>Technosorcerous Augmentations (Cryptek Conclave)</b>
        <select style=${{ marginTop: '3px' }} value=${side.cryptekAug || 'ignores_cover'} onChange=${function (e) {
          var v = e.target.value;
          side.cryptekAug = v;
          if (actions.upd) actions.upd(pIdx, function (x) { return Object.assign({}, x, { cryptekAug: v }); });
          if (actions.setMsg) actions.setMsg('Cryptek Conclave augmentation set to ' + v + '.');
        }}>
          <option value="ignores_cover">[IGNORES COVER]</option>
          <option value="anti_inf">[ANTI-INFANTRY 3+]</option>
          <option value="assault">[ASSAULT]</option>
          <option value="heavy">[HEAVY]</option>
        </select>
      </div>` : null}
    </div>`;
  }

  function injectSvgOverlay(node, overlayEl, React) {
    if (!node || typeof node !== 'object' || !overlayEl) return node;
    if (node.type === 'svg') {
      var kids = React.Children.toArray(node.props && node.props.children);
      kids.push(overlayEl);
      return React.cloneElement(node, null, kids);
    }
    if (node.props && node.props.children) {
      var changed = false;
      var mapped = React.Children.map(node.props.children, function (child) {
        var next = injectSvgOverlay(child, overlayEl, React);
        if (next !== child) changed = true;
        return next;
      });
      if (changed) return React.cloneElement(node, null, mapped);
    }
    return node;
  }

  function buildNecronBoardOverlay(state, ctx) {
    var React = global.React;
    if (!React || !global.htm || !state || state.step !== 'battle') return null;
    var arm = (ctx && ctx.arm) || state.arm || [];
    if ((!arm[0] || arm[0].f !== 'necrons') && (!arm[1] || arm[1].f !== 'necrons')) return null;

    var html = global.htm.bind(React.createElement);
    var G = WH.geometry || {};
    var units = (ctx && ctx.units) || state.units || [];
    var H = ((ctx && ctx.board) || state.board || { H: 44 }).H || 44;
    var phase = state.phase || ctx.phase || 'Command';
    var curT = curTurnOf(ctx);
    var els = [];

    units.forEach(function (u) {
      if (!u || u.status !== 'placed' || !(u.models && u.models.length)) return;
      if (!arm[u.p] || arm[u.p].f !== 'necrons') return;

      var isFocused = state.mu === u.id;
      var inf = getReanimInfo(u, state, ctx);

      if (u.name === 'Canoptek Reanimator' && (phase === 'Command' || isFocused)) {
        var rm = u.models[0];
        var rr = (G.rOf ? G.rOf(rm) : rm.r) || 1.18;
        els.push(html`<circle key=${'nbeam_' + u.id}
          cx=${rm.x} cy=${H - rm.y} r=${rr + 3}
          fill="#00e676" fillOpacity="0.06"
          stroke="#00e676" strokeWidth="0.12" strokeDasharray="0.5 0.35" />`);
      }

      var showReady = inf.needsReanim && !inf.doneThisTurn && (phase === 'Command' || isFocused);
      var showDone = !!(inf.report && inf.report.tNo === curT && (phase === 'Command' || isFocused));
      if (!showReady && !showDone && !(phase === 'Command' && isFocused)) return;

      var cen = G.cen ? G.cen(u) : { x: u.models[0].x, y: u.models[0].y };
      var revSet = new Set((inf.report && inf.report.revivedIds) || []);
      var healSet = new Set((inf.report && inf.report.healedIds) || []);

      u.models.forEach(function (m) {
        if (m.placed === false) return;
        var mr = (G.rOf ? G.rOf(m) : m.r) || 0.63;
        if (showReady) {
          els.push(html`<circle key=${'nrdy_' + m.id}
            cx=${m.x} cy=${H - m.y} r=${mr + (isFocused ? 0.36 : 0.24)}
            fill="none" stroke="#00e676"
            strokeWidth=${isFocused ? '0.22' : '0.15'}
            strokeDasharray="0.45 0.25" />`);
        } else if (showDone && (revSet.has(m.id) || healSet.has(m.id) || isFocused)) {
          els.push(html`<circle key=${'ndone_' + m.id}
            cx=${m.x} cy=${H - m.y} r=${mr + 0.24}
            fill="none" stroke="#5fd186" strokeWidth="0.18" />`);
        } else if (isFocused) {
          els.push(html`<circle key=${'nfoc_' + m.id}
            cx=${m.x} cy=${H - m.y} r=${mr + 0.22}
            fill="none" stroke="#5fd186" strokeWidth="0.14" strokeOpacity="0.7" />`);
        }
      });

      var badgeTxt = showReady
        ? ('\u271a ' + (inf.hasBeam ? '2D3' : 'D3') + (inf.missingModels ? ' (-' + inf.missingModels + 'm)' : ' (-' + inf.woundsLost + 'W)'))
        : showDone
          ? ('\u2714 +' + inf.report.pool + 'W' + (inf.report.revivedCount ? ' (' + inf.report.revivedCount + ' risen)' : ''))
          : 'FULL';
      var bw = Math.max(3.6, badgeTxt.length * 0.42);
      var by = Math.max(1.4, H - cen.y - 1.35);

      els.push(html`<g key=${'nlbl_' + u.id}>
        <rect x=${cen.x - bw / 2} y=${by - 0.85} width=${bw} height="1.15" rx="0.28"
          fill="#102218" fillOpacity="0.9"
          stroke=${showReady ? '#00e676' : '#5fd186'} strokeWidth=${isFocused ? '0.16' : '0.1'} />
        <text x=${cen.x} y=${by - 0.05} fontSize="0.74" fontWeight="700"
          textAnchor="middle" fill="#7dffb3">${badgeTxt}</text>
      </g>`);
    });

    return els.length ? html`<g key="necron-reanim-overlay" pointerEvents="none">${els}</g>` : null;
  }

  function installNecronUiHooks() {
    var React = global.React;
    if (!React || !global.htm) return;
    var html = global.htm.bind(React.createElement);
    var R = WH.rules || {};

    // 1. Register Necron In-Modal Combat Stratagems into WH.combatStrats
    if (WH.combatStrats && Array.isArray(WH.combatStrats.COMBAT_STRATS) && !WH.combatStrats._necronStratsAdded) {
      WH.combatStrats._necronStratsAdded = true;
      var isOn = WH.combatStrats.isStratOn;
      [
        {
          code: 'npct',
          name: 'Protocol of the Conquering Tyrant',
          baseCost: 1,
          role: 'atk',
          kinds: ['shoot'],
          factions: ['necrons'],
          eligible: function (u, opp, ctx) { return U.hasDet(ctx.arm && ctx.arm[u.p], 'Awakened Dynasty') && !isOn(u, 'npct', ctx); },
          badge: 'Conquering Tyrant (Hit Re-rolls <=1/2 R)',
          desc: 'Awakened Dynasty: Within half range, re-roll Hit 1s (or ALL Hit rolls if led by a Character).'
        },
        {
          code: 'nphv',
          name: 'Protocol of the Hungry Void',
          baseCost: 1,
          role: 'atk',
          kinds: ['melee'],
          factions: ['necrons'],
          eligible: function (u, opp, ctx) { return U.hasDet(ctx.arm && ctx.arm[u.p], 'Awakened Dynasty') && !isOn(u, 'nphv', ctx); },
          badge: 'Hungry Void (+1S / +1AP Melee)',
          desc: 'Awakened Dynasty: Melee weapons gain +1 Strength (and +1 AP if led by a Character).'
        },
        {
          code: 'nmod',
          name: 'Masks of Death',
          baseCost: 1,
          role: 'def',
          kinds: ['shoot', 'melee'],
          factions: ['necrons'],
          eligible: function (u, opp, ctx) {
            var A = ctx.arm && ctx.arm[u.p];
            return (U.hasDet(A, 'Annihilation Legion') || U.hasDet(A, 'Cursed Legion')) &&
              (/Destroyer Cult/i.test(u.kw || '') || u.name === 'Flayed Ones') && !isOn(u, 'nmod', ctx);
          },
          badge: 'Masks of Death (-1 to Hit)',
          desc: 'Until end of phase, subtract 1 from the Hit roll for attacks targeting this unit.'
        },
        {
          code: 'nsof',
          name: 'The Spoor of Frailty',
          baseCost: 1,
          role: 'atk',
          kinds: ['shoot', 'melee'],
          factions: ['necrons'],
          eligible: function (u, opp, ctx) {
            var A = ctx.arm && ctx.arm[u.p];
            return U.hasDet(A, 'Annihilation Legion') &&
              (/Destroyer Cult/i.test(u.kw || '') || u.name === 'Flayed Ones') && !isOn(u, 'nsof', ctx);
          },
          badge: 'Spoor of Frailty (+1 Hit / +1 Wound vs Damaged)',
          desc: 'Annihilation Legion: +1 to Hit vs Below Starting Strength targets (+1 to Wound if Below Half-strength).'
        },
        {
          code: 'nmss',
          name: 'Microscarab Swarm / Quantum Deflection',
          baseCost: 1,
          role: 'def',
          kinds: ['shoot', 'melee'],
          factions: ['necrons'],
          eligible: function (u, opp, ctx) {
            return (/Vehicle|Mounted|Cryptek/i.test(u.kw || '') || /^(Necron Warriors|Immortals)$/.test(u.name || '')) && !isOn(u, 'nmss', ctx);
          },
          badge: 'Quantum / Microscarab Shield (4++ Invuln)',
          desc: 'Until end of phase, models in this Necrons unit have a 4+ Invulnerable Save (5+ on Necron Warriors).'
        }
      ].forEach(function (s) { WH.combatStrats.COMBAT_STRATS.push(s); });

      var prevCalcAtk = R.calcAtk;
      R.calcAtk = function (c, ctx) {
        var res = prevCalcAtk(c, ctx);
        if (!res || !c || !ctx) return res;
        var C = R.normCtx ? R.normCtx(ctx) : ctx;
        var u = (C.units || []).find(function (z) { return z.id === c.uid; });
        var t = (C.units || []).find(function (z) { return z.id === c.tid; });
        var w = c.w;
        if (!u || !t || !w) return res;

        var changed = false;
        var dmin = R.edU ? R.edU(u, t, C) : 99;
        if (c.kind === 'shoot' && isOn(u, 'npct', C) && w.R && dmin <= (w.R / 2) + 1e-9) {
          if (isLedByChar(u)) res.rha = true;
          else res.r1 = true;
          res.ch = (res.ch || []).concat([['ok', 'Protocol of the Conquering Tyrant: Hit re-rolls within half range.']]);
          changed = true;
        }
        if (c.kind === 'melee' && isOn(u, 'nphv', C)) {
          res.S = (res.S || w.S || 4) + 1;
          if (R.wnf) res.wn = R.wnf(res.S, res.T);
          if (isLedByChar(u)) res.ap = (res.ap || 0) + 1;
          res.cw = (res.cw || []).concat([['ok', 'Protocol of the Hungry Void: +1 Strength' + (isLedByChar(u) ? ' & +1 AP.' : '.')]]);
          changed = true;
        }
        if (isOn(u, 'nsof', C) && R.belowStarting11e && R.belowStarting11e(t)) {
          res.hm = (res.hm || 0) + 1;
          if (R.half && R.half(t)) res.wm = (res.wm || 0) + 1;
          res.ch = (res.ch || []).concat([['ok', 'The Spoor of Frailty: +1 Hit' + (R.half && R.half(t) ? ' & +1 Wound' : '') + '.']]);
          changed = true;
        }
        if (isOn(t, 'nmod', C)) {
          res.hm = (res.hm || 0) - 1;
          res.ch = (res.ch || []).concat([['bad', 'Masks of Death: -1 to incoming Hit rolls.']]);
          changed = true;
        }
        if (isOn(t, 'nmss', C)) {
          var invGrant = t.name === 'Necron Warriors' ? 5 : 4;
          res.inv = Math.min(res.inv != null ? res.inv : 9, invGrant);
          res.cs = (res.cs || []).concat([['ok', 'Quantum / Microscarab Shield: ' + invGrant + '+ Invulnerable Save.']]);
          changed = true;
        }
        if (!changed) return res;
        var G0 = WH.geometry || {};
        var lb = c.kind === 'shoot' && G0.los ? !G0.los(u, t, C.tNo, C.terrain) : false;
        return R.clampA ? R.clampA(res, c, w, lb, res.indMode) : res;
      };
    }

    // 2. Wrap WH.ui.renderBoard for SVG Emerald Reanimation Halos + Click-to-Inspect
    if (WH.ui && typeof WH.ui.renderBoard === 'function' && !WH.ui._necronBoardInstalled) {
      WH.ui._necronBoardInstalled = true;
      var origRenderBoard = WH.ui.renderBoard;

      WH.ui.renderBoard = function (bundle) {
        var state = (bundle && bundle.state) || {};
        var ctx = (bundle && bundle.ctx) || {};
        var actions = (bundle && bundle.actions) || {};
        var arm = ctx.arm || state.arm || [];
        var units = ctx.units || state.units || [];

        if (state.step === 'battle') {
          var bt = ctx.bt || state.bt || { round: 1, idx: 0, ph: 0 };
          var ek = bt.round + '-' + bt.idx + '-' + bt.ph;
          units.forEach(function (u) {
            if (u && arm[u.p] && arm[u.p].f === 'necrons' && u.status === 'placed') {
              var k = ek + '|' + u.id;
              if (_phaseStartCounts[k] == null) _phaseStartCounts[k] = (u.models || []).length;
            }
          });
        }

        var wrappedActions = actions;
        if (state.step === 'battle' && typeof actions.tok === 'function') {
          wrappedActions = Object.assign({}, actions, {
            tok: function (e, m) {
              actions.tok(e, m);
              if (state.ruler || state.al || state.dis || state.sporeSeed || state.cb || state.cg || state.pin) return;
              var clickedU = actions.unitOf ? actions.unitOf(m.id) : units.find(function (u) {
                return (u.models || []).some(function (zm) { return zm.id === m.id; });
              });
              if (!clickedU || clickedU.status !== 'placed') return;
              if (!arm[clickedU.p] || arm[clickedU.p].f !== 'necrons') return;
              if ((state.phase || ctx.phase) === 'Command') {
                if (actions.setMu) actions.setMu(clickedU.id);
                if (actions.setMsg) actions.setMsg(describeUnitReanimBanner(clickedU, state, ctx));
              }
            }
          });
        }

        var vdom = origRenderBoard(Object.assign({}, bundle, { actions: wrappedActions }));
        var overlay = buildNecronBoardOverlay(state, ctx);
        return overlay ? injectSvgOverlay(vdom, overlay, React) : vdom;
      };
    }

    // 3. Wrap WH.ui.panels for Command Inspector, Next-Phase Guardrail & Reactive Undying Legions / Hyperphasing
    var Panels = WH.ui && WH.ui.panels;
    var Shared = WH.ui && WH.ui.shared;
    if (Panels && Shared && !Panels._necronPanelsInstalled) {
      Panels._necronPanelsInstalled = true;

      var origCmdPanel = Panels.cmdPanel;
      var origLeftUnits = Panels.leftUnitsPanel;
      var origLeftCp = Panels.leftCpPanel;
      var origRightAdv = Panels.rightAdvanceBar;

      var wrapNextPhaseActions = function (params) {
        var p = Shared.unpack(params);
        var state = p.state || {}, ctx = p.ctx || {}, actions = p.actions || {};
        var arm = ctx.arm || state.arm || [];
        var ap = state.ap != null ? state.ap : ctx.ap;
        var phase = state.phase || ctx.phase || '';
        if (state.step !== 'battle' || phase !== 'Command' || !arm[ap] || arm[ap].f !== 'necrons' || (state.ai && ap === 1)) {
          return params;
        }
        var guardNext = function (force) {
          var units = ctx.units || state.units || [];
          var unrolled = units.filter(function (u) {
            if (u.p !== ap || u.status !== 'placed') return false;
            var inf = getReanimInfo(u, state, ctx);
            return inf.needsReanim && !inf.doneThisTurn;
          });
          var rKey = curTurnOf(ctx) + '|' + ap;
          if (unrolled.length && !force) {
            if (_cmdSkipRemindedKey !== rKey) {
              _cmdSkipRemindedKey = rKey;
              if (actions.setMu) actions.setMu(unrolled[0].id);
              if (actions.setMsg) {
                actions.setMsg('\u26a1 ' + unrolled.length + ' Necron unit(s) can still Reanimate! Click each glowing green unit (or Activate All), or press Next Phase again to auto-reanimate & continue.');
              }
              return;
            }
            unrolled.forEach(function (u) { reanimateUnit11e(u, state, ctx, actions, { silentMsg: true }); });
          }
          if (actions.nextPhase) actions.nextPhase(force);
        };
        return Object.assign({}, params, {
          actions: Object.assign({}, actions, {
            nextPhase: guardNext,
            advancePrimary: state.aiRep || state.aiTurn ? actions.advancePrimary : function () { guardNext(false); }
          })
        });
      };

      if (origRightAdv) {
        Panels.rightAdvanceBar = function (params) { return origRightAdv(wrapNextPhaseActions(params)); };
      }

      if (origCmdPanel) {
        Panels.cmdPanel = function (params) {
          var guarded = wrapNextPhaseActions(params);
          var p = Shared.unpack(guarded);
          var state = p.state || {}, ctx = p.ctx || {};
          var ap = state.ap != null ? state.ap : ctx.ap;
          var arm = ctx.arm || state.arm || [];
          return html`<div>
            ${arm[ap] && arm[ap].f === 'necrons' ? html`<div className="step" style=${{ borderLeft: '4px solid #00e676', marginBottom: '10px' }}>
              ${renderReanimInspector(guarded, { playerIdx: ap })}
            </div>` : null}
            ${origCmdPanel(guarded)}
          </div>`;
        };
      }

      if (origLeftUnits) {
        Panels.leftUnitsPanel = function (params) {
          var p = Shared.unpack(params);
          var state = p.state || {}, ctx = p.ctx || {}, actions = p.actions || {};
          var arm = ctx.arm || state.arm || [];
          var ap = state.ap != null ? state.ap : ctx.ap;
          var phase = state.phase || ctx.phase || '';
          var myP = state.ai ? 0 : ap;
          var banner = null;
          if (state.step === 'battle' && phase === 'Command' && arm[myP] && arm[myP].f === 'necrons') {
            var rdyList = (ctx.units || state.units || []).filter(function (u) {
              var inf = getReanimInfo(u, state, ctx);
              return u.p === myP && u.status === 'placed' && inf.needsReanim && !inf.doneThisTurn;
            });
            if (rdyList.length > 0) {
              banner = html`<div className="ok sans" style=${{ fontSize: '11px', fontWeight: 700, marginBottom: '4px', cursor: 'pointer' }}
                onClick=${function () {
                  if (actions.setMu) actions.setMu(rdyList[0].id);
                  if (actions.setMsg) actions.setMsg(describeUnitReanimBanner(rdyList[0], state, ctx));
                }}>
                \u26a1 ${rdyList.length} unit${rdyList.length > 1 ? 's' : ''} ready to Reanimate (click unit to inspect)
              </div>`;
            }
          }
          return html`<div>${banner}${origLeftUnits(params)}</div>`;
        };
      }

      if (origLeftCp) {
        Panels.leftCpPanel = function (params) {
          var p = Shared.unpack(params);
          var state = p.state || {}, ctx = p.ctx || {}, actions = p.actions || {};
          var units = ctx.units || state.units || [];
          var arm = ctx.arm || state.arm || [];
          var cp = ctx.cp || state.cp || [0, 0];
          var bt = ctx.bt || state.bt || { round: 1, idx: 0, ph: 0 };
          var ap = state.ap != null ? state.ap : ctx.ap;
          var dp = 1 - ap;
          var phase = state.phase || ctx.phase || 'Command';
          var curT = curTurnOf(ctx);
          var ek = bt.round + '-' + bt.idx + '-' + bt.ph;
          var necBlocks = [];

          if (arm[dp] && arm[dp].f === 'necrons' && !(state.ai && dp === 1)) {
            var sideDp = arm[dp];
            if (phase === 'Command' && sideDp.resOrbUsedTurn !== curT) {
              units.filter(function (u) {
                var inf = getReanimInfo(u, state, ctx);
                return u.p === dp && u.status === 'placed' && inf.orbReady && inf.needsReanim;
              }).forEach(function (u) {
                necBlocks.push(html`<button key=${'opporb_' + u.id} className="u sg" style=${{ fontWeight: 700 }}
                  onClick=${function () { reanimateUnit11e(u, state, ctx, actions, { useResOrb: true, keepCmdAvail: true, sourceLabel: 'Resurrection Orb' }); }}>
                  \u26a1 Resurrection Orb (${u.label}): Reanimate D6 Wounds!
                </button>`);
              });
            }

            if ((phase === 'Shooting' || phase === 'Fight') && !state.cb && !state.al && U.hasDet(sideDp, 'Awakened Dynasty')) {
              units.filter(function (u) {
                var startCnt = _phaseStartCounts[ek + '|' + u.id];
                return u.p === dp && u.status === 'placed' && (u.models || []).length &&
                  startCnt != null && u.models.length < startCnt && u.undyingKey !== ek;
              }).forEach(function (u) {
                var cost = R.stratCost11e ? R.stratCost11e(dp, u.id, 1, ctx, 'npul') : 1;
                if (cp[dp] >= cost && (!R.canS || R.canS(dp, 'npul', u.id, ctx))) {
                  necBlocks.push(html`<button key=${'npul_' + u.id} className="u sg" style=${{ fontWeight: 700 }}
                    onClick=${function () {
                      u.undyingKey = ek;
                      _phaseStartCounts[ek + '|' + u.id] = u.models.length;
                      if (sideDp.mwbdRound !== bt.round && (u.name === 'Overlord' || (u.ldr === 'Overlord' && isLedByChar(u)))) {
                        sideDp.mwbdRound = bt.round;
                        if (actions.upd) actions.upd(dp, function (x) { return Object.assign({}, x, { mwbdRound: bt.round }); });
                      }
                      if (actions.spendCp) actions.spendCp(dp, cost);
                      if (actions.useS) actions.useS(dp, 'npul', u.id);
                      reanimateUnit11e(u, state, ctx, actions, { undyingLegions: true, keepCmdAvail: true, sourceLabel: 'Protocol of the Undying Legions' });
                    }}>
                    \u26a1 Protocol of the Undying Legions (${cost} CP): Reanimate ${u.label}!
                  </button>`);
                }
              });
            }

            if (phase === 'Fight' || phase === 'End of Turn') {
              var cfgPts = (ctx.cfg && ctx.cfg.points) || (state.cfg && state.cfg.points) || 1000;
              var hpCap = cfgPts >= 2000 ? 3 : cfgPts >= 1000 ? 2 : 1;
              var hpUsed = sideDp.hyperphaseTurn === curT ? (sideDp.hyperphaseCount || 0) : 0;
              var isHyper = U.hasDet(sideDp, 'Hypercrypt Legion');

              units.filter(function (u) {
                return u.p === dp && u.status === 'placed' && (u.models || []).length &&
                  !(R.eng && R.eng(u, ctx)) && (u.name === 'Ophydian Destroyers' || (isHyper && hpUsed < hpCap));
              }).forEach(function (u) {
                var isOphy = u.name === 'Ophydian Destroyers';
                necBlocks.push(html`<button key=${'hp_' + u.id} className="u"
                  onClick=${function () {
                    if (!isOphy) {
                      sideDp.hyperphaseTurn = curT;
                      sideDp.hyperphaseCount = hpUsed + 1;
                      if (actions.upd) actions.upd(dp, function (x) { return Object.assign({}, x, { hyperphaseTurn: curT, hyperphaseCount: hpUsed + 1 }); });
                    }
                    if (actions.patchU) {
                      actions.patchU(u.id, function (x) {
                        return Object.assign({}, x, {
                          status: 'reserves', repositioned: true, mv: null,
                          models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
                        });
                      });
                    }
                    if (actions.say) actions.say('Player ' + (dp ? 'B' : 'A') + ': ' + (isOphy ? 'Tunnelling Horrors' : 'Hyperphasing') + ' \u2014 ' + u.label + ' phases into Strategic Reserves!');
                  }}>
                  ${isOphy ? 'Tunnelling Horrors' : ('Hyperphasing (' + hpUsed + '/' + hpCap + ')')}: ${u.label} \u2192 Reserves
                </button>`);
              });
            }
          }

          return html`<div>
            ${necBlocks.length ? html`<div className="step" style=${{ borderLeftColor: '#00e676', marginBottom: '6px' }}>
              <b>Necrons Reactive Protocols</b>
              ${necBlocks}
            </div>` : null}
            ${origLeftCp(params)}
          </div>`;
        };
      }
    }
  }

  installNecronUiHooks();
  setTimeout(installNecronUiHooks, 0);
  if (global.document && typeof global.document.addEventListener === 'function') {
    global.document.addEventListener('DOMContentLoaded', installNecronUiHooks);
  }

  WH.necrons = {
    isLedByChar: isLedByChar,
    hasResOrbEquipped: hasResOrbEquipped,
    modelMaxW: modelMaxW,
    getReanimInfo: getReanimInfo,
    reanimateUnit11e: reanimateUnit11e,
    describeUnitReanimBanner: describeUnitReanimBanner,
    renderReanimInspector: renderReanimInspector
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
