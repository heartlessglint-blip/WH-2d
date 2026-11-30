// js/factions/deathguard.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function') {
    throw new Error('js/factions/deathguard.js requires js/registry.js to be loaded first.');
  }

  var DETS = [
    'Virulent Vectorium',
    "Mortarion's Hammer",
    'Champions of Contagion',
    'Tallyband Summoners',
    'Shamblerot Vectorium',
    "Death Lord's Chosen",
    'Paragons of Putrescence',
    'Contagion Engines',
    'Flyblown Host'
  ];

  var UNITS = [
    // Epic Heroes
    'Typhus|90|1|Infantry, Character, Epic Hero, Terminator, Psyker|M5 T7 Sv2+ W6 Ld6+ OC1',
    'Mortarion|375|1|Monster, Character, Epic Hero, Daemon, Fly, Psyker|M10 T12 Sv2+ W16 Ld5+ OC5',
    'Rotigus|280|1|Monster, Character, Epic Hero, Daemon, Psyker, Plague Legions|M7 T12 Sv5+ W22 Ld6+ OC5',

    // Characters
    'Lord of Contagion|110|1|Infantry, Character, Terminator|M5 T7 Sv2+ W6 Ld6+ OC1',
    'Lord of Virulence|90|1|Infantry, Character, Terminator|M5 T7 Sv2+ W6 Ld6+ OC1',
    'Lord of Poxes|65|1|Infantry, Character|M5 T6 Sv3+ W5 Ld6+ OC1',
    'Biologus Putrifier|60|1|Infantry, Character|M5 T6 Sv3+ W4 Ld6+ OC1',
    'Foul Blightspawn|60|1|Infantry, Character|M5 T6 Sv3+ W4 Ld6+ OC1',
    'Icon Bearer|45|1|Infantry, Character|M5 T6 Sv3+ W4 Ld6+ OC1',
    // TODO(11e-verify): Confirm MFM v1.6 points for Malignant Plaguecaster (60 pts) & Tallyman (55-60 pts)
    'Malignant Plaguecaster|60|1|Infantry, Character, Psyker|M5 T6 Sv3+ W4 Ld6+ OC1',
    'Noxious Blightbringer|50|1|Infantry, Character|M5 T6 Sv3+ W4 Ld6+ OC1',
    'Plague Surgeon|50|1|Infantry, Character|M5 T6 Sv3+ W4 Ld6+ OC1',
    'Tallyman|60|1|Infantry, Character|M5 T6 Sv3+ W4 Ld6+ OC1',
    'Daemon Prince of Nurgle|185|1|Monster, Character, Daemon|M8 T12 Sv2+ W10 Ld6+ OC3',
    'Daemon Prince of Nurgle with Wings|160|1|Monster, Character, Daemon, Fly|M12 T11 Sv2+ W10 Ld6+ OC3',
    'Great Unclean One|265|1|Monster, Character, Daemon, Psyker, Plague Legions|M7 T12 Sv5+ W20 Ld6+ OC5',

    // Battleline & Infantry
    'Plague Marines|90|5|Infantry, Battleline|M5 T6 Sv3+ W2 Ld6+ OC2',
    'Poxwalkers|65|10|Infantry|M5 T4 Sv7+ W1 Ld8+ OC1',
    'Death Guard Cultists|50|10|Infantry|M6 T3 Sv6+ W1 Ld7+ OC1',
    'Blightlord Terminators|115|3|Infantry, Terminator|M5 T7 Sv2+ W3 Ld6+ OC1',
    'Deathshroud Terminators|150|3|Infantry, Terminator|M5 T7 Sv2+ W4 Ld6+ OC1',

    // Beasts & Daemon Engines
    'Chaos Spawn|80|2|Beast|M8 T7 Sv4+ W4 Ld7+ OC1',
    'Myphitic Blight-haulers|95|1|Vehicle, Daemon|M10 T9 Sv3+ W10 Ld6+ OC3',
    'Foetid Bloat-drone|110|1|Vehicle, Daemon, Fly|M10 T9 Sv3+ W10 Ld6+ OC3',
    'Foetid Bloat-drone with Heavy Blight Launcher|125|1|Vehicle, Daemon, Fly|M10 T9 Sv3+ W10 Ld6+ OC3',
    'Plagueburst Crawler|170|1|Vehicle, Daemon|M10 T10 Sv2+ W12 Ld6+ OC3',

    // Walkers, Tanks, Transports & Fortifications
    'Helbrute|105|1|Vehicle, Walker|M6 T9 Sv2+ W8 Ld6+ OC3',
    'Defiler|330|1|Vehicle, Walker, Daemon|M8 T11 Sv3+ W18 Ld6+ OC5',
    'Chaos Predator Annihilator|140|1|Vehicle|M10 T10 Sv3+ W11 Ld6+ OC3',
    'Chaos Predator Destructor|140|1|Vehicle|M10 T10 Sv3+ W11 Ld6+ OC3',
    'Chaos Rhino|75|1|Vehicle, Transport|M12 T9 Sv3+ W10 Ld6+ OC2',
    'Chaos Land Raider|220|1|Vehicle, Transport|M10 T12 Sv2+ W16 Ld6+ OC5',
    'Miasmic Malignifier|105|1|Fortification|M0 T10 Sv3+ W12 Ld6+ OC0',

    // Plague Legions (Tallyband Summoners)
    'Plaguebearers|115|10|Infantry, Battleline, Daemon, Plague Legions|M5 T5 Sv7+ W2 Ld7+ OC2',
    'Beasts of Nurgle|70|1|Beast, Daemon, Plague Legions|M6 T9 Sv6+ W7 Ld7+ OC2',
    'Plague Drones|110|3|Mounted, Fly, Daemon, Plague Legions|M10 T8 Sv6+ W5 Ld7+ OC2',
    'Nurglings|45|3|Swarm, Daemon, Plague Legions|M5 T3 Sv7+ W4 Ld8+ OC0'
  ].join('\n');

  var WEAPONS = [
    // Epic Heroes
    'Typhus|Lakrimae (Strike)|m||6|2|9|-2|3|LH',
    'Typhus|Lakrimae (Sweep)|m||12|2|6|-1|1|LH',
    'Mortarion|The Lantern|r|24|1|2|10|-3|3|PIS SH D3',
    'Mortarion|Rotwind|r|24|D6+3|2|7|-2|1|BL DW LH',
    'Mortarion|Silence (Strike)|m||5|2|14|-3|D6+1|DW LH',
    'Mortarion|Silence (Sweep)|m||15|2|8|-2|2|LH SH1',
    'Rotigus|Streams of Brackish Filth|r|12|2D6|?|8|-2|2|Torrent, Ignores Cover, DW',
    'Rotigus|Gnarlrod (Strike)|m||7|2|10|-3|3|LH PREC',
    'Rotigus|Gnarlrod (Sweep)|m||14|2|8|-1|1|LH',

    // Characters
    'Lord of Contagion|Manreaper|m||5|2|8|-2|2|LH',
    'Lord of Virulence|Twin plague spewer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover',
    'Lord of Virulence|Heavy plague fist|m||5|2|8|-2|2|LH',
    'Lord of Poxes|Plasma pistol|r|12|1|2|8|-3|2|PIS HZ',
    'Lord of Poxes|Great plague blade|m||5|2|8|-2|2|LH',
    'Biologus Putrifier|Injector pistol|r|3|1|2|4|0|1|PIS PREC',
    'Biologus Putrifier|Hyper blight grenades|r|12|D6|2|5|-1|2|BL LH',
    'Biologus Putrifier|Plague knives|m||5|3|5|-1|1|LH',
    'Foul Blightspawn|Plague sprayer|r|12|D6|?|7|-2|2|Torrent, Ignores Cover',
    'Foul Blightspawn|Close combat weapon|m||4|3|5|0|1|',
    'Icon Bearer|Boltgun|r|24|2|3|5|-1|1|RF',
    'Icon Bearer|Plague knife|m||4|3|5|-1|1|LH',
    'Malignant Plaguecaster|Plague Wind|r|12|D6+3|?|6|-2|D3|Torrent',
    'Malignant Plaguecaster|Corrupted staff|m||4|3|6|-1|D3|LH',
    'Noxious Blightbringer|Plasma pistol|r|12|1|3|8|-3|2|PIS HZ',
    'Noxious Blightbringer|Cursed plague bell|m||5|3|6|-1|2|LH',
    'Plague Surgeon|Plague bolt pistol|r|12|1|3|5|-1|1|PIS LH',
    'Plague Surgeon|Balesword|m||4|3|5|-2|2|LH',
    'Tallyman|Plasma pistol|r|12|1|3|8|-3|2|PIS HZ',
    'Tallyman|Close combat weapon|m||4|3|5|0|1|',
    'Daemon Prince of Nurgle|Infernal cannon|r|24|3|2|5|-1|2|',
    'Daemon Prince of Nurgle|Hellforged weapons (Strike)|m||6|2|8|-2|3|LH',
    'Daemon Prince of Nurgle|Hellforged weapons (Sweep)|m||14|2|6|0|1|LH',
    'Daemon Prince of Nurgle with Wings|Infernal cannon|r|24|3|2|5|-1|2|',
    'Daemon Prince of Nurgle with Wings|Hellforged weapons (Strike)|m||6|2|8|-2|3|LH',
    'Daemon Prince of Nurgle with Wings|Hellforged weapons (Sweep)|m||14|2|6|0|1|LH',
    'Great Unclean One|Putrid vomit|r|12|D6+3|?|5|-2|1|Torrent, Ignores Cover',
    'Great Unclean One|Bilesword (Strike)|m||6|2|10|-2|D6+1|LH',
    'Great Unclean One|Bilesword (Sweep)|m||12|2|7|-1|1|LH',

    // Infantry & Terminators
    'Plague Marines|Boltgun|r|24|2|3|5|-1|1|RF',
    'Plague Marines|Plague knives|m||3|3|5|-1|1|LH',
    'Poxwalkers|Improvised weapon|m||2|5|3|0|1|',
    'Death Guard Cultists|Cultist firearm|r|24|1|4|3|0|1|RF',
    'Blightlord Terminators|Combi-weapon|r|24|1|4|5|-1|1|RF DW',
    'Blightlord Terminators|Bubotic blade|m||4|3|5|-2|1|LH',
    'Deathshroud Terminators|Plaguespurt gauntlet|r|12|D6|?|4|0|1|PIS Torrent, Ignores Cover',
    'Deathshroud Terminators|Manreaper (Strike)|m||4|2|8|-2|2|LH',
    'Deathshroud Terminators|Manreaper (Sweep)|m||8|2|5|0|1|LH',

    // Beasts & Daemon Engines
    'Chaos Spawn|Hideous mutations|m||D6+2|4|5|-1|2|',
    'Myphitic Blight-haulers|Missile launcher|r|48|1|3|9|-2|D6|',
    'Myphitic Blight-haulers|Multi-melta|r|18|2|3|9|-4|D6|Melta 2',
    'Myphitic Blight-haulers|Gnashing maw|m||4|3|6|-1|2|',
    'Foetid Bloat-drone|Fleshmower|m||10|3|7|-1|2|LH',
    'Foetid Bloat-drone|Plague probe|m||3|3|6|-1|1|LH',
    'Foetid Bloat-drone with Heavy Blight Launcher|Heavy blight launcher|r|36|6|3|8|-2|2|LH',
    'Foetid Bloat-drone with Heavy Blight Launcher|Plague probe|m||3|3|6|-1|1|LH',
    'Plagueburst Crawler|Plagueburst mortar|r|48|D6+3|3|8|-2|2|BL IND',
    'Plagueburst Crawler|Entropy cannon|r|36|2|3|10|-3|D6+1|',
    'Plagueburst Crawler|Heavy slugger|r|36|4|3|5|-1|1|',
    'Plagueburst Crawler|Armoured tracks|m||3|4|6|0|1|',

    // Walkers, Tanks, Transports & Fortifications
    'Helbrute|Multi-melta|r|18|2|3|9|-4|D6|Melta 2',
    'Helbrute|Helbrute fist|m||5|3|12|-2|3|',
    'Helbrute|Heavy flamer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover',
    'Defiler|Hades battle cannon|r|48|D6+3|3|10|-1|3|BL',
    'Defiler|Excruciator cannons (x2)|r|36|6|3|9|-1|3|',
    'Defiler|Heavy reaper autocannon|r|36|4|3|7|-1|1|DW SH1',
    'Defiler|Heavy missile launcher|r|48|1|3|10|-2|D6|',
    'Defiler|Heavy baleflamer|r|12|D6+3|?|6|-1|2|Torrent, Ignores Cover',
    'Defiler|Shearing claws|m||5|3|16|-3|D6+1|',
    'Chaos Predator Annihilator|Predator twin lascannon|r|48|1|3|14|-3|D6+1|',
    'Chaos Predator Annihilator|Lascannons (x2)|r|48|2|3|12|-3|D6+1|',
    'Chaos Predator Annihilator|Combi-bolter|r|24|2|3|5|-1|1|RF',
    'Chaos Predator Annihilator|Havoc launcher|r|48|D6|3|5|0|1|BL IND',
    'Chaos Predator Annihilator|Armoured tracks|m||3|4|6|0|1|',
    'Chaos Predator Destructor|Predator autocannon|r|48|4|3|9|-1|3|RF',
    'Chaos Predator Destructor|Heavy bolters (x2)|r|36|6|3|5|-1|2|SH1',
    'Chaos Predator Destructor|Combi-bolter|r|24|2|3|5|-1|1|RF',
    'Chaos Predator Destructor|Havoc launcher|r|48|D6|3|5|0|1|BL IND',
    'Chaos Predator Destructor|Armoured tracks|m||3|4|6|0|1|',
    'Chaos Rhino|Combi-bolter (x2)|r|24|4|3|5|-1|1|RF',
    'Chaos Rhino|Havoc launcher|r|48|D6|3|5|0|1|BL IND',
    'Chaos Rhino|Armoured tracks|m||3|4|6|0|1|',
    'Chaos Land Raider|Soulshatter lascannons (x2)|r|48|4|3|12|-3|D6+1|',
    'Chaos Land Raider|Twin heavy bolter|r|36|3|3|5|-1|2|SH1',
    'Chaos Land Raider|Combi-bolter|r|24|2|3|5|-1|1|RF',
    'Chaos Land Raider|Havoc launcher|r|48|D6|3|5|0|1|BL IND',
    'Chaos Land Raider|Armoured tracks|m||6|4|8|0|1|',
    'Miasmic Malignifier|Miasmic gouts|r|9|2D6|?|3|0|1|Torrent, Ignores Cover',

    // Plague Legions
    'Plaguebearers|Plaguesword|m||2|3|4|-1|1|LH',
    'Beasts of Nurgle|Putrid appendages|m||6|4|6|-1|2|DW',
    'Plague Drones|Death\u2019s heads|r|12|D3|4|4|0|1|BL LH',
    'Plague Drones|Foul mouthparts|m||2|4|5|-1|2|LH',
    'Plague Drones|Plaguesword|m||2|3|4|-1|1|LH',
    'Nurglings|Diseased claws and teeth|m||4|5|2|0|1|LH'
  ].join('\n');

  var INVL = {
    'Typhus': 4,
    'Mortarion': 4,
    'Rotigus': 4,
    'Great Unclean One': 4,
    'Lord of Contagion': 4,
    'Lord of Virulence': 4,
    'Daemon Prince of Nurgle': 4,
    'Daemon Prince of Nurgle with Wings': 4,
    'Blightlord Terminators': 4,
    'Deathshroud Terminators': 4,
    'Myphitic Blight-haulers': 5,
    'Foetid Bloat-drone': 5,
    'Foetid Bloat-drone with Heavy Blight Launcher': 5,
    'Plagueburst Crawler': 5,
    'Defiler': 5,
    'Plaguebearers': 5,
    'Beasts of Nurgle': 5,
    'Plague Drones': 5,
    'Nurglings': 5
  };

  var AB = {
    'Typhus': [
      'The Destroyer Hive: subtract 1 from incoming melee Hit rolls targeting his attached unit.',
      'Eater Plague: once per turn in your Shooting Phase, pick a visible enemy within 18 Units and roll 1D6. It suffers D3 Mortal Wounds, or D6 on a 6.'
    ],
    'Mortarion': [
      'Host of Plagues: at the end of your Movement Phase, roll 1D6 for each enemy unit within 6 Units (+1 if Afflicted). On a 3+, it suffers D3 Mortal Wounds.',
      'Feel No Pain 5+: roll 1D6 for each point of damage Mortarion would take. Each 5+ ignores that point.'
    ],
    'Rotigus': [
      'Virulent Blessing: friendly Nurgle Daemon units within 6 Units add +1 Damage on melee attacks against Afflicted enemy units. Feel No Pain 6+.'
    ],
    'Great Unclean One': [
      'Daemon Lord of Nurgle (Aura): friendly Nurgle Daemon units within 6 Units gain Feel No Pain 6+.'
    ],
    'Lord of Contagion': [
      'Vector of Disease: attached unit re-rolls Hit rolls in melee.'
    ],
    'Lord of Virulence': [
      'Blight Bombardment: once per turn in your Shooting Phase, mark 1 visible enemy unit. Friendly Death Guard re-roll Hit rolls of 1 against it, and Blast weapons re-roll failed Hit rolls.'
    ],
    'Lord of Poxes': [
      'Shroud of Poxes: enemy units cannot target this unit from more than 18 Units away; adds +3 Units to Contagion Range.'
    ],
    'Biologus Putrifier': [
      'Foul Infusion: attached unit\u2019s weapons gain Lethal Hits and score Critical Hits on unmodified Hit rolls of 5+.'
    ],
    'Foul Blightspawn': [
      'Putrefying Stink: models in his attached unit have Fights First.'
    ],
    'Icon Bearer': [
      'Unclean Icon: add +1 to the Objective Control characteristic of models in his attached unit.'
    ],
    'Noxious Blightbringer': [
      'Tocsin of Misery: attached unit adds +1 to Advance and Charge rolls.'
    ],
    'Tallyman': [
      'The Seven-fold Chant: in your Command Phase roll 2D6. On a 7+, gain +1 CP.'
    ],
    'Malignant Plaguecaster': [
      'Gift of Contagion: an enemy unit hit by Plague Wind subtracts 2 Units from its Move until the end of its next turn.'
    ],
    'Plague Marines': [
      'Infused with the Blessings of Nurgle: after shooting, 1 enemy unit hit by this unit becomes Afflicted until the start of your next turn.'
    ],
    'Helbrute': [
      'Infused with the Blessings of Nurgle: after shooting or fighting, 1 enemy unit hit by this model becomes Afflicted until the start of your next turn.'
    ],
    'Defiler': [
      'Scuttling Walker: moves through terrain features. Enemy units hit by its ranged attacks lose the Benefit of Cover until end of phase.'
    ],
    'Chaos Land Raider': [
      'Carries 12 Infantry (Terminators take 2 slots). Assault Ramp (11th Edition Assault Disembark): units disembarking after a Normal Move may still declare a Charge.'
    ],
    'Chaos Spawn': [
      'Feel No Pain 5+. Lethal Ichor: when a melee attack wounds this unit, roll 1D6 per wound (up to 6 dice). Each 4+ inflicts 1 Mortal Wound on the attacker.'
    ],
    'Plague Surgeon': [
      'Tainted Narthecium: in your Command Phase, if he leads a Plague Marines unit below its Starting Strength, return 1 destroyed Plague Marine.',
      'Diseased Healing: at the end of your Movement Phase, heal a friendly Death Guard Infantry Character within 3 Units by up to 3 wounds.'
    ],
    'Poxwalkers': [
      'Curse of the Walking Pox: each time this unit destroys an enemy model (not a Monster or Vehicle) in melee, return 1 destroyed Poxwalker.'
    ],
    'Nurglings': [
      'Infiltrators. Mischief Makers: enemy units within 6 Units subtract 1 from melee Hit rolls.'
    ]
  };

  var DB = {
    'Virulent Vectorium': 'Worldblight: Objectives controlled by a Death Guard unit stay secured, and enemy units within 3 Units of a secured Objective are Afflicted.',
    "Mortarion's Hammer": 'Friendly Vehicle units add +1 to Hit rolls against Afflicted enemy units.',
    'Champions of Contagion': 'Friendly Character units add +1 to Wound rolls in melee against Afflicted enemy units.',
    'Tallyband Summoners': 'Reverberant Rancidity: Daemon units add +3 Units to their Contagion Range (max 12) and +1 to Charge rolls.',
    'Shamblerot Vectorium': 'Numberless Horde: Poxwalkers add +2 Units to Move and may re-roll Advance rolls (button in the Movement Phase).',
    "Death Lord's Chosen": 'Friendly Terminator units re-roll Wound rolls of 1 (all Wound rolls against Afflicted targets).',
    'Paragons of Putrescence': 'Friendly Death Guard Character units add +3 Units to their Contagion Range (max 12).',
    'Contagion Engines': 'Warped and Rusted Animus: Foetid Bloat-drones and Myphitic Blight-haulers add +2 Units to Move and may shoot and charge after Falling Back.',
    'Flyblown Host': 'Verminous Haze: Plague Marines have Stealth (-1 to be Hit from more than 12 Units away) and gain +1 to Hit against Afflicted units within 12 Units.'
  };

  var DET = {
    'Virulent Vectorium': 'Worldblight',
    "Mortarion's Hammer": 'Miasmic Bombardment',
    'Champions of Contagion': 'Manifold Maladies',
    'Tallyband Summoners': 'Reverberant Rancidity',
    'Shamblerot Vectorium': 'Numberless Horde',
    "Death Lord's Chosen": 'Deadly Vectors',
    'Paragons of Putrescence': 'Paragons of Putrescence',
    'Contagion Engines': 'Warped and Rusted Animus',
    'Flyblown Host': 'Verminous Haze'
  };

  var DPC = {
    'Virulent Vectorium': 3,
    "Mortarion's Hammer": 2,
    'Champions of Contagion': 2,
    'Tallyband Summoners': 2,
    'Shamblerot Vectorium': 2,
    "Death Lord's Chosen": 2,
    'Paragons of Putrescence': 1,
    'Contagion Engines': 1,
    'Flyblown Host': 1
  };

  var EPIC = {
    'Typhus': ['Poxwalkers', 'Deathshroud Terminators', 'Blightlord Terminators'],
    'Lord of Contagion': ['Deathshroud Terminators', 'Blightlord Terminators'],
    'Lord of Virulence': ['Deathshroud Terminators', 'Blightlord Terminators'],
    'Malignant Plaguecaster': ['Plague Marines', 'Poxwalkers'],
    'Noxious Blightbringer': ['Plague Marines', 'Poxwalkers'],
    'Lord of Poxes': ['Plague Marines'],
    'Biologus Putrifier': ['Plague Marines'],
    'Foul Blightspawn': ['Plague Marines'],
    'Icon Bearer': ['Plague Marines'],
    'Tallyman': ['Plague Marines'],
    'Plague Surgeon': ['Plague Marines']
  };

  var MAXM = {
    'Plague Marines': 3,
    'Poxwalkers': 2,
    'Death Guard Cultists': 2,
    'Blightlord Terminators': 3,
    'Deathshroud Terminators': 2,
    'Myphitic Blight-haulers': 2,
    'Beasts of Nurgle': 2,
    'Plague Drones': 2,
    'Nurglings': 2
  };

  // Non-linear squad size / points tiers (Munitorum Field Manual v1.6)
  var SZ = {
    'Plague Marines': [[5, 90], [7, 125], [10, 175]],
    'Blightlord Terminators': [[3, 115], [5, 185], [10, 370]],
    'Deathshroud Terminators': [[3, 150], [6, 305]],
    'Myphitic Blight-haulers': [[1, 95], [2, 190]],
    'Beasts of Nurgle': [[1, 70], [2, 140]],
    'Plague Drones': [[3, 110], [6, 220]],
    'Nurglings': [[3, 45], [6, 90]]
  };

  var ALT = {
    'Plague Marines': {
      md: [
        {
          g: 'Blight launcher (1 per 5 models)',
          cap: 1,
          o: [{ n: 'Blight launcher', slot: 'r', w: ['Blight launcher|r|24|2|3|6|-1|2|LH'] }]
        },
        {
          g: 'Plague spewer (1 per 5 models)',
          cap: 1,
          o: [{ n: 'Plague spewer', slot: 'r', w: ['Plague spewer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover'] }]
        },
        {
          g: 'Special gun (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Plasma gun', slot: 'r', w: ['Plasma gun|r|24|1|3|8|-3|2|RF HZ'] },
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2'] },
            { n: 'Plague belcher', slot: 'r', w: ['Plague belcher|r|12|D6|?|4|0|1|Torrent, Ignores Cover'] }
          ]
        },
        {
          g: 'Melee & Champion Weapons',
          cap: 2,
          o: [
            { n: 'Heavy plague weapon / Power fist', slot: 'rm', w: ['Heavy plague weapon|m||3|4|8|-2|2|LH'] },
            { n: 'Bubotic weapons', slot: 'rm', w: ['Bubotic weapons|m||4|3|5|-2|1|LH'] }
          ]
        }
      ]
    },
    'Blightlord Terminators': {
      md: [
        {
          g: 'Special ranged weapon (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Blight launcher', slot: 'r', w: ['Blight launcher|r|24|2|3|6|-1|2|LH'] },
            { n: 'Reaper autocannon', slot: 'r', w: ['Reaper autocannon|r|36|4|3|7|-1|1|DW'] },
            { n: 'Plague spewer', slot: 'r', w: ['Plague spewer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover'] }
          ]
        },
        {
          g: 'Flail of corruption (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Flail of corruption', slot: 'rm', w: ['Flail of corruption|m||6|3|5|-1|2|LH'] }
          ]
        }
      ]
    },
    'Deathshroud Terminators': {
      md: [
        {
          g: 'Deathshroud Champion second Plaguespurt gauntlet',
          cap: 1,
          o: [
            { n: 'Extra Plaguespurt gauntlet', slot: 'r', w: ['Plaguespurt gauntlet|r|12|D6|?|4|0|1|PIS Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Foetid Bloat-drone': {
      sq: [
        { n: 'Plaguespitters (x2)', rep: ['Fleshmower'], w: ['Plaguespitters (x2)|r|12|2D6|?|6|-1|1|Torrent, Ignores Cover'] }
      ]
    },
    'Plagueburst Crawler': {
      sq: [
        { n: 'Plaguespitters (x2)', rep: ['Entropy cannon'], w: ['Plaguespitters (x2)|r|12|2D6|?|6|-1|1|Torrent, Ignores Cover'] }
      ],
      md: [
        {
          g: 'Hull Gun (default Heavy slugger)',
          cap: 1,
          o: [
            { n: 'Rothail volley gun', slot: 'r', w: ['Rothail volley gun|r|24|3|3|5|0|1|RF3'] }
          ]
        }
      ]
    },
    'Helbrute': {
      sq: [
        {
          n: 'Twin lascannon & Missile launcher',
          rep: ['Multi-melta', 'Helbrute fist', 'Heavy flamer'],
          w: ['Twin lascannon|r|48|1|3|12|-3|D6+1|', 'Missile launcher|r|48|1|3|9|-2|D6|']
        },
        {
          n: 'Helbrute plasma cannon & Power scourge',
          rep: ['Multi-melta', 'Helbrute fist', 'Heavy flamer'],
          w: ['Helbrute plasma cannon|r|36|D3|3|8|-3|3|BL HZ', 'Power scourge|m||8|3|7|-1|2|']
        }
      ]
    },
    'Defiler': {
      sq: [
        {
          n: 'Ectoplasma destructor & Magma cutters',
          rep: ['Hades battle cannon', 'Excruciator cannons (x2)'],
          w: ['Ectoplasma destructor|r|36|D6+3|3|9|-3|3|BL HZ', 'Magma cutters (x2)|r|6|4|3|9|-4|D6|Melta 2']
        }
      ]
    },
    'Chaos Predator Destructor': {
      md: [
        {
          g: 'Sponson Weapons (default Heavy bolters)',
          cap: 1,
          o: [
            { n: 'Lascannons (x2)', slot: 'r', w: ['Lascannons (x2)|r|48|2|3|12|-3|D6+1|'] }
          ]
        }
      ]
    }
  };

  var CAP = {
    'Chaos Rhino': 12,
    'Chaos Land Raider': 12
  };

  var FDECK = {
    'Chaos Rhino': 2
  };

  // Rectangular hull & Fortification footprints (round-base Walkers Helbrute & Defiler stay circular)
  var V_DIM = {
    'Chaos Rhino': { l: 4.5, w: 3 },
    'Chaos Predator Annihilator': { l: 4.5, w: 3 },
    'Chaos Predator Destructor': { l: 4.5, w: 3 },
    'Chaos Land Raider': { l: 6.7, w: 4.2 },
    'Plagueburst Crawler': { l: 5.5, w: 4 },
    'Myphitic Blight-haulers': { l: 3.2, w: 3.2 },
    'Foetid Bloat-drone': { l: 3.1, w: 3.1 },
    'Foetid Bloat-drone with Heavy Blight Launcher': { l: 3.1, w: 3.1 },
    'Miasmic Malignifier': { l: 4.5, w: 4.5 }
  };

  var ARMYRULE = {
    t: 'Nurgle\u2019s Gift (Contagion and Plagues)',
    d: 'An enemy unit within Contagion Range of a friendly Death Guard model is Afflicted. Contagion Range is 3 Units in Battle Round 1, 6 in Round 2 and 9 from Round 3 (maximum 12 after modifiers). Every Afflicted unit subtracts 1 from its models\u2019 Toughness, plus the effect of the chosen plague below. You pick one plague before the battle.',
    l: [
      ['Skullsquirm Blight', 'Afflicted units subtract 1 from melee Hit rolls, and enemy units gain the Benefit of Cover against their ranged attacks.'],
      ['Rattlejoint Ague', 'Worsen the Armor Save of Afflicted units by 1 (for example 3+ becomes 4+).'],
      ['Scabrous Soulrot', 'Worsen the Move, Leadership and Objective Control of Afflicted units by 1 (Objective Control minimum 1).']
    ]
  };

  var DEEP_STRIKE = [
    'Typhus',
    'Mortarion',
    'Rotigus',
    'Great Unclean One',
    'Lord of Contagion',
    'Lord of Virulence',
    'Daemon Prince of Nurgle with Wings',
    'Blightlord Terminators',
    'Deathshroud Terminators',
    'Plaguebearers',
    'Beasts of Nurgle',
    'Plague Drones',
    'Nurglings'
  ];

  var INFILTRATORS = ['Nurglings'];

  var FNP = {
    'Mortarion': 5,
    'Chaos Spawn': 5,
    'Rotigus': 6,
    'Great Unclean One': 6
  };

  var ROLES = {
    screen: ['Poxwalkers', 'Death Guard Cultists', 'Nurglings'],
    artillery: ['Plagueburst Crawler'],
    gunline: [
      'Lord of Virulence',
      'Tallyman',
      'Biologus Putrifier',
      'Foul Blightspawn',
      'Malignant Plaguecaster',
      'Plague Surgeon',
      'Foetid Bloat-drone with Heavy Blight Launcher',
      'Myphitic Blight-haulers',
      'Chaos Predator Annihilator',
      'Chaos Predator Destructor',
      'Miasmic Malignifier'
    ]
  };

  // Canonical general.js role classification ('melee' | 'hybrid' | 'gunline' | 'artillery' | 'transport' | 'screen' | 'aircraft')
  var AI_ROLE = {
    'Typhus': 'melee',
    'Mortarion': 'hybrid',
    'Rotigus': 'hybrid',
    'Great Unclean One': 'hybrid',
    'Lord of Contagion': 'melee',
    'Lord of Virulence': 'gunline',
    'Lord of Poxes': 'hybrid',
    'Biologus Putrifier': 'gunline',
    'Foul Blightspawn': 'gunline',
    'Icon Bearer': 'hybrid',
    'Malignant Plaguecaster': 'gunline',
    'Noxious Blightbringer': 'hybrid',
    'Plague Surgeon': 'gunline',
    'Tallyman': 'gunline',
    'Daemon Prince of Nurgle': 'melee',
    'Daemon Prince of Nurgle with Wings': 'melee',
    'Plague Marines': 'hybrid',
    'Poxwalkers': 'screen',
    'Death Guard Cultists': 'screen',
    'Blightlord Terminators': 'hybrid',
    'Deathshroud Terminators': 'melee',
    'Chaos Spawn': 'melee',
    'Myphitic Blight-haulers': 'gunline',
    'Foetid Bloat-drone': 'melee',
    'Foetid Bloat-drone with Heavy Blight Launcher': 'gunline',
    'Plagueburst Crawler': 'artillery',
    'Helbrute': 'hybrid',
    'Defiler': 'hybrid',
    'Chaos Predator Annihilator': 'gunline',
    'Chaos Predator Destructor': 'gunline',
    'Chaos Rhino': 'transport',
    'Chaos Land Raider': 'transport',
    'Miasmic Malignifier': 'gunline',
    'Plaguebearers': 'melee',
    'Beasts of Nurgle': 'melee',
    'Plague Drones': 'hybrid',
    'Nurglings': 'screen'
  };

  /* ---- Helpers ---- */

  function hasDet(army, name) {
    return !!(army && Array.isArray(army.dets) && army.dets.indexOf(name) !== -1);
  }

  function isDeathGuardArmy(army) {
    return !!(army && army.f === 'deathguard');
  }

  function activePlague(army) {
    return (army && army.plague) || 'Skullsquirm Blight';
  }

  function baseContagionRange(round) {
    return round < 2 ? 3 : round < 3 ? 6 : 9;
  }

  function unitContagionRange(u, army, round) {
    var r = baseContagionRange(round);
    if (hasDet(army, 'Tallyband Summoners') && /Daemon/.test(u.kw || '')) r += 3;
    if (hasDet(army, 'Paragons of Putrescence') && /Character/.test(u.kw || '')) r += 3;
    if (u.ldr === 'Lord of Poxes' || u.name === 'Lord of Poxes') r += 3;
    return Math.min(12, r);
  }

  function isAfflicted(target, ctx) {
    if (!target || !ctx || target.status !== 'placed') return false;
    var opp = 1 - target.p;
    var A = ctx.arm && ctx.arm[opp];
    if (!isDeathGuardArmy(A)) return false;

    var tNo = typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx.tNo != null ? ctx.tNo : ((ctx.round - 1) * 2 + (ctx.idx || 0)));
    if (target.inf != null && tNo <= target.inf + 1) return true;

    if (hasDet(A, 'Virulent Vectorium') && ctx.stk && ctx.OBJ && typeof ctx.objIn === 'function') {
      var onSticky = ctx.OBJ.some(function (ob, i) {
        return ctx.stk[i] === opp && (target.models || []).some(function (z) {
          return z.placed !== false && ctx.objIn(z, ob);
        });
      });
      if (onSticky) return true;
    }

    var units = ctx.units || [];
    var ed = ctx.ed;
    if (typeof ed !== 'function') return false;

    return units.some(function (x) {
      if (x.p !== opp || x.status !== 'placed') return false;
      var range = unitContagionRange(x, A, ctx.round || 1);
      return (x.models || []).some(function (m) {
        return m.placed !== false && (target.models || []).some(function (z) {
          return z.placed !== false && ed(m, z) <= range + 1e-9;
        });
      });
    });
  }

  function isScabrous(target, ctx) {
    if (!target || !ctx) return false;
    var A = ctx.arm && ctx.arm[1 - target.p];
    return isAfflicted(target, ctx) && activePlague(A) === 'Scabrous Soulrot';
  }

  function dgRadius(kw, nm) {
    if (nm === 'Defiler') return 2.8;
    if (/Titanic|Monster.*Epic Hero/.test(kw || '')) return 3;
    if (/Walker|Transport|Vehicle|Monster|Fortification/.test(kw || '')) return 1.5;
    if (/Mounted/.test(kw || '')) return 1.2;
    if (/Beast|Swarm/.test(kw || '')) return 0.9;
    return 0.7;
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    contagionRange: baseContagionRange,
    unitContagionRange: unitContagionRange,
    isAfflicted: isAfflicted,
    activePlague: activePlague,

    onTargetToughnessMod: function (t, ctx) {
      return isAfflicted(t, ctx) ? -1 : 0;
    },

    onTargetSaveMod: function (t, ctx) {
      var A = ctx && ctx.arm && ctx.arm[1 - t.p];
      return isAfflicted(t, ctx) && activePlague(A) === 'Rattlejoint Ague' ? 1 : 0;
    },

    onTargetLdMod: function (t, ctx) {
      return isScabrous(t, ctx) ? 1 : 0;
    },

    onTargetOcMod: function (t, oc, ctx) {
      var res = oc;
      if (t && t.ldr === 'Icon Bearer' && res > 0) res += 1;
      return res > 0 && isScabrous(t, ctx) ? Math.max(1, res - 1) : res;
    },

    onFnp: function (u, ctx) {
      return hooks.onFnpMod(u, false, ctx);
    },

    onFnpMod: function (u, isMW, ctx) {
      if (!u) return null;
      var best = null;
      if (u.name === 'Mortarion' || u.name === 'Chaos Spawn') best = 5;
      else if (u.name === 'Rotigus' || u.name === 'Great Unclean One') best = 6;

      // Great Unclean One Aura: friendly Nurgle Daemon units within 6" gain Feel No Pain 6+
      if ((best == null || best > 6) && /Daemon/.test(u.kw || '') && ctx && typeof ctx.ed === 'function') {
        var nearGuo = (ctx.units || []).some(function (x) {
          return x.p === u.p && x.status === 'placed' && x.name === 'Great Unclean One' &&
            (x.models || []).some(function (m) {
              return m.placed !== false && (u.models || []).some(function (o) {
                return o.placed !== false && ctx.ed(m, o) <= 6 + 1e-9;
              });
            });
        });
        if (nearGuo) best = 6;
      }
      return best;
    },

    onFightsFirst: function (u) {
      return !!(u && u.ldr === 'Foul Blightspawn');
    },

    onMoveMod: function (u, ctx) {
      var mod = 0;
      var A = ctx && ctx.arm && ctx.arm[u.p];
      var tNo = ctx && typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx && ctx.tNo || 0);
      if (isScabrous(u, ctx)) mod -= 1;
      if (isDeathGuardArmy(A) && hasDet(A, 'Shamblerot Vectorium') && u.name === 'Poxwalkers') mod += 2;
      if (isDeathGuardArmy(A) && hasDet(A, 'Contagion Engines') && /^(Foetid Bloat-drone|Myphitic Blight-haulers)/.test(u.name)) mod += 2;
      if (u.gc != null && tNo <= u.gc + 1) mod -= 2;
      return mod;
    },

    onAdvanceMod: function (u) {
      return u && u.ldr === 'Noxious Blightbringer' ? 1 : 0;
    },

    canAdvanceReroll: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return isDeathGuardArmy(A) && hasDet(A, 'Shamblerot Vectorium') && u.name === 'Poxwalkers';
    },

    canShootAfterFallBack: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return (u.name || '').indexOf('Foetid Bloat-drone') === 0 ||
        (isDeathGuardArmy(A) && hasDet(A, 'Contagion Engines') && u.name === 'Myphitic Blight-haulers');
    },

    canChargeAfterFallBack: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      return (u.name || '').indexOf('Foetid Bloat-drone') === 0 ||
        (isDeathGuardArmy(A) && hasDet(A, 'Contagion Engines') && u.name === 'Myphitic Blight-haulers');
    },

    canAssaultDisembark: function (transport) {
      return !!(transport && transport.name === 'Chaos Land Raider' &&
        transport.mv && transport.mv.moved && transport.mv.type === 'Normal');
    },

    canEmbark: function (u, transport) {
      if (transport && transport.name === 'Chaos Rhino' && /Terminator/.test((u && u.kw) || '')) return false;
      return true;
    },

    onTargetFilter: function (u, t, w, d) {
      if (t && (t.name === 'Lord of Poxes' || t.ldr === 'Lord of Poxes') && d > 18 + 1e-9) return false;
      return true;
    },

    onChargeMod: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      var mod = 0;
      if (isDeathGuardArmy(A) && hasDet(A, 'Tallyband Summoners') && /Daemon/.test(u.kw || '')) mod += 1;
      if (u && u.ldr === 'Noxious Blightbringer') mod += 1;
      return mod;
    },

    onStickyObjective: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (isDeathGuardArmy(A) && hasDet(A, 'Virulent Vectorium') && !u.bs) {
        return 'Virulent Vectorium (Worldblight)';
      }
      return '';
    },

    onPostCharge: function () {
      return null;
    },

    onStratCost: function (u, stratId, baseCost) {
      return baseCost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var uArm = ctx && ctx.arm && ctx.arm[u.p];
      var tArm = ctx && ctx.arm && ctx.arm[t.p];
      var uDG = isDeathGuardArmy(uArm);
      var tDG = isDeathGuardArmy(tArm);
      if (!uDG && !tDG) return R;

      var ds = (uDG && uArm.dets) || [];
      var tA = isAfflicted(t, ctx);
      var uA = isAfflicted(u, ctx);
      var tNo = ctx && typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx && ctx.tNo || 0);
      var ed = ctx && ctx.ed;
      var units = (ctx && ctx.units) || [];

      var ch = (R.ch || []).slice();
      var cw = (R.cw || []).slice();
      var cs = (R.cs || []).slice();
      var hm = R.hm || 0;
      var wm = R.wm || 0;
      var cv = R.cv || 0;
      var wr1 = !!R.wr1;
      var wra = !!R.wra;
      var rha = !!R.rha;
      var lh = !!R.lh;
      var r1 = !!R.r1;
      var dm = !!R.dm;
      var critHit = R.critHit || 6;

      if (tA) {
        cw.push(['bad', 'Nurgle\u2019s Gift: the defender is Afflicted, so its Toughness is reduced by 1 (T ' + (R.T + 1) + ' \u2192 ' + R.T + ').']);
        if (activePlague(ctx.arm[1 - t.p]) === 'Rattlejoint Ague') {
          cs.push(['bad', 'Rattlejoint Ague: the defender\u2019s Armor Save is worsened by 1.']);
        }
      }

      // Skullsquirm Blight (11e): -1 to melee Hit rolls, and targets gain Benefit of Cover (-1 BS) vs ranged attacks
      if (uA && activePlague(ctx.arm[1 - u.p]) === 'Skullsquirm Blight') {
        if (me) {
          hm -= 1;
          ch.push(['bad', 'Skullsquirm Blight: Afflicted units subtract 1 from melee Hit rolls.']);
        } else if (sh && !cv && !R.ignoresCover) {
          cv = 1;
          ch.push(['bad', 'Skullsquirm Blight: the target gains the Benefit of Cover (-1 BS) against this Afflicted unit\u2019s ranged attacks.']);
        }
      }

      if (tA && uDG && ds.indexOf("Mortarion's Hammer") !== -1 && /Vehicle/.test(u.kw || '')) {
        hm += 1;
        ch.push(['ok', 'Miasmic Bombardment: +1 to Hit against an Afflicted enemy unit.']);
      }

      if (tA && me && uDG && ds.indexOf('Champions of Contagion') !== -1 && /Character/.test(u.kw || '')) {
        wm += 1;
        cw.push(['ok', 'Manifold Maladies: +1 to Wound in melee against an Afflicted enemy unit.']);
      }

      if (uDG && ds.indexOf("Death Lord's Chosen") !== -1 && /Terminator/.test(u.kw || '')) {
        if (tA) {
          wra = true;
          cw.push(['ok', 'Deadly Vectors: re-roll ALL Wound rolls against an Afflicted target.']);
        } else {
          wr1 = true;
          cw.push(['ok', 'Deadly Vectors: re-roll Wound rolls of 1.']);
        }
      }

      var dmin = Infinity;
      if (typeof ed === 'function') {
        (u.models || []).forEach(function (m) {
          if (m.placed === false) return;
          (t.models || []).forEach(function (o) {
            if (o.placed === false) return;
            var d = ed(m, o);
            if (d < dmin) dmin = d;
          });
        });
      }

      if (sh && uDG && t.bbm && t.bbm.p === u.p && t.bbm.n === tNo) {
        if (/\bBL\b/.test(w.kw || '')) {
          rha = true;
          ch.push(['ok', 'Blight Bombardment: the target is marked, so Blast weapons re-roll failed Hit rolls.']);
        } else {
          r1 = true;
          ch.push(['ok', 'Blight Bombardment: the target is marked, so Hit rolls of 1 are re-rolled.']);
        }
      }

      if (me && u.ldr === 'Lord of Contagion') {
        rha = true;
        ch.push(['ok', 'Vector of Disease: this unit re-rolls Hit rolls in melee.']);
      }

      if (u.ldr === 'Biologus Putrifier') {
        lh = true;
        critHit = Math.min(critHit, 5);
        ch.push(['ok', 'Foul Infusion: this unit\u2019s weapons gain Lethal Hits and score Critical Hits on 5+.']);
      }

      if (me && t.ldr === 'Typhus') {
        hm -= 1;
        ch.push(['bad', 'The Destroyer Hive: -1 to Hit against a unit led by Typhus.']);
      }

      if (sh && u.name === 'Myphitic Blight-haulers' && /Monster|Vehicle/.test(t.kw || '')) {
        hm += 1;
        wm += 1;
        ch.push(['ok', 'Tank Hunters: +1 to Hit and +1 to Wound against a Monster or Vehicle.']);
      }

      if (me && tA && uDG && /Daemon/.test(u.kw || '') && typeof ed === 'function') {
        var nearRotigus = units.some(function (x) {
          return x.p === u.p && x.status === 'placed' && x.name === 'Rotigus' &&
            (x.models || []).some(function (m) {
              return m.placed !== false && (u.models || []).some(function (o) {
                return o.placed !== false && ed(m, o) <= 6 + 1e-9;
              });
            });
        });
        if (nearRotigus) {
          dm = true;
          ch.push(['ok', 'Virulent Blessing (Rotigus): +1 Damage on melee attacks against Afflicted units within 6 Units.']);
        }
      }

      if (sh && tDG && hasDet(tArm, 'Flyblown Host') && t.name === 'Plague Marines' && dmin > 12 + 1e-9) {
        hm -= 1;
        ch.push(['bad', 'Verminous Haze: Stealth, -1 to Hit from more than 12 Units away.']);
      }

      if (sh && tA && uDG && ds.indexOf('Flyblown Host') !== -1 && u.name === 'Plague Marines' && dmin <= 12 + 1e-9) {
        hm += 1;
        ch.push(['ok', 'Verminous Haze: +1 to Hit against an Afflicted unit within 12 Units.']);
      }

      // Nurglings Mischief Makers: enemy units within 6" subtract 1 from melee Hit rolls
      if (me && tDG && typeof ed === 'function') {
        var nearNurglings = units.some(function (x) {
          return x.p === t.p && x.status === 'placed' && x.name === 'Nurglings' &&
            (x.models || []).some(function (m) {
              return m.placed !== false && (u.models || []).some(function (o) {
                return o.placed !== false && ed(m, o) <= 6 + 1e-9;
              });
            });
        });
        if (nearNurglings) {
          hm -= 1;
          ch.push(['bad', 'Mischief Makers (Nurglings): attacker within 6 Units subtracts 1 from melee Hit rolls.']);
        }
      }

      // Miasma of Pestilence / Putrescent Fog (11e Benefit of Cover aura within 6")
      if (sh && !cv && !R.ignoresCover && tDG && typeof ed === 'function') {
        var nearPrince = units.some(function (x) {
          return x.p === t.p && x.status === 'placed' && (x.name === 'Daemon Prince of Nurgle' || x.name === 'Miasmic Malignifier') &&
            (x.models || []).some(function (m) {
              return m.placed !== false && (t.models || []).some(function (o) {
                return o.placed !== false && ed(m, o) <= 6 + 1e-9;
              });
            });
        });
        if (nearPrince) {
          cv = 1;
          ch.push(['bad', 'Miasma of Pestilence / Putrescent Fog: target within 6 Units of Daemon Prince or Miasmic Malignifier gains Benefit of Cover (-1 BS).']);
        }
      }

      return Object.assign({}, R, {
        hm: hm,
        wm: wm,
        cv: cv,
        wr1: wr1,
        wra: wra,
        rha: rha,
        lh: lh,
        r1: r1,
        dm: dm,
        critHit: critHit,
        shd: R.shd || /SH\s*D3/.test(R.kx || w.kw || ''),
        ch: ch,
        cw: cw,
        cs: cs
      });
    }
  };

  /* ---- Register Faction ---- */

  WH.registerFaction('deathguard', {
    name: 'Death Guard',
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
    rad: dgRadius,
    radiusFn: dgRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: {},
    fnp: FNP,
    fnpMW: {},
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  /* ---- AI Playstyle Profiles (Aligned with general.js Schema) ---- */

  var plagueTideProfile = {
    label: 'Plague Tide (Virulent Vectorium / Shamblerot)',
    preferredDetachments: ['Virulent Vectorium', 'Shamblerot Vectorium', 'Flyblown Host'],
    roleWeights: {
      melee: 1.25,
      hybrid: 1.35,
      transport: 1.2,
      screen: 1.3,
      gunline: 1.0,
      artillery: 1.1,
      aircraft: 0.9
    },
    advanceBias: 1.2,
    stageInCover: 1.1,
    objectiveBias: 1.45,
    deploy: {
      forwardUnits: [
        'Plague Marines',
        'Chaos Rhino',
        'Foetid Bloat-drone',
        'Typhus',
        'Mortarion',
        'Chaos Spawn',
        'Plaguebearers'
      ],
      backlineUnits: [
        'Plagueburst Crawler',
        'Death Guard Cultists',
        'Miasmic Malignifier',
        'Foetid Bloat-drone with Heavy Blight Launcher'
      ],
      screenUnits: ['Poxwalkers', 'Nurglings', 'Death Guard Cultists'],
      reservesUnits: ['Deathshroud Terminators', 'Blightlord Terminators'],
      preferRuinsFor: ['Plague Marines', 'Blightlord Terminators'],
      transportPairs: {
        'Chaos Rhino': ['Plague Marines', 'Biologus Putrifier', 'Foul Blightspawn', 'Malignant Plaguecaster', 'Plague Surgeon'],
        'Chaos Land Raider': ['Deathshroud Terminators', 'Blightlord Terminators', 'Plague Marines']
      }
    },
    command: {
      useSevenFoldChant: true,
      useTaintedNarthecium: true
    },
    movement: {
      disembarkEnemyDist: 12,
      stageInRuinsAboveDist: 10,
      kiteArtilleryBelowDist: 12,
      kiteGunlineBelowDist: 9,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.4,
      targetPriority: ['Infantry', 'Battleline', 'Character', 'Vehicle', 'Monster']
    },
    charge: {
      maxChargeDist: 8,
      priorityOrder: [
        'Foul Blightspawn',
        'Mortarion',
        'Typhus',
        'Deathshroud Terminators',
        'Foetid Bloat-drone',
        'Plague Marines',
        'Poxwalkers'
      ]
    }
  };

  WH.registerAI('deathguard', 'plague-tide', plagueTideProfile);
  WH.registerAI('deathguard', 'default', plagueTideProfile);

  WH.registerAI('deathguard', 'mortarions-hammer', {
    label: "Mortarion's Hammer (Daemon Engines & Artillery)",
    preferredDetachments: ["Mortarion's Hammer", 'Contagion Engines', 'Tallyband Summoners'],
    roleWeights: {
      gunline: 1.5,
      artillery: 1.45,
      hybrid: 1.3,
      melee: 1.15,
      transport: 1.05,
      screen: 1.1,
      aircraft: 0.9
    },
    advanceBias: 0.9,
    stageInCover: 1.15,
    objectiveBias: 1.1,
    deploy: {
      forwardUnits: [
        'Myphitic Blight-haulers',
        'Foetid Bloat-drone',
        'Defiler',
        'Helbrute',
        'Daemon Prince of Nurgle',
        'Mortarion',
        'Lord of Virulence',
        'Plague Drones'
      ],
      backlineUnits: [
        'Plagueburst Crawler',
        'Foetid Bloat-drone with Heavy Blight Launcher',
        'Chaos Predator Annihilator',
        'Chaos Predator Destructor',
        'Tallyman'
      ],
      screenUnits: ['Poxwalkers', 'Death Guard Cultists', 'Nurglings'],
      reservesUnits: ['Deathshroud Terminators'],
      preferRuinsFor: ['Plague Marines', 'Lord of Virulence'],
      transportPairs: {
        'Chaos Rhino': ['Plague Marines', 'Biologus Putrifier', 'Malignant Plaguecaster'],
        'Chaos Land Raider': ['Deathshroud Terminators', 'Plague Marines']
      }
    },
    command: {
      useSevenFoldChant: true,
      useTaintedNarthecium: true
    },
    movement: {
      disembarkEnemyDist: 14,
      stageInRuinsAboveDist: 10,
      kiteArtilleryBelowDist: 13,
      kiteGunlineBelowDist: 10,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 2.9,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 8,
      priorityOrder: [
        'Mortarion',
        'Defiler',
        'Daemon Prince of Nurgle',
        'Foetid Bloat-drone',
        'Deathshroud Terminators',
        'Helbrute',
        'Typhus'
      ]
    }
  });

  WH.registerAI('deathguard', 'death-lords-chosen', {
    label: "Death Lord's Chosen (Terminator Spearhead)",
    preferredDetachments: ["Death Lord's Chosen", 'Champions of Contagion', 'Paragons of Putrescence'],
    roleWeights: {
      melee: 1.5,
      hybrid: 1.4,
      transport: 1.25,
      screen: 1.05,
      gunline: 0.95,
      artillery: 1.0,
      aircraft: 0.9
    },
    advanceBias: 1.15,
    stageInCover: 1.1,
    objectiveBias: 1.25,
    deploy: {
      forwardUnits: [
        'Mortarion',
        'Daemon Prince of Nurgle',
        'Chaos Land Raider',
        'Foetid Bloat-drone',
        'Plague Marines',
        'Chaos Rhino',
        'Rotigus',
        'Great Unclean One'
      ],
      backlineUnits: ['Plagueburst Crawler', 'Death Guard Cultists'],
      screenUnits: ['Poxwalkers', 'Nurglings'],
      reservesUnits: [
        'Deathshroud Terminators',
        'Blightlord Terminators',
        'Lord of Contagion',
        'Typhus'
      ],
      preferRuinsFor: ['Plague Marines', 'Blightlord Terminators'],
      transportPairs: {
        'Chaos Land Raider': ['Deathshroud Terminators', 'Blightlord Terminators', 'Lord of Contagion', 'Plague Marines'],
        'Chaos Rhino': ['Plague Marines', 'Foul Blightspawn', 'Biologus Putrifier', 'Plague Surgeon']
      }
    },
    command: {
      useSevenFoldChant: true,
      useTaintedNarthecium: true
    },
    movement: {
      disembarkEnemyDist: 11,
      stageInRuinsAboveDist: 10,
      kiteArtilleryBelowDist: 12,
      kiteGunlineBelowDist: 9,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.0,
      targetPriority: ['Elite', 'Character', 'Vehicle', 'Monster', 'Infantry']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: [
        'Foul Blightspawn',
        'Mortarion',
        'Lord of Contagion',
        'Typhus',
        'Deathshroud Terminators',
        'Blightlord Terminators',
        'Daemon Prince of Nurgle',
        'Plague Marines'
      ]
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
