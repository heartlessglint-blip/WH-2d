// js/factions/sm/characters.js
// Warhammer 40,000 (11th Edition) — Shared Adeptus Astartes Characters Pool
// Load AFTER js/factions/sm/sm_core.js and BEFORE Chapter files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (!WH.smCombined || typeof WH.smCombined.addPack !== 'function') {
    throw new Error('js/factions/sm/characters.js requires js/factions/sm/sm_core.js to be loaded first.');
  }

  var UNITS = [
    // Captains (Transhuman Strategist & Strategic Acumen)
    'Captain|80|1|Infantry, Character, Grenades, Tacticus, Captain|M6 T5 Sv3+ W5 Ld6+ OC1',
    'Captain in Gravis Armour|85|1|Infantry, Character, Grenades, Gravis, Captain|M5 T6 Sv3+ W6 Ld6+ OC1',
    'Captain in Phobos Armour|75|1|Infantry, Character, Grenades, Phobos, Captain|M8 T4 Sv3+ W5 Ld6+ OC1',
    'Captain in Terminator Armour|95|1|Infantry, Character, Terminator, Captain|M5 T5 Sv2+ W6 Ld6+ OC1',
    'Captain with Jump Pack|90|1|Infantry, Character, Jump Pack, Fly, Grenades, Tacticus, Captain|M12 T5 Sv3+ W5 Ld6+ OC1',
    'Captain on Bike|95|1|Mounted, Character, Grenades, Captain|M12 T6 Sv3+ W6 Ld6+ OC2',

    // Lieutenants
    'Lieutenant|65|1|Infantry, Character, Grenades, Tacticus, Lieutenant|M6 T5 Sv3+ W4 Ld6+ OC1',
    'Lieutenant in Phobos Armour|45|1|Infantry, Character, Grenades, Phobos, Lieutenant|M8 T4 Sv3+ W4 Ld6+ OC1',
    'Lieutenant with Combi-weapon|80|1|Infantry, Character, Grenades, Smoke, Phobos, Lieutenant|M8 T4 Sv3+ W4 Ld6+ OC1',

    // Librarians (Librarius Psykers)
    'Librarian|65|1|Infantry, Character, Psyker, Librarius, Grenades, Tacticus|M6 T5 Sv3+ W4 Ld6+ OC1',
    'Librarian in Phobos Armour|70|1|Infantry, Character, Psyker, Librarius, Grenades, Phobos|M8 T4 Sv3+ W4 Ld6+ OC1',
    'Librarian in Terminator Armour|75|1|Infantry, Character, Psyker, Librarius, Terminator|M5 T5 Sv2+ W5 Ld6+ OC1',

    // Chaplains
    'Chaplain|60|1|Infantry, Character, Grenades, Tacticus, Chaplain|M6 T5 Sv3+ W4 Ld5+ OC1',
    'Chaplain in Terminator Armour|75|1|Infantry, Character, Terminator, Chaplain|M5 T5 Sv2+ W5 Ld5+ OC1',
    'Chaplain with Jump Pack|75|1|Infantry, Character, Jump Pack, Fly, Grenades, Tacticus, Chaplain|M12 T5 Sv3+ W4 Ld5+ OC1',
    'Chaplain on Bike|75|1|Mounted, Character, Grenades, Chaplain|M12 T6 Sv3+ W6 Ld5+ OC2',

    // Specialists & Ancients
    'Apothecary|50|1|Infantry, Character, Grenades, Tacticus, Apothecary|M6 T5 Sv3+ W4 Ld6+ OC1',
    'Apothecary Biologis|60|1|Infantry, Character, Grenades, Gravis, Apothecary|M5 T6 Sv3+ W5 Ld6+ OC1',
    'Techmarine|55|1|Infantry, Character, Grenades, Tacticus, Techmarine|M6 T5 Sv2+ W4 Ld6+ OC1',
    'Judiciar|50|1|Infantry, Character, Grenades, Tacticus|M6 T5 Sv3+ W4 Ld6+ OC1',
    'Ancient|50|1|Infantry, Character, Grenades, Tacticus, Ancient|M6 T5 Sv3+ W4 Ld6+ OC1',
    'Ancient in Terminator Armour|75|1|Infantry, Character, Terminator, Ancient|M5 T5 Sv2+ W5 Ld6+ OC1',
    'Bladeguard Ancient|60|1|Infantry, Character, Grenades, Tacticus, Ancient|M6 T5 Sv3+ W4 Ld6+ OC1'
  ];

  var WEAPONS = {
    'Captain': [
      { n: 'Master-crafted bolt rifle', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'Assault, HV' },
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Captain in Gravis Armour': [
      { n: 'Boltstorm gauntlet', t: 'r', R: 12, A: '3', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Power fist', t: 'm', R: 0, A: '5', k: 2, S: 8, AP: -2, D: '2', kw: '' },
      { n: 'Relic blade', t: 'm', R: 0, A: '2', k: 2, S: 6, AP: -2, D: '2', kw: 'Extra Attacks' }
    ],
    'Captain in Phobos Armour': [
      { n: 'Instigator bolt carbine', t: 'r', R: 24, A: '3', k: 2, S: 5, AP: -2, D: '2', kw: 'PREC' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Combat knife', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Captain in Terminator Armour': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Relic weapon', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Captain with Jump Pack': [
      { n: 'Plasma pistol (Supercharge)', t: 'r', R: 12, A: '1', k: 2, S: 8, AP: -3, D: '2', kw: 'PIS HZ' },
      { n: 'Relic weapon', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Captain on Bike': [
      { n: 'Twin bolt rifle', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '1', kw: 'TL' },
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Relic weapon', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Lieutenant': [
      { n: 'Master-crafted bolt rifle', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: 'Assault, HV' },
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Master-crafted power weapon', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Lieutenant in Phobos Armour': [
      { n: 'Master-crafted scoped bolt carbine', t: 'r', R: 24, A: '2', k: 2, S: 5, AP: -1, D: '2', kw: '' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 2, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Paired combat blades', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: -1, D: '1', kw: 'SH1' }
    ],
    'Lieutenant with Combi-weapon': [
      { n: 'Combi-weapon', t: 'r', R: 24, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'Anti-Infantry 4+, DW, RF 1' },
      { n: 'Paired combat blades', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: -1, D: '1', kw: 'Anti-Tyranids 4+, SH1' }
    ],
    'Librarian': [
      { n: 'Smite (Witchfire)', t: 'r', R: 24, A: 'D6', k: 3, S: 6, AP: -2, D: 'D3', kw: 'BL DW Psychic' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Force weapon', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Librarian in Phobos Armour': [
      { n: 'Smite (Witchfire)', t: 'r', R: 24, A: 'D6', k: 3, S: 6, AP: -2, D: 'D3', kw: 'BL DW Psychic' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Force weapon', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Librarian in Terminator Armour': [
      { n: 'Smite (Witchfire)', t: 'r', R: 24, A: 'D6', k: 3, S: 6, AP: -2, D: 'D3', kw: 'BL DW Psychic' },
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Force weapon', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Chaplain': [
      { n: 'Absolvor bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '2', kw: 'PIS' },
      { n: 'Crozius arcanum', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -1, D: '2', kw: '' }
    ],
    'Chaplain in Terminator Armour': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Crozius arcanum', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -1, D: '2', kw: '' }
    ],
    'Chaplain with Jump Pack': [
      { n: 'Inferno pistol', t: 'r', R: 6, A: '1', k: 3, S: 8, AP: -4, D: 'D3', kw: 'Melta 2, PIS' },
      { n: 'Crozius arcanum', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -1, D: '2', kw: '' }
    ],
    'Chaplain on Bike': [
      { n: 'Absolvor bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '2', kw: 'PIS' },
      { n: 'Twin bolt rifle', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'TL' },
      { n: 'Crozius arcanum', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -1, D: '2', kw: '' }
    ],
    'Apothecary': [
      { n: 'Absolvor bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '2', kw: 'PIS' },
      { n: 'Reductor pistol', t: 'r', R: 3, A: '1', k: 3, S: 4, AP: -4, D: '2', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Apothecary Biologis': [
      { n: 'Absolvor bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '2', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Techmarine': [
      { n: 'Grav-pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: -1, D: '2', kw: 'Anti-Vehicle 2+, PIS' },
      { n: 'Forge bolter', t: 'r', R: 24, A: '3', k: 2, S: 5, AP: -1, D: '2', kw: '' },
      { n: 'Omnissian power axe', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -2, D: '2', kw: '' },
      { n: 'Servo-arm', t: 'm', R: 0, A: '1', k: 3, S: 8, AP: -2, D: '3', kw: 'Extra Attacks' }
    ],
    'Judiciar': [
      { n: 'Absolvor bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '2', kw: 'PIS' },
      { n: 'Executioner relic blade', t: 'm', R: 0, A: '5', k: 2, S: 7, AP: -2, D: '2', kw: 'DW PREC' }
    ],
    'Ancient': [
      { n: 'Bolt rifle', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'Assault, HV' },
      { n: 'Power weapon', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: -2, D: '1', kw: '' }
    ],
    'Ancient in Terminator Armour': [
      { n: 'Storm bolter', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'RF 2' },
      { n: 'Power fist', t: 'm', R: 0, A: '4', k: 2, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Bladeguard Ancient': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: 0, D: '1', kw: '' }
    ]
  };

  var ALT = {
    'Captain': {
      sq: [
        { n: 'Plasma Pistol & Power Fist', rep: ['Master-crafted bolt rifle', 'Heavy bolt pistol', 'Master-crafted power weapon'], w: ['Plasma pistol|r|12|1|2|8|-3|2|PIS HZ', 'Power fist|m||5|2|8|-2|2|'] },
        { n: 'Heavy Bolt Pistol, Master-crafted Power Weapon & Relic Shield (+1 W)', dW: 1, rep: ['Master-crafted bolt rifle'], w: [] }
      ]
    },
    'Captain in Terminator Armour': {
      sq: [
        { n: 'Combi-weapon & Relic Fist', rep: ['Storm bolter', 'Relic weapon'], w: ['Combi-weapon|r|24|1|3|5|-1|1|Anti-Infantry 4+, DW, RF 1', 'Relic fist|m||5|2|8|-2|2|'] }
      ]
    },
    'Captain with Jump Pack': {
      sq: [
        { n: 'Thunder Hammer & Relic Shield (+1 W)', dW: 1, rep: ['Plasma pistol (Supercharge)', 'Relic weapon'], w: ['Thunder hammer|m||5|3|8|-2|3|DW'] },
        { n: 'Plasma Pistol & Power Fist', rep: ['Relic weapon'], w: ['Power fist|m||5|2|8|-2|2|'] }
      ]
    },
    'Lieutenant': {
      sq: [
        { n: 'Plasma Pistol & Power Fist', rep: ['Master-crafted bolt rifle', 'Heavy bolt pistol', 'Master-crafted power weapon'], w: ['Plasma pistol|r|12|1|2|8|-3|2|PIS HZ', 'Power fist|m||4|2|8|-2|2|'] },
        { n: 'Neo-volkite Pistol, Master-crafted Power Weapon & Storm Shield (4+ Invuln)', rep: ['Master-crafted bolt rifle', 'Heavy bolt pistol'], w: ['Neo-volkite pistol|r|12|1|2|5|0|2|DW PIS'] }
      ]
    },
    'Chaplain in Terminator Armour': {
      sq: [
        { n: 'Relic Shield (+1 W) & Crozius Arcanum', dW: 1, rep: ['Storm bolter'], w: [] }
      ]
    },
    'Captain on Bike': {
      sq: [
        { n: 'Thunder Hammer & Relic Shield (+1 W)', dW: 1, rep: ['Heavy bolt pistol', 'Relic weapon'], w: ['Thunder hammer|m||5|3|8|-2|3|DW'] },
        { n: 'Power Fist & Plasma Pistol', rep: ['Heavy bolt pistol', 'Relic weapon'], w: ['Plasma pistol|r|12|1|2|8|-3|2|PIS HZ', 'Power fist|m||5|2|8|-2|2|'] }
      ]
    },
    'Chaplain on Bike': {
      sq: [
        { n: 'Thunder Hammer & Twin Bolt Rifle', rep: ['Crozius arcanum'], w: ['Thunder hammer|m||5|3|8|-2|3|DW'] }
      ]
    }
  };

  var INVL = {
    'Captain': 4,
    'Captain in Gravis Armour': 4,
    'Captain in Phobos Armour': 4,
    'Captain in Terminator Armour': 4,
    'Captain with Jump Pack': 4,
    'Captain on Bike': 4,
    'Librarian': 4,
    'Librarian in Terminator Armour': 4,
    'Chaplain': 4,
    'Chaplain in Terminator Armour': 4,
    'Chaplain with Jump Pack': 4,
    'Chaplain on Bike': 4,
    'Ancient in Terminator Armour': 4,
    'Bladeguard Ancient': 4,
    'Judiciar': 4
  };

  var AB = {
    'Captain': [
      'Transhuman Strategist: +1 CP in Command Phase while alive on the battlefield.',
      'Strategic Acumen: In Command Phase, select one Combat Doctrine to be active for this unit.',
      'Finest Hour (once per battle): +3 Attacks and [Devastating Wounds] on melee weapons this phase.'
    ],
    'Captain in Gravis Armour': [
      'Transhuman Strategist & Strategic Acumen.',
      'Refuse to Yield: 5+ Feel No Pain.'
    ],
    'Captain in Phobos Armour': [
      'Transhuman Strategist & Strategic Acumen.',
      'Infiltrators & Master of Deceit.'
    ],
    'Captain in Terminator Armour': [
      'Transhuman Strategist & Strategic Acumen.',
      'Unstoppable Valour: Re-roll Charge rolls made for this model\'s unit.'
    ],
    'Captain with Jump Pack': [
      'Transhuman Strategist & Strategic Acumen.',
      'Angel\'s Wrath: While leading a unit, add +1 to Strength of melee weapons on the charge.'
    ],
    'Captain on Bike': [
      'Transhuman Strategist & Strategic Acumen.',
      'Swift Strike (11e): Models in led unit gain +1 melee Attack when targeting units of 5+ models.'
    ],
    'Lieutenant': [
      'Tactical Precision: Weapons equipped by models in this unit have [Lethal Hits].',
      'Target Priority: This unit is eligible to Shoot and declare a Charge in a turn in which it Fell Back.'
    ],
    'Lieutenant in Phobos Armour': [
      'Tactical Precision: Weapons equipped by models in this unit have [Lethal Hits].',
      'Deep Strike & Scouts 6".'
    ],
    'Lieutenant with Combi-weapon': [
      'Lone Operative (cannot be targeted beyond 12"), Stealth, Infiltrators, Feel No Pain 5+.'
    ],
    'Librarian': [
      'Librarius (Psyker Level 1): Cast 1 Librarius Psychic power in Command Phase.',
      'Mental Fortress: Models in led unit have a 4+ Invulnerable Save and 4+ FNP vs Psychic.'
    ],
    'Librarian in Phobos Armour': [
      'Librarius (Psyker Level 1) & Infiltrators.',
      'Shrouding: Led unit cannot be targeted by ranged attacks beyond 18".'
    ],
    'Librarian in Terminator Armour': [
      'Librarius (Psyker Level 1) & Deep Strike.',
      'Veil of Time: Weapons equipped by models in led unit have [Sustained Hits 1].'
    ],
    'Chaplain': [
      'Litany of Hate: While leading a unit, add +1 to Wound rolls in melee.',
      'Spiritual Leader (once per battle): Clear Battle-shock from a friendly unit within 12".'
    ],
    'Chaplain in Terminator Armour': [
      'Litany of Hate (+1 melee Wound) & Shield of Faith (4+ Feel No Pain vs Mortal Wounds).'
    ],
    'Chaplain with Jump Pack': [
      'Litany of Hate (+1 melee Wound) & Exhortation of Rage (mortal wounds on charge).'
    ],
    'Chaplain on Bike': [
      'Litany of Hate (+1 melee Wound) & Catechism of Fire.'
    ],
    'Apothecary': [
      'Narthecium: In Command Phase, return 1 destroyed Bodyguard model to this unit.'
    ],
    'Apothecary Biologis': [
      'Surgical Precision: Weapons equipped by models in led unit have [Lethal Hits].'
    ],
    'Techmarine': [
      'Blessing of the Omnissiah: Repair D3 wounds on a friendly Vehicle within 3" and grant +1 to Hit.',
      'Lone Operative while within 3" of a friendly Adeptus Astartes Vehicle.'
    ],
    'Judiciar': [
      'Fights First',
      'Tempormortis: While leading a unit, that unit has the Fights First ability.'
    ],
    'Ancient': [
      'Astartes Banner: Add +1 to Objective Control of models in led unit & Objective Secured.',
      'Ancient Exhortation (once per battle): +1 melee Attack in the Fight phase.'
    ],
    'Ancient in Terminator Armour': [
      'Astartes Banner (+1 OC & Objective Secured) & Ancient Exhortation (+1 melee Attack once/battle).'
    ],
    'Bladeguard Ancient': [
      'Astartes Banner (+1 OC & Objective Secured) & Deeds of Heroism (+1 melee Attack once/battle).'
    ]
  };

  var FNP = {
    'Lieutenant with Combi-weapon': 5
  };

  var DEEP_STRIKE = [
    'Captain in Terminator Armour',
    'Captain with Jump Pack',
    'Lieutenant in Phobos Armour',
    'Librarian in Terminator Armour',
    'Chaplain in Terminator Armour',
    'Chaplain with Jump Pack',
    'Ancient in Terminator Armour'
  ];

  var INFILTRATORS = [
    'Captain in Phobos Armour',
    'Lieutenant with Combi-weapon',
    'Librarian in Phobos Armour'
  ];

  var SCOUTS = {
    'Lieutenant in Phobos Armour': 6
  };

  var EPIC = {
    'Captain': ['Intercessor Squad', 'Assault Intercessor Squad', 'Infernus Squad', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Company Heroes', 'Tactical Squad'],
    'Captain in Gravis Armour': ['Heavy Intercessor Squad', 'Aggressor Squad', 'Eradicator Squad'],
    'Captain in Phobos Armour': ['Infiltrator Squad', 'Incursor Squad', 'Reiver Squad', 'Eliminator Squad', 'Scout Squad'],
    'Captain in Terminator Armour': ['Terminator Squad', 'Terminator Assault Squad'],
    'Captain with Jump Pack': ['Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs'],
    'Captain on Bike': ['Outrider Squad'],
    'Lieutenant': ['Intercessor Squad', 'Assault Intercessor Squad', 'Infernus Squad', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Company Heroes', 'Tactical Squad'],
    'Lieutenant in Phobos Armour': ['Infiltrator Squad', 'Incursor Squad', 'Reiver Squad'],
    'Lieutenant with Combi-weapon': [],
    'Librarian': ['Intercessor Squad', 'Assault Intercessor Squad', 'Infernus Squad', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Tactical Squad', 'Devastator Squad'],
    'Librarian in Phobos Armour': ['Infiltrator Squad', 'Incursor Squad', 'Reiver Squad', 'Eliminator Squad'],
    'Librarian in Terminator Armour': ['Terminator Squad', 'Terminator Assault Squad'],
    'Chaplain': ['Intercessor Squad', 'Assault Intercessor Squad', 'Infernus Squad', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Tactical Squad'],
    'Chaplain in Terminator Armour': ['Terminator Squad', 'Terminator Assault Squad'],
    'Chaplain with Jump Pack': ['Assault Intercessors with Jump Packs', 'Vanguard Veteran Squad with Jump Packs'],
    'Chaplain on Bike': ['Outrider Squad'],
    'Apothecary': ['Intercessor Squad', 'Assault Intercessor Squad', 'Infernus Squad', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Bladeguard Veteran Squad', 'Desolation Squad'],
    'Apothecary Biologis': ['Heavy Intercessor Squad', 'Aggressor Squad', 'Eradicator Squad'],
    'Techmarine': ['Intercessor Squad', 'Assault Intercessor Squad', 'Heavy Intercessor Squad', 'Tactical Squad', 'Devastator Squad'],
    'Judiciar': ['Intercessor Squad', 'Assault Intercessor Squad', 'Sternguard Veteran Squad', 'Bladeguard Veteran Squad'],
    'Ancient': ['Intercessor Squad', 'Assault Intercessor Squad', 'Infernus Squad', 'Hellblaster Squad', 'Sternguard Veteran Squad', 'Tactical Squad'],
    'Ancient in Terminator Armour': ['Terminator Squad', 'Terminator Assault Squad'],
    'Bladeguard Ancient': ['Bladeguard Veteran Squad']
  };

  var AI_ROLE = {
    'Captain': 'melee',
    'Captain in Gravis Armour': 'melee',
    'Captain in Phobos Armour': 'hybrid',
    'Captain in Terminator Armour': 'melee',
    'Captain with Jump Pack': 'melee',
    'Captain on Bike': 'melee',
    'Lieutenant': 'hybrid',
    'Lieutenant in Phobos Armour': 'hybrid',
    'Lieutenant with Combi-weapon': 'screen',
    'Librarian': 'hybrid',
    'Librarian in Phobos Armour': 'gunline',
    'Librarian in Terminator Armour': 'hybrid',
    'Chaplain': 'melee',
    'Chaplain in Terminator Armour': 'melee',
    'Chaplain with Jump Pack': 'melee',
    'Chaplain on Bike': 'melee',
    'Apothecary': 'hybrid',
    'Apothecary Biologis': 'hybrid',
    'Techmarine': 'hybrid',
    'Judiciar': 'melee',
    'Ancient': 'hybrid',
    'Ancient in Terminator Armour': 'melee',
    'Bladeguard Ancient': 'melee'
  };

  WH.smCombined.addPack({
    UNITS: UNITS,
    WEAPONS: WEAPONS,
    ALT: ALT,
    INVL: INVL,
    AB: AB,
    FNP: FNP,
    DEEP_STRIKE: DEEP_STRIKE,
    INFILTRATORS: INFILTRATORS,
    SCOUTS: SCOUTS,
    EPIC: EPIC,
    AI_ROLE: AI_ROLE
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
