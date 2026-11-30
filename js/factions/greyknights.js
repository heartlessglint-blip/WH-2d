// js/factions/greyknights.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function') {
    throw new Error('js/factions/greyknights.js requires js/registry.js to be loaded first.');
  }

  // All 9 Matched Play Detachments (Codex: Grey Knights + June 2026 11th Edition Faction Pack v1.0)
  var DETS = [
    'Warpbane Task Force',
    'Brotherhood Strike',
    'Hallowed Conclave',
    'Banishers',
    'Sanctic Spearhead',
    'Augurium Task Force',
    'Argent Assault',
    'Fires of Purgation',
    'Immaterial Interdiction'
  ];

  // October 2026 11th Edition Munitorum Field Manual Datasheets & Points
  var UNITS = [
    // Epic Heroes
    'Castellan Crowe|105|1|Infantry, Character, Epic Hero, Psyker, Grenades|M6 T4 Sv2+ W5 Ld6+ OC1',
    'Grand Master Voldus|130|1|Infantry, Character, Epic Hero, Psyker, Terminator|M5 T5 Sv2+ W6 Ld6+ OC1',

    // Characters
    'Grand Master|100|1|Infantry, Character, Officer, Psyker, Terminator, Grenades|M5 T5 Sv2+ W6 Ld6+ OC1',
    'Brother-Captain|100|1|Infantry, Character, Officer, Psyker, Terminator, Grenades|M5 T5 Sv2+ W6 Ld6+ OC1',
    'Brotherhood Librarian|95|1|Infantry, Character, Psyker, Terminator|M5 T5 Sv2+ W5 Ld6+ OC1',
    'Brotherhood Chaplain|70|1|Infantry, Character, Officer, Psyker, Terminator|M5 T5 Sv2+ W5 Ld5+ OC1',
    'Brotherhood Techmarine|75|1|Infantry, Character, Psyker, Grenades|M6 T4 Sv2+ W4 Ld6+ OC1',
    'Brotherhood Champion|75|1|Infantry, Character, Psyker, Grenades|M6 T4 Sv2+ W4 Ld6+ OC1',
    'Grand Master in Nemesis Dreadknight|210|1|Vehicle, Walker, Character, Officer, Psyker|M8 T8 Sv2+ W13 Ld6+ OC4',
    'Venerable Dreadnought|140|1|Vehicle, Walker, Character, Psyker, Smoke|M8 T9 Sv2+ W8 Ld6+ OC3',

    // Battleline
    'Brotherhood Terminator Squad|150|4|Infantry, Battleline, Psyker, Terminator, Grenades|M5 T5 Sv2+ W3 Ld6+ OC2',
    'Strike Squad|125|5|Infantry, Battleline, Psyker, Grenades|M6 T4 Sv2+ W2 Ld6+ OC2',

    // Infantry & Elites
    'Paladin Squad|185|4|Infantry, Elite, Psyker, Terminator, Grenades|M5 T5 Sv2+ W3 Ld6+ OC1',
    'Purifier Squad|145|5|Infantry, Elite, Psyker, Grenades|M6 T4 Sv2+ W2 Ld6+ OC1',
    'Interceptor Squad|135|5|Infantry, Fly, Psyker, Grenades|M12 T4 Sv2+ W2 Ld6+ OC1',
    'Purgation Squad|115|5|Infantry, Psyker, Grenades|M6 T4 Sv2+ W2 Ld6+ OC1',

    // Walkers
    'Nemesis Dreadknight|205|1|Vehicle, Walker, Psyker|M8 T8 Sv2+ W13 Ld6+ OC4',

    // Dedicated Transports, Heavy Vehicles & Aircraft
    'Rhino|80|1|Vehicle, Transport, Smoke, Frame|M12 T9 Sv3+ W10 Ld6+ OC2',
    'Razorback|75|1|Vehicle, Transport, Smoke, Frame|M12 T9 Sv3+ W10 Ld6+ OC2',
    'Land Raider|205|1|Vehicle, Transport, Smoke, Frame|M10 T12 Sv2+ W16 Ld6+ OC5',
    'Land Raider Crusader|220|1|Vehicle, Transport, Smoke, Frame, Grenades|M12 T12 Sv2+ W16 Ld6+ OC5',
    'Land Raider Redeemer|240|1|Vehicle, Transport, Smoke, Frame, Grenades|M12 T12 Sv2+ W16 Ld6+ OC5',
    'Stormraven Gunship|280|1|Vehicle, Transport, Fly, Hover, Frame|M14 T10 Sv3+ W14 Ld6+ OC3',
    'Stormhawk Interceptor|160|1|Vehicle, Aircraft, Fly, Frame|M20 T9 Sv3+ W10 Ld6+ OC0',
    'Stormtalon Gunship|170|1|Vehicle, Aircraft, Fly, Frame|M20 T8 Sv3+ W10 Ld6+ OC0',
    'Grey Knights Thunderhawk Gunship|805|1|Vehicle, Titanic, Transport, Fly, Hover, Frame|M20 T12 Sv2+ W30 Ld6+ OC0'
  ].join('\n');

  var WEAPONS = [
    // Epic Heroes & Characters
    'Castellan Crowe|Purifying Flame|r|18|3|2|4|-1|1|Anti-Infantry 2+, Ignores Cover, Psychic',
    'Castellan Crowe|Storm Bolter|r|24|2|2|4|0|1|RF',
    'Castellan Crowe|Black Blade of Antwyr|m||6|2|6|-2|2|DW PREC',
    'Grand Master Voldus|Searing Purity|r|12|D3+1|2|12|-2|2|DW Psychic',
    'Grand Master Voldus|Storm Bolter|r|24|2|2|4|0|1|RF',
    'Grand Master Voldus|Malleus Argyrum|m||5|2|10|-2|3|Psychic',
    'Grand Master|Storm Bolter|r|24|2|2|4|0|1|RF',
    'Grand Master|Nemesis Force Weapon|m||5|2|6|-2|2|Psychic',
    'Brother-Captain|Storm Bolter|r|24|2|2|4|0|1|RF',
    'Brother-Captain|Nemesis Force Weapon|m||4|2|6|-2|2|Psychic',
    'Brotherhood Librarian|Vortex of Doom|r|18|D6+3|3|8|-2|2|BL Psychic',
    'Brotherhood Librarian|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Brotherhood Librarian|Nemesis Force Weapon|m||4|3|6|-2|2|Psychic',
    'Brotherhood Chaplain|Absolvor Bolt Pistol|r|18|1|3|5|-1|2|PIS',
    'Brotherhood Chaplain|Crozius Arcanum|m||5|2|6|-1|2|',
    'Brotherhood Techmarine|Boltgun|r|24|2|3|4|0|1|',
    'Brotherhood Techmarine|Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover',
    'Brotherhood Techmarine|Plasma Cutter|r|12|2|3|8|-3|2|PIS HZ',
    'Brotherhood Techmarine|Omnissian Power Axe|m||4|3|6|-2|2|Psychic',
    'Brotherhood Techmarine|Servo-arms|m||2|4|8|-2|3|',
    'Brotherhood Champion|Storm Bolter|r|24|2|2|4|0|1|RF',
    'Brotherhood Champion|Nemesis Force Weapon|m||5|2|6|-2|2|PREC Psychic',
    'Grand Master in Nemesis Dreadknight|Fragstorm Grenade Launcher|r|18|D6|3|4|0|1|BL',
    'Grand Master in Nemesis Dreadknight|Dreadfists|m||6|2|6|-1|2|',
    'Venerable Dreadnought|Assault Cannon|r|24|6|3|6|0|1|DW',
    'Venerable Dreadnought|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Venerable Dreadnought|Dreadnought Combat Weapon|m||5|3|12|-2|3|',

    // Battleline & Infantry
    'Brotherhood Terminator Squad|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Brotherhood Terminator Squad|Nemesis Force Weapon|m||4|3|6|-2|2|Psychic',
    'Strike Squad|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Strike Squad|Nemesis Force Weapon|m||3|3|6|-2|2|Psychic',
    'Paladin Squad|Storm Bolter|r|24|2|2|4|0|1|RF',
    'Paladin Squad|Nemesis Force Weapon|m||4|2|6|-2|2|Psychic',
    'Purifier Squad|Purifying Flame|r|18|1|3|4|-1|1|Anti-Infantry 2+, Ignores Cover, Psychic',
    'Purifier Squad|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Purifier Squad|Nemesis Force Weapon|m||3|3|6|-2|2|Psychic',
    'Interceptor Squad|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Interceptor Squad|Nemesis Force Weapon|m||3|3|6|-2|2|Psychic',
    'Purgation Squad|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Purgation Squad|Nemesis Force Weapon|m||3|3|6|-2|2|Psychic',

    // Walkers
    'Nemesis Dreadknight|Dreadfists|m||6|3|6|-1|2|',

    // Transports, Heavy Vehicles & Aircraft
    'Rhino|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Rhino|Armoured Tracks|m||3|4|6|0|1|',
    'Razorback|Twin Heavy Bolter|r|36|3|3|5|-1|2|SH1',
    'Razorback|Storm Bolter|r|24|2|3|4|0|1|RF',
    'Razorback|Armoured Tracks|m||3|4|6|0|1|',
    'Land Raider|Godhammer Lascannons (x2)|r|48|4|3|12|-3|D6+1|',
    'Land Raider|Twin Heavy Bolter|r|36|3|3|5|-1|2|SH1',
    'Land Raider|Armoured Tracks|m||6|4|8|0|1|',
    'Land Raider Crusader|Hurricane Bolters (x2)|r|24|12|3|4|0|1|RF',
    'Land Raider Crusader|Twin Assault Cannon|r|24|6|3|6|0|1|DW',
    'Land Raider Crusader|Armoured Tracks|m||6|4|8|0|1|',
    'Land Raider Redeemer|Flamestorm Cannons (x2)|r|12|2D6+6|?|6|-2|2|Torrent, Ignores Cover',
    'Land Raider Redeemer|Twin Assault Cannon|r|24|6|3|6|0|1|DW',
    'Land Raider Redeemer|Armoured Tracks|m||6|4|8|0|1|',
    'Stormraven Gunship|Stormstrike Missile Launchers (x2)|r|48|2|3|10|-2|3|',
    'Stormraven Gunship|Twin Assault Cannon|r|24|6|3|6|0|1|DW',
    'Stormraven Gunship|Typhoon Missile Launcher|r|48|2|3|9|-2|D6|',
    'Stormraven Gunship|Armoured Hull|m||6|4|8|0|1|',
    'Stormhawk Interceptor|Las-talon|r|24|2|3|10|-3|D6+1|',
    'Stormhawk Interceptor|Twin Assault Cannon|r|24|6|3|6|0|1|DW',
    'Stormhawk Interceptor|Skyhammer Missile Launcher|r|48|3|3|8|-1|D3|Anti-Fly 2+',
    'Stormhawk Interceptor|Armoured Hull|m||3|4|6|0|1|',
    'Stormtalon Gunship|Twin Assault Cannon|r|24|6|3|6|0|1|DW',
    'Stormtalon Gunship|Skyhammer Missile Launcher|r|48|3|3|8|-1|D3|Anti-Fly 2+',
    'Stormtalon Gunship|Armoured Hull|m||3|4|6|0|1|',
    'Grey Knights Thunderhawk Gunship|Thunderhawk Heavy Cannon|r|48|D6+6|3|10|-2|3|BL',
    'Grey Knights Thunderhawk Gunship|Lascannons (x2)|r|48|2|3|12|-3|D6+1|',
    'Grey Knights Thunderhawk Gunship|Twin Heavy Bolters (x4)|r|36|12|3|5|-1|2|SH1',
    'Grey Knights Thunderhawk Gunship|Armoured Hull|m||6|4|9|0|1|'
  ].join('\n');

  var INVL = {
    'Castellan Crowe': 4,
    'Grand Master Voldus': 4,
    'Grand Master': 4,
    'Brother-Captain': 4,
    'Brotherhood Librarian': 4,
    'Brotherhood Chaplain': 4,
    'Brotherhood Champion': 4,
    'Grand Master in Nemesis Dreadknight': 4,
    'Brotherhood Terminator Squad': 4,
    'Paladin Squad': 4,
    'Nemesis Dreadknight': 4
  };

  var AB = {
    'Castellan Crowe': [
      'Champion of the Order of Purifiers (Psychic): while leading a Purifier Squad, add +1 Attack to Purifying Flame weapons in that unit.',
      'Foresight (Psychic): re-roll Hit rolls for attacks made by this model targeting a Character unit. Leads Purifier Squad.'
    ],
    'Grand Master Voldus': [
      'Sanctuary (Psychic): while leading a unit, incoming attacks targeting that unit suffer -1 to Hit.',
      'Hammer Aflame (Psychic): when selected to fight, deal 1 / D3 / D3+3 Mortal Wounds (on 2-3 / 4-5 / 6) to an engaged enemy. Leads Brotherhood Terminators or Paladins.'
    ],
    'Grand Master': [
      'Warrior Strategist: once per battle round, reduce the CP cost of a Stratagem targeting this unit by 1 CP.',
      'Might of Titan (Psychic): once per battle in the Fight phase, this model gains +3 Attacks and +3 Strength on its melee weapon. Leads Brotherhood Terminators or Paladins.'
    ],
    'Brother-Captain': [
      'Hammerhand (Psychic): while leading a unit, melee weapons equipped by models in that unit gain Lethal Hits.',
      'Eye of Judgement (Psychic): this model re-rolls Wound rolls for its attacks. Leads Brotherhood Terminators or Paladins.'
    ],
    'Brotherhood Librarian': [
      'Haloed in Soulfire (Psychic): while leading a unit, that unit cannot be targeted by ranged attacks from more than 18 Units away.',
      'Sanctic Hood: attached unit gains Feel No Pain 4+ against Psychic attacks. Leads Brotherhood Terminators or Paladins.'
    ],
    'Brotherhood Chaplain': [
      'Zealous Path: while leading a unit, you can re-roll Charge rolls made for that unit.',
      'Litanies of Sanctity: once per battle, clear Battle-shock from a friendly Grey Knights unit within 12 Units. Leads Brotherhood Terminators or Paladins.'
    ],
    'Brotherhood Techmarine': [
      'Blessing of the Omnissiah: heal D3 wounds on a friendly Grey Knights Vehicle within 3 Units and grant it +1 to Hit.',
      'Operative / Guardians of the Machine: Lone Operative while within 3 Units of a friendly Grey Knights Vehicle. Leads Strike Squad or Purgation Squad.'
    ],
    'Brotherhood Champion': [
      'Clarion of Haste (Psychic): while leading a unit, that unit is eligible to declare a Charge in a turn in which it Advanced.',
      'Inspiring Exemplar: destroying an enemy Character in melee grants +1 CP and +1 Attack for the rest of the battle. Leads Strike Squad or Purgation Squad.'
    ],
    'Grand Master in Nemesis Dreadknight': [
      'Surge of Wrath: re-roll Hit rolls, Wound rolls and Damage rolls for melee attacks targeting Monster or Vehicle units.',
      'Warrior Strategist: once per battle round, reduce a Stratagem CP cost targeting this unit by 1 CP. Deep Strike & Gate of Infinity.'
    ],
    'Venerable Dreadnought': [
      'Guidance of the Ancients (Psychic): after shooting, select 1 enemy unit hit; friendly Grey Knights units add +1 to Hit against that target this phase. Deep Strike & Gate of Infinity.'
    ],
    'Brotherhood Terminator Squad': [
      'Hammerhand / Driven Steel: melee weapons improve AP by 1 against non-Monster/Vehicle targets.',
      'Narthecium & Ancient\u2019s Banner: Apothecary returns 1 destroyed Terminator in your Command Phase; Banner adds +1 OC to models in the unit.'
    ],
    'Strike Squad': [
      'Sanctifying Ritual (Psychic): sticky objectives; retains control of an Objective Marker after moving off it. Scouts 6", Deep Strike & Gate of Infinity.'
    ],
    'Paladin Squad': [
      'Martial Paragon: on a turn in which this unit made a Charge move, add +1 to the Damage characteristic of its melee weapons.',
      'Narthecium & Ancient\u2019s Banner: Apothecary returns 1 destroyed Paladin in your Command Phase; Banner adds +1 OC.'
    ],
    'Purifier Squad': [
      'Sanctity of Purpose: re-roll Wound rolls of 1 (+1 to Hit below Starting Strength, +1 to Wound below Half-strength).',
      'Warpbane Synergy: projects a 6-Unit Hallowed Ground aura in Warpbane Task Force.'
    ],
    'Interceptor Squad': [
      'Personal Teleporters: in your Shooting phase, after shooting, may make a 6-Unit Normal move (cannot charge; or D6+1" Echojump with Charge kept in Immaterial Interdiction).'
    ],
    'Purgation Squad': [
      'Righteous Persecution: after shooting, 1 non-Monster/Vehicle enemy hit is Pinned (-2" Move and -2 to Charge rolls until your next turn).'
    ],
    'Nemesis Dreadknight': [
      'Indomitable Spirit (Psychic): eligible to shoot and declare a Charge in a turn in which it Advanced or Fell Back. Deep Strike & Gate of Infinity.'
    ],
    'Rhino': [
      'Carries 12 non-Terminator Grey Knights Infantry. Self-Repair (1W/turn) & Aegis (6+ FNP vs Mortal Wounds within 6 Units).'
    ],
    'Razorback': [
      'Carries 6 non-Terminator Grey Knights Infantry. Fire Support: disembarked units re-roll Wound rolls against a target hit by this Razorback this phase.'
    ],
    'Land Raider': [
      'Carries 12 Infantry (Terminators count as 2). Assault Ramp: units disembarking after a Normal move may still declare a Charge.'
    ],
    'Land Raider Crusader': [
      'Carries 16 Infantry (Terminators count as 2). Assault Ramp: units disembarking after a Normal move may still declare a Charge.'
    ],
    'Land Raider Redeemer': [
      'Carries 14 Infantry (Terminators count as 2). Assault Ramp: units disembarking after a Normal move may still declare a Charge.'
    ],
    'Stormraven Gunship': [
      '11e Hover Gunship (M14", Aircraft removed): carries 12 Infantry (Terminators count as 2). Resilient: incoming Damage reduced by 1 (minimum 1).'
    ]
  };

  var DB = {
    'Warpbane Task Force': 'Hallowed Ground: re-roll Hit rolls of 1 army-wide; Purifier Squads and units wholly within Hallowed Ground (your DZ, within 6" of Purifiers, or NML/Enemy DZ when controlling >= half its Objectives) re-roll ALL Hit rolls.',
    'Brotherhood Strike': 'Fury of Titan: units set up via Deep Strike this turn re-roll Hit rolls of 1 and Wound rolls of 1.',
    'Hallowed Conclave': 'Duty Before All: Grey Knights Terminator units are eligible to shoot and declare a Charge in a turn in which they Fell Back.',
    'Banishers': 'Channelled Force: in the Fight phase, Psychic melee weapons gain Sustained Hits 1 (or Lethal Hits against Monster/Vehicle targets).',
    'Sanctic Spearhead': 'Mailed Fist: Grey Knights Vehicle units auto-Advance +6" and their ranged weapons gain [Assault].',
    'Augurium Task Force': 'Prescient Redeployment: from Battle Round 2 onwards, redeploy 1 unengaged Grey Knights unit into Strategic Reserves at the start of your Movement phase.',
    'Argent Assault': 'Dauntless Champions: when a Paladin Squad fights and its melee Strength is lower than the target\u2019s Toughness, add +1 to the Wound roll.',
    'Fires of Purgation': 'Searing Soulflame: Purgation Squad ranged attacks gain +1 Strength on Objectives and Pinned targets must take a Battle-shock test at -1.',
    'Immaterial Interdiction': 'Echojump: Interceptor Squads may make a D6+1" post-shooting move that still leaves them eligible to declare a Charge.'
  };

  var DET = {
    'Warpbane Task Force': 'Hallowed Ground',
    'Brotherhood Strike': 'Fury of Titan',
    'Hallowed Conclave': 'Duty Before All',
    'Banishers': 'Channelled Force',
    'Sanctic Spearhead': 'Mailed Fist',
    'Augurium Task Force': 'Prescient Redeployment',
    'Argent Assault': 'Dauntless Champions',
    'Fires of Purgation': 'Searing Soulflame',
    'Immaterial Interdiction': 'Echojump'
  };

  // Exact 11th Edition Grey Knights Faction Pack v1.0 Detachment Point costs
  var DPC = {
    'Warpbane Task Force': 3,
    'Brotherhood Strike': 2,
    'Hallowed Conclave': 2,
    'Banishers': 2,
    'Sanctic Spearhead': 2,
    'Augurium Task Force': 2,
    'Argent Assault': 1,
    'Fires of Purgation': 1,
    'Immaterial Interdiction': 1
  };

  var EPIC = {
    'Castellan Crowe': ['Purifier Squad'],
    'Grand Master Voldus': ['Brotherhood Terminator Squad', 'Paladin Squad'],
    'Grand Master': ['Brotherhood Terminator Squad', 'Paladin Squad'],
    'Brother-Captain': ['Brotherhood Terminator Squad', 'Paladin Squad'],
    'Brotherhood Librarian': ['Brotherhood Terminator Squad', 'Paladin Squad'],
    'Brotherhood Chaplain': ['Brotherhood Terminator Squad', 'Paladin Squad'],
    'Brotherhood Techmarine': ['Strike Squad', 'Purgation Squad'],
    'Brotherhood Champion': ['Strike Squad', 'Purgation Squad']
  };

  var MAXM = {
    'Brotherhood Terminator Squad': 4,
    'Strike Squad': 2,
    'Paladin Squad': 4,
    'Purifier Squad': 2,
    'Interceptor Squad': 2,
    'Purgation Squad': 2
  };

  // Exact October 2026 Munitorum Field Manual Squad Size Tiers
  var SZ = {
    'Brotherhood Terminator Squad': [[4, 150], [5, 185], [8, 315], [10, 380]],
    'Strike Squad': [[5, 125], [10, 250]],
    'Paladin Squad': [[4, 185], [5, 230], [8, 385], [10, 490]],
    'Purifier Squad': [[5, 145], [10, 290]],
    'Interceptor Squad': [[5, 135], [10, 270]],
    'Purgation Squad': [[5, 115], [10, 230]]
  };

  var ALT = {
    'Grand Master': {
      sq: [
        {
          n: 'Psycannon & Nemesis Force Weapon',
          rep: ['Storm Bolter'],
          w: ['Psycannon|r|24|3|2|8|-1|2|Psychic']
        },
        {
          n: 'Incinerator & Nemesis Force Weapon',
          rep: ['Storm Bolter'],
          w: ['Incinerator|r|12|D6|?|6|-1|1|Torrent, Ignores Cover']
        }
      ]
    },
    'Brother-Captain': {
      sq: [
        {
          n: 'Psycannon & Nemesis Force Weapon',
          rep: ['Storm Bolter'],
          w: ['Psycannon|r|24|3|2|8|-1|2|Psychic']
        },
        {
          n: 'Incinerator & Nemesis Force Weapon',
          rep: ['Storm Bolter'],
          w: ['Incinerator|r|12|D6|?|6|-1|1|Torrent, Ignores Cover']
        }
      ]
    },
    'Brotherhood Librarian': {
      sq: [
        {
          n: 'Combi-weapon',
          rep: ['Storm Bolter'],
          w: ['Combi-weapon|r|24|1|4|4|0|1|RF Anti-Infantry 4+ DW']
        }
      ]
    },
    'Grand Master in Nemesis Dreadknight': {
      sq: [
        {
          n: 'Nemesis Daemon Greathammer',
          rep: ['Dreadfists'],
          w: ['Nemesis Daemon Greathammer|m||5|3|14|-3|D6+1|Psychic']
        },
        {
          n: 'Nemesis Greatsword',
          rep: ['Dreadfists'],
          w: [
            'Nemesis Greatsword (Strike)|m||5|2|10|-2|D6|Psychic',
            'Nemesis Greatsword (Sweep)|m||10|2|5|-1|1|Psychic'
          ]
        },
        {
          n: 'Nemesis Mace (Anti-Character)',
          rep: ['Dreadfists'],
          w: ['Nemesis Mace|m||5|2|6|-3|3|Anti-Character 2+, PREC, Psychic']
        },
        {
          n: 'Nemesis Flail',
          rep: ['Dreadfists'],
          w: ['Nemesis Flail|m||10|2|5|-1|2|Psychic']
        }
      ],
      md: [
        {
          g: 'Ranged Heavy Weapons (up to 2, no duplicates)',
          cap: 2,
          o: [
            { n: 'Heavy Psycannon', slot: 'r', w: ['Heavy Psycannon|r|24|6|3|10|-2|3|Ignores Cover, Psychic'] },
            { n: 'Sublimator', slot: 'r', w: ['Sublimator|r|18|2|3|9|-4|D6|Melta 4, Psychic'] },
            { n: 'Gatling Psilencer', slot: 'r', w: ['Gatling Psilencer|r|24|12|3|6|-1|1|SH1, Psychic'] },
            { n: 'Heavy Incinerator', slot: 'r', w: ['Heavy Incinerator|r|18|2D6|?|6|-1|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Nemesis Dreadknight': {
      sq: [
        {
          n: 'Nemesis Daemon Greathammer',
          rep: ['Dreadfists'],
          w: ['Nemesis Daemon Greathammer|m||5|4|14|-3|D6+1|Psychic']
        },
        {
          n: 'Nemesis Greatsword',
          rep: ['Dreadfists'],
          w: [
            'Nemesis Greatsword (Strike)|m||5|3|10|-2|D6|Psychic',
            'Nemesis Greatsword (Sweep)|m||10|3|5|-1|1|Psychic'
          ]
        }
      ],
      md: [
        {
          g: 'Ranged Heavy Weapons (up to 2, no duplicates)',
          cap: 2,
          o: [
            { n: 'Heavy Psycannon', slot: 'r', w: ['Heavy Psycannon|r|24|6|3|10|-2|3|Ignores Cover, Psychic'] },
            { n: 'Heavy Incinerator', slot: 'r', w: ['Heavy Incinerator|r|18|2D6|?|6|-1|1|Torrent, Ignores Cover'] },
            { n: 'Gatling Psilencer', slot: 'r', w: ['Gatling Psilencer|r|24|12|3|6|-1|1|SH1, Psychic'] }
          ]
        }
      ]
    },
    'Venerable Dreadnought': {
      sq: [
        {
          n: 'Twin Lascannon',
          rep: ['Assault Cannon'],
          w: ['Twin Lascannon|r|48|1|3|12|-3|D6+1|']
        },
        {
          n: 'Heavy Plasma Cannon',
          rep: ['Assault Cannon'],
          w: ['Heavy Plasma Cannon|r|36|D3|3|8|-3|3|BL HZ']
        }
      ],
      md: [
        {
          g: 'Secondary Arm Weapon',
          cap: 1,
          o: [
            { n: 'Heavy Flamer', slot: 'r', w: ['Heavy Flamer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Brotherhood Terminator Squad': {
      md: [
        {
          g: 'Special Weapons (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Psycannon', slot: 'r', w: ['Psycannon|r|24|3|3|8|-1|2|Psychic'] },
            { n: 'Incinerator', slot: 'r', w: ['Incinerator|r|12|D6|?|6|-1|1|Torrent, Ignores Cover'] },
            { n: 'Psilencer', slot: 'r', w: ['Psilencer|r|24|6|3|5|0|1|SH1, Psychic'] }
          ]
        },
        {
          g: 'Command Upgrades (+0 pts)',
          cap: 2,
          o: [
            { n: 'Apothecary Narthecium', slot: 'x', w: [] },
            { n: "Ancient's Banner (+1 OC)", slot: 'x', w: [] }
          ]
        }
      ]
    },
    'Paladin Squad': {
      md: [
        {
          g: 'Heavy Weapons (up to 2 per 5 models)',
          cap: 2,
          o: [
            { n: 'Psycannon', slot: 'r', w: ['Psycannon|r|24|3|2|8|-1|2|Psychic'] },
            { n: 'Incinerator', slot: 'r', w: ['Incinerator|r|12|D6|?|6|-1|1|Torrent, Ignores Cover'] },
            { n: 'Psilencer', slot: 'r', w: ['Psilencer|r|24|6|2|5|0|1|SH1, Psychic'] }
          ]
        },
        {
          g: 'Command Upgrades (+0 pts)',
          cap: 2,
          o: [
            { n: 'Apothecary Narthecium', slot: 'x', w: [] },
            { n: "Ancient's Banner (+1 OC)", slot: 'x', w: [] }
          ]
        }
      ]
    },
    'Strike Squad': {
      md: [
        {
          g: 'Special Weapons (1 per 5 models, replaces Nemesis weapon)',
          cap: 1,
          o: [
            { n: 'Psycannon', slot: 'rm', w: ['Psycannon|r|24|3|3|8|-1|2|Psychic', 'Close Combat Weapon|m||3|3|4|0|1|'] },
            { n: 'Incinerator', slot: 'rm', w: ['Incinerator|r|12|D6|?|6|-1|1|Torrent, Ignores Cover', 'Close Combat Weapon|m||3|3|4|0|1|'] },
            { n: 'Psilencer', slot: 'rm', w: ['Psilencer|r|24|6|3|5|0|1|SH1, Psychic', 'Close Combat Weapon|m||3|3|4|0|1|'] }
          ]
        }
      ]
    },
    'Purifier Squad': {
      md: [
        {
          g: 'Special Weapons (up to 2 per 5 models, replaces Nemesis weapon)',
          cap: 2,
          o: [
            { n: 'Psycannon', slot: 'rm', w: ['Psycannon|r|24|3|3|8|-1|2|Psychic', 'Close Combat Weapon|m||3|3|4|0|1|'] },
            { n: 'Incinerator', slot: 'rm', w: ['Incinerator|r|12|D6|?|6|-1|1|Torrent, Ignores Cover', 'Close Combat Weapon|m||3|3|4|0|1|'] },
            { n: 'Psilencer', slot: 'rm', w: ['Psilencer|r|24|6|3|5|0|1|SH1, Psychic', 'Close Combat Weapon|m||3|3|4|0|1|'] }
          ]
        }
      ]
    },
    'Interceptor Squad': {
      md: [
        {
          g: 'Special Weapons (1 per 5 models, replaces Nemesis weapon)',
          cap: 1,
          o: [
            { n: 'Psycannon', slot: 'rm', w: ['Psycannon|r|24|3|3|8|-1|2|Psychic', 'Close Combat Weapon|m||3|3|4|0|1|'] },
            { n: 'Incinerator', slot: 'rm', w: ['Incinerator|r|12|D6|?|6|-1|1|Torrent, Ignores Cover', 'Close Combat Weapon|m||3|3|4|0|1|'] }
          ]
        }
      ]
    },
    'Purgation Squad': {
      md: [
        {
          g: 'Heavy Weapons (up to 4 per 5 models, replaces Nemesis weapon)',
          cap: 4,
          o: [
            { n: 'Psycannon', slot: 'rm', w: ['Psycannon|r|24|3|3|8|-1|2|Psychic', 'Close Combat Weapon|m||3|3|4|0|1|'] },
            { n: 'Incinerator', slot: 'rm', w: ['Incinerator|r|12|D6|?|6|-1|1|Torrent, Ignores Cover', 'Close Combat Weapon|m||3|3|4|0|1|'] },
            { n: 'Psilencer', slot: 'rm', w: ['Psilencer|r|24|6|3|5|0|1|SH1, Psychic', 'Close Combat Weapon|m||3|3|4|0|1|'] }
          ]
        }
      ]
    },
    'Razorback': {
      sq: [
        {
          n: 'Twin Lascannon',
          rep: ['Twin Heavy Bolter'],
          w: ['Twin Lascannon|r|48|1|3|12|-3|D6+1|']
        },
        {
          n: 'Twin Assault Cannon',
          rep: ['Twin Heavy Bolter'],
          w: ['Twin Assault Cannon|r|24|6|3|6|0|1|DW']
        }
      ]
    },
    'Stormraven Gunship': {
      sq: [
        {
          n: 'Twin Lascannon & Twin Multi-melta',
          rep: ['Twin Assault Cannon', 'Typhoon Missile Launcher'],
          w: [
            'Twin Lascannon|r|48|1|3|12|-3|D6+1|',
            'Twin Multi-melta|r|18|2|3|9|-4|D6|Melta 2'
          ]
        }
      ],
      md: [
        {
          g: 'Side Sponsons',
          cap: 1,
          o: [
            { n: 'Hurricane Bolters (x2)', slot: 'r', w: ['Hurricane Bolters (x2)|r|24|12|3|4|0|1|RF'] }
          ]
        }
      ]
    }
  };

  var CAP = {
    'Rhino': 12,
    'Razorback': 6,
    'Land Raider': 12,
    'Land Raider Crusader': 16,
    'Land Raider Redeemer': 14,
    'Stormraven Gunship': 12,
    'Grey Knights Thunderhawk Gunship': 30
  };

  var FDECK = {
    'Rhino': 2
  };

  // Rectangular hull footprints (Walkers stay round-based for smooth terrain navigation)
  var V_DIM = {
    'Rhino': { l: 4.5, w: 3 },
    'Razorback': { l: 4.5, w: 3 },
    'Land Raider': { l: 6.5, w: 4.2 },
    'Land Raider Crusader': { l: 6.5, w: 4.2 },
    'Land Raider Redeemer': { l: 6.5, w: 4.2 },
    'Stormraven Gunship': { l: 7.5, w: 6.5 },
    'Stormhawk Interceptor': { l: 6.5, w: 5.5 },
    'Stormtalon Gunship': { l: 6.0, w: 5.0 },
    'Grey Knights Thunderhawk Gunship': { l: 10.5, w: 9.5 }
  };

  var ARMYRULE = {
    t: 'Gate of Infinity',
    d: 'At the end of your opponent\u2019s Fight phase, select up to 1 / 2 / 3 unengaged Grey Knights units with Gate of Infinity (at 500 / 1000 / 2000 pts) and place them into Strategic Reserves to Deep Strike on your next turn. In 11th Edition, [Psychic] weapons ignore negative modifiers to BS/WS and Hit rolls.',
    l: [
      ['Gate of Infinity', 'End of opponent\u2019s turn: redeploy up to 1 / 2 / 3 unengaged Grey Knights Psyker units into Strategic Reserves.'],
      ['11e [Psychic] Weapons', 'Attacks made with [Psychic] weapons ignore negative modifiers to BS, WS and Hit rolls.']
    ]
  };

  var DEEP_STRIKE = [
    'Castellan Crowe',
    'Grand Master Voldus',
    'Grand Master',
    'Brother-Captain',
    'Brotherhood Librarian',
    'Brotherhood Chaplain',
    'Brotherhood Champion',
    'Grand Master in Nemesis Dreadknight',
    'Venerable Dreadnought',
    'Brotherhood Terminator Squad',
    'Strike Squad',
    'Paladin Squad',
    'Purifier Squad',
    'Interceptor Squad',
    'Purgation Squad',
    'Nemesis Dreadknight'
  ];

  var SCOUTS = {
    'Strike Squad': 6
  };

  var ROLES = {
    screen: ['Strike Squad', 'Rhino'],
    artillery: [],
    gunline: [
      'Purgation Squad',
      'Purifier Squad',
      'Venerable Dreadnought',
      'Razorback',
      'Land Raider',
      'Stormraven Gunship'
    ]
  };

  var AI_ROLE = {
    'Castellan Crowe': 'hybrid',
    'Grand Master Voldus': 'melee',
    'Grand Master': 'melee',
    'Brother-Captain': 'melee',
    'Brotherhood Librarian': 'hybrid',
    'Brotherhood Chaplain': 'melee',
    'Brotherhood Techmarine': 'hybrid',
    'Brotherhood Champion': 'melee',
    'Grand Master in Nemesis Dreadknight': 'hybrid',
    'Venerable Dreadnought': 'gunline',
    'Brotherhood Terminator Squad': 'melee',
    'Strike Squad': 'screen',
    'Paladin Squad': 'melee',
    'Purifier Squad': 'hybrid',
    'Interceptor Squad': 'hybrid',
    'Purgation Squad': 'gunline',
    'Nemesis Dreadknight': 'hybrid',
    'Rhino': 'transport',
    'Razorback': 'transport',
    'Land Raider': 'transport',
    'Land Raider Crusader': 'transport',
    'Land Raider Redeemer': 'transport',
    'Stormraven Gunship': 'transport',
    'Stormhawk Interceptor': 'aircraft',
    'Stormtalon Gunship': 'aircraft',
    'Grey Knights Thunderhawk Gunship': 'transport'
  };

  /* ---- Helpers ---- */

  function isGkArmy(army) {
    return !!(army && army.f === 'greyknights');
  }

  function hasDet(army, name) {
    return !!(army && Array.isArray(army.dets) && army.dets.indexOf(name) !== -1);
  }

  function defaultWnf(S, T) {
    if (S >= T * 2) return [2, 'S >= 2xT'];
    if (S > T) return [3, 'S > T'];
    if (S === T) return [4, 'S = T'];
    if (S * 2 <= T) return [6, 'S <= T/2'];
    return [5, 'S < T'];
  }

  function gkRadius(kw, nm) {
    if (/Thunderhawk|Titanic/.test(nm || '') || /Titanic/.test(kw || '')) return 3.2;
    if (/Dreadknight/.test(nm || '')) return 1.85;
    if (/Dreadnought/.test(nm || '')) return 1.2;
    if (/Walker|Transport|Vehicle/.test(kw || '')) return 1.5;
    if (/Terminator/.test(kw || '')) return 0.8;
    return 0.65;
  }

  function isBelowStartingStrength(u) {
    if (!u || !Array.isArray(u.models) || !u.models.length) return false;
    if (u.n > 1) return u.models.length < u.n;
    var m = /W(\d+)/.exec(u.stats || '');
    var w0 = m ? +m[1] : 1;
    var cur = u.models[0].w == null ? w0 : u.models[0].w;
    return cur < w0;
  }

  function isBelowHalfStrength(u) {
    if (!u || !Array.isArray(u.models) || !u.models.length) return false;
    if (u.n > 1) return u.models.length * 2 < u.n;
    var m = /W(\d+)/.exec(u.stats || '');
    var w0 = m ? +m[1] : 1;
    var cur = u.models[0].w == null ? w0 : u.models[0].w;
    return cur * 2 < w0;
  }

  function isInHallowedGround(u, ctx) {
    if (!u || !ctx || !(u.models && u.models.length)) return false;
    if (u.name === 'Purifier Squad') return true;
    var ed = ctx.ed;
    var units = ctx.units || [];

    // 1. Within 6" of any friendly Purifier Squad
    if (typeof ed === 'function') {
      var nearPurifiers = units.some(function (z) {
        return z.p === u.p && z.status === 'placed' && z.name === 'Purifier Squad' &&
          (z.models || []).some(function (pm) {
            return pm.placed !== false && u.models.some(function (um) {
              return um.placed !== false && ed(um, pm) <= 6 + 1e-9;
            });
          });
      });
      if (nearPurifiers) return true;
    }

    // 2. Wholly within own Deployment Zone
    var M = WH.mapsAPI || {};
    var board = ctx.board || { W: 44, H: 44 };
    var mapId = (ctx.cfg && ctx.cfg.map) || 'dow';
    if (M.zoneRect) {
      var zr = M.zoneRect(mapId, u.p, board);
      if (zr && u.models.every(function (m) {
        return m.placed === false || (m.x >= zr[0] && m.x <= zr[2] && m.y >= zr[1] && m.y <= zr[3]);
      })) {
        return true;
      }
    }
    return false;
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    onFnp: function () {
      return null;
    },

    // Rhino 6" Aegis aura (6+ FNP vs Mortal Wounds)
    onFnpMod: function (u, isMW, ctx) {
      if (!u || !isMW || !ctx || typeof ctx.ed !== 'function') return null;
      var nearRhino = (ctx.units || []).some(function (z) {
        return z.p === u.p && z.status === 'placed' && z.name === 'Rhino' &&
          (z.models || []).some(function (rm) {
            return rm.placed !== false && (u.models || []).some(function (um) {
              return um.placed !== false && ctx.ed(um, rm) <= 6 + 1e-9;
            });
          });
      });
      return nearRhino ? 6 : null;
    },

    onFightsFirst: function () {
      return false;
    },

    // Ancient's Banner (+1 OC)
    onTargetOcMod: function (u, oc) {
      if (!u || oc <= 0) return oc;
      if (u.spec && u.spec["Ancient's Banner (+1 OC)"] > 0) return oc + 1;
      return oc;
    },

    onMoveMod: function () {
      return 0;
    },

    // Sanctic Spearhead ("Mailed Fist"): Vehicles auto-Advance +6"
    onAdvanceMod: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (u && isGkArmy(A) && hasDet(A, 'Sanctic Spearhead') && /Vehicle/.test(u.kw || '')) {
        return 6;
      }
      return 0;
    },

    onChargeMod: function () {
      return 0;
    },

    canShootAfterAdvance: function (u, ctx) {
      if (!u) return false;
      if (u.name === 'Nemesis Dreadknight') return true;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return !!(isGkArmy(A) && hasDet(A, 'Sanctic Spearhead') && /Vehicle/.test(u.kw || ''));
    },

    canShootAfterFallBack: function (u, ctx) {
      if (!u) return false;
      if (u.name === 'Nemesis Dreadknight') return true;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return !!(isGkArmy(A) && hasDet(A, 'Hallowed Conclave') && /Terminator/.test(u.kw || ''));
    },

    canChargeAfterAdvance: function (u) {
      return !!(u && (u.name === 'Nemesis Dreadknight' || u.ldr === 'Brotherhood Champion'));
    },

    canChargeAfterFallBack: function (u, ctx) {
      if (!u) return false;
      if (u.name === 'Nemesis Dreadknight') return true;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return !!(isGkArmy(A) && hasDet(A, 'Hallowed Conclave') && /Terminator/.test(u.kw || ''));
    },

    canChargeReroll: function (u) {
      return !!(u && (u.ldr === 'Brotherhood Chaplain' || u.name === 'Brotherhood Chaplain'));
    },

    canEmbark: function (u, transport) {
      if (!u || !transport) return true;
      if (!/Infantry/.test(u.kw || '')) return false;
      if (/^(Rhino|Razorback)$/.test(transport.name)) {
        return !/Terminator/.test(u.kw || '');
      }
      return true;
    },

    canAssaultDisembark: function (transport) {
      return !!(transport && /^Land Raider/.test(transport.name));
    },

    onStickyObjective: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (isGkArmy(A) && u.name === 'Strike Squad' && !u.bs) {
        return 'Strike Squad (Sanctifying Ritual)';
      }
      return '';
    },

    onPostCharge: function () {
      return null;
    },

    // Grand Master & GMNDK Warrior Strategist (-1 CP once per battle round)
    onStratCost: function (u, stratId, baseCost) {
      if (u && !u.freeStratUsed &&
          (u.name === 'Grand Master' || u.ldr === 'Grand Master' || u.name === 'Grand Master in Nemesis Dreadknight')) {
        return Math.max(0, baseCost - 1);
      }
      return baseCost;
    },

    // Brotherhood Librarian Haloed in Soulfire (18" range cap) & Techmarine Lone Operative (12" near Vehicle)
    onTargetFilter: function (u, t, w, d, ctx) {
      if (!t) return true;
      if ((t.ldr === 'Brotherhood Librarian' || t.name === 'Brotherhood Librarian') && d > 18 + 1e-9) {
        return false;
      }
      if (t.name === 'Brotherhood Techmarine' && !t.ldr && d > 12 + 1e-9 && ctx && typeof ctx.ed === 'function') {
        var nearVeh = (ctx.units || []).some(function (v) {
          return v.p === t.p && v.status === 'placed' && /Vehicle/.test(v.kw || '') &&
            (v.models || []).some(function (vm) {
              return vm.placed !== false && (t.models || []).some(function (tm) {
                return tm.placed !== false && ctx.ed(tm, vm) <= 3 + 1e-9;
              });
            });
        });
        if (nearVeh) return false;
      }
      return true;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var me = c.kind === 'melee';
      var sh = c.kind === 'shoot';
      var uArm = ctx && ctx.arm && ctx.arm[u.p];
      var tArm = ctx && ctx.arm && ctx.arm[t.p];
      var gk = isGkArmy(uArm);
      var tGk = isGkArmy(tArm);
      var isPsychicWpn = /\bPsychic\b/i.test((w && w.kw) || '');
      if (!gk && !tGk && !isPsychicWpn) return R;

      var ds = (gk && uArm.dets) || [];
      var tNo = ctx && typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx && ctx.tNo != null ? ctx.tNo : 0);
      var wnf = (ctx && typeof ctx.wnf === 'function') ? ctx.wnf : defaultWnf;

      var ch = (R.ch || []).slice();
      var cw = (R.cw || []).slice();
      var cs = (R.cs || []).slice();
      var hm = R.hm || 0;
      var wm = R.wm || 0;
      var r1 = !!R.r1;
      var rha = !!R.rha;
      var wr1 = !!R.wr1;
      var wra = !!R.wra;
      var lh = !!R.lh;
      var shHits = R.sh || 0;
      var ap = R.ap || 0;
      var S = R.S;
      var wn = R.wn;
      var dmgMod = R.dmgMod || 0;
      var models = R.models;

      if (gk) {
        // 1. Warpbane Task Force (Hallowed Ground)
        if (ds.indexOf('Warpbane Task Force') !== -1) {
          if (isInHallowedGround(u, ctx)) {
            rha = true;
            ch.push(['ok', 'Hallowed Ground (Warpbane Task Force): wholly in Hallowed Ground / Purifier Squad, re-roll ALL Hit rolls.']);
          } else {
            r1 = true;
            ch.push(['ok', 'Hallowed Ground (Warpbane Task Force): re-roll Hit rolls of 1.']);
          }
        }

        // 2. Brotherhood Strike (Fury of Titan)
        if (ds.indexOf('Brotherhood Strike') !== -1 && u.arrivedThisTurn) {
          r1 = true;
          wr1 = true;
          ch.push(['ok', 'Fury of Titan (Brotherhood Strike): arrived via Deep Strike, re-roll Hit rolls of 1.']);
          cw.push(['ok', 'Fury of Titan (Brotherhood Strike): arrived via Deep Strike, re-roll Wound rolls of 1.']);
        }

        // 3. Banishers (Channelled Force)
        if (me && ds.indexOf('Banishers') !== -1 && isPsychicWpn) {
          if (/Monster|Vehicle/.test(t.kw || '')) {
            lh = true;
            ch.push(['ok', 'Channelled Force (Banishers): Psychic melee weapons gain Lethal Hits against Monster/Vehicle targets.']);
          } else {
            shHits = Math.max(shHits, 1);
            ch.push(['ok', 'Channelled Force (Banishers): Psychic melee weapons gain Sustained Hits 1.']);
          }
        }

        // 4. Grand Master Might of Titan (+3 Attacks & +3 Strength in melee once per battle)
        if (me && u.gkMightTurn === tNo && (u.name === 'Grand Master' || (u.ldr === 'Grand Master' && w.own === 'ld'))) {
          S += 3;
          wn = wnf(S, R.T);
          if (Array.isArray(models)) {
            models = models.map(function (entry) {
              return Object.assign({}, entry, { b: (entry.b || 0) + 3 });
            });
          }
          ch.push(['ok', 'Might of Titan (Grand Master): +3 Attacks this Fight phase.']);
          cw.push(['ok', 'Might of Titan (Grand Master): +3 Strength this Fight phase.']);
        }

        // 5. Argent Assault (Dauntless Champions)
        if (me && ds.indexOf('Argent Assault') !== -1 && u.name === 'Paladin Squad' && S != null && R.T != null && S < R.T) {
          wm += 1;
          cw.push(['ok', 'Dauntless Champions (Argent Assault): Paladin Squad S < T, +1 to Wound.']);
        }

        // 6. Fires of Purgation (+1 S for Purgation Squad shooting on Objectives)
        if (sh && ds.indexOf('Fires of Purgation') !== -1 && u.name === 'Purgation Squad' && typeof ctx.objIn === 'function') {
          var OBJ = ctx.OBJ || [];
          var onObjSelf = (u.models || []).some(function (m) {
            return m.placed !== false && OBJ.some(function (o) { return ctx.objIn(m, o); });
          });
          if (onObjSelf) {
            S += 1;
            wn = wnf(S, R.T);
            cw.push(['ok', 'Searing Soulflame (Fires of Purgation): +1 Strength while on an Objective.']);
          }
        }

        // 7. Leader & Datasheet Offensive Rules
        if (sh && u.ldr === 'Castellan Crowe' && w.n === 'Purifying Flame' && Array.isArray(models)) {
          models = models.map(function (entry) {
            return Object.assign({}, entry, { b: (entry.b || 0) + 1 });
          });
          ch.push(['ok', 'Champion of the Order of Purifiers (Castellan Crowe): +1 Attack on Purifying Flame.']);
        }

        if ((u.name === 'Castellan Crowe' || (u.ldr === 'Castellan Crowe' && w.own === 'ld')) && /Character/.test(t.kw || '')) {
          rha = true;
          ch.push(['ok', 'Foresight (Castellan Crowe): re-roll Hit rolls against Character units.']);
        }

        if (me && u.ldr === 'Brother-Captain') {
          lh = true;
          ch.push(['ok', 'Hammerhand (Brother-Captain): melee weapons gain Lethal Hits.']);
        }

        if (u.name === 'Brother-Captain' || (u.ldr === 'Brother-Captain' && w.own === 'ld')) {
          wra = true;
          cw.push(['ok', 'Eye of Judgement (Brother-Captain): re-roll Wound rolls.']);
        }

        if (me && u.name === 'Grand Master in Nemesis Dreadknight' && /Monster|Vehicle/.test(t.kw || '')) {
          rha = true;
          wra = true;
          ch.push(['ok', 'Surge of Wrath: re-roll Hit rolls in melee against Monster/Vehicle targets.']);
          cw.push(['ok', 'Surge of Wrath: re-roll Wound rolls in melee against Monster/Vehicle targets.']);
        }

        if (me && u.name === 'Brotherhood Terminator Squad' && !/Monster|Vehicle/.test(t.kw || '')) {
          ap += 1;
          cs.push(['ok', 'Driven Steel (Brotherhood Terminators): +1 AP in melee against non-Monster/Vehicle targets.']);
        }

        if (me && u.name === 'Paladin Squad' && u.chg) {
          dmgMod += 1;
          cw.push(['ok', 'Martial Paragon (Paladin Squad): +1 Damage in melee on the turn this unit charged.']);
        }

        if (u.name === 'Purifier Squad') {
          wr1 = true;
          cw.push(['ok', 'Sanctity of Purpose (Purifier Squad): re-roll Wound rolls of 1.']);
          if (isBelowStartingStrength(u)) {
            hm += 1;
            ch.push(['ok', 'Sanctity of Purpose: below Starting Strength, +1 to Hit.']);
          }
          if (isBelowHalfStrength(u)) {
            wm += 1;
            cw.push(['ok', 'Sanctity of Purpose: below Half-strength, +1 to Wound.']);
          }
        }

        if (t.gkGuided === tNo) {
          hm += 1;
          ch.push(['ok', 'Guidance of the Ancients (Venerable Dreadnought): +1 to Hit against marked target.']);
        }

        if (u.techBuff != null && tNo <= u.techBuff + 1) {
          hm += 1;
          ch.push(['ok', 'Blessing of the Omnissiah (Brotherhood Techmarine): +1 to Hit.']);
        }
      }

      // Defender Rules (Target is Grey Knights)
      if (tGk) {
        if (t.ldr === 'Grand Master Voldus' || t.name === 'Grand Master Voldus') {
          hm -= 1;
          ch.push(['bad', 'Sanctuary (Grand Master Voldus): incoming attacks suffer -1 to Hit.']);
        }
        if (t.name === 'Stormraven Gunship' && w && w.D && (/D/.test(String(w.D)) || +w.D > 1)) {
          dmgMod -= 1;
          cs.push(['ok', 'Resilient (Stormraven Gunship): incoming Damage reduced by 1 (minimum 1).']);
        }
      }

      // 11th Edition [Psychic] Weapon Rule: ignore negative modifiers to BS/WS and Hit rolls!
      if (isPsychicWpn && hm < 0) {
        hm = 0;
        ch.push(['ok', '11e [Psychic] Weapon: ignores negative modifiers to Hit rolls.']);
      }

      var inv = R.inv != null ? R.inv : 9;
      var sn = R.sv != null ? Math.min(R.sv + ap, inv) : R.sn;
      var snG = R.mk ? R.snG : sn;

      return Object.assign({}, R, {
        models: models,
        S: S,
        wn: wn,
        hm: hm,
        wm: wm,
        r1: r1,
        rha: rha,
        wr1: wr1,
        wra: wra,
        lh: lh,
        sh: shHits,
        ap: ap,
        sn: sn,
        snG: snG,
        dmgMod: dmgMod,
        ch: ch,
        cw: cw,
        cs: cs
      });
    }
  };

  /* ---- Register Faction ---- */

  WH.registerFaction('greyknights', {
    name: 'Grey Knights',
    dets: DETS,
    units: UNITS,
    weapons: WEAPONS,
    INVL: INVL,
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
    rad: gkRadius,
    radiusFn: gkRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: [],
    scouts: SCOUTS,
    fnp: {},
    fnpMW: {},
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  /* ---- Baseline AI Profiles (Upgraded by js/ai/greyknights.js) ---- */

  var warpbaneProfile = {
    label: 'Warpbane Task Force (Crowe, Purifiers & Hallowed Ground)',
    preferredDetachments: ['Warpbane Task Force', 'Fires of Purgation', 'Immaterial Interdiction'],
    roleWeights: { hybrid: 1.5, melee: 1.4, gunline: 1.3, screen: 1.25, transport: 1.1, artillery: 0.9, aircraft: 0.9 },
    advanceBias: 1.05,
    stageInCover: 1.25,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: ['Purifier Squad', 'Castellan Crowe', 'Interceptor Squad', 'Grand Master in Nemesis Dreadknight', 'Nemesis Dreadknight'],
      backlineUnits: ['Purgation Squad', 'Venerable Dreadnought'],
      screenUnits: ['Strike Squad'],
      reservesUnits: ['Brotherhood Terminator Squad', 'Paladin Squad'],
      preferRuinsFor: ['Purifier Squad', 'Strike Squad', 'Purgation Squad'],
      transportPairs: {
        'Razorback': ['Purifier Squad', 'Strike Squad', 'Purgation Squad'],
        'Rhino': ['Purifier Squad', 'Strike Squad'],
        'Land Raider Redeemer': ['Paladin Squad', 'Brotherhood Terminator Squad']
      }
    },
    movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.3, targetPriority: ['Infantry', 'Elite', 'Vehicle', 'Monster', 'Character'] },
    charge: {
      maxChargeDist: 8,
      priorityOrder: ['Paladin Squad', 'Grand Master in Nemesis Dreadknight', 'Brotherhood Terminator Squad', 'Nemesis Dreadknight', 'Purifier Squad']
    }
  };

  WH.registerAI('greyknights', 'default', warpbaneProfile);
  WH.registerAI('greyknights', 'warpbane-purifiers', warpbaneProfile);
})(typeof globalThis !== 'undefined' ? globalThis : window);
