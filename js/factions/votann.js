// js/factions/votann.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/votann.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  // Ensure Twin-linked (TL) keyword exists regardless of load order
  if (typeof WH.registerKeyword === 'function' && !(WH.keywords && WH.keywords.TL)) {
    WH.registerKeyword('TL', {
      label: 'Twin-linked',
      pattern: /\b(?:TL|[Tt]win-[Ll]inked)\b/g,
      shortPattern: /\bTL\b/g,
      priority: 72,
      onWoundMods: function (state) { state.wra = true; }
    });
  }

  var DETS = [
    'Needga\u00e2rd Oathband',
    'Hearthfyre Arsenal',
    'Brandfast Oathband',
    'D\u00ealve Assault Shift',
    'Persecution Prospect',
    'Mercenary Oathband',
    'Hearthband',
    'Armoured Trailblazers',
    'Hearthguard Covenant',
    'Farseekers'
  ];

  var UNITS = [
    // Epic Heroes
    '\u00dbthar the Destined|95|1|Infantry, Character, Epic Hero, K\u00e2hl, Leagues of Votann|M5 T5 Sv3+ W5 Ld6+ OC1',
    // TODO(11e-verify): Confirm exact W/Sv on Buri Aegnirssen & Berehk Stornbröw cards
    'Buri Aegnirssen|85|1|Infantry, Character, Epic Hero, Leagues of Votann|M5 T6 Sv3+ W5 Ld6+ OC1',
    'Berehk Stornbr\u00f6w|95|1|Infantry, Character, Epic Hero, Cthonian, Leagues of Votann|M5 T6 Sv4+ W6 Ld6+ OC1',

    // Characters
    'K\u00e2hl|65|1|Infantry, Character, K\u00e2hl, Leagues of Votann|M5 T5 Sv3+ W4 Ld6+ OC1',
    'Einhyr Champion|65|1|Infantry, Character, Exoarmour, Einhyr Champion, Leagues of Votann|M5 T6 Sv2+ W5 Ld6+ OC1',
    'Grimnyr|65|3|Infantry, Character, Psyker, Leagues of Votann|M5 T5 Sv4+ W4 Ld6+ OC1',
    'Br\u00f4khyr Iron-master|70|5|Infantry, Character, Br\u00f4khyr, Leagues of Votann|M5 T5 Sv4+ W4 Ld6+ OC1',
    'Arkanyst Evaluator|65|1|Infantry, Character, Arkanyst Evaluator, Leagues of Votann|M5 T5 Sv3+ W4 Ld7+ OC1',
    'Memnyr Strategist|55|1|Infantry, Character, Memnyr Strategist, Leagues of Votann|M5 T5 Sv3+ W4 Ld6+ OC1',

    // Battleline & Infantry
    'Hearthkyn Warriors|90|10|Infantry, Battleline, Grenades, Leagues of Votann|M5 T5 Sv4+ W1 Ld7+ OC2',
    'Hernkyn Yaegirs|90|10|Infantry, Grenades, Hernkyn, Yaegirs, Leagues of Votann|M6 T5 Sv5+ W1 Ld7+ OC1',
    'Einhyr Hearthguard|135|5|Infantry, Exoarmour, Einhyr Hearthguard, Leagues of Votann|M5 T6 Sv2+ W2 Ld7+ OC1',
    'Cthonian Beserks|100|5|Infantry, Cthonian, Beserks, Leagues of Votann|M5 T5 Sv5+ W2 Ld7+ OC1',
    'Br\u00f4khyr Thunderkyn|80|3|Infantry, Exoframe, Br\u00f4khyr, Thunderkyn, Leagues of Votann|M5 T6 Sv3+ W3 Ld7+ OC1',
    // TODO(11e-verify): Confirm exact Toughness/Save on Ironkin Steeljacks & Cthonian Earthshakers
    'Ironkin Steeljacks with Heavy Volkanite Disintegrators|85|3|Infantry, Ironkin Steeljacks, Leagues of Votann|M5 T6 Sv3+ W3 Ld7+ OC1',
    'Ironkin Steeljacks with Melee Weapons|75|3|Infantry, Ironkin Steeljacks, Leagues of Votann|M5 T6 Sv3+ W3 Ld7+ OC1',
    'Cthonian Earthshakers|110|2|Infantry, Artillery, Cthonian, Earthshakers, Leagues of Votann|M3 T6 Sv4+ W5 Ld7+ OC1',

    // Mounted
    'Hernkyn Pioneers|85|3|Mounted, Fly, Grenades, Hernkyn, Pioneers, Leagues of Votann|M12 T6 Sv4+ W3 Ld7+ OC2',

    // Vehicles & Transports
    'Sagitaur|85|1|Vehicle, Transport, Dedicated Transport, Sagitaur, Leagues of Votann|M12 T9 Sv3+ W9 Ld7+ OC2',
    'Kapricus Carrier|70|1|Vehicle, Transport, Dedicated Transport, Smoke, Hernkyn, Kapricus, Leagues of Votann|M12 T7 Sv4+ W7 Ld7+ OC2',
    'Kapricus Defenders|75|1|Vehicle, Smoke, Hernkyn, Kapricus, Leagues of Votann|M12 T7 Sv4+ W7 Ld7+ OC2',
    'Hekaton Land Fortress|245|1|Vehicle, Transport, Hekaton Land Fortress, Leagues of Votann|M10 T12 Sv2+ W16 Ld7+ OC5'
  ].join('\n');

  var WEAPONS = [
    // Epic Heroes
    '\u00dbthar the Destined|Volkanite disintegrator|r|18|3|2|5|0|1|DW',
    '\u00dbthar the Destined|Blade of the Ancestors|m||5|2|6|-3|2|DW',
    'Buri Aegnirssen|Autoch-pattern bolt pistol|r|12|1|2|4|0|1|PIS',
    'Buri Aegnirssen|Bane (Strike)|m||5|2|12|-3|3|PREC',
    'Buri Aegnirssen|Bane (Sweep)|m||10|2|6|-2|1|',
    "Berehk Stornbr\u00f6w|Kroml\u00f4k's Revenge (Graviton Strikes)|m||4|2|10|-2|4|Anti-Monster 3+, Anti-Vehicle 3+",
    "Berehk Stornbr\u00f6w|Kroml\u00f4k's Revenge (Plasma Sweeps)|m||8|2|7|-2|2|",
    'Berehk Stornbr\u00f6w|Warforge gauntlets|m||2|2|6|-2|1|',

    // Characters
    'K\u00e2hl|Autoch-pattern combi-bolter|r|24|4|3|4|0|1|',
    'K\u00e2hl|Forgewrought plasma axe|m||4|3|6|-2|2|',
    'Einhyr Champion|Autoch-pattern combi-bolter|r|24|4|2|4|0|1|',
    'Einhyr Champion|Mass hammer|m||3|3|12|-2|D6+1|',
    'Grimnyr|Witchfire (focused)|r|18|D6|3|6|-2|D3|HZ',
    'Grimnyr|Ancestral ward stave|m||3|3|7|-1|D3|',
    'Br\u00f4khyr Iron-master|Graviton rifle|r|18|3|3|5|-1|3|Anti-Monster 2+, Anti-Vehicle 2+',
    'Br\u00f4khyr Iron-master|Graviton hammer|m||3|4|9|-1|3|Anti-Monster 2+, Anti-Vehicle 2+',
    'Arkanyst Evaluator|Transmatter inverter (full charge)|r|18|3|2|8|-2|2|RF 2 HZ',
    'Arkanyst Evaluator|Transmatter inverter (half charge)|r|12|2|2|6|-1|1|RF',
    'Arkanyst Evaluator|Close combat weapon|m||3|3|4|0|1|',
    'Memnyr Strategist|Autoch-pattern bolt pistol|r|12|1|3|4|0|1|PIS',
    'Memnyr Strategist|Close combat weapon|m||3|3|4|0|1|',

    // Battleline & Infantry
    'Hearthkyn Warriors|Autoch-pattern bolter|r|24|2|4|4|0|1|',
    'Hearthkyn Warriors|Autoch-pattern bolt pistol|r|12|1|4|4|0|1|PIS',
    'Hearthkyn Warriors|Close combat weapon|m||1|4|4|0|1|',
    'Hernkyn Yaegirs|Bolt shotgun|r|18|2|4|5|0|1|Assault',
    'Hernkyn Yaegirs|Bolt revolver|r|9|1|4|5|0|1|PIS',
    'Hernkyn Yaegirs|Plasma knife|m||2|4|4|-1|1|',
    'Einhyr Hearthguard|EtaCarn plasma gun|r|24|1|3|8|-3|2|RF',
    'Einhyr Hearthguard|Exo-armour grenade launcher|r|18|D6|3|4|0|1|BL',
    'Einhyr Hearthguard|Concussion gauntlet|m||2|3|8|-2|2|',
    'Cthonian Beserks|Mole grenade launcher|r|24|D6|4|5|-1|1|BL IND',
    'Cthonian Beserks|Heavy plasma axe (Strike)|m||3|3|7|-2|2|',
    'Cthonian Beserks|Heavy plasma axe (Sweep)|m||6|3|5|-1|1|',
    'Br\u00f4khyr Thunderkyn|Graviton blast cannon|r|18|D6|4|5|-2|2|BL, Anti-Monster 2+, Anti-Vehicle 2+',
    'Br\u00f4khyr Thunderkyn|Close combat weapon|m||2|4|5|0|1|',
    'Ironkin Steeljacks with Heavy Volkanite Disintegrators|Heavy volkanite disintegrator|r|24|3|4|6|-1|2|DW',
    'Ironkin Steeljacks with Heavy Volkanite Disintegrators|Plasma knife|m||3|4|5|-1|1|',
    'Ironkin Steeljacks with Melee Weapons|Autoch-pattern bolter|r|24|2|4|4|0|1|',
    'Ironkin Steeljacks with Melee Weapons|Plasma sword|m||5|4|6|-2|1|SH1',
    'Cthonian Earthshakers|Breacher ordnance|r|36|D6+1|5|10|-2|2|BL HV IND',
    'Cthonian Earthshakers|Autoch-pattern bolt pistol (x2)|r|12|2|4|4|0|1|PIS',
    'Cthonian Earthshakers|Plasma picks|m||3|4|5|-1|1|',

    // Mounted
    'Hernkyn Pioneers|Magna-coil autocannon|r|24|3|4|7|-1|2|',
    'Hernkyn Pioneers|Bolt shotgun|r|12|2|4|5|0|1|Assault',
    'Hernkyn Pioneers|Plasma knife|m||2|4|4|0|1|',

    // Vehicles & Transports
    'Sagitaur|HYLas beam cannon|r|24|2|4|12|-3|D6|SH D3',
    'Sagitaur|Twin bolt cannon|r|36|3|4|6|-1|2|SH1 TL',
    'Sagitaur|Armoured wheels|m||3|4|6|0|1|',
    'Kapricus Carrier|Magna-coil autocannon|r|24|3|4|7|-1|2|',
    'Kapricus Carrier|Twin magna-coil autocannon|r|24|3|4|7|-1|2|TL',
    'Kapricus Carrier|Armoured hull|m||3|4|6|0|1|',
    'Kapricus Defenders|Magna-rail cannon|r|30|1|4|14|-4|D3+3|DW HV',
    'Kapricus Defenders|Twin magna-coil autocannon|r|24|3|4|7|-1|2|TL',
    'Kapricus Defenders|Armoured hull|m||3|4|6|0|1|',
    'Hekaton Land Fortress|Heavy magna-rail cannon|r|30|1|4|18|-4|D6+6|DW HV',
    'Hekaton Land Fortress|Twin bolt cannon (x2)|r|36|6|4|6|-1|2|SH1 TL',
    'Hekaton Land Fortress|MATR autocannon|r|24|6|4|7|-1|2|',
    'Hekaton Land Fortress|Pan spectral scanner|r|0|0|4|0|0|0|',
    'Hekaton Land Fortress|Armoured wheels|m||6|4|8|0|1|'
  ].join('\n');

  var INVL = {
    '\u00dbthar the Destined': 4,
    'Buri Aegnirssen': 4,
    'K\u00e2hl': 4,
    'Einhyr Champion': 4,
    'Grimnyr': 4
  };

  var FNP = {
    'Berehk Stornbr\u00f6w': 4,
    'Cthonian Beserks': 5
  };

  var AB = {
    '\u00dbthar the Destined': [
      'Ancestral Fortune: Once per turn, spend 1 YP to change a Hit, Wound or Save roll for \u00dbthar to an unmodified 6.',
      'Grim Efficiency: Once per battle round, reduce Stratagem CP cost by 1 CP for a friendly Votann unit within 12".'
    ],
    'Buri Aegnirssen': [
      'Grudge-fuelled Fortitude: The first time Buri is destroyed, roll 1D6 at end of phase; on a 2+ return him at full Wounds outside Engagement Range.',
      'Unhinged Vengeance: In your opponent\u2019s Shooting phase, if he loses 1+ Wounds, may make a D6+2" surge move.'
    ],
    'Berehk Stornbr\u00f6w': [
      'Feel No Pain 4+. Break the Foe: Melee weapons in his attached unit gain [Sustained Hits 1].',
      'Relentless Avalanche: Can be targeted by Heroic Intervention even if already used this phase.'
    ],
    'K\u00e2hl': [
      'Kindred Hero: Attached unit\u2019s weapons gain [Lethal Hits]; Rampart Crest grants 5+ Invulnerable Save to led squad.',
      'Seized Opportunity: Once per phase per army, gain +1 YP when this model\u2019s unit destroys an enemy unit.'
    ],
    'Einhyr Champion': [
      'Exemplar of the Einhyr: Attached unit adds +1 to Advance and Charge rolls.',
      'Mass Driver Accelerators: On finishing a Charge move, roll 1D6 against 1 engaged enemy (2\u20135: D3 MW, 6: D3+3 MW).'
    ],
    'Grimnyr': [
      'Fortify (Psychic): While leading Hearthkyn Warriors, models in that unit have Feel No Pain 5+.',
      'Grimnyr\u2019s Regard: Once per battle, clear Battle-shock on a friendly Leagues of Votann unit within 12".'
    ],
    'Br\u00f4khyr Iron-master': [
      'Multi-spectral Visor: Attached unit re-rolls ranged Wound rolls of 1. Lone Operative near friendly Vehicle or Steeljacks.',
      'Forgewrought Expertise: Repair up to 3 lost wounds on a friendly Vehicle, Exoframe or Steeljacks unit within 3".'
    ],
    'Arkanyst Evaluator': [
      'Science Guild Support: Lone Operative while within 3" of another friendly Votann Infantry unit. Deadly Demise 1.',
      'Resource Transmutation: Spend 1 YP when shooting to gain [Sustained Hits 1]; if an enemy unit is destroyed, gain +2 YP.'
    ],
    'Memnyr Strategist': [
      'Computational Mastermind: End of Command phase, gain or spend 1 YP per controlled Objective in range before checking stance.',
      'Predictive Guidance: Once per battle round, -1 CP on Fire Overwatch or Heroic Intervention targeting this unit.'
    ],
    'Hearthkyn Warriors': [
      'Luck Has, Need Keeps, Toil Earns: Controlled Objectives remain secured (sticky) at the end of your Command phase.',
      'Pan-spectral Scanning: Re-roll ranged Hit rolls of 1. Medipack grants Feel No Pain 6+.'
    ],
    'Hernkyn Yaegirs': [
      'Infiltrators. Pragmatic Hunters: Reactive move when enemies end a Normal/Advance/Fall Back move within 9".'
    ],
    'Einhyr Hearthguard': [
      'Deep Strike (Teleport Crest). Decisive Destruction: Ranged attacks targeting the closest eligible enemy re-roll Hit rolls of 1.'
    ],
    'Cthonian Beserks': [
      'Feel No Pain 5+. Cyberstimms: 4+ melee fight-on-death if not yet selected to fight this phase.'
    ],
    'Br\u00f4khyr Thunderkyn': [
      'Breaching Fire: After shooting, 1 enemy unit hit loses the Benefit of Cover until your next Shooting phase.'
    ],
    'Ironkin Steeljacks with Heavy Volkanite Disintegrators': [
      'Purge Response: Fire Overwatch hits on unmodified 5+ (or 4+ while Fortify Takeover is active).',
      'Preymark Crest: Critical Wounds against enemies within range of an Objective gain [Precision].'
    ],
    'Ironkin Steeljacks with Melee Weapons': [
      'Merciless Eradication: Non-Monster/Vehicle enemies Falling Back from this unit take Desperate Escape tests (-1 if Battle-shocked).',
      'Preymark Crest: Critical Wounds against enemies within range of an Objective gain [Precision].'
    ],
    'Cthonian Earthshakers': [
      'Geomantic Hunters (twice per battle): Re-roll Wound rolls on Breacher ordnance for the phase.',
      'Destabilising Quakes: Enemy unit hit by Tremor shells takes a Battle-shock test at -1.'
    ],
    'Hernkyn Pioneers': [
      'Scouts 9". Outflanking Mag-Riders: At the end of your opponent\u2019s turn, if unengaged and within 9" of a board edge, enter Strategic Reserves.'
    ],
    'Sagitaur': [
      'Transport (Cap 6; splits 10 Hearthkyn Warriors into two 5-model units). Blistering Advance (11e Shock Disembark): Cargo may disembark after Advancing (cannot Charge).'
    ],
    'Kapricus Carrier': [
      'Scouts 9", Transport (Cap 5 Hernkyn Yaegirs). Scanner Uplinks: Suppress 1 non-Monster/Vehicle enemy hit (-1 to Hit until next turn).'
    ],
    'Kapricus Defenders': [
      'Scouts 9", Smoke. Opportunistic Manoeuvre: After shooting, may make a D6" Normal move (cannot Charge).'
    ],
    'Hekaton Land Fortress': [
      'Transport (Cap 14; Exoarmour, Exoframe & Steeljacks take 2 slots; no Artillery). Pan-spectral Scanner: Ranged weapons have [Ignores Cover].'
    ]
  };

  var DB = {
    'Needga\u00e2rd Oathband': 'Martial Leverage: Gain +1 Yield Point (YP) each time an enemy unit is destroyed.',
    'Hearthfyre Arsenal': 'Optimal Application: Spend 1 YP in Shooting for a Br\u00f4khyr, Ironkin Steeljacks or Arkanyst Evaluator unit to re-roll Hit rolls of 1.',
    'Brandfast Oathband': 'Mobile Sensor Relays: Friendly Leagues of Votann Infantry wholly within 6" of a friendly Transport gain [Sustained Hits 1] on ranged weapons.',
    'D\u00ealve Assault Shift': 'Fury From The D\u00ealve: Cthonian Beserks gain Battleline and the Deep Strike ability.',
    'Persecution Prospect': 'Assailed From Every Angle: Shooting non-Monster/Vehicle units marks them Assailed; hitting an Assailed unit Pins it (-2" Move & -2 Charge).',
    'Mercenary Oathband': 'Ruthless Reinvestment: Spend 3 YP at the end of your Command phase to swap between Hostile Acquisition and Fortify Takeover regardless of YP threshold.',
    'Hearthband': 'Methodical Annihilation: Re-roll Wound rolls of 1 against the closest eligible or engaged target (+1 AP for K\u00e2hl, Einhyr Hearthguard & \u00dbthar).',
    'Armoured Trailblazers': 'Sagitaur Spearhead: Friendly Sagitaur Dedicated Transports gain Scouts 6".',
    'Hearthguard Covenant': 'Avatars of the Ancestors: Friendly K\u00e2hl, Einhyr Champion, Einhyr Hearthguard & \u00dbthar ranged/melee attacks within 9" re-roll Wound rolls of 1.',
    'Farseekers': 'Eye of the Hunt: Friendly Hernkyn ranged attacks targeting an enemy within 12" add +1 to Hit rolls.'
  };

  var DET = {
    'Needga\u00e2rd Oathband': 'Martial Leverage',
    'Hearthfyre Arsenal': 'Optimal Application',
    'Brandfast Oathband': 'Mobile Sensor Relays',
    'D\u00ealve Assault Shift': 'Fury From The D\u00ealve',
    'Persecution Prospect': 'Assailed From Every Angle',
    'Mercenary Oathband': 'Ruthless Reinvestment',
    'Hearthband': 'Methodical Annihilation',
    'Armoured Trailblazers': 'Sagitaur Spearhead',
    'Hearthguard Covenant': 'Avatars of the Ancestors',
    'Farseekers': 'Eye of the Hunt'
  };

  var DPC = {
    'Hearthband': 3,
    'Needga\u00e2rd Oathband': 2,
    'Hearthfyre Arsenal': 2,
    'Brandfast Oathband': 2,
    'D\u00ealve Assault Shift': 2,
    'Persecution Prospect': 2,
    'Mercenary Oathband': 2,
    'Armoured Trailblazers': 1,
    'Hearthguard Covenant': 1,
    'Farseekers': 1
  };

  var EPIC = {
    '\u00dbthar the Destined': ['Hearthkyn Warriors', 'Einhyr Hearthguard'],
    'Berehk Stornbr\u00f6w': ['Cthonian Beserks'],
    'K\u00e2hl': ['Hearthkyn Warriors', 'Einhyr Hearthguard'],
    'Einhyr Champion': ['Einhyr Hearthguard'],
    'Grimnyr': ['Hearthkyn Warriors'],
    'Br\u00f4khyr Iron-master': ['Br\u00f4khyr Thunderkyn', 'Hearthkyn Warriors'],
    'Memnyr Strategist': [
      'Ironkin Steeljacks with Heavy Volkanite Disintegrators',
      'Ironkin Steeljacks with Melee Weapons'
    ]
  };

  var MAXM = {
    'Hearthkyn Warriors': 4,
    'Sagitaur': 4,
    'Kapricus Carrier': 4,
    'Einhyr Hearthguard': 2,
    'Cthonian Beserks': 2,
    'Br\u00f4khyr Thunderkyn': 2,
    'Ironkin Steeljacks with Heavy Volkanite Disintegrators': 2,
    'Ironkin Steeljacks with Melee Weapons': 2,
    'Hernkyn Pioneers': 2,
    'Kapricus Defenders': 2
  };

  var SZ = {
    'Einhyr Hearthguard': [[5, 135], [10, 270]],
    'Cthonian Beserks': [[5, 100], [10, 200]],
    'Br\u00f4khyr Thunderkyn': [[3, 80], [6, 170]],
    'Ironkin Steeljacks with Heavy Volkanite Disintegrators': [[3, 85], [6, 170]],
    'Ironkin Steeljacks with Melee Weapons': [[3, 75], [6, 150]],
    'Hernkyn Pioneers': [[3, 85], [6, 170]],
    'Kapricus Defenders': [[1, 75], [2, 150]]
  };

  var ALT = {
    'Hearthkyn Warriors': {
      sq: [
        { n: 'Ion blasters', rep: ['Autoch-pattern bolter'], w: ['Ion blaster|r|18|1|4|5|-2|1|'] }
      ],
      md: [
        {
          g: 'Heavy weapon 1 (1 per 10)',
          cap: 1,
          o: [
            { n: 'Magna-rail rifle', slot: 'r', w: ['Magna-rail rifle|r|18|1|5|12|-3|D3+3|DW HV'] },
            { n: 'HYLas auto rifle', slot: 'r', w: ['HYLas auto rifle|r|24|3|4|6|-1|1|Assault RF 3'] },
            { n: 'HYLas rotary cannon', slot: 'r', w: ['HYLas rotary cannon|r|24|6|5|6|-1|1|HV SH1'] },
            { n: 'EtaCarn plasma beamer', slot: 'r', w: ['EtaCarn plasma beamer|r|18|1|4|8|-3|2|SH D3'] }
          ]
        }
      ]
    },
    'Einhyr Hearthguard': {
      sq: [
        { n: 'Volkanite disintegrators', rep: ['EtaCarn plasma gun'], w: ['Volkanite disintegrator|r|18|3|3|5|0|1|DW'] },
        { n: 'Plasma blade gauntlets', rep: ['Concussion gauntlet'], w: ['Plasma blade gauntlet|m||3|3|6|-2|1|'] }
      ]
    },
    'Cthonian Beserks': {
      sq: [
        {
          n: 'Concussion mauls (Anti-Monster/Vehicle 3+)',
          rep: ['Heavy plasma axe (Strike)', 'Heavy plasma axe (Sweep)'],
          w: ['Concussion maul|m||3|4|9|-2|3|Anti-Monster 3+, Anti-Vehicle 3+']
        }
      ]
    },
    'Br\u00f4khyr Thunderkyn': {
      sq: [
        { n: 'SP conversion beamers', rep: ['Graviton blast cannon'], w: ['SP conversion beamer|r|24|1|4|7|-1|3|SH D3'] },
        { n: 'Bolt cannons', rep: ['Graviton blast cannon'], w: ['Bolt cannon|r|36|3|4|6|-1|2|SH1'] }
      ]
    },
    'Ironkin Steeljacks with Melee Weapons': {
      sq: [
        { n: 'Concussion gauntlets', rep: ['Plasma sword'], w: ['Concussion gauntlet|m||3|4|10|-2|2|LH'] }
      ]
    },
    'Cthonian Earthshakers': {
      sq: [
        { n: 'Tremor shells', rep: ['Breacher ordnance'], w: ['Tremor shells|r|36|D6+4|5|6|-1|1|BL HV IND'] }
      ]
    },
    'Hernkyn Pioneers': {
      md: [
        {
          g: 'Heavy weapon (1 per 3)',
          cap: 1,
          o: [
            { n: 'HYLas rotary cannon', slot: 'r', w: ['HYLas rotary cannon|r|24|6|4|6|-1|1|SH1'] },
            { n: 'Ion beamer', slot: 'r', w: ['Ion beamer|r|18|3|4|7|-2|1|SH D3'] }
          ]
        }
      ]
    },
    'Sagitaur': {
      sq: [
        {
          n: 'Sagitaur missile launcher & L7 missile launcher',
          rep: ['HYLas beam cannon'],
          w: ['Sagitaur missile launcher|r|36|2|4|12|-3|3|', 'L7 missile launcher (focused)|r|24|1|4|9|-2|D6|']
        },
        { n: 'MATR autocannon', rep: ['HYLas beam cannon'], w: ['MATR autocannon|r|24|6|4|7|-1|2|'] }
      ]
    },
    'Kapricus Defenders': {
      sq: [
        { n: 'HYLas rotary cannon', rep: ['Magna-rail cannon'], w: ['HYLas rotary cannon|r|24|6|4|6|-1|2|SH1'] }
      ]
    },
    'Hekaton Land Fortress': {
      sq: [
        { n: 'SP heavy conversion beamer', rep: ['Heavy magna-rail cannon'], w: ['SP heavy conversion beamer|r|36|2|4|10|-2|4|SH D3'] },
        { n: 'Cyclic ion cannon', rep: ['Heavy magna-rail cannon'], w: ['Cyclic ion cannon|r|24|D6+3|4|9|-2|2|BL'] }
      ]
    }
  };

  var CAP = {
    'Sagitaur': 6,
    'Kapricus Carrier': 5,
    'Hekaton Land Fortress': 14
  };

  var V_DIM = {
    'Sagitaur': { l: 4.3, w: 3.1 },
    'Kapricus Carrier': { l: 4.1, w: 2.6 },
    'Kapricus Defenders': { l: 4.1, w: 2.6 },
    'Hekaton Land Fortress': { l: 6.5, w: 4.3 }
  };

  var SCOUTS = {
    'Hernkyn Pioneers': 9,
    'Kapricus Carrier': 9,
    'Kapricus Defenders': 9
  };

  var DEEP_STRIKE = [
    'Einhyr Hearthguard',
    'Einhyr Champion'
  ];

  var INFILTRATORS = ['Hernkyn Yaegirs'];

  var ROLES = {
    screen: ['Hernkyn Yaegirs'],
    artillery: ['Cthonian Earthshakers'],
    gunline: [
      'Arkanyst Evaluator',
      'Br\u00f4khyr Iron-master',
      'Br\u00f4khyr Thunderkyn',
      'Ironkin Steeljacks with Heavy Volkanite Disintegrators',
      'Hernkyn Pioneers',
      'Kapricus Defenders',
      'Hekaton Land Fortress'
    ]
  };

  var AI_ROLE = {
    '\u00dbthar the Destined': 'hybrid',
    'Buri Aegnirssen': 'melee',
    'Berehk Stornbr\u00f6w': 'melee',
    'K\u00e2hl': 'hybrid',
    'Einhyr Champion': 'melee',
    'Grimnyr': 'hybrid',
    'Br\u00f4khyr Iron-master': 'gunline',
    'Arkanyst Evaluator': 'gunline',
    'Memnyr Strategist': 'hybrid',
    'Hearthkyn Warriors': 'hybrid',
    'Hernkyn Yaegirs': 'screen',
    'Einhyr Hearthguard': 'hybrid',
    'Cthonian Beserks': 'melee',
    'Br\u00f4khyr Thunderkyn': 'gunline',
    'Ironkin Steeljacks with Heavy Volkanite Disintegrators': 'gunline',
    'Ironkin Steeljacks with Melee Weapons': 'melee',
    'Cthonian Earthshakers': 'artillery',
    'Hernkyn Pioneers': 'gunline',
    'Sagitaur': 'transport',
    'Kapricus Carrier': 'transport',
    'Kapricus Defenders': 'gunline',
    'Hekaton Land Fortress': 'transport'
  };

  var ARMYRULE = {
    t: 'Prioritised Efficiency (Yield Points)',
    d: 'Earn Yield Points (YP) at the end of each Command phase by controlling Objectives. Below 7 YP, your army uses Hostile Acquisition; at 7+ YP, your army shifts to Fortify Takeover. Spend YP to fuel Stratagems and abilities.',
    l: [
      ['Hostile Acquisition (<7 YP)', '+1 to Hit rolls against enemies within range of an Objective Marker; re-roll Advance and Charge rolls.'],
      ['Fortify Takeover (7+ YP)', '+1 to Hit rolls while within range of a controlled Objective; incoming attacks with S > T suffer -1 to Wound against non-Vehicles.']
    ]
  };

  /* ---- Helpers ---- */

  function currentStance(side) {
    if (!side || !U.isFaction(side, 'votann')) return 'hostile';
    if (side.votannStance === 'fortify' || side.votannStance === 'hostile') return side.votannStance;
    return (side.yp || 0) >= 7 ? 'fortify' : 'hostile';
  }

  function votannRadius(kw, nm) {
    if (nm === 'Cthonian Earthshakers') return 1.57;
    if (/Mounted/.test(kw || '')) return 1.4;
    if (/Exoarmour|Exoframe|Ironkin Steeljacks|Epic Hero/.test(kw || '')) return 0.79;
    return 0.56;
  }

  var hooks = {
    currentStance: currentStance,

    onAdvanceMod: function (u) {
      return u && u.ldr === 'Einhyr Champion' ? 1 : 0;
    },

    onChargeMod: function (u, ctx) {
      var mod = u && u.ldr === 'Einhyr Champion' ? 1 : 0;
      if (u && u.pinnedUntil != null && U.tNo(ctx) <= u.pinnedUntil) mod -= 2;
      return mod;
    },

    onEnemyMoveMod: function (u, ctx) {
      if (u && u.pinnedUntil != null && U.tNo(ctx) <= u.pinnedUntil) {
        return { movePenalty: 2 };
      }
      return null;
    },

    canAdvanceReroll: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'votann') && currentStance(side) === 'hostile';
    },

    canChargeReroll: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'votann') && currentStance(side) === 'hostile';
    },

    canShockDisembark: function (tr) {
      return !!(tr && tr.name === 'Sagitaur');
    },

    hasDeepStrike: function (u, ctx) {
      var side = u && ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'votann')) return false;
      if (u.name === 'Cthonian Beserks' && U.hasDet(side, 'D\u00ealve Assault Shift')) return true;
      if ((u.ldr === 'K\u00e2hl' || u.ldr === '\u00dbthar the Destined') && u.name === 'Einhyr Hearthguard') return true;
      return false;
    },

    canEmbark: function (u, tr) {
      if (!u || !tr || /Artillery|Mounted|Vehicle/i.test(u.kw || '')) return false;
      if (tr.name === 'Kapricus Carrier') return u.name === 'Hernkyn Yaegirs';
      if (tr.name === 'Sagitaur') return !/Exoarmour|Exoframe|Artillery|Ironkin Steeljacks|Cthonian Earthshakers/i.test((u.kw || '') + ' ' + (u.ldk || '') + ' ' + (u.name || ''));
      if (tr.name === 'Hekaton Land Fortress') return /Infantry/i.test(u.kw || '');
      return false;
    },

    onTargetRangeCap: function (u, t, w, ctx) {
      if (!t) return null;
      if (t.name === 'Arkanyst Evaluator' && !t.ldr &&
          U.hasFriendlyWithin(t, 3, function (z) { return /Infantry/i.test(z.kw || '') && z.name !== 'Arkanyst Evaluator'; }, ctx, false)) {
        return 12;
      }
      if (t.name === 'Br\u00f4khyr Iron-master' && !t.ldr &&
          U.hasFriendlyWithin(t, 3, function (z) { return /Vehicle|Ironkin Steeljacks/i.test(z.kw || ''); }, ctx, false)) {
        return 12;
      }
      return null;
    },

    onStratCost: function (p, u, cost, ctx, stratCode) {
      var side = ctx && ctx.arm && ctx.arm[p];
      if (!U.isFaction(side, 'votann') || !u || u.p !== p || cost <= 0) return 0;
      var round = U.roundOf(ctx);
      if ((stratCode === 'ow' || stratCode === 'hi') && U.hasUnitOrLeader(u, 'Memnyr Strategist') && u.memnyrPredRound !== round) {
        return -1;
      }
      // Uthar & Kahl use universal Tactical Leader (-1 CP Core Stratagem once per battle round)
      return 0;
    },

    onFnpMod: function (u) {
      if (!u) return null;
      if (u.name === 'Berehk Stornbr\u00f6w' || u.ldr === 'Berehk Stornbr\u00f6w') return u.name === 'Berehk Stornbr\u00f6w' ? 4 : 5;
      if (u.name === 'Cthonian Beserks') return 5;
      if (u.ldr === 'Grimnyr') return 5;
      if (u.name === 'Hearthkyn Warriors') return 6;
      return null;
    },

    onStickyObjective: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'votann') && u && u.name === 'Hearthkyn Warriors' && !u.bs
        ? 'Luck Has, Need Keeps, Toil Earns'
        : '';
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uLoV = U.isFaction(uSide, 'votann');
      var tLoV = U.isFaction(tSide, 'votann');
      if (!uLoV && !tLoV) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var dmin = U.unitDist(u, t, ctx);
      S.critHit = R.critHit || 6;

      if (uLoV) {
        var stance = currentStance(uSide);

        // Army Rule: Prioritised Efficiency
        if (stance === 'hostile' && U.unitOnObj(t, ctx)) {
          S.hm += 1;
          S.ch.push(['ok', 'Hostile Acquisition: +1 to Hit against an enemy on an Objective Marker.']);
        } else if (stance === 'fortify' && U.unitOnObj(u, ctx)) {
          S.hm += 1;
          S.ch.push(['ok', 'Fortify Takeover: +1 to Hit while holding an Objective Marker.']);
        }

        // Conversion Weapons: 4+ Critical Hit beyond 12"
        if (sh && /conversion beamer/i.test(w.n || '') && dmin > 12 + 1e-9) {
          S.critHit = Math.min(S.critHit, 4);
          S.ch.push(['ok', 'Conversion (12"+): Critical Hits on unmodified 4+!']);
        }

        // Ironkin Steeljacks — Purge Response (Overwatch on 5+, or 4+ in Fortify Takeover)
        if (S.ow && u.name === 'Ironkin Steeljacks with Heavy Volkanite Disintegrators') {
          S.owMin = stance === 'fortify' ? 4 : 5;
          S.ch.push(['ok', 'Purge Response: Fire Overwatch hits on unmodified ' + S.owMin + '+!']);
        }

        // Preymark Crest (Steeljacks): [Precision] on Critical Wounds vs targets on Objectives
        if (/Ironkin Steeljacks/.test(u.name || '') && U.unitOnObj(t, ctx)) {
          S.kx = ((S.kx || '') + ' PREC').trim();
        }

        // Detachment: Hearthband — Methodical Annihilation
        if (U.hasDet(uSide, 'Hearthband') && (me || U.isClosestEligible(u, t, dmin, ctx))) {
          S.wr1 = true;
          S.cw.push(['ok', 'Methodical Annihilation (Hearthband): re-roll Wound rolls of 1 vs closest/engaged target.']);
          if (/^(K\u00e2hl|Einhyr Hearthguard|\u00dbthar the Destined)$/.test(u.name || '') ||
              /^(K\u00e2hl|\u00dbthar the Destined)$/.test(u.ldr || '')) {
            S.ap += 1;
            S.cs.push(['bad', 'Methodical Annihilation (Hearthband): +1 AP for Hearthguard/K\u00e2hl/\u00dbthar.']);
          }
        }

        // Detachment: Brandfast Oathband — Mobile Sensor Relays (6" Transport aura -> [SH1] for Infantry)
        if (sh && /Infantry/i.test(u.kw || '') && U.hasDet(uSide, 'Brandfast Oathband') &&
            U.hasFriendlyWithin(u, 6, function (z) { return /Transport/i.test(z.kw || ''); }, ctx, false)) {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Mobile Sensor Relays (Brandfast Oathband): [Sustained Hits 1] within 6" of Transport.']);
        }

        // Detachment: Hearthfyre Arsenal — Unwavering Accuracy / Optimal Application (v1.3: re-roll Hit 1s & ignore negative Hit/BS modifiers)
        if (sh && U.hasDet(uSide, 'Hearthfyre Arsenal') && u.optimalTurn === U.tNo(ctx)) {
          S.r1 = true;
          if (S.hm < 0) S.hm = 0;
          S.ch.push(['ok', 'Optimal Application (Hearthfyre Arsenal): re-roll Hit rolls of 1 & ignore Hit/BS penalties.']);
        }

        // Detachment: Hearthguard Covenant — Avatars of the Ancestors (re-roll Wound 1s within 9")
        if (U.hasDet(uSide, 'Hearthguard Covenant') && dmin <= 9 + 1e-9 &&
            (/^(K\u00e2hl|Einhyr Champion|Einhyr Hearthguard|\u00dbthar the Destined)$/.test(u.name || '') ||
             /^(K\u00e2hl|Einhyr Champion|\u00dbthar the Destined)$/.test(u.ldr || ''))) {
          S.wr1 = true;
          S.cw.push(['ok', 'Avatars of the Ancestors (Hearthguard Covenant): re-roll Wound rolls of 1 within 9".']);
        }

        // Detachment: Farseekers — Eye of the Hunt (+1 Hit for Hernkyn within 12")
        if (sh && U.hasDet(uSide, 'Farseekers') && /Hernkyn/i.test(u.kw || '') && dmin <= 12 + 1e-9) {
          S.hm += 1;
          S.ch.push(['ok', 'Eye of the Hunt (Farseekers): +1 to Hit for Hernkyn within 12".']);
        }

        // Leader & Datasheet Abilities
        if (u.ldr === 'K\u00e2hl') {
          S.lh = true;
          S.kx = ((S.kx || '') + ' LH').trim();
          S.ch.push(['ok', 'Kindred Hero (K\u00e2hl): attached unit gains [Lethal Hits].']);
        }
        if (me && (u.name === 'Berehk Stornbr\u00f6w' || u.ldr === 'Berehk Stornbr\u00f6w')) {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Break the Foe (Berehk Stornbr\u00f6w): melee weapons gain [Sustained Hits 1].']);
        }
        if (sh && U.hasUnitOrLeader(u, 'Br\u00f4khyr Iron-master')) {
          S.wr1 = true;
          S.cw.push(['ok', 'Multi-spectral Visor (Iron-master): re-roll ranged Wound rolls of 1.']);
        }
        if (sh && u.name === 'Hearthkyn Warriors') {
          S.r1 = true;
          S.ch.push(['ok', 'Pan-spectral Scanning: Hearthkyn Warriors re-roll ranged Hit rolls of 1.']);
        }
        if (sh && u.name === 'Einhyr Hearthguard' && U.isClosestEligible(u, t, dmin, ctx)) {
          S.r1 = true;
          S.ch.push(['ok', 'Decisive Destruction: Hearthguard re-roll ranged Hit rolls of 1 vs closest target.']);
        }
        if (sh && u.name === 'Hekaton Land Fortress') {
          U.stripCover(S, 'Pan-spectral Scanner (Hekaton): ranged attacks gain [Ignores Cover].');
        }
        if (sh && u.name === 'Arkanyst Evaluator' && u.transmuteTurn === U.tNo(ctx)) {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Resource Transmutation (1 YP): ranged weapons gain [Sustained Hits 1].']);
        }
        if (sh && t.breachedUntil != null && U.tNo(ctx) <= t.breachedUntil) {
          U.stripCover(S, 'Breaching Fire (Thunderkyn): target has lost the Benefit of Cover.');
        }
      }

      if (tLoV) {
        var tStance = currentStance(tSide);
        if (tStance === 'fortify' && !/Vehicle/i.test(t.kw || '') && S.S > S.T) {
          S.wm -= 1;
          S.cw.push(['bad', 'Fortify Takeover: -1 to Wound against non-Vehicle Kin when S > T.']);
        }
        if ((t.ldr === 'K\u00e2hl' || t.ldr === '\u00dbthar the Destined') && S.inv > 5) {
          S.inv = 5;
          S.cs.push(['ok', 'Rampart Crest: attached unit has a 5+ Invulnerable Save.']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  WH.registerFaction('votann', {
    name: 'Leagues of Votann',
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
    V_DIM: V_DIM,
    SCOUTS_11E: SCOUTS,
    ARMYRULE: ARMYRULE,
    radiusFn: votannRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);