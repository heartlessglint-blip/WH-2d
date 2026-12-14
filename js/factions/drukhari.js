// js/factions/drukhari.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/drukhari.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var DETS = [
    "Reaper's Wager",
    'Kabalite Cartel',
    'Realspace Raiders',
    'Spectacle of Spite',
    'Skysplinter Assault',
    'Covenite Coterie',
    'Kabalite Agonysts',
    'Exhibition of Slaughter',
    'Tools of Torment'
  ];

  // All 24 non-Legends Drukhari datasheets (2026 Munitorum Field Manual points)
  var UNITS = [
    // Epic Heroes
    'Drazhar|85|1|Infantry, Character, Epic Hero|M8 T3 Sv2+ W5 Ld6+ OC1',
    'Lady Malys|100|1|Infantry, Character, Epic Hero, Kabal|M8 T3 Sv4+ W5 Ld6+ OC1',
    'Lelith Hesperax|85|1|Infantry, Character, Epic Hero, Wych Cult|M8 T3 Sv6+ W5 Ld5+ OC1',
    'Kharseth|95|1|Infantry, Character, Epic Hero, Psyker|M7 T3 Sv6+ W4 Ld6+ OC1',

    // Characters
    'Archon|80|1|Infantry, Character, Kabal|M8 T3 Sv4+ W5 Ld6+ OC1',
    'Succubus|50|1|Infantry, Character, Wych Cult|M8 T3 Sv6+ W4 Ld6+ OC1',
    'Haemonculus|50|1|Infantry, Character, Coven|M7 T4 Sv6+ W5 Ld6+ OC1',

    // Battleline
    'Kabalite Warriors|100|10|Infantry, Battleline, Kabal|M8 T3 Sv4+ W1 Ld6+ OC2',
    'Wyches|90|10|Infantry, Battleline, Wych Cult|M8 T3 Sv6+ W1 Ld6+ OC2',
    'Wracks|60|5|Infantry, Battleline, Coven|M7 T4 Sv6+ W1 Ld6+ OC1',

    // Infantry & Mounted
    'Hand of the Archon|115|10|Infantry, Kabal|M8 T3 Sv4+ W1 Ld6+ OC2',
    'Incubi|90|5|Infantry, Elite|M8 T3 Sv3+ W1 Ld6+ OC1',
    'Mandrakes|75|5|Infantry, Elite|M8 T3 Sv7+ W1 Ld6+ OC1',
    'Scourges with Heavy Weapons|130|5|Infantry, Fly, Elite|M14 T3 Sv4+ W1 Ld6+ OC1',
    'Scourges with Shardcarbines|75|5|Infantry, Fly, Elite|M14 T3 Sv4+ W1 Ld6+ OC1',
    'Reavers|75|3|Mounted, Fly, Wych Cult|M16 T4 Sv4+ W2 Ld6+ OC2',
    'Hellions|85|5|Mounted, Fly, Wych Cult|M14 T4 Sv4+ W2 Ld6+ OC1',

    // Monsters, Vehicles, Transports & Aircraft
    'Cronos|55|1|Monster, Fly, Coven|M7 T7 Sv3+ W7 Ld6+ OC2',
    'Talos|75|1|Monster, Fly, Coven|M7 T7 Sv3+ W7 Ld6+ OC2',
    'Venom|70|1|Vehicle, Transport, Fly|M14 T7 Sv4+ W6 Ld6+ OC2',
    'Raider|85|1|Vehicle, Transport, Fly|M14 T8 Sv4+ W10 Ld6+ OC2',
    'Ravager|115|1|Vehicle, Fly|M14 T8 Sv4+ W10 Ld6+ OC3',
    'Razorwing Jetfighter|155|1|Vehicle, Fly, Aircraft|M20 T8 Sv4+ W10 Ld6+ OC0',
    'Voidraven Bomber|225|1|Vehicle, Fly, Aircraft|M20 T9 Sv4+ W12 Ld6+ OC0'
  ].join('\n');

  // Uses canonical rules-extensions.js Anti-Infantry codes: AT2 (2+), AT (3+), AS (4+), and AV4 (Anti-Vehicle 4+)
  var WEAPONS = [
    // Epic Heroes
    "Drazhar|Executioner's demiklaives (Strike)|m||5|2|6|-2|3|DW",
    "Drazhar|Executioner's demiklaives (Sweep)|m||8|2|5|-2|2|DW",
    "Lady Malys|Lady's Blade|m||6|2|4|-2|2|DW HZ",
    'Lady Malys|Razor fan|r|12|3|2|4|-1|1|PIS AT',
    "Lelith Hesperax|Lelith's blades|m||8|2|3|-2|1|AT2 PREC SH2",
    'Kharseth|Dread of the Deep Void|r|24|D6+2|3|4|-1|1|AT2 BL HZ Ignores Cover',
    'Kharseth|Waystave|m||4|3|5|-1|D3|',

    // Characters
    'Archon|Splinter pistol|r|12|1|2|2|0|1|PIS AT',
    'Archon|Huskblade|m||5|2|3|-2|2|AS',
    'Succubus|Splinter pistol|r|12|1|2|2|0|1|PIS AT',
    'Succubus|Archite glaive|m||6|2|4|-2|2|AS',
    'Haemonculus|Stinger pistol|r|12|1|2|2|-1|D3|PIS AT2',
    'Haemonculus|Haemonculus tools|m||5|3|3|-1|D3|AT',

    // Battleline
    'Kabalite Warriors|Splinter rifle|r|24|2|3|2|0|1|RF AT',
    'Kabalite Warriors|Close combat weapon|m||2|3|3|0|1|',
    'Wyches|Splinter pistol|r|12|1|3|2|0|1|PIS AT',
    'Wyches|Hekatarii blade|m||3|3|3|-1|1|AS',
    'Wracks|Splinter pistol|r|12|1|3|2|0|1|PIS AT',
    'Wracks|Wrack blades|m||2|3|3|0|1|AT',

    // Infantry & Mounted
    'Hand of the Archon|Shardcarbine|r|18|3|3|2|0|1|Assault AT',
    'Hand of the Archon|Close combat weapon|m||3|3|3|0|1|',
    'Incubi|Klaive|m||3|3|4|-2|2|',
    'Mandrakes|Baleblast|r|18|2|3|5|-1|1|Assault DW Ignores Cover',
    'Mandrakes|Glimmersteel blade|m||3|3|5|-1|1|DW',
    'Scourges with Heavy Weapons|Splinter cannon|r|36|3|4|3|-1|2|HV SH1 AT',
    'Scourges with Heavy Weapons|Close combat weapon|m||2|4|3|0|1|',
    'Scourges with Shardcarbines|Shardcarbine|r|18|3|3|2|0|1|Assault AT',
    'Scourges with Shardcarbines|Close combat weapon|m||2|4|3|0|1|',
    'Reavers|Splinter rifle|r|24|2|3|2|0|1|RF AT',
    'Reavers|Bladevanes|m||3|3|4|0|1|',
    'Hellions|Splinter pods|r|18|2|3|2|0|1|Assault AT',
    'Hellions|Hellglaive|m||3|3|4|-1|2|SH1',

    // Monsters, Vehicles, Transports & Aircraft
    'Cronos|Spirit syphon|r|12|D6|?|5|-1|1|Torrent, Ignores Cover',
    'Cronos|Spirit-leech tentacles|m||6|3|5|0|1|AT2',
    'Talos|Twin splinter cannon|r|36|3|3|3|-1|2|AT SH1',
    'Talos|Macro-scalpel|m||5|3|7|-1|2|',
    'Venom|Splinter cannon|r|36|3|3|3|-1|2|AT SH1',
    'Venom|Twin splinter rifle|r|24|2|3|2|0|1|RF AT',
    'Venom|Bladevanes|m||3|4|5|0|1|',
    'Raider|Dark lance|r|36|1|3|12|-3|D6+2|',
    'Raider|Bladevanes|m||3|4|6|0|1|',
    'Ravager|Dark lances (x3)|r|36|3|3|12|-3|D6+2|',
    'Ravager|Bladevanes|m||3|4|6|0|1|',
    'Razorwing Jetfighter|Dark lances (x2)|r|36|2|3|12|-3|D6+2|',
    'Razorwing Jetfighter|Twin splinter rifle|r|24|2|3|2|0|1|RF AT',
    'Razorwing Jetfighter|Razorwing missiles|r|48|D6|3|6|-1|1|BL',
    'Razorwing Jetfighter|Bladed wings|m||3|4|6|0|1|',
    'Voidraven Bomber|Void lances (x2)|r|36|2|3|14|-4|D6+2|',
    'Voidraven Bomber|Voidraven missiles|r|48|D6|3|9|-2|3|BL',
    'Voidraven Bomber|Bladed wings|m||3|4|6|0|1|'
  ].join('\n');

  var INVL = {
    'Archon': 2,
    'Drazhar': 4,
    'Lady Malys': 4,
    'Lelith Hesperax': 4,
    'Kharseth': 4,
    'Succubus': 4,
    'Haemonculus': 5,
    'Wyches': 6,
    'Mandrakes': 5,
    'Scourges with Heavy Weapons': 5,
    'Scourges with Shardcarbines': 5,
    'Cronos': 6,
    'Talos': 6,
    'Venom': 6,
    'Raider': 6,
    'Ravager': 6,
    'Razorwing Jetfighter': 6,
    'Voidraven Bomber': 6
  };

  var AB = {
    'Archon': [
      'Overlord: re-roll all Wound rolls for the attached unit. 2+ Invulnerable Save (Shadowfield) that breaks after the first failed save. Leads Kabalite Warriors, Hand of the Archon or Incubi.'
    ],
    'Drazhar': [
      'Master of Blades: attached unit adds +1 to Wound in melee when Empowered.',
      'Silent Executioner: re-roll Hit rolls vs targets below Starting Strength; re-roll Wound rolls vs targets at or below Half-Strength. Leads Incubi.'
    ],
    'Lady Malys': [
      '5+ Feel No Pain. Archon of the Poisoned Tongue: when Empowered, attached unit gains Sustained Hits 1 or Lethal Hits.',
      'Mind Like a Steel Trap (Aura): enemy Stratagems targeting units within 12 Units cost +1 CP. Leads Kabalite Warriors, Hand of the Archon or Incubi.'
    ],
    'Lelith Hesperax': [
      'Fights First. Thrilling Spectacle: attached unit may charge in a turn in which it Fell Back; once per battle Lelith gains a 3+ Invulnerable Save, 12 Attacks and AP -4. Leads Wyches.'
    ],
    'Succubus': [
      'Storm of Blades: attached unit gains Fights First. Leads Wyches.'
    ],
    'Haemonculus': [
      'Master of Pain: attached unit gains a 4+ Feel No Pain. Leads Wracks.'
    ],
    'Kharseth': [
      'Dread of the Deep Void: enemy units hit become Riven until end of turn (friendly attacks against them gain +1 Strength).'
    ],
    'Kabalite Warriors': [
      'Sadistic Raiders: sticky objectives; keeps control of an Objective after moving off it.'
    ],
    'Incubi': [
      'Tormentors: enemy units in Engagement Range worsen Ld and OC by 1.'
    ],
    'Mandrakes': [
      'Stealth: -1 to incoming ranged Hit rolls. Deep Strike. Fade Away.'
    ],
    'Scourges with Heavy Weapons': [
      'Deep Strike. Winged Strike (Pain): re-roll Hit rolls in Shooting while Empowered. Airborne Evasion: make a 6-Unit Normal move after shooting.'
    ],
    'Scourges with Shardcarbines': [
      'Deep Strike. Swooping Descent.'
    ],
    'Hellions': [
      'Battlefield Butchery: +1 Attacks and +1 Strength in melee when Empowered. Skyboard Evasion: D6-Unit reactive move when an enemy ends a move within 8 Units.'
    ],
    'Cronos': [
      '5+ Feel No Pain. Pain Parasite: when you spend a Pain Token within 9 Units of a Cronos, a 4+ on 1D6 refunds 1 Pain Token.'
    ],
    'Talos': [
      '5+ Feel No Pain. Torture Device: gain +1 additional Pain Token when this unit destroys an enemy unit.'
    ],
    'Wracks': [
      'The Torturer\u2019s Craft: gain 1 Pain Token when this unit is destroyed.'
    ],
    'Hand of the Archon': [
      'Archon\u2019s Retinue: Scouts 7 Units if led by a Character.'
    ],
    'Venom': [
      'Transport capacity 6 Drukhari Infantry. Athletic Aerialists: friendly Infantry within 6 Units at the end of the Fight phase may embark.'
    ],
    'Raider': [
      'Transport capacity 11 Drukhari Infantry. Aethersails: +2 Units to Advance rolls.'
    ]
  };

  var DB = {
    "Reaper's Wager": 'Callous Competition: friendly units re-roll Hit rolls of 1 (and re-roll Wound rolls of 1 while Empowered).',
    'Kabalite Cartel': 'Murderous Agenda: friendly Kabal and Blades for Hire (Incubi, Mandrakes, Scourges) gain Lethal Hits against Infantry/Mounted, or Sustained Hits 1 against Monster/Vehicle.',
    'Realspace Raiders': 'Alliance of Agony: friendly Kabal, Wych Cult and Coven units add +1 to OC.',
    'Spectacle of Spite': 'Hyper-Stimulated Frenzy: Wych Cult units add +2 Units to Move, +1 to Charge rolls and +1 Strength in melee on the turn they charge.',
    'Skysplinter Assault': 'Rain of Cruelty: units that disembarked from a Transport this turn gain Ignores Cover on ranged weapons and Lance (+1 to Wound on the turn they charge) on melee weapons.',
    'Covenite Coterie': 'Stitchflesh Abominations: Coven units worsen incoming AP by 1 (minimum 0) and add +1 to Wound in melee when Empowered.',
    'Kabalite Agonysts': 'Contracted Harvest: Kabal and Blades for Hire ranged weapons gain Sustained Hits 1.',
    'Exhibition of Slaughter': 'Exacting Cruelty: Wych Cult melee attacks gain Lethal Hits against non-Monster/Vehicle targets and Fights First while Empowered.',
    'Tools of Torment': 'Darkest Artifice (v1.3): Friendly Cronos and Talos units add +2 to their Toughness characteristic (T9), and charging Haemonculus Covens units add +1 Strength to melee weapons.'
  };

  var DET = {
    "Reaper's Wager": 'Callous Competition',
    'Kabalite Cartel': 'Murderous Agenda',
    'Realspace Raiders': 'Alliance of Agony',
    'Spectacle of Spite': 'Hyper-Stimulated Frenzy',
    'Skysplinter Assault': 'Rain of Cruelty',
    'Covenite Coterie': 'Stitchflesh Abominations',
    'Kabalite Agonysts': 'Contracted Harvest',
    'Exhibition of Slaughter': 'Exacting Cruelty',
    'Tools of Torment': 'Darkest Artifice'
  };

  var DPC = {
    "Reaper's Wager": 3,
    'Kabalite Cartel': 2,
    'Realspace Raiders': 2,
    'Spectacle of Spite': 2,
    'Skysplinter Assault': 2,
    'Covenite Coterie': 2,
    'Kabalite Agonysts': 1,
    'Exhibition of Slaughter': 1,
    'Tools of Torment': 1
  };

  var EPIC = {
    'Archon': ['Kabalite Warriors', 'Hand of the Archon', 'Incubi'],
    'Drazhar': ['Incubi'],
    'Lady Malys': ['Kabalite Warriors', 'Hand of the Archon', 'Incubi'],
    'Lelith Hesperax': ['Wyches'],
    'Succubus': ['Wyches'],
    'Haemonculus': ['Wracks'],
    'Kharseth': []
  };

  var MAXM = {
    'Wracks': 2,
    'Incubi': 2,
    'Mandrakes': 2,
    'Scourges with Shardcarbines': 2,
    'Reavers': 2,
    'Hellions': 2,
    'Cronos': 2,
    'Talos': 2
  };

  // Non-linear squad size / points tiers (2026 Munitorum Field Manual)
  var SZ = {
    'Wracks': [[5, 60], [10, 120]],
    'Incubi': [[5, 90], [10, 180]],
    'Mandrakes': [[5, 75], [10, 150]],
    'Scourges with Shardcarbines': [[5, 75], [10, 150]],
    'Reavers': [[3, 75], [6, 150]],
    'Hellions': [[5, 85], [10, 170]],
    'Cronos': [[1, 55], [2, 110]],
    'Talos': [[1, 75], [2, 150]]
  };

  var ALT = {
    'Archon': {
      sq: [
        {
          n: 'Blast Pistol & Agoniser',
          rep: ['Splinter pistol', 'Huskblade'],
          w: [
            'Blast pistol|r|6|1|2|8|-3|D3|PIS',
            'Agoniser|m||6|2|3|-1|1|AT'
          ]
        }
      ]
    },
    'Kabalite Warriors': {
      md: [
        {
          g: 'Dark lance (1 per 10 models)',
          cap: 1,
          o: [{ n: 'Dark lance', slot: 'r', w: ['Dark lance|r|36|1|3|12|-3|D6+2|HV'] }]
        },
        {
          g: 'Blaster (1 per 10 models)',
          cap: 1,
          o: [{ n: 'Blaster', slot: 'r', w: ['Blaster|r|18|1|3|8|-4|D6+1|Assault'] }]
        },
        {
          g: 'Splinter cannon (1 per 10 models)',
          cap: 1,
          o: [{ n: 'Splinter cannon', slot: 'r', w: ['Splinter cannon|r|36|3|3|3|-1|2|SH1 AT'] }]
        },
        {
          g: 'Shredder (1 per 10 models)',
          cap: 1,
          o: [{ n: 'Shredder', slot: 'r', w: ['Shredder|r|18|D6|?|6|0|1|Assault Torrent'] }]
        },
        {
          g: 'Sybarite Blast Pistol',
          cap: 1,
          o: [{ n: 'Blast pistol', slot: 'r', w: ['Blast pistol|r|6|1|3|8|-3|D3|PIS'] }]
        }
      ]
    },
    'Wyches': {
      md: [
        {
          g: 'Gladiatorial Weapons (up to 3 per 10 models)',
          cap: 3,
          o: [{ n: 'Gladiatorial weapons', slot: 'rm', w: ['Gladiatorial weapons|m||4|3|4|-2|1|AS'] }]
        },
        {
          g: 'Hekatrix Blast Pistol',
          cap: 1,
          o: [{ n: 'Blast pistol', slot: 'r', w: ['Blast pistol|r|6|1|3|8|-3|D3|PIS'] }]
        }
      ]
    },
    'Wracks': {
      md: [
        {
          g: 'Special Weapons (1 each per 5 models)',
          cap: 3,
          o: [
            { n: 'Hexrifle', slot: 'r', w: ['Hexrifle|r|36|1|3|6|-2|3|HV PREC'] },
            { n: 'Liquifier gun', slot: 'r', w: ['Liquifier gun|r|12|D6|?|4|-1|1|Torrent, Ignores Cover'] },
            { n: 'Ossefactor', slot: 'r', w: ['Ossefactor|r|24|1|3|4|-2|2|AS DW'] }
          ]
        }
      ]
    },
    'Hand of the Archon': {
      md: [
        {
          g: 'Heavy Weapon (1 model)',
          cap: 1,
          o: [
            { n: 'Dark lance', slot: 'r', w: ['Dark lance|r|36|1|3|12|-3|D6+2|HV'] },
            { n: 'Splinter cannon', slot: 'r', w: ['Splinter cannon|r|36|3|3|3|-1|2|SH1 AT'] }
          ]
        },
        {
          g: 'Special Weapon (1 model)',
          cap: 1,
          o: [
            { n: 'Blaster', slot: 'r', w: ['Blaster|r|18|1|3|8|-4|D6+1|Assault'] },
            { n: 'Shredder', slot: 'r', w: ['Shredder|r|18|D6|?|6|0|1|Assault Torrent'] }
          ]
        }
      ]
    },
    'Incubi': {
      md: [
        {
          g: 'Klaivex Demiklaives',
          cap: 1,
          o: [{ n: 'Demiklaives', slot: 'm', w: ['Demiklaives|m||6|3|4|-2|1|'] }]
        }
      ]
    },
    'Scourges with Heavy Weapons': {
      md: [
        {
          g: 'Heavy Weapons (up to 4)',
          cap: 4,
          o: [
            { n: 'Dark lance', slot: 'r', w: ['Dark lance|r|36|1|4|12|-3|D6+2|HV'] },
            { n: 'Haywire blaster', slot: 'r', w: ['Haywire blaster|r|24|2|4|3|-1|D3|HV AV4 DW'] },
            { n: 'Heat lance', slot: 'r', w: ['Heat lance|r|18|1|4|14|-4|D6|Assault Melta 3'] },
            { n: 'Blaster', slot: 'r', w: ['Blaster|r|18|1|4|8|-4|D6+1|Assault'] },
            { n: 'Shredder', slot: 'r', w: ['Shredder|r|18|D6|?|6|0|1|Assault Torrent'] }
          ]
        },
        {
          g: 'Solarite Blast Pistol',
          cap: 1,
          o: [{ n: 'Blast pistol', slot: 'r', w: ['Blast pistol|r|6|1|3|8|-3|D3|PIS'] }]
        }
      ]
    },
    'Scourges with Shardcarbines': {
      md: [
        {
          g: 'Special Weapon (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Blaster', slot: 'r', w: ['Blaster|r|18|1|3|8|-4|D6+1|Assault'] },
            { n: 'Heat lance', slot: 'r', w: ['Heat lance|r|18|1|3|14|-4|D6|Assault Melta 3'] },
            { n: 'Shredder', slot: 'r', w: ['Shredder|r|18|D6|?|6|0|1|Assault Torrent'] }
          ]
        }
      ]
    },
    'Reavers': {
      md: [
        {
          g: 'Special Weapon (1 per 3 models)',
          cap: 1,
          o: [
            { n: 'Heat lance', slot: 'r', w: ['Heat lance|r|18|1|3|14|-4|D6|Assault Melta 3'] },
            { n: 'Blaster', slot: 'r', w: ['Blaster|r|18|1|3|8|-4|D6+1|Assault'] }
          ]
        }
      ]
    },
    'Hellions': {
      md: [
        {
          g: 'Helliarch Stunclaw & Splinter Pistol',
          cap: 1,
          o: [
            { n: 'Stunclaw', slot: 'm', w: ['Stunclaw|m||5|3|4|-1|1|AT DW'] }
          ]
        }
      ]
    },
    'Cronos': {
      md: [
        {
          g: 'Optional Ranged Weapon',
          cap: 1,
          o: [
            { n: 'Spirit vortex', slot: 'r', w: ['Spirit vortex|r|18|D6|3|5|-1|1|BL Ignores Cover'] }
          ]
        }
      ]
    },
    'Talos': {
      sq: [
        { n: 'Twin heat lance', rep: ['Twin splinter cannon'], w: ['Twin heat lance|r|18|1|3|14|-4|D6|Melta 3'] },
        { n: 'Twin haywire blaster', rep: ['Twin splinter cannon'], w: ['Twin haywire blaster|r|24|2|3|3|-1|D3|AV4 DW'] },
        { n: 'Stinger pod', rep: ['Twin splinter cannon'], w: ['Stinger pod|r|24|2D6|3|5|0|1|AT'] }
      ],
      md: [
        {
          g: 'Melee / Tail Arm Swap',
          cap: 1,
          o: [
            { n: 'Talos gauntlet', slot: 'm', w: ['Talos gauntlet|m||5|4|8|-2|3|'] },
            { n: 'Talos ichor injector', slot: 'm', w: ['Talos ichor injector|m||1|3|7|-1|2|'] },
            { n: 'Twin liquifier gun', slot: 'r', w: ['Twin liquifier gun|r|12|D6|?|4|-1|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Venom': {
      sq: [
        {
          n: 'Twin Splinter Cannons',
          rep: ['Twin splinter rifle'],
          w: ['Splinter cannon (Secondary)|r|36|3|3|3|-1|2|AT SH1']
        }
      ]
    },
    'Raider': {
      sq: [
        {
          n: 'Disintegrator cannon',
          rep: ['Dark lance'],
          w: ['Disintegrator cannon|r|36|3|3|6|-3|2|']
        }
      ]
    },
    'Ravager': {
      sq: [
        {
          n: 'Disintegrator cannons (x3)',
          rep: ['Dark lances (x3)'],
          w: ['Disintegrator cannons (x3)|r|36|9|3|6|-3|2|']
        }
      ]
    },
    'Razorwing Jetfighter': {
      sq: [
        {
          n: 'Disintegrator cannons (x2)',
          rep: ['Dark lances (x2)'],
          w: ['Disintegrator cannons (x2)|r|36|6|3|6|-3|2|']
        }
      ]
    }
  };

  var CAP = {
    'Venom': 6,
    'Raider': 11
  };

  var FDECK = {
    'Venom': 6,
    'Raider': 11
  };

  var V_DIM = {
    'Venom': { l: 3.5, w: 2 },
    'Raider': { l: 5, w: 2.2 },
    'Ravager': { l: 5, w: 2.2 },
    'Razorwing Jetfighter': { l: 4.5, w: 3.5 },
    'Voidraven Bomber': { l: 5, w: 4 }
  };

  var ARMYRULE = {
    t: 'Power From Pain',
    d: 'Gain 1 Pain Token at battle start, at the start of each of your Command Phases, each time an enemy unit is destroyed or fails a Battleshock test, and when your Wracks are destroyed. Before a Drukhari unit moves, charges, shoots or fights, spend 1 token to Empower it until the end of the phase: re-roll Advance and Charge rolls, or re-roll all Hit rolls in Shooting and Fight, plus unit and detachment Pain bonuses.'
  };

  var DEEP_STRIKE = [
    'Mandrakes',
    'Scourges with Heavy Weapons',
    'Scourges with Shardcarbines'
  ];

  var INFILTRATORS = ['Mandrakes'];

  var SCOUTS = {
    'Hand of the Archon': 7
  };

  var FNP = {
    'Lady Malys': 5,
    'Cronos': 5,
    'Talos': 5
  };

  var ROLES = {
    screen: ['Wracks', 'Mandrakes'],
    artillery: [],
    gunline: [
      'Kharseth',
      'Haemonculus',
      'Cronos',
      'Kabalite Warriors',
      'Hand of the Archon',
      'Scourges with Heavy Weapons',
      'Scourges with Shardcarbines',
      'Ravager',
      'Razorwing Jetfighter',
      'Voidraven Bomber'
    ]
  };

  // Canonical general.js role classification ('melee' | 'hybrid' | 'gunline' | 'artillery' | 'transport' | 'screen' | 'aircraft')
  var AI_ROLE = {
    'Archon': 'hybrid',
    'Drazhar': 'melee',
    'Lady Malys': 'hybrid',
    'Lelith Hesperax': 'melee',
    'Kharseth': 'gunline',
    'Succubus': 'melee',
    'Haemonculus': 'gunline',
    'Kabalite Warriors': 'gunline',
    'Wyches': 'melee',
    'Wracks': 'screen',
    'Hand of the Archon': 'gunline',
    'Incubi': 'melee',
    'Mandrakes': 'screen',
    'Scourges with Heavy Weapons': 'gunline',
    'Scourges with Shardcarbines': 'gunline',
    'Reavers': 'hybrid',
    'Hellions': 'melee',
    'Cronos': 'gunline',
    'Talos': 'hybrid',
    'Venom': 'transport',
    'Raider': 'transport',
    'Ravager': 'gunline',
    'Razorwing Jetfighter': 'aircraft',
    'Voidraven Bomber': 'aircraft'
  };

  /* ---- Helpers ---- */

  function isEmpowered(u, ctx) {
    if (!u || !ctx) return false;
    var key = typeof ctx.eKey === 'function' ? ctx.eKey() : (ctx.round + '-' + ctx.idx + '-' + ctx.ph);
    return u.emp === key;
  }

  function engagedByEnemyIncubi(u, ctx) {
    return U.hasEnemyWithin(u, 2.0, 'Incubi', ctx);
  }

  function drukhariRadius(kw) {
    if (/Aircraft/.test(kw || '')) return 3;
    if (/Monster/.test(kw || '')) return 1.2;
    if (/Vehicle|Transport/.test(kw || '')) return 1.5;
    if (/Mounted/.test(kw || '')) return 0.9;
    return 0.6;
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    onFnpMod: function (u) {
      if (!u) return null;
      if (u.ldr === 'Haemonculus') return 4;
      if (U.hasUnitOrLeader(u, 'Lady Malys') || /^(Cronos|Talos)$/.test(u.name)) return 5;
      return null;
    },

    onFightsFirst: function (u, ctx) {
      if (!u) return false;
      if (U.hasUnitOrLeader(u, /^(Succubus|Lelith Hesperax)$/)) return true;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(A, 'drukhari') && U.hasDet(A, 'Exhibition of Slaughter') &&
        /Wych Cult/.test(u.kw || '') && isEmpowered(u, ctx);
    },

    onTargetOcMod: function (u, oc, ctx) {
      if (!u || oc <= 0) return oc;
      var mod = oc;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (U.isFaction(A, 'drukhari') && U.hasDet(A, 'Realspace Raiders') && /Kabal|Wych Cult|Coven/.test(u.kw || '')) {
        mod += 1;
      }
      if (engagedByEnemyIncubi(u, ctx)) mod = Math.max(0, mod - 1);
      return mod;
    },

    onTargetLdMod: function (u, ctx) {
      return engagedByEnemyIncubi(u, ctx) ? 1 : 0;
    },

    onMoveMod: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(A, 'drukhari') && U.hasDet(A, 'Spectacle of Spite') && /Wych Cult/.test(u.kw || '') ? 2 : 0;
    },

    onAdvanceMod: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(A, 'drukhari') && u.name === 'Raider' ? 2 : 0;
    },

    canAdvanceReroll: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(A, 'drukhari') && isEmpowered(u, ctx);
    },

    onChargeMod: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(A, 'drukhari') && U.hasDet(A, 'Spectacle of Spite') && /Wych Cult/.test(u.kw || '') ? 1 : 0;
    },

    canChargeReroll: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(A, 'drukhari') && isEmpowered(u, ctx);
    },

    canChargeAfterFallBack: function (u) {
      return U.hasUnitOrLeader(u, 'Lelith Hesperax');
    },

    canEmbark: function (u, transport) {
      if (!u || !transport) return true;
      return /Infantry/.test(u.kw || '') && !/Mounted/.test(u.kw || '');
    },

    canAssaultDisembark: function (transport, ctx) {
      var A = ctx && ctx.arm && ctx.arm[transport.p];
      return !!(transport && transport.mv && transport.mv.moved && transport.mv.type === 'Normal' &&
        /^(Venom|Raider)$/.test(transport.name) && U.isFaction(A, 'drukhari') && U.hasDet(A, 'Skysplinter Assault'));
    },

    onStickyObjective: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(A, 'drukhari') && u.name === 'Kabalite Warriors' && !u.bs ? 'Sadistic Raiders' : '';
    },

    onToughnessMod: function (u, baseT, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (U.isFaction(side, 'drukhari') && U.hasDet(side, 'Tools of Torment') && /^(Cronos|Talos)$/.test(u.name || '')) {
        return baseT + 2;
      }
      return baseT;
    },

    // Lady Malys: Mind Like a Steel Trap (+1 CP to enemy Stratagems targeting units within 12")
    onStratCost: function (u, stratId, baseCost, ctx) {
      if (!u || !ctx || !U.isFaction(ctx.arm && ctx.arm[1 - u.p], 'drukhari')) return baseCost;
      var hasMalys = U.hasEnemyWithin(u, 12, function (z) { return U.hasUnitOrLeader(z, 'Lady Malys'); }, ctx);
      return hasMalys ? baseCost + 1 : baseCost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uArm = ctx && ctx.arm && ctx.arm[u.p];
      var tArm = ctx && ctx.arm && ctx.arm[t.p];
      var dr = U.isFaction(uArm, 'drukhari');
      var td = U.isFaction(tArm, 'drukhari');
      if (!dr && !td) return R;

      var S = U.cloneAttackState(R, w);
      var me = c.kind === 'melee';
      var emp = dr && isEmpowered(u, ctx);
      var tNo = U.tNo(ctx);
      var kb = /Kabal/.test(u.kw || '') || /^(Incubi|Mandrakes|Scourges)/.test(u.name);

      if (dr) {
        if (emp) {
          S.rha = true;
          S.ch.push(['ok', 'Empowered (Power From Pain): re-roll all Hit rolls.']);
        }
        if (U.hasUnitOrLeader(u, 'Archon')) {
          S.wra = true;
          S.cw.push(['ok', 'Overlord: re-roll all Wound rolls.']);
        }
        if (U.hasUnitOrLeader(u, 'Drazhar')) {
          var tMods = t.models || [];
          var belowStart = tMods.length < t.n || tMods.some(function (m) {
            return m.w != null && m.w < U.maxWounds(t, m, ctx);
          });
          if (belowStart) {
            S.rha = true;
            S.ch.push(['ok', 'Silent Executioner: target is below Starting Strength, re-roll Hit rolls.']);
          }
          if (U.isHalfOrBelow(t, ctx)) {
            S.wra = true;
            S.cw.push(['ok', 'Silent Executioner: target is at or below Half-Strength, re-roll Wound rolls.']);
          }
          if (emp && me) {
            S.wm += 1;
            S.cw.push(['ok', 'Master of Blades (Empowered): +1 to Wound in melee.']);
          }
        }
        if (U.hasUnitOrLeader(u, 'Lady Malys') && emp) {
          if (R.wn[0] >= 4) {
            S.lh = true;
            S.ch.push(['ok', 'Archon of the Poisoned Tongue (Empowered): Lethal Hits.']);
          } else {
            S.sh = Math.max(S.sh, 1);
            S.ch.push(['ok', 'Archon of the Poisoned Tongue (Empowered): Sustained Hits 1.']);
          }
        }
        if (me && U.hasUnitOrLeader(u, 'Lelith Hesperax') && u.thrillTurn === tNo && w.n === "Lelith's blades") {
          S.ap += 2;
          S.models = U.addBonusAttacks(S.models, 4);
          S.ch.push(['ok', 'Thrilling Spectacle (Lelith Hesperax): +4 Attacks (A12) and AP improved by 2 (AP -4).']);
        }
        if (u.name === 'Hellions' && emp && me) {
          S.S += 1;
          S.models = U.addBonusAttacks(S.models, 1);
          S.ch.push(['ok', 'Battlefield Butchery (Empowered): +1 Attack and +1 Strength in melee.']);
        }
        if (t.rv === tNo) {
          S.S += 1;
          S.cw.push(['ok', 'Riven (Kharseth): +1 Strength against this target.']);
        }

        // Drukhari Detachments
        if (U.hasDet(uArm, "Reaper's Wager")) {
          if (emp) {
            S.wr1 = true;
            S.cw.push(['ok', "Reaper's Wager (Empowered): re-roll Wound rolls of 1."]);
          } else {
            S.r1 = true;
            S.ch.push(['ok', "Reaper's Wager: re-roll Hit rolls of 1."]);
          }
        }
        if (U.hasDet(uArm, 'Kabalite Cartel') && kb) {
          if (/Infantry|Mounted/.test(t.kw || '')) {
            S.lh = true;
            S.ch.push(['ok', 'Murderous Agenda (Kabalite Cartel): Lethal Hits against Infantry/Mounted.']);
          } else if (/Monster|Vehicle/.test(t.kw || '')) {
            S.sh = Math.max(S.sh, 1);
            S.ch.push(['ok', 'Murderous Agenda (Kabalite Cartel): Sustained Hits 1 against Monster/Vehicle.']);
          }
        }
        if (U.hasDet(uArm, 'Kabalite Agonysts') && kb && !me && !/Monster|Vehicle/i.test(t.kw || '')) {
          S.sh = Math.max(S.sh, 1);
          S.ch.push(['ok', 'Contracted Harvest (Kabalite Agonysts): ranged Sustained Hits 1 vs non-Monster/Vehicle.']);
        }
        if (U.hasDet(uArm, 'Spectacle of Spite') && /Wych Cult/.test(u.kw || '') && me && u.chg) {
          S.S += 1;
          S.cw.push(['ok', 'Hyper-Stimulated Frenzy (Spectacle of Spite): +1 Strength on the turn it charged.']);
        }
        if (U.hasDet(uArm, 'Exhibition of Slaughter') && /Wych Cult/.test(u.kw || '') && me) {
          if (u.chg) {
            S.S += 1;
            S.cw.push(['ok', 'Exacting Cruelty (Exhibition of Slaughter): +1 melee Strength on the charge.']);
          }
          if (!/Monster|Vehicle/.test(t.kw || '')) {
            S.lh = true;
            S.ch.push(['ok', 'Exacting Cruelty (Exhibition of Slaughter): Lethal Hits in melee against non-Monster/Vehicle.']);
          }
        }
        if (U.hasDet(uArm, 'Tools of Torment') && /Coven/.test(u.kw || '') && me && u.chg) {
          S.S += 1;
          S.cw.push(['ok', 'Darkest Artifice (Tools of Torment): +1 melee Strength on the charge.']);
        }
        if (U.hasDet(uArm, 'Skysplinter Assault') && (u.ed || u.dis || (u.mv && /Disembark/.test(u.mv.type || '')))) {
          if (!me) U.stripCover(S, 'Rain of Cruelty (Skysplinter Assault): Ignores Cover after disembarking.');
          if (me && u.chg) {
            S.wm += 1;
            S.cw.push(['ok', 'Rain of Cruelty (Skysplinter Assault): Lance, +1 to Wound on the turn it charged.']);
          }
        }
        if (U.hasDet(uArm, 'Covenite Coterie') && emp && me && /Coven/.test(u.kw || '')) {
          S.wm += 1;
          S.cw.push(['ok', 'Stitchflesh Abominations (Covenite Coterie, Empowered): +1 to Wound in melee.']);
        }
      }

      if (td) {
        if (!me && t.name === 'Mandrakes') {
          S.hasStealth = true;
          if (!S.cannotHaveCover) S.cv = 1;
          S.ch.push(['bad', 'Stealth (Mandrakes): Benefit of Cover (-1 BS) against ranged attacks.']);
        }
        if ((t.name === 'Lelith Hesperax' || (t.ldr === 'Lelith Hesperax' && R.lo)) && t.thrillTurn === tNo && S.inv > 3) {
          S.inv = 3;
          S.cs.push(['ok', 'Thrilling Spectacle (Lelith Hesperax): 3+ Invulnerable Save.']);
        }
        if (U.hasDet(tArm, 'Covenite Coterie') && /Coven/.test(t.kw || '') && S.ap > 0) {
          S.ap = Math.max(0, S.ap - 1);
          S.cs.push(['ok', 'Stitchflesh Abominations (Covenite Coterie): incoming AP worsened by 1 (minimum 0).']);
        }
        // Tools of Torment v1.3 grants +2 Toughness via onToughnessMod
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  /* ---- Register Faction & Fallback AI Profiles ---- */

  WH.registerFaction('drukhari', {
    name: 'Drukhari',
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
    radiusFn: drukhariRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: SCOUTS,
    fnp: FNP,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  U.registerProfiles('drukhari', 'skysplinter-assault', {
    'skysplinter-assault': {
      label: 'Skysplinter Assault (Mechanized Venom & Raider Blitz)',
      preferredDetachments: ['Skysplinter Assault', "Reaper's Wager", 'Exhibition of Slaughter'],
      roleWeights: { melee: 1.5, transport: 1.45, hybrid: 1.3, gunline: 1.15, screen: 1.0, artillery: 0.9, aircraft: 1.0 },
      advanceBias: 1.35,
      stageInCover: 1.2,
      objectiveBias: 1.3,
      deploy: {
        forwardUnits: ['Venom', 'Raider', 'Incubi', 'Drazhar', 'Archon', 'Wyches', 'Lelith Hesperax', 'Kabalite Warriors'],
        backlineUnits: ['Ravager', 'Kharseth'],
        screenUnits: ['Wracks', 'Mandrakes'],
        reservesUnits: ['Mandrakes', 'Scourges with Heavy Weapons'],
        preferRuinsFor: ['Incubi', 'Wyches', 'Kabalite Warriors', 'Hand of the Archon'],
        transportPairs: {
          'Venom': ['Incubi', 'Drazhar', 'Archon', 'Lady Malys', 'Wracks', 'Haemonculus'],
          'Raider': ['Wyches', 'Lelith Hesperax', 'Succubus', 'Kabalite Warriors', 'Hand of the Archon', 'Archon', 'Lady Malys']
        }
      },
      command: { holdPainTokensForCombat: true },
      movement: { disembarkEnemyDist: 14, stageInRuinsAboveDist: 10, kiteGunlineBelowDist: 11, holdFiringDeckUntilDist: 24, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character', 'Infantry'] },
      charge: { maxChargeDist: 10, priorityOrder: ['Drazhar', 'Lelith Hesperax', 'Archon', 'Incubi', 'Hellions', 'Succubus', 'Wyches'] }
    },
    'kabalite-cartel': {
      label: 'Kabalite Cartel (Poisoned Gunline & Hit-and-Run)',
      preferredDetachments: ['Kabalite Cartel', 'Kabalite Agonysts', 'Tools of Torment'],
      roleWeights: { gunline: 1.55, transport: 1.35, hybrid: 1.25, screen: 1.1, melee: 1.0, artillery: 0.9, aircraft: 1.15 },
      advanceBias: 1.05,
      stageInCover: 1.35,
      objectiveBias: 1.25,
      deploy: {
        forwardUnits: ['Raider', 'Venom', 'Kabalite Warriors', 'Hand of the Archon', 'Archon', 'Lady Malys', 'Kharseth', 'Reavers'],
        backlineUnits: ['Ravager', 'Voidraven Bomber', 'Razorwing Jetfighter'],
        screenUnits: ['Wracks', 'Mandrakes'],
        reservesUnits: ['Scourges with Heavy Weapons', 'Scourges with Shardcarbines', 'Mandrakes'],
        preferRuinsFor: ['Kabalite Warriors', 'Hand of the Archon', 'Scourges with Heavy Weapons'],
        transportPairs: {
          'Venom': ['Archon', 'Lady Malys', 'Incubi', 'Wracks'],
          'Raider': ['Kabalite Warriors', 'Hand of the Archon', 'Archon', 'Lady Malys']
        }
      },
      command: { holdPainTokensForShooting: true },
      movement: { disembarkEnemyDist: 12, stageInRuinsAboveDist: 9, kiteGunlineBelowDist: 12, holdFiringDeckUntilDist: 28, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.0, targetPriority: ['Infantry', 'Mounted', 'Vehicle', 'Monster', 'Character'] },
      charge: { maxChargeDist: 8, priorityOrder: ['Drazhar', 'Archon', 'Lady Malys', 'Incubi', 'Reavers'] }
    },
    'realspace-coven': {
      label: 'Realspace Raiders & Coven (Pain Engines & Wych Rush)',
      preferredDetachments: ['Covenite Coterie', 'Spectacle of Spite', 'Realspace Raiders', 'Exhibition of Slaughter', 'Tools of Torment'],
      roleWeights: { melee: 1.55, hybrid: 1.4, screen: 1.25, transport: 1.2, gunline: 1.0, artillery: 0.9, aircraft: 0.95 },
      advanceBias: 1.45,
      stageInCover: 1.0,
      objectiveBias: 1.35,
      deploy: {
        forwardUnits: ['Cronos', 'Talos', 'Wracks', 'Haemonculus', 'Wyches', 'Lelith Hesperax', 'Succubus', 'Hellions', 'Reavers'],
        backlineUnits: ['Ravager', 'Kharseth'],
        screenUnits: ['Wracks', 'Mandrakes'],
        reservesUnits: ['Mandrakes', 'Scourges with Heavy Weapons'],
        preferRuinsFor: ['Wyches', 'Incubi', 'Wracks'],
        transportPairs: {
          'Venom': ['Wracks', 'Haemonculus', 'Succubus', 'Incubi'],
          'Raider': ['Wyches', 'Lelith Hesperax', 'Succubus', 'Wracks']
        }
      },
      command: { farmPainTokensWithWracks: true },
      movement: { advanceCavalryAndVehicles: true, disembarkEnemyDist: 15, stageInRuinsAboveDist: 11, kiteGunlineBelowDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Infantry', 'Battleline', 'Character', 'Vehicle', 'Monster'] },
      charge: { maxChargeDist: 10, priorityOrder: ['Lelith Hesperax', 'Succubus', 'Hellions', 'Talos', 'Drazhar', 'Incubi', 'Wyches'] }
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);
