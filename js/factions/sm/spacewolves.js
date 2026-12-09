// js/factions/sm/spacewolves.js
// Warhammer 40,000 (11th Edition) — Space Wolves (Codex: Space Marines / Supplement: Space Wolves)
// Pulls allowed Adeptus Astartes pools from WH.smCombined (excludes Apothecary, Tactical Squad, Devastator Squad)
// + Champions of Russ, Saga of the Bold, Saga of the Hunter & 17 Space Wolves Datasheets.
// TODO(11e-verify): Confirm final 11e Space Wolves Faction Pack MFM points & DP costs when published/updated.
// Load AFTER js/factions/sm/sm_core.js and all 7 shared SM pool files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sm/spacewolves.js requires js/registry.js to be loaded first.');
  }
  if (!WH.smCombined || typeof WH.smCombined.applyTo !== 'function') {
    throw new Error('js/factions/sm/spacewolves.js requires js/factions/sm/sm_core.js and the shared SM pool files to be loaded first.');
  }

  var U = WH.factionUtils;

  var SAGAS = {
    warrior_born: {
      id: 'warrior_born',
      name: 'Saga of the Warrior Born',
      deed: 'Destroy an enemy CHARACTER unit with a Space Wolves Character.',
      desc: 'Melee weapons equipped by ADEPTUS ASTARTES models gain [SUSTAINED HITS 1].'
    },
    majesty: {
      id: 'majesty',
      name: 'Saga of Majesty',
      deed: 'Control an Objective Marker inside your opponent\'s Deployment Zone at the end of a turn.',
      desc: 'Add +1 to the Objective Control characteristic of ADEPTUS ASTARTES models.'
    },
    bear: {
      id: 'bear',
      name: 'Saga of the Bear',
      deed: 'A Space Wolves Character survives a turn while reduced Below Half-strength.',
      desc: 'ADEPTUS ASTARTES models in your army have Feel No Pain 6+.'
    },
    beastslayer: {
      id: 'beastslayer',
      name: 'Saga of the Beastslayer',
      deed: 'Destroy an enemy MONSTER or VEHICLE unit with a Space Wolves Character.',
      desc: 'Melee weapons equipped by ADEPTUS ASTARTES models gain [LETHAL HITS].'
    }
  };

  // TODO(11e-verify): Confirm exact October 2026 MFM points for Space Wolves supplement datasheets.
  var UNITS = [
    // Epic Heroes & Fenrisian Characters
    'Logan Grimnar|145|1|Infantry, Character, Epic Hero, Imperium, Terminator, Chapter Master, Adeptus Astartes, Space Wolves|M6 T6 Sv2+ W7 Ld6+ OC2',
    'Ragnar Blackmane|100|1|Infantry, Character, Epic Hero, Grenades, Imperium, Tacticus, Captain, Adeptus Astartes, Space Wolves|M7 T5 Sv3+ W5 Ld6+ OC1',
    'Bjorn the Fell-Handed|180|1|Vehicle, Walker, Character, Epic Hero, Smoke, Dreadnought, Imperium, Adeptus Astartes, Space Wolves|M8 T9 Sv2+ W8 Ld6+ OC3',
    'Arjac Rockfist|95|1|Infantry, Character, Epic Hero, Imperium, Terminator, Adeptus Astartes, Space Wolves|M6 T6 Sv2+ W6 Ld6+ OC1',
    'Njal Stormcaller|85|1|Infantry, Character, Epic Hero, Psyker, Librarius, Grenades, Imperium, Tacticus, Adeptus Astartes, Space Wolves|M7 T5 Sv3+ W5 Ld6+ OC1',
    'Murderfang|160|1|Vehicle, Walker, Character, Epic Hero, Dreadnought, Wulfen, Imperium, Adeptus Astartes, Space Wolves|M8 T9 Sv2+ W8 Ld6+ OC0',
    'Wolf Lord on Thunderwolf|100|1|Mounted, Character, Grenades, Imperium, Captain, Adeptus Astartes, Space Wolves|M10 T6 Sv3+ W6 Ld6+ OC2',
    'Wolf Priest|70|1|Infantry, Character, Grenades, Imperium, Tacticus, Chaplain, Adeptus Astartes, Space Wolves|M7 T5 Sv3+ W4 Ld5+ OC1',
    'Wolf Guard Battle Leader|65|1|Infantry, Character, Grenades, Imperium, Tacticus, Lieutenant, Adeptus Astartes, Space Wolves|M7 T5 Sv3+ W4 Ld6+ OC1',

    // Fenrisian Battleline, Elites, Cavalry, Walkers & Beasts
    'Blood Claws|135|10|Infantry, Battleline, Grenades, Imperium, Tacticus, Adeptus Astartes, Space Wolves|M7 T4 Sv3+ W2 Ld6+ OC2',
    'Grey Hunters|85|5|Infantry, Battleline, Grenades, Imperium, Tacticus, Adeptus Astartes, Space Wolves|M7 T4 Sv3+ W2 Ld6+ OC2',
    'Wolf Guard Terminators|185|5|Infantry, Imperium, Terminator, Adeptus Astartes, Space Wolves|M6 T5 Sv2+ W3 Ld6+ OC1',
    'Wolf Guard Headtakers|100|3|Infantry, Grenades, Imperium, Tacticus, Adeptus Astartes, Space Wolves|M7 T4 Sv3+ W3 Ld6+ OC1',
    'Thunderwolf Cavalry|110|3|Mounted, Grenades, Imperium, Adeptus Astartes, Space Wolves|M10 T6 Sv3+ W4 Ld6+ OC2',
    'Wulfen|95|5|Infantry, Imperium, Wulfen, Adeptus Astartes, Space Wolves|M8 T6 Sv4+ W2 Ld6+ OC1',
    'Space Wolves Venerable Dreadnought|150|1|Vehicle, Walker, Smoke, Dreadnought, Imperium, Adeptus Astartes, Space Wolves|M6 T9 Sv2+ W8 Ld6+ OC3',
    'Fenrisian Wolves|40|5|Beast, Imperium, Adeptus Astartes, Space Wolves|M10 T4 Sv6+ W1 Ld8+ OC0'
  ];

  var WEAPONS = {
    'Logan Grimnar': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 2, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'The Axe Morkai (Strike)', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -3, D: '3', kw: 'LH' },
      { n: 'The Axe Morkai (Sweep)', t: 'm', R: 0, A: '10', k: 2, S: 6, AP: -2, D: '1', kw: '' },
      { n: 'Tyrnak and Fenrir', t: 'm', R: 0, A: '4', k: 2, S: 5, AP: -1, D: '1', kw: 'Extra Attacks' }
    ],
    'Ragnar Blackmane': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Frostfang', t: 'm', R: 0, A: '8', k: 2, S: 6, AP: -3, D: '2', kw: 'SH1' }
    ],
    'Bjorn the Fell-Handed': [
      { n: 'Helfrost cannon (Focused)', t: 'r', R: 18, A: '1', k: 2, S: 10, AP: -3, D: '5', kw: '' },
      { n: 'Heavy flamer', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Ignores Cover, Torrent' },
      { n: 'Trueclaw', t: 'm', R: 0, A: '6', k: 2, S: 12, AP: -2, D: '3', kw: 'LH' }
    ],
    'Arjac Rockfist': [
      { n: 'Foehammer (Thrown)', t: 'r', R: 6, A: '1', k: 2, S: 8, AP: -2, D: '3', kw: 'Anti-Monster 3+, Anti-Vehicle 3+, Assault' },
      { n: 'Foehammer (Melee)', t: 'm', R: 0, A: '5', k: 2, S: 8, AP: -2, D: '3', kw: 'Anti-Monster 3+, Anti-Vehicle 3+, PREC' }
    ],
    'Njal Stormcaller': [
      { n: 'Living Lightning (Focused)', t: 'r', R: 24, A: '2D6', k: 3, S: 7, AP: -1, D: '1', kw: 'HZ Psychic SH2' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Staff of the Stormcaller', t: 'm', R: 0, A: '4', k: 3, S: 7, AP: -1, D: 'D3', kw: 'Psychic SH1' }
    ],
    'Murderfang': [
      { n: 'Heavy flamer', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Ignores Cover, Torrent' },
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'The Murderclaws', t: 'm', R: 0, A: '8', k: 2, S: 14, AP: -2, D: '3', kw: 'SH1 TL' }
    ],
    'Wolf Lord on Thunderwolf': [
      { n: 'Bolt Pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Thunder hammer', t: 'm', R: 0, A: '5', k: 3, S: 8, AP: -2, D: '2', kw: 'DW' },
      { n: 'Crushing teeth and claws', t: 'm', R: 0, A: '3', k: 4, S: 5, AP: -1, D: '1', kw: 'Extra Attacks' }
    ],
    'Wolf Priest': [
      { n: 'Absolvor bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '2', kw: 'PIS' },
      { n: 'Crozius arcanum', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -1, D: '2', kw: '' }
    ],
    'Wolf Guard Battle Leader': [
      { n: 'Master-crafted heavy bolt pistol', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -1, D: '2', kw: 'PIS' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Blood Claws': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Grey Hunters': [
      { n: 'Bolt carbine', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 1' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Wolf Guard Terminators': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 2' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Wolf Guard Headtakers': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '4', k: 2, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Thunderwolf Cavalry': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Heirloom weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: '' },
      { n: 'Crushing teeth and claws', t: 'm', R: 0, A: '3', k: 4, S: 5, AP: -1, D: '1', kw: 'Extra Attacks' }
    ],
    'Wulfen': [
      { n: 'Stormfrag auto-launcher', t: 'r', R: 12, A: 'D3', k: 4, S: 4, AP: 0, D: '1', kw: 'Assault, BL' },
      { n: 'Wulfen hammer', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Space Wolves Venerable Dreadnought': [
      { n: 'Heavy flamer', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Ignores Cover, Torrent' },
      { n: 'Fenrisian great axe (Strike)', t: 'm', R: 0, A: '5', k: 3, S: 10, AP: -2, D: 'D6+1', kw: '' },
      { n: 'Fenrisian great axe (Sweep)', t: 'm', R: 0, A: '10', k: 3, S: 6, AP: -2, D: '1', kw: '' }
    ],
    'Fenrisian Wolves': [
      { n: 'Teeth and claws', t: 'm', R: 0, A: '3', k: 4, S: 4, AP: 0, D: '1', kw: '' }
    ]
  };

  var MAXM = {
    'Blood Claws': 2,
    'Grey Hunters': 2,
    'Wolf Guard Terminators': 2,
    'Wolf Guard Headtakers': 2,
    'Thunderwolf Cavalry': 2,
    'Wulfen': 2,
    'Fenrisian Wolves': 2
  };

  var SZ = {
    'Blood Claws': [[10, 135], [20, 260]],
    'Grey Hunters': [[5, 85], [10, 170]],
    'Wolf Guard Terminators': [[5, 185], [10, 370]],
    'Wolf Guard Headtakers': [[3, 100], [6, 200]],
    'Thunderwolf Cavalry': [[3, 110], [6, 220]],
    'Wulfen': [[5, 95], [10, 190]],
    'Fenrisian Wolves': [[5, 40], [10, 80]]
  };

  var ALT = {
    'Bjorn the Fell-Handed': {
      sq: [
        { n: 'Twin Lascannon & Trueclaw', rep: ['Helfrost cannon (Focused)'], w: ['Twin lascannon|r|48|1|2|12|-3|D6+1|TL'] },
        { n: 'Assault Cannon & Trueclaw', rep: ['Helfrost cannon (Focused)'], w: ['Assault cannon|r|24|6|2|6|0|1|DW'] }
      ]
    },
    'Blood Claws': {
      md: [
        { g: 'Pack Leader Power Fist (1 per squad)', cap: 1, o: [{ n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] }] }
      ]
    },
    'Grey Hunters': {
      md: [
        { g: 'Special weapon (1 per 5 models)', cap: 2, o: [
          { n: 'Plasma gun (Supercharge)', slot: 'r', w: ['Plasma gun (Supercharge)|r|24|1|3|8|-3|2|HZ RF 1'] },
          { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2'] }
        ] },
        { g: 'Pack Leader Power Fist (1 per squad)', cap: 1, o: [{ n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] }] }
      ]
    },
    'Wolf Guard Terminators': {
      sq: [
        { n: 'Storm Shields (+1 W) & Power Weapons', rep: ['Storm bolter'], w: [] }
      ],
      md: [
        { g: 'Assault cannon (1 per 5 models)', cap: 2, o: [{ n: 'Assault cannon', slot: 'r', w: ['Assault cannon|r|24|6|3|6|0|1|DW'] }] },
        { g: 'Relic greataxe (1 per 5 models)', cap: 2, o: [{ n: 'Relic greataxe', slot: 'm', w: ['Relic greataxe|m||3|3|8|-2|3|DW'] }] }
      ]
    },
    'Wolf Guard Headtakers': {
      sq: [
        { n: 'Paired Master-crafted Power Weapons (6A Twin-linked, No Invuln)', ninv: true, rep: ['Master-crafted power weapon'], w: ['Paired master-crafted power weapons|m||6|2|5|-2|2|TL'] }
      ]
    },
    'Space Wolves Venerable Dreadnought': {
      sq: [
        { n: 'Assault Cannon & Dreadnought Combat Weapon (No Invuln)', ninv: true, rep: ['Fenrisian great axe (Strike)', 'Fenrisian great axe (Sweep)'], w: ['Assault cannon|r|24|6|3|6|0|1|DW', 'Dreadnought combat weapon|m||5|3|12|-2|3|'] }
      ]
    }
  };

  var INVL = {
    'Logan Grimnar': 4,
    'Ragnar Blackmane': 4,
    'Bjorn the Fell-Handed': 5,
    'Arjac Rockfist': 4,
    'Njal Stormcaller': 4,
    'Wolf Lord on Thunderwolf': 4,
    'Wolf Priest': 4,
    'Wolf Guard Battle Leader': 4,
    'Wolf Guard Terminators': 4,
    'Wolf Guard Headtakers': 4,
    'Thunderwolf Cavalry': 4,
    'Wulfen': 4,
    'Space Wolves Venerable Dreadnought': 4
  };

  var FNP = {
    'Bjorn the Fell-Handed': 5,
    'Arjac Rockfist': 4,
    'Murderfang': 6,
    'Wulfen': 6
  };

  var DEEP_STRIKE = [
    'Logan Grimnar',
    'Arjac Rockfist',
    'Wolf Guard Terminators'
  ];

  var AB = {
    'Logan Grimnar': [
      'Deep Strike, Transhuman Strategist (+1 CP) & -1 CP Stratagem discount.',
      'High King of Fenris (once/battle): Friendly Space Wolves units re-roll Charge rolls and re-roll melee Hit rolls until end of turn!'
    ],
    'Ragnar Blackmane': [
      'War Howl: Led unit is eligible to declare a Charge in a turn in which it Advanced.',
      'Battle-lust: Add +2 to Attacks and +2 to Strength of Frostfang on a turn in which Ragnar charged.'
    ],
    'Bjorn the Fell-Handed': [
      'Feel No Pain 5+, Ancient Tactician (+1 CP; enemy Stratagems within 12" cost +1 CP).',
      'Legendary Tenacity: Halve the Damage characteristic of incoming attacks (rounding up).'
    ],
    'Arjac Rockfist': [
      'Deep Strike, Anvil Shield (Feel No Pain 4+ on Arjac) & Champion of the Kingsguard (fight-on-death 4+ and +1 Hit/Wound vs CHARACTERS).'
    ],
    'Njal Stormcaller': [
      'Wind Walker: Led unit adds +1" to Move and its ranged weapons gain [ASSAULT].',
      "Tempest's Wrath (Shooting, 24\"): Select 1 visible enemy unit; subtract 1 from its ranged Hit rolls until your next turn."
    ],
    'Murderfang': [
      'Feel No Pain 6+ & Murder-maker (full melee Wound re-rolls when below Starting Strength).'
    ],
    'Wolf Lord on Thunderwolf': [
      'Transhuman Strategist (+1 CP), -1 CP Stratagem discount, and +1 to Advance and Charge rolls for led Thunderwolf Cavalry.'
    ],
    'Wolf Priest': [
      'Litany of the Wolf (+1 to melee Wound rolls) & Healing Balms (Command Phase: return 1 destroyed Bodyguard Infantry model).'
    ],
    'Wolf Guard Battle Leader': [
      'Tactical Precision: Weapons in led unit gain [Sustained Hits 1], and unit may Shoot & Charge after Falling Back.'
    ],
    'Blood Claws': [
      'Berserk Charge: On a turn in which this unit charged, add +1 to Attacks and +1 to Strength of its melee weapons!'
    ],
    'Grey Hunters': [
      'Cunning Hunters: Eligible to Shoot in a turn in which it Advanced or Fell Back, and re-roll Wound rolls of 1 on Objectives.'
    ],
    'Wolf Guard Terminators': [
      'Deep Strike & Wolf Guard (ignore negative Hit modifiers; incoming attacks with S > T suffer -1 to Wound rolls).'
    ],
    'Wolf Guard Headtakers': [
      "Headhunters' Quarry: Select 1 enemy quarry unit; melee attacks targeting that quarry gain [Devastating Wounds] and [Precision]!"
    ],
    'Thunderwolf Cavalry': [
      'Ferocious Charge: Add +1 to the Damage characteristic of Heirloom weapons on a turn in which this unit charged!'
    ],
    'Wulfen': [
      'Feel No Pain 6+, Storm Shield (4+ Invuln), Savage Fury (+1 to Charge rolls) & 3 Transport slots per model.'
    ],
    'Space Wolves Venerable Dreadnought': [
      'Blizzard Shield (4+ Invuln) & Revered Fallen (6" Aura: friendly Infantry re-roll Hit rolls of 1 and Wound rolls of 1).'
    ],
    'Fenrisian Wolves': [
      'Swift Pack: Fast screening Beasts (OC 0, +1 OC within 6" of a Space Wolves Character).'
    ]
  };

  var EPIC = {
    'Logan Grimnar': ['Wolf Guard Terminators', 'Terminator Assault Squad', 'Terminator Squad'],
    'Ragnar Blackmane': ['Blood Claws', 'Wolf Guard Headtakers', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad', 'Grey Hunters'],
    'Bjorn the Fell-Handed': [],
    'Arjac Rockfist': ['Wolf Guard Terminators', 'Terminator Assault Squad', 'Terminator Squad'],
    'Njal Stormcaller': ['Grey Hunters', 'Blood Claws', 'Wolf Guard Headtakers', 'Sternguard Veteran Squad', 'Intercessor Squad'],
    'Murderfang': [],
    'Wolf Lord on Thunderwolf': ['Thunderwolf Cavalry', 'Outrider Squad'],
    'Wolf Priest': ['Blood Claws', 'Grey Hunters', 'Wolf Guard Headtakers', 'Bladeguard Veteran Squad', 'Assault Intercessor Squad', 'Intercessor Squad'],
    'Wolf Guard Battle Leader': ['Blood Claws', 'Grey Hunters', 'Wolf Guard Headtakers', 'Bladeguard Veteran Squad', 'Hellblaster Squad', 'Assault Intercessor Squad', 'Intercessor Squad'],
    'Captain': ['Blood Claws', 'Grey Hunters', 'Wolf Guard Headtakers'],
    'Lieutenant': ['Blood Claws', 'Grey Hunters', 'Wolf Guard Headtakers'],
    'Chaplain': ['Blood Claws', 'Grey Hunters', 'Wolf Guard Headtakers'],
    'Librarian': ['Blood Claws', 'Grey Hunters', 'Wolf Guard Headtakers'],
    'Judiciar': ['Blood Claws', 'Wolf Guard Headtakers'],
    'Captain in Terminator Armour': ['Wolf Guard Terminators'],
    'Chaplain in Terminator Armour': ['Wolf Guard Terminators'],
    'Librarian in Terminator Armour': ['Wolf Guard Terminators']
  };

  var AI_ROLE = {
    'Logan Grimnar': 'melee',
    'Ragnar Blackmane': 'melee',
    'Bjorn the Fell-Handed': 'hybrid',
    'Arjac Rockfist': 'melee',
    'Njal Stormcaller': 'hybrid',
    'Murderfang': 'melee',
    'Wolf Lord on Thunderwolf': 'melee',
    'Wolf Priest': 'melee',
    'Wolf Guard Battle Leader': 'hybrid',
    'Blood Claws': 'melee',
    'Grey Hunters': 'hybrid',
    'Wolf Guard Terminators': 'melee',
    'Wolf Guard Headtakers': 'melee',
    'Thunderwolf Cavalry': 'melee',
    'Wulfen': 'melee',
    'Space Wolves Venerable Dreadnought': 'melee',
    'Fenrisian Wolves': 'screen'
  };

  var FALLBACK_PROFILES = {
    'champions-of-russ': {
      label: 'Champions of Russ (Logan, Ragnar, Blood Claws, Headtakers & Bjorn)',
      preferredDetachments: ['Champions of Russ', 'Saga of the Bold'],
      roleWeights: { melee: 1.7, hybrid: 1.4, transport: 1.25, gunline: 1.25, screen: 1.2, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.4,
      stageInCover: 1.3,
      objectiveBias: 1.45
    },
    'thunderwolf-stormlance': {
      label: 'Thunderwolf Stormpack (Wolf Lords, Double Thunderwolves, Wulfen & Speeders)',
      preferredDetachments: ['Stormlance Task Force', 'Saga of the Hunter', 'Assault Brethren'],
      roleWeights: { melee: 1.75, hybrid: 1.3, screen: 1.3, gunline: 1.25, transport: 1.0, artillery: 0.8, aircraft: 0.85 },
      advanceBias: 1.55,
      stageInCover: 1.2,
      objectiveBias: 1.45
    },
    'great-wolf-terminators': {
      label: 'Kingsguard Terminator Anvil (Logan, Arjac, Wolf Guard Terminators & Land Raider)',
      preferredDetachments: ['Champions of Russ', 'Terminator Storm Force'],
      roleWeights: { melee: 1.65, hybrid: 1.4, transport: 1.3, gunline: 1.3, screen: 1.15, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.35,
      objectiveBias: 1.5
    },
    'ancients-of-fenris': {
      label: 'Ancients of the Fang (Bjorn, Murderfang, Venerable & Redemptor Dreadnoughts)',
      preferredDetachments: ['Champions of Russ', 'Ironclad Champions'],
      roleWeights: { melee: 1.6, gunline: 1.45, hybrid: 1.4, screen: 1.2, transport: 1.1, artillery: 0.9, aircraft: 0.85 },
      advanceBias: 1.25,
      stageInCover: 1.3,
      objectiveBias: 1.45
    },
    'saga-of-the-hunter': {
      label: 'Pack Hunters & Headtakers (Ragnar, Wolf Priest, Headtakers, Wulfen & Impulsors)',
      preferredDetachments: ['Saga of the Hunter', 'Saga of the Bold', 'Assault Brethren'],
      roleWeights: { melee: 1.7, transport: 1.35, hybrid: 1.35, screen: 1.25, gunline: 1.25, artillery: 0.85, aircraft: 0.85 },
      advanceBias: 1.45,
      stageInCover: 1.25,
      objectiveBias: 1.45
    }
  };

  function hasSwSaga(side, sagaKey) {
    if (!side || !U.hasDet(side, 'Champions of Russ')) return false;
    var map = side.swSagas || { warrior_born: true };
    return !!map[sagaKey];
  }

  function onSpaceWolvesAttackMod(S, R0, u, t, c, w, ctx) {
    var attSide = ctx.arm && ctx.arm[u.p];
    var defSide = ctx.arm && ctx.arm[t.p];
    var isShoot = c.kind === 'shoot';
    var isMelee = c.kind === 'melee';
    var round = U.roundOf(ctx);
    var curT = U.tNo(ctx);

    if (attSide && attSide.f === 'spacewolves') {
      // 1. Champions of Russ (2 DP) — Active Sagas
      if (isMelee && hasSwSaga(attSide, 'warrior_born')) {
        S.sh = Math.max(S.sh || 0, 1);
        S.ch.push(['ok', 'Saga of the Warrior Born (Champions of Russ): melee [Sustained Hits 1].']);
      }
      if (isMelee && hasSwSaga(attSide, 'beastslayer')) {
        S.lh = true;
        S.ch.push(['ok', 'Saga of the Beastslayer (Champions of Russ): melee [Lethal Hits].']);
      }

      // 2. Saga of the Bold (1 DP) — Heroic Boasts: CHARACTER units re-roll Hit 1s & Wound 1s
      if (U.hasDet(attSide, 'Saga of the Bold') && (/\bCharacter\b/i.test(u.kw || '') || !!u.ldr)) {
        S.r1 = true;
        S.wr1 = true;
        S.ch.push(['ok', 'Heroic Boasts (Saga of the Bold): Space Wolves CHARACTER unit re-rolls Hit & Wound rolls of 1.']);
      }

      // 3. Saga of the Hunter (1 DP) — Pack Quarry: +1 melee Hit when pack-hunting or outnumbered
      if (isMelee && U.hasDet(attSide, 'Saga of the Hunter')) {
        var packMate = (ctx.units || []).some(function (z) {
          return z && z.p === u.p && z.id !== u.id && z.status === 'placed' && U.unitDist(z, t, ctx) <= 2.0 + 1e-6;
        });
        if (packMate || (S.tm || 0) > (S.models ? S.models.length : 1)) {
          S.hm += 1;
          S.ch.push(['ok', 'Pack Quarry (Saga of the Hunter): +1 to melee Hit rolls!']);
        }
      }

      // 4. Logan Grimnar — High King of Fenris (once/battle army-wide melee Hit re-rolls)
      if (isMelee && attSide.loganHighKingRound === round) {
        S.rha = true;
        S.ch.push(['ok', 'High King of Fenris (Logan Grimnar): army-wide melee Hit re-rolls active this turn!']);
      }

      // 5. Ragnar Blackmane — Battle-lust (+2 A & +2 S on Frostfang when charging)
      if (isMelee && u.chg && U.hasUnitOrLeader(u, 'Ragnar Blackmane') && /Frostfang/i.test(w.n || '')) {
        S.models = U.addBonusAttacks(S.models, 2);
        S.S += 2;
        S.ch.push(['ok', 'Battle-lust (Ragnar Blackmane): +2 Attacks and +2 Strength on the charge!']);
      }

      // 6. Arjac Rockfist — Champion of the Kingsguard (+1 Hit & +1 Wound vs CHARACTER units)
      if (U.hasUnitOrLeader(u, 'Arjac Rockfist') && (/\bCharacter\b/i.test(t.kw || '') || !!t.ldr)) {
        S.hm += 1;
        S.wm += 1;
        S.ch.push(['ok', 'Champion of the Kingsguard (Arjac Rockfist): +1 Hit & +1 Wound vs CHARACTER unit!']);
      }

      // 7. Wolf Priest (+1 melee Wound via Chaplain keyword in sm_core) & Wolf Guard Battle Leader ([Sustained Hits 1])
      if (U.hasUnitOrLeader(u, 'Wolf Guard Battle Leader')) {
        S.sh = Math.max(S.sh || 0, 1);
        S.ch.push(['ok', 'Tactical Precision (Wolf Guard Battle Leader): weapons gain [Sustained Hits 1].']);
      }

      // 8. Blood Claws — Berserk Charge (+1 A & +1 S on melee weapons when charging)
      if (isMelee && u.chg && u.name === 'Blood Claws' && w.own !== 'ld') {
        S.models = U.addBonusAttacks(S.models, 1);
        S.S += 1;
        S.ch.push(['ok', 'Berserk Charge (Blood Claws): +1 Attack and +1 Strength on the charge!']);
      }

      // 9. Grey Hunters — Cunning Hunters (re-roll Wound 1s on/against Objectives)
      if (u.name === 'Grey Hunters' && (U.unitOnObj(u, ctx) || U.unitOnObj(t, ctx))) {
        S.wr1 = true;
        S.cw.push(['ok', 'Cunning Hunters (Grey Hunters): re-roll Wound rolls of 1 on Objectives.']);
      }

      // 10. Wolf Guard Terminators — ignore negative Hit modifiers
      if (u.name === 'Wolf Guard Terminators') {
        if ((S.hm || 0) < 0) S.hm = 0;
        S.bg = false;
        S.bk = false;
        S.ch.push(['ok', 'Wolf Guard: ignores negative Hit/BS/WS modifiers.']);
      }

      // 11. Wolf Guard Headtakers — Headhunters' Quarry ([Devastating Wounds] & [Precision] vs nominated Quarry)
      if (isMelee && u.name === 'Wolf Guard Headtakers' &&
          ((attSide.swQuarryId && attSide.swQuarryId === t.id) || (!attSide.swQuarryId && (/\bCharacter\b/i.test(t.kw || '') || !!t.ldr)))) {
        S.dw = true;
        S.kx = ((S.kx || '') + ' PREC').trim();
        S.ch.push(['ok', "Headhunters' Quarry (Wolf Guard Headtakers): [Devastating Wounds] & [Precision] against Quarry!"]);
      }

      // 12. Thunderwolf Cavalry — Ferocious Charge (+1 Damage on Heirloom weapon when charging)
      if (isMelee && u.chg && u.name === 'Thunderwolf Cavalry' && /Heirloom weapon/i.test(w.n || '')) {
        S.dmgMod = (S.dmgMod || 0) + 1;
        S.cw.push(['ok', 'Ferocious Charge (Thunderwolf Cavalry): +1 Damage on Heirloom weapons on the charge!']);
      }

      // 13. Murderfang — Murder-maker (re-roll melee Wound rolls while damaged)
      if (isMelee && u.name === 'Murderfang' && U.isBelowStarting(u, ctx)) {
        S.wra = true;
        S.cw.push(['ok', 'Murder-maker (Murderfang): re-roll all melee Wound rolls while bloodied!']);
      }

      // 14. Space Wolves Venerable Dreadnought — Revered Fallen (6" Aura: Infantry re-roll Hit 1s & Wound 1s)
      if (/\bInfantry\b/i.test(u.kw || '') && U.hasFriendlyWithin(u, 6, 'Space Wolves Venerable Dreadnought', ctx, false)) {
        S.r1 = true;
        S.wr1 = true;
        S.ch.push(['ok', 'Revered Fallen (SW Venerable Dreadnought Aura): re-roll Hit & Wound rolls of 1.']);
      }
    }

    // Njal Stormcaller — Tempest's Wrath (-1 to enemy ranged Hit rolls)
    if (isShoot && u.njalTempestTurn != null && curT <= u.njalTempestTurn + 1) {
      S.hm -= 1;
      S.ch.push(['bad', "Tempest's Wrath (Njal Stormcaller): -1 to ranged Hit rolls!"]);
    }

    if (defSide && defSide.f === 'spacewolves') {
      // 1. Bjorn the Fell-Handed — Legendary Tenacity (halve incoming Damage rounding up)
      if (t.name === 'Bjorn the Fell-Handed') {
        var avgD = (WH.rules && WH.rules.avg) ? WH.rules.avg(w.D) : (+w.D || 1);
        var red = Math.floor(avgD / 2);
        if (red > 0) {
          S.dmgMod = (S.dmgMod || 0) - red;
          S.cs.push(['ok', 'Legendary Tenacity (Bjorn the Fell-Handed): halve incoming Damage (rounding up)!']);
        }
      }

      // 2. Wolf Guard Terminators — -1 to incoming Wound rolls when S > T
      if (t.name === 'Wolf Guard Terminators' && S.S > S.T) {
        S.wm -= 1;
        S.cw.push(['bad', 'Wolf Guard Terminators: -1 to Wound rolls when S > T!']);
      }
    }

    return S;
  }

  var spec = WH.smCombined.applyTo({
    id: 'spacewolves',
    name: 'Space Wolves',
    // TODO(11e-verify): Confirm final 11e Space Wolves Detachment names & DP costs.
    dets: ['Champions of Russ', 'Saga of the Bold', 'Saga of the Hunter'],
    DET: {
      'Champions of Russ': 'Deeds of Wyrdmake',
      'Saga of the Bold': 'Heroic Boasts',
      'Saga of the Hunter': 'Pack Quarry'
    },
    DPC: {
      'Champions of Russ': 2,
      'Saga of the Bold': 1,
      'Saga of the Hunter': 1
    },
    DB: {
      'Champions of Russ': '2 DP (Space Wolves): Select 1 Saga active from the start of battle, and unlock additional Sagas as their Deeds are completed (Warrior Born: [Sustained Hits 1], Majesty: +1 OC, Bear: 6+ FNP, Beastslayer: [Lethal Hits]).',
      'Saga of the Bold': '1 DP (Space Wolves): Friendly SPACE WOLVES CHARACTER units re-roll Hit rolls of 1 and Wound rolls of 1.',
      'Saga of the Hunter': '1 DP (Space Wolves): Friendly Space Wolves units add +1" to Move and gain +1 to melee Hit rolls when pack-hunting (2+ units engaged) or outnumbered.'
    },
    units: UNITS,
    weapons: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    INVL: INVL,
    fnp: FNP,
    deepStrike: DEEP_STRIKE,
    AB: AB,
    EPIC: EPIC,
    aiRole: AI_ROLE,
    aiProfiles: FALLBACK_PROFILES,
    ai: FALLBACK_PROFILES['champions-of-russ'],
    hooks: {
      SAGAS: SAGAS,
      hasSwSaga: hasSwSaga,
      onMoveMod: function (u, ctx) {
        if (!u || !ctx) return 0;
        var side = ctx.arm && ctx.arm[u.p];
        var bonus = 0;
        if (side && U.hasDet(side, 'Saga of the Hunter')) bonus += 1;
        if (U.hasUnitOrLeader(u, 'Njal Stormcaller')) bonus += 1;
        return bonus;
      },
      onAdvanceMod: function (u) {
        return U.hasUnitOrLeader(u, 'Wolf Lord on Thunderwolf') ? 1 : 0;
      },
      onChargeMod: function (u) {
        var b = 0;
        if (U.hasUnitOrLeader(u, 'Wolf Lord on Thunderwolf')) b += 1;
        if (u && u.name === 'Wulfen') b += 1;
        return b;
      },
      canChargeReroll: function (u, ctx) {
        if (!u || !ctx) return false;
        var side = ctx.arm && ctx.arm[u.p];
        return !!(side && side.loganHighKingRound === U.roundOf(ctx));
      },
      canShootAfterAdvance: function (u) {
        return !!(u && (u.name === 'Grey Hunters' || U.hasUnitOrLeader(u, 'Njal Stormcaller')));
      },
      canShootAfterFallBack: function (u) {
        return !!(u && (u.name === 'Grey Hunters' || U.hasUnitOrLeader(u, 'Wolf Guard Battle Leader')));
      },
      canChargeAfterAdvance: function (u) {
        return U.hasUnitOrLeader(u, 'Ragnar Blackmane');
      },
      canChargeAfterFallBack: function (u) {
        return U.hasUnitOrLeader(u, 'Wolf Guard Battle Leader');
      },
      onTargetOcMod: function (u, oc, ctx) {
        if (!u || !ctx) return oc;
        var side = ctx.arm && ctx.arm[u.p];
        if (!side || side.f !== 'spacewolves') return oc;
        var val = oc;
        if (u.name === 'Fenrisian Wolves' && U.hasFriendlyWithin(u, 6, function (z) { return /\bCharacter\b/i.test(z.kw || '') || !!z.ldr; }, ctx, false)) {
          val = Math.max(val, 1);
        }
        if (val > 0 && hasSwSaga(side, 'majesty')) val += 1;
        return val;
      },
      onFnpMod: function (u, isMW, ctx) {
        if (!u || !ctx) return null;
        var side = ctx.arm && ctx.arm[u.p];
        if (side && side.f === 'spacewolves' && hasSwSaga(side, 'bear')) return 6;
        return null;
      },
      onStratCost: function (u, stratId, baseCost) {
        if (!u || baseCost <= 0) return baseCost;
        if (!u.freeStratUsed && U.hasUnitOrLeader(u, /^(Logan Grimnar|Ragnar Blackmane|Wolf Lord on Thunderwolf)$/)) {
          return Math.max(0, baseCost - 1);
        }
        return baseCost;
      },
      onEnemyStratCost: function (enemyU, stratId, baseCost, ctx) {
        if (!enemyU || !ctx) return 0;
        return U.hasEnemyWithin(enemyU, 12, 'Bjorn the Fell-Handed', ctx) ? 1 : 0;
      }
    }
  }, {
    chapterId: 'spacewolves',
    chapterKeyword: 'Space Wolves',
    addKeywords: 'Imperium, Adeptus Astartes, Space Wolves',
    // Space Wolves Chapter restriction: excludes Apothecary, Tactical Squad & Devastator Squad
    exclude: ['Apothecary', 'Tactical Squad', 'Devastator Squad'],
    sharedDetachments: true,
    hasDoctrines: true,
    hasOath: false,
    enhancedOath: true,
    allowOathToggle: true,
    onChapterAttackMod: onSpaceWolvesAttackMod
  });

  WH.registerFaction('spacewolves', spec);
})(typeof globalThis !== 'undefined' ? globalThis : window);
