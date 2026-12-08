// js/factions/sororitas.js
// Warhammer 40,000 (11th Edition) — Adepta Sororitas (Sisters of Battle)
// Complete 11e Faction Pack, 8 Detachments, Miracle Dice / Acts of Faith Engine & UI Hooks
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/sororitas.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var DETS = [
    'Hallowed Martyrs',
    'Champions of Faith',
    'Bringers of Flame',
    'Penitent Host',
    'Army of Faith',
    'Sanctified Orators',
    'Chorus of Condemnation',
    'Sacred Champions'
  ];

  var DPC = {
    'Hallowed Martyrs': 3,
    'Champions of Faith': 2,
    'Bringers of Flame': 2,
    'Penitent Host': 2,
    'Army of Faith': 2,
    'Sanctified Orators': 1,
    'Chorus of Condemnation': 1,
    'Sacred Champions': 1
  };

  var UNITS = [
    // Epic Heroes
    'Morvenn Vahl|215|1|Vehicle, Walker, Character, Epic Hero, Imperium|M8 T7 Sv2+ W8 Ld6+ OC3',
    'Saint Celestine|150|3|Infantry, Jump Pack, Fly, Character, Epic Hero, Imperium|M12 T3 Sv2+ W5 Ld6+ OC1',
    'Junith Eruita|80|1|Mounted, Fly, Character, Epic Hero, Imperium|M6 T4 Sv2+ W6 Ld6+ OC2',
    'Triumph of Saint Katherine|235|1|Infantry, Character, Epic Hero, Imperium|M6 T3 Sv3+ W18 Ld6+ OC6',
    'Aestred Thurga and Agathae Dolan|80|2|Infantry, Character, Epic Hero, Imperium|M6 T3 Sv2+ W4 Ld6+ OC1',
    'Daemonifuge|85|2|Infantry, Character, Epic Hero, Imperium|M8 T3 Sv3+ W5 Ld7+ OC1',

    // Characters
    'Canoness|60|1|Infantry, Character, Imperium|M6 T3 Sv3+ W4 Ld7+ OC1',
    'Canoness with Jump Pack|75|1|Infantry, Jump Pack, Fly, Character, Imperium|M12 T3 Sv3+ W3 Ld7+ OC1',
    'Palatine|50|1|Infantry, Character, Imperium|M6 T3 Sv3+ W4 Ld7+ OC1',
    'Hospitaller|50|1|Infantry, Character, Imperium|M6 T3 Sv3+ W3 Ld7+ OC1',
    'Dialogus|40|1|Infantry, Character, Imperium|M6 T3 Sv3+ W3 Ld6+ OC1',
    'Imagifier|65|1|Infantry, Character, Imperium|M6 T3 Sv3+ W3 Ld6+ OC1',
    'Ministorum Priest|50|1|Infantry, Character, Penitent, Imperium|M6 T3 Sv6+ W3 Ld7+ OC1',

    // Battleline
    'Battle Sisters Squad|100|10|Infantry, Battleline, Imperium|M6 T3 Sv3+ W1 Ld7+ OC2',

    // Dedicated Transports
    'Sororitas Rhino|75|1|Vehicle, Transport, Dedicated Transport, Smoke, Imperium|M12 T9 Sv3+ W10 Ld7+ OC2',
    'Immolator|100|1|Vehicle, Transport, Dedicated Transport, Smoke, Imperium|M12 T10 Sv3+ W11 Ld7+ OC2',

    // Infantry & Jump Elites
    'Dominion Squad|90|10|Infantry, Imperium|M6 T3 Sv3+ W1 Ld7+ OC1',
    'Retributor Squad|125|5|Infantry, Imperium|M6 T3 Sv3+ W1 Ld7+ OC1',
    'Celestian Sacresants|75|5|Infantry, Celestian, Imperium|M6 T3 Sv3+ W1 Ld7+ OC1',
    'Seraphim Squad|75|5|Infantry, Jump Pack, Fly, Imperium|M12 T3 Sv3+ W1 Ld7+ OC1',
    'Zephyrim Squad|75|5|Infantry, Jump Pack, Fly, Imperium|M12 T3 Sv3+ W1 Ld7+ OC1',
    'Repentia Squad|75|5|Infantry, Penitent, Imperium|M7 T3 Sv7+ W1 Ld8+ OC1',
    'Arco-flagellants|50|3|Infantry, Penitent, Imperium|M7 T3 Sv7+ W2 Ld8+ OC1',
    'Sisters Novitiate Squad|90|10|Infantry, Imperium|M6 T3 Sv4+ W1 Ld7+ OC2',

    // Walkers & Heavy Vehicles
    'Paragon Warsuits|210|3|Vehicle, Walker, Imperium|M8 T7 Sv2+ W4 Ld7+ OC2',
    'Penitent Engines|75|1|Vehicle, Walker, Penitent, Imperium|M8 T6 Sv4+ W5 Ld7+ OC2',
    'Mortifiers|70|1|Vehicle, Walker, Penitent, Imperium|M8 T6 Sv4+ W5 Ld7+ OC2',
    'Castigator|160|1|Vehicle, Smoke, Imperium|M10 T10 Sv3+ W11 Ld7+ OC3',
    'Exorcist|180|1|Vehicle, Smoke, Artillery, Imperium|M10 T10 Sv3+ W11 Ld7+ OC3'
  ];

  // Standard WH.registerFaction flat pipe format: Unit|Weapon|t|R|A|BS/WS|S|AP|D|Keywords
  var WEAPONS = [
    'Morvenn Vahl|Fidelis|r|36|3|2|6|-1|2|SH1',
    'Morvenn Vahl|Paragon Missile Launcher (Frag)|r|36|2D6|2|4|0|1|BL',
    'Morvenn Vahl|Paragon Missile Launcher (Krak)|r|36|2|2|9|-2|D6|',
    'Morvenn Vahl|Lance of Illumination (Strike)|m||5|2|8|-2|3|DW',
    'Morvenn Vahl|Lance of Illumination (Sweep)|m||10|2|5|-1|1|',
    'Saint Celestine|The Ardent Blade (Flamer)|r|12|D6|?|6|-2|1|Torrent, Ignores Cover',
    'Saint Celestine|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Saint Celestine|The Ardent Blade|m||5|2|6|-3|2|DW',
    'Saint Celestine|Power Weapon (Geminae)|m||4|3|4|-2|1|',
    'Junith Eruita|Twin Ministorum Heavy Flamer|r|12|D6|?|6|-1|1|Torrent, Ignores Cover, TL',
    'Junith Eruita|Mace of Castigation|m||4|2|6|-2|2|',
    'Triumph of Saint Katherine|Bolt Pistols|r|12|6|2|4|0|1|PIS',
    'Triumph of Saint Katherine|Relic Weapons|m||18|2|5|-2|1|',
    'Aestred Thurga and Agathae Dolan|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Aestred Thurga and Agathae Dolan|Blade of Vigil|m||4|3|5|-2|2|',
    "Aestred Thurga and Agathae Dolan|Scribe's Staff|m||3|4|4|0|1|",
    'Daemonifuge|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Daemonifuge|Sanctity|m||4|2|6|-2|2|Anti-Chaos 2+ PREC',
    "Daemonifuge|The Outcast's Weapons|m||6|2|4|-1|1|PREC",
    'Canoness|Bolt Pistol|r|12|1|2|4|0|1|PIS',
    'Canoness|Hallowed Chainsword|m||5|2|3|0|1|',
    'Canoness with Jump Pack|Ministorum Hand Flamer|r|12|D6|?|4|0|1|PIS Torrent Ignores Cover',
    'Canoness with Jump Pack|Blessed Halberd|m||5|2|5|-2|2|',
    'Palatine|Plasma Pistol|r|12|1|2|8|-3|2|PIS HAZ',
    'Palatine|Palatine Blade|m||4|2|4|-2|2|',
    'Hospitaller|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    "Hospitaller|Chirurgeon's Tools|m||3|4|3|0|1|",
    'Dialogus|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Dialogus|Dialogus Staff|m||3|4|4|0|1|',
    'Imagifier|Boltgun|r|24|1|3|4|0|1|RF',
    'Imagifier|Close Combat Weapon|m||3|4|3|0|1|',
    'Ministorum Priest|Holy Pistol|r|12|3|4|4|0|1|PIS',
    'Ministorum Priest|Power Weapon|m||3|4|4|-2|1|',
    'Battle Sisters Squad|Boltgun|r|24|1|3|4|0|1|RF',
    'Battle Sisters Squad|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Battle Sisters Squad|Close Combat Weapon|m||1|4|3|0|1|',
    'Sororitas Rhino|Storm Bolter|r|24|2|3|4|0|1|RF2',
    'Sororitas Rhino|Hunter-killer Missile|r|48|1|2|14|-3|D6|One Shot',
    'Sororitas Rhino|Armoured Tracks|m||3|4|6|0|1|',
    'Immolator|Immolation Flamers|r|18|2D6|?|6|-1|1|Torrent Ignores Cover',
    'Immolator|Heavy Bolter|r|36|3|3|5|-1|2|SH1',
    'Immolator|Hunter-killer Missile|r|48|1|2|14|-3|D6|One Shot',
    'Immolator|Armoured Tracks|m||3|4|6|0|1|',
    'Dominion Squad|Boltgun|r|24|1|3|4|0|1|RF',
    'Dominion Squad|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Dominion Squad|Close Combat Weapon|m||1|4|3|0|1|',
    'Retributor Squad|Multi-melta|r|18|2|4|9|-4|D6|Melta 2 HV',
    'Retributor Squad|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Retributor Squad|Close Combat Weapon|m||1|4|3|0|1|',
    'Celestian Sacresants|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Celestian Sacresants|Hallowed Mace|m||3|3|4|-1|2|LH',
    'Seraphim Squad|Bolt Pistols (Pair)|r|12|2|3|4|0|1|PIS',
    'Seraphim Squad|Close Combat Weapon|m||2|3|3|0|1|',
    'Zephyrim Squad|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Zephyrim Squad|Power Weapon|m||3|3|4|-2|1|',
    'Repentia Squad|Penitent Eviscerator|m||2|4|6|-2|2|SH1',
    'Arco-flagellants|Arco-flails|m||4|4|5|0|1|SH1 TL',
    'Sisters Novitiate Squad|Autopistol|r|12|1|3|3|0|1|PIS',
    'Sisters Novitiate Squad|Novitiate Melee Weapons|m||2|4|4|0|1|',
    'Paragon Warsuits|Multi-melta|r|18|2|3|9|-4|D6|Melta 2',
    'Paragon Warsuits|Paragon Storm Bolters|r|24|2|3|4|0|1|RF2 TL',
    'Paragon Warsuits|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Paragon Warsuits|Paragon War Blade|m||4|3|8|-2|2|',
    'Penitent Engines|Penitent Flamers|r|12|2D6|?|5|0|1|Assault Torrent Ignores Cover TL',
    'Penitent Engines|Twin Penitent Buzz-blades|m||4|4|10|-3|2|SH1 TL',
    'Mortifiers|Heavy Bolters (Pair)|r|36|6|3|5|-1|2|SH1',
    'Mortifiers|Twin Penitent Buzz-blades|m||4|3|10|-3|2|SH1 TL',
    'Castigator|Castigator Battle Cannon|r|48|D6+3|3|10|-1|3|BL Ignores Cover',
    'Castigator|Heavy Bolter Array (3x)|r|36|9|3|5|-1|2|SH1',
    'Castigator|Storm Bolter|r|24|2|3|4|0|1|RF2',
    'Castigator|Hunter-killer Missile|r|48|1|2|14|-3|D6|One Shot',
    'Castigator|Armoured Tracks|m||3|4|6|0|1|',
    'Exorcist|Exorcist Missile Launcher|r|36|D6+2|3|10|-3|D6|IND HV',
    'Exorcist|Heavy Bolter|r|36|3|3|5|-1|2|SH1',
    'Exorcist|Hunter-killer Missile|r|48|1|2|14|-3|D6|One Shot',
    'Exorcist|Armoured Tracks|m||3|4|6|0|1|'
  ];

  var INVL = {
    'Morvenn Vahl': 4, 'Saint Celestine': 4, 'Junith Eruita': 4, 'Triumph of Saint Katherine': 4,
    'Aestred Thurga and Agathae Dolan': 4, 'Daemonifuge': 4, 'Canoness': 4,
    'Canoness with Jump Pack': 4, 'Palatine': 4, 'Hospitaller': 6, 'Dialogus': 6,
    'Imagifier': 4, 'Ministorum Priest': 4, 'Battle Sisters Squad': 6, 'Sororitas Rhino': 6,
    'Immolator': 6, 'Dominion Squad': 6, 'Retributor Squad': 6, 'Celestian Sacresants': 4,
    'Seraphim Squad': 6, 'Zephyrim Squad': 5, 'Sisters Novitiate Squad': 6,
    'Paragon Warsuits': 4, 'Castigator': 6, 'Exorcist': 6
  };

  var FNP = {
    'Repentia Squad': 5,
    'Arco-flagellants': 4,
    'Penitent Engines': 5,
    'Mortifiers': 5
  };

  var MAXM = {
    'Celestian Sacresants': 2, 'Seraphim Squad': 2, 'Zephyrim Squad': 2,
    'Repentia Squad': 2, 'Arco-flagellants': 2, 'Penitent Engines': 2, 'Mortifiers': 2
  };

  var SZ = {
    'Celestian Sacresants': [[5, 75], [10, 150]],
    'Seraphim Squad': [[5, 75], [10, 150]],
    'Zephyrim Squad': [[5, 75], [10, 150]],
    'Repentia Squad': [[5, 75], [10, 140]],
    'Arco-flagellants': [[3, 50], [10, 140]],
    'Penitent Engines': [[1, 75], [2, 150]],
    'Mortifiers': [[1, 70], [2, 140]]
  };

  // Standard WH.PW weapon string format: Weapon|t|R|A|BS/WS|S|AP|D|Keywords
  var ALT = {
    'Canoness': {
      sq: [
        { n: 'Plasma Pistol, Power Weapon & Rod of Office', rep: ['Bolt Pistol', 'Hallowed Chainsword'], w: ['Plasma Pistol|r|12|1|2|8|-3|2|PIS HAZ', 'Power Weapon|m||4|2|4|-2|1|'] },
        { n: 'Condemnor Boltgun & Blessed Blade', rep: ['Bolt Pistol', 'Hallowed Chainsword'], w: ['Condemnor Boltgun|r|24|1|2|4|0|1|Anti-Psyker 2+ DW PREC RF', 'Blessed Blade|m||4|2|6|-2|2|LH'] },
        { n: 'Inferno Pistol, Brazier & Blessed Blade', rep: ['Bolt Pistol', 'Hallowed Chainsword'], w: ['Inferno Pistol|r|6|1|2|8|-4|D3|Melta 2 PIS', 'Brazier of Holy Fire|r|12|D6|?|6|-1|2|Torrent Ignores Cover One Shot', 'Blessed Blade|m||4|2|6|-2|2|LH'] }
      ],
      md: [
        { g: 'Sacred Relic', cap: 1, o: [
          { n: 'Rod of Office (re-roll Hit 1s)', slot: 'x', w: [] },
          { n: 'Null Rod (4+ FNP vs MW & Psychic)', slot: 'x', w: [] }
        ] }
      ]
    },
    'Canoness with Jump Pack': {
      sq: [
        { n: 'Ministorum Hand Flamer & Power Weapon', rep: ['Blessed Halberd'], w: ['Power Weapon|m||4|2|4|-2|1|'] },
        { n: 'Holy Eviscerator', rep: ['Ministorum Hand Flamer', 'Blessed Halberd'], w: ['Holy Eviscerator|m||3|3|6|-2|2|SH1'] }
      ]
    },
    'Battle Sisters Squad': {
      md: [
        { g: 'Special & Heavy Weapons', cap: 2, o: [
          { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2'] },
          { n: 'Multi-melta', slot: 'r', w: ['Multi-melta|r|18|2|4|9|-4|D6|Melta 2 HV'] },
          { n: 'Ministorum Flamer', slot: 'r', w: ['Ministorum Flamer|r|12|D6|?|5|0|1|Torrent Ignores Cover'] },
          { n: 'Ministorum Heavy Flamer', slot: 'r', w: ['Ministorum Heavy Flamer|r|12|D6|?|6|-1|1|Torrent Ignores Cover'] },
          { n: 'Heavy Bolter', slot: 'r', w: ['Heavy Bolter|r|36|3|4|5|-1|2|SH1 HV'] },
          { n: 'Artificer-crafted Storm Bolter', slot: 'r', w: ['Artificer-crafted Storm Bolter|r|24|2|3|4|0|2|RF2'] }
        ] },
        { g: 'Squad Relics', cap: 1, o: [
          { n: 'Simulacrum Imperialis (4+ Miracle Die on Objectives)', slot: 'x', w: [] }
        ] }
      ]
    },
    'Dominion Squad': {
      md: [
        { g: 'Special Weapons (up to 4)', cap: 4, o: [
          { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2 Assault'] },
          { n: 'Ministorum Flamer', slot: 'r', w: ['Ministorum Flamer|r|12|D6|?|5|0|1|Assault Torrent Ignores Cover'] },
          { n: 'Artificer-crafted Storm Bolter', slot: 'r', w: ['Artificer-crafted Storm Bolter|r|24|2|3|4|0|2|Assault RF2'] }
        ] }
      ]
    },
    'Retributor Squad': {
      sq: [
        { n: '4x Ministorum Heavy Flamers', rep: ['Multi-melta'], w: ['Ministorum Heavy Flamer|r|12|D6|?|6|-1|1|Torrent Ignores Cover'] },
        { n: '4x Heavy Bolters', rep: ['Multi-melta'], w: ['Heavy Bolter|r|36|3|4|5|-1|2|SH1 HV'] }
      ]
    },
    'Celestian Sacresants': {
      sq: [
        { n: 'Anointed Halberds ([SUSTAINED HITS 1], AP -2)', rep: ['Hallowed Mace'], w: ['Anointed Halberd|m||3|3|5|-2|1|SH1'] }
      ]
    },
    'Seraphim Squad': {
      md: [
        { g: 'Special Pistols (2 per 5 models)', cap: 2, o: [
          { n: '2x Ministorum Hand Flamers', slot: 'r', w: ['Ministorum Hand Flamers (Pair)|r|12|2D6|?|4|0|1|PIS Torrent Ignores Cover'] },
          { n: '2x Inferno Pistols', slot: 'r', w: ['Inferno Pistols (Pair)|r|6|2|3|8|-4|D3|Melta 2 PIS'] }
        ] }
      ]
    },
    'Immolator': {
      sq: [
        { n: 'Twin Multi-melta', rep: ['Immolation Flamers'], w: ['Twin Multi-melta|r|18|2|3|9|-4|D6|Melta 2 TL'] },
        { n: 'Twin Heavy Bolter', rep: ['Immolation Flamers'], w: ['Twin Heavy Bolter|r|36|3|3|5|-1|2|SH1 TL'] }
      ]
    },
    'Paragon Warsuits': {
      sq: [
        { n: 'Multi-meltas & Paragon War Maces (S12 D3)', rep: ['Paragon War Blade'], w: ['Paragon War Mace|m||3|4|12|-1|3|'] },
        { n: 'Ministorum Heavy Flamers & War Blades', rep: ['Multi-melta'], w: ['Ministorum Heavy Flamer|r|12|D6|?|6|-1|1|Torrent Ignores Cover'] },
        { n: 'Heavy Bolters & War Blades', rep: ['Multi-melta'], w: ['Heavy Bolter|r|36|3|3|5|-1|2|SH1'] }
      ]
    },
    'Castigator': {
      sq: [
        { n: 'Castigator Autocannons (RF4, Twin-linked)', rep: ['Castigator Battle Cannon'], w: ['Castigator Autocannons|r|48|4|3|9|-1|3|RF4 TL'] }
      ]
    },
    'Exorcist': {
      sq: [
        { n: 'Exorcist Conflagration Rockets (Anti-Infantry Indirect)', rep: ['Exorcist Missile Launcher'], w: ['Exorcist Conflagration Rockets|r|36|3D6|3|6|-1|1|BL Ignores Cover IND HV'] }
      ]
    },
    'Mortifiers': {
      sq: [
        { n: 'Heavy Flamers & Twin Penitent Flails', rep: ['Heavy Bolters (Pair)', 'Twin Penitent Buzz-blades'], w: ['Heavy Flamers (Pair)|r|12|2D6|?|6|-1|1|Torrent Ignores Cover', 'Twin Penitent Flails|m||8|3|5|-1|1|SH1 TL'] }
      ]
    }
  };

  var EPIC = {
    'Morvenn Vahl': ['Paragon Warsuits'],
    'Saint Celestine': ['Seraphim Squad', 'Zephyrim Squad'],
    'Junith Eruita': ['Battle Sisters Squad', 'Celestian Sacresants', 'Dominion Squad', 'Retributor Squad'],
    'Triumph of Saint Katherine': ['Battle Sisters Squad'],
    'Aestred Thurga and Agathae Dolan': ['Battle Sisters Squad', 'Celestian Sacresants', 'Dominion Squad', 'Retributor Squad', 'Sisters Novitiate Squad'],
    'Daemonifuge': [],
    'Canoness with Jump Pack': ['Seraphim Squad', 'Zephyrim Squad'],
    'Ministorum Priest': ['Battle Sisters Squad', 'Arco-flagellants', 'Sisters Novitiate Squad', 'Dominion Squad'],
    'Canoness': ['Battle Sisters Squad', 'Celestian Sacresants', 'Dominion Squad', 'Retributor Squad', 'Sisters Novitiate Squad'],
    'Palatine': ['Battle Sisters Squad', 'Celestian Sacresants', 'Dominion Squad', 'Retributor Squad', 'Sisters Novitiate Squad'],
    'Hospitaller': ['Battle Sisters Squad', 'Celestian Sacresants', 'Dominion Squad', 'Retributor Squad', 'Sisters Novitiate Squad'],
    'Dialogus': ['Battle Sisters Squad', 'Celestian Sacresants', 'Dominion Squad', 'Retributor Squad', 'Sisters Novitiate Squad'],
    'Imagifier': ['Battle Sisters Squad', 'Celestian Sacresants', 'Dominion Squad', 'Retributor Squad']
  };

  var CAP = { 'Sororitas Rhino': 12, 'Immolator': 6 };
  var FDECK = { 'Sororitas Rhino': 2 };
  var V_DIM = {
    'Sororitas Rhino': { l: 4.5, w: 3.0 },
    'Immolator': { l: 4.5, w: 3.0 },
    'Castigator': { l: 4.6, w: 3.1 },
    'Exorcist': { l: 4.6, w: 3.1 }
  };

  var DEEP_STRIKE = ['Saint Celestine', 'Canoness with Jump Pack', 'Daemonifuge', 'Seraphim Squad', 'Zephyrim Squad'];
  var INFILTRATORS = ['Sisters Novitiate Squad'];

  var ROLES = {
    artillery: ['Exorcist'],
    gunline: ['Castigator', 'Retributor Squad', 'Immolator', 'Battle Sisters Squad', 'Dominion Squad'],
    screen: ['Arco-flagellants', 'Sisters Novitiate Squad', 'Sororitas Rhino'],
    melee: ['Repentia Squad', 'Celestian Sacresants', 'Zephyrim Squad', 'Penitent Engines', 'Saint Celestine', 'Daemonifuge', 'Ministorum Priest'],
    hybrid: ['Morvenn Vahl', 'Paragon Warsuits', 'Seraphim Squad', 'Mortifiers', 'Triumph of Saint Katherine', 'Junith Eruita', 'Canoness', 'Canoness with Jump Pack', 'Palatine', 'Hospitaller', 'Dialogus', 'Imagifier', 'Aestred Thurga and Agathae Dolan']
  };
  var AI_ROLE = {};
  Object.keys(ROLES).forEach(function (k) { ROLES[k].forEach(function (nm) { AI_ROLE[nm] = k; }); });

  var ARMYRULE = {
    t: 'Acts of Faith (Miracle Dice — 11th Edition)',
    d: 'Gain 1 Miracle Die (1D6) at the start of every turn and 1 Miracle Die whenever an Adepta Sororitas unit is destroyed. Each unit may perform 1 Act of Faith per phase (2 in Army of Faith) to substitute a Hit, Wound, Save, Damage, Advance, Charge, or Battle-shock roll.',
    l: [
      ['Gaining Miracle Dice', '+1 MD at start of every turn, +1 MD per destroyed unit, +1 MD on 4+ via Simulacrum Imperialis on controlled Objectives, and auto-6 from Triumph of Saint Katherine.'],
      ['Dialogus — Stirring Rhetoric', 'Any Miracle Die substituted by a unit led by a Dialogus automatically counts as an unmodified 6!']
    ]
  };

  var DET = {
    'Hallowed Martyrs': 'The Blood of Martyrs',
    'Champions of Faith': 'Righteous Purpose [Reverend]',
    'Bringers of Flame': 'Fervent Purgation',
    'Penitent Host': 'Desperate for Redemption',
    'Army of Faith': 'Sacred Rites',
    'Sanctified Orators': 'Hymns of Battle',
    'Chorus of Condemnation': 'Angelic Judgement',
    'Sacred Champions': 'Holy Quest [Reverend]'
  };

  var DB = {
    'Hallowed Martyrs': 'Adepta Sororitas models add +1 to Hit rolls while below Starting Strength, and +1 to Wound rolls as well while Below Half-strength.',
    'Champions of Faith': 'In your Command Phase select up to 3 Adepta Sororitas units to become Righteous (+1" Move, +1 Ld, +1 OC, and +1 BS/WS on Celestian & Battle Sisters units).',
    'Bringers of Flame': 'Adepta Sororitas ranged weapons gain [ASSAULT] and +1 Strength when targeting enemies within 6".',
    'Penitent Host': 'At start of your Command Phase pick 1 Vow of Atonement (once per battle each): Path of the Penitent (+3" Move), Absolution in Battle (+1A & +1S melee), or The Passion (2+ Fight on Death).',
    'Army of Faith': 'Each Adepta Sororitas unit can perform up to 2 Acts of Faith per phase instead of 1.',
    'Sanctified Orators': 'Friendly Adepta Sororitas Character units gain +1 Leadership and bolster nearby faithful units.',
    'Chorus of Condemnation': 'Friendly Adepta Sororitas Infantry Fly units Condemn visible enemies within 12" in Shooting (strips Cover & +3" detection).',
    'Sacred Champions': 'Friendly Celestian units add +1 to BS and +1 to WS on all attacks.'
  };

  var AB = {
    'Morvenn Vahl': ['Abbess Sanctorum: While leading Paragon Warsuits, re-roll all Hit & Wound rolls.', 'Righteous Repugnance: Discard 1 Miracle Die for +3 Attacks on Fidelis & Lance of Illumination.'],
    'Saint Celestine': ['Healing Tears: Command Phase return 1 destroyed Geminae Superia.', 'Miraculous Intervention: Once/battle on 2+ revive Celestine at full wounds.'],
    'Junith Eruita': ['Pulpit of Saint Holline: -1 to incoming Hit rolls.', 'Fiery Conviction: +1 CP in your Command Phase.'],
    'Triumph of Saint Katherine': ['Solemn Procession: Battle-round Miracle Dice are auto-6.', 'Relics of the Matriarchs (6" Aura): +2" Move, +1 Advance/Charge & 6+ FNP.'],
    'Aestred Thurga and Agathae Dolan': ['Auto-Tapestry: Led unit weapons gain [DEVASTATING WOUNDS].'],
    'Daemonifuge': ['Deep Strike, Fights First, Lone Operative (12"), -1 CP Heroic Intervention.'],
    'Canoness': ['Sacred Command: -1 CP Stratagem once/battle round.', "The Emperor's Grace: 2++ Invulnerable Save once/battle."],
    'Canoness with Jump Pack': ['Sacred Command: -1 CP Stratagem once/battle round.', 'Divine Deliverance: Once/battle +3 melee Attacks & [DEVASTATING WOUNDS].'],
    'Palatine': ['Fury of the Righteous: Led unit gains [LETHAL HITS].'],
    'Hospitaller': ['Medicus Ministorum: Led unit gains 5+ Feel No Pain.', 'Sacred Healing: Command Phase return 1 destroyed Bodyguard model.'],
    'Dialogus': ['Stirring Rhetoric: Substituted Miracle Dice on her unit automatically count as 6!'],
    'Imagifier': ['Stanchion of Holy Martyrs: Led unit gains 4++ Invulnerable Save (2+ Save on Battle Sisters).'],
    'Ministorum Priest': ['Holy Hatred: Led unit gains +1 to melee Wound rolls.'],
    'Battle Sisters Squad': ['Defenders of the Faith: Sticky Objectives.', 'Simulacrum Imperialis (4+ MD on controlled Objective) & Cherub (1/battle MD refund).'],
    'Immolator': ['Purge and Cleanse: Enemy hit loses Benefit of Cover until end of phase.'],
    'Dominion Squad': ['Righteous Assault: Special weapons carry [ASSAULT].'],
    'Retributor Squad': ['Storm of Retribution: Re-roll Wound rolls of 1.'],
    'Celestian Sacresants': ['Sworn Protectors: While led by a Character, incoming attacks suffer -1 to Wound.'],
    'Seraphim Squad': ['Deep Strike & Angelic Ascent: 6" shoot-and-move (no Charge).'],
    'Zephyrim Squad': ['Deep Strike, Sacred Banner (re-roll Advance & Charge) & Embodied Prophecy ([SH1] or [LH]).'],
    'Repentia Squad': ['Feel No Pain 5+ & Overseer of Redemption (re-roll melee Hit & Wound on Charge).'],
    'Arco-flagellants': ['Feel No Pain 4+ & Extremis Trigger Word.'],
    'Sisters Novitiate Squad': ['Infiltrators & Impetuous Fervour (re-roll Hit 1s, or all Hits on Objectives).'],
    'Paragon Warsuits': ['Righteous Paragons: +1 Hit & +1 Wound vs Monster/Vehicle.'],
    'Penitent Engines': ['Feel No Pain 5+ & Endless Suffering (Advance and Charge).'],
    'Mortifiers': ['Feel No Pain 5+ & Anguish of the Unrepentant.'],
    'Castigator': ['Rites of Castigation: Enemy hit suffers +1 AP from friendly Adepta Sororitas ranged attacks this turn.'],
    'Exorcist': ['Indirect Fire heavy artillery.']
  };

  function sororitasRadius(kw, nm) {
    if (/^(Morvenn Vahl|Paragon Warsuits|Penitent Engines|Mortifiers|Junith Eruita)$/.test(nm || '')) return 0.98;
    if (nm === 'Triumph of Saint Katherine' || /Vehicle/.test(kw || '')) return 1.5;
    return 0.63;
  }

  /* ---- Miracle Dice Pool & Acts of Faith Engine ---- */

  function r6Die() {
    var R = WH.rules || {};
    return R.r6 ? R.r6() : (1 + Math.floor(Math.random() * 6));
  }

  function curTurnOf(ctx) {
    var R = WH.rules || {};
    if (R.tNo) return R.tNo(ctx);
    var bt = (ctx && ctx.bt) || { round: 1, idx: 0 };
    return (bt.round - 1) * 2 + bt.idx;
  }

  function phaseKeyOf(ctx) {
    var bt = (ctx && ctx.bt) || { round: 1, idx: 0, ph: 0 };
    return bt.round + '-' + bt.idx + '-' + bt.ph;
  }

  function getSide(pIdx, state, ctx) {
    var arm = (ctx && ctx.arm) || (state && state.arm) || [];
    return arm[pIdx] || null;
  }

  function syncSide(pIdx, patch, state, ctx, actions) {
    var sArm = state && state.arm && state.arm[pIdx];
    var cArm = ctx && ctx.arm && ctx.arm[pIdx];
    if (sArm) Object.assign(sArm, patch);
    if (cArm && cArm !== sArm) Object.assign(cArm, patch);
    if (actions && typeof actions.upd === 'function') {
      actions.upd(pIdx, function (prev) { return Object.assign({}, prev, patch); });
    }
    return cArm || sArm || {};
  }

  function hasTriumphOnBoard(pIdx, units) {
    return (units || []).some(function (u) {
      return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length && u.name === 'Triumph of Saint Katherine';
    });
  }

  function ensureMiraclePool(pIdx, state, ctx, actions) {
    var side = getSide(pIdx, state, ctx);
    if (!side || side.f !== 'sororitas') return [];
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var curT = curTurnOf(ctx);
    var pool = Array.isArray(side.mdPool) ? side.mdPool.slice() : [];
    var gainedLogs = [];
    var dirty = !Array.isArray(side.mdPool);

    var lastTurn = side.mdLastTurn != null ? side.mdLastTurn : -1;
    if (curT > lastTurn) {
      for (var t = lastTurn + 1; t <= curT; t++) {
        var isRoundStart = (t % 2 === 0);
        var val = (isRoundStart && hasTriumphOnBoard(pIdx, units)) ? 6 : r6Die();
        pool.push(val);
        gainedLogs.push('Turn ' + (Math.floor(t / 2) + 1) + ' Miracle Die: [' + val + ']' +
          (isRoundStart && hasTriumphOnBoard(pIdx, units) ? ' (Triumph auto-6!)' : ''));
      }
      side.mdLastTurn = curT;
      dirty = true;
    }

    var seenDead = Object.assign({}, side.mdDeadSeen || {});
    units.forEach(function (u) {
      if (!u || u.p !== pIdx) return;
      if ((u.status === 'destroyed' || !(u.models && u.models.length)) && !seenDead[u.id]) {
        seenDead[u.id] = true;
        var valD = r6Die();
        if (U.hasDet(side, 'Penitent Host') && /^(Arco-flagellants|Repentia Squad)$/.test(u.name || '') && side.penAuto6Turn !== curT) {
          valD = 6;
          side.penAuto6Turn = curT;
        }
        pool.push(valD);
        gainedLogs.push(u.label + ' martyred \u2192 Miracle Die [' + valD + ']');
        dirty = true;
      }
    });

    if (dirty) {
      pool.sort(function (a, b) { return b - a; });
      syncSide(pIdx, { mdPool: pool, mdLastTurn: side.mdLastTurn, mdDeadSeen: seenDead, penAuto6Turn: side.penAuto6Turn }, state, ctx, actions);
      if (gainedLogs.length && actions && typeof actions.say === 'function') {
        actions.say('Player ' + (pIdx ? 'B' : 'A') + ' (Acts of Faith): ' + gainedLogs.join('; ') + '. Pool: [' + pool.join(', ') + '].');
      }
    }
    return pool;
  }

  function addMiracleDie(pIdx, val, reason, state, ctx, actions) {
    var side = getSide(pIdx, state, ctx);
    if (!side || side.f !== 'sororitas') return null;
    var v = val != null ? Math.max(1, Math.min(6, +val)) : r6Die();
    var pool = (Array.isArray(side.mdPool) ? side.mdPool.slice() : []).concat([v]);
    pool.sort(function (a, b) { return b - a; });
    syncSide(pIdx, { mdPool: pool }, state, ctx, actions);
    if (actions && typeof actions.say === 'function') {
      actions.say('Player ' + (pIdx ? 'B' : 'A') + ' gains Miracle Die [' + v + ']' + (reason ? ' (' + reason + ')' : '') + '. Pool: [' + pool.join(', ') + '].');
    }
    return v;
  }

  function actOfFaithLimit(pIdx, state, ctx) {
    var side = getSide(pIdx, state, ctx);
    return (side && U.hasDet(side, 'Army of Faith')) ? 2 : 1;
  }

  function actsUsedThisPhase(u, ctx) {
    return (u && u.aofUsed && u.aofUsed[phaseKeyOf(ctx)]) || 0;
  }

  function canUnitActOfFaith(u, state, ctx) {
    if (!u || u.status !== 'placed') return false;
    var side = getSide(u.p, state, ctx);
    if (!side || side.f !== 'sororitas') return false;
    var pool = ensureMiraclePool(u.p, state, ctx, null);
    return pool.length > 0 && actsUsedThisPhase(u, ctx) < actOfFaithLimit(u.p, state, ctx);
  }

  function spendMiracleDie(pIdx, dieIdx, u, state, ctx, actions, opts) {
    var o = opts || {};
    var side = getSide(pIdx, state, ctx);
    if (!side || side.f !== 'sororitas') return null;
    var pool = Array.isArray(side.mdPool) ? side.mdPool.slice() : [];
    if (dieIdx < 0 || dieIdx >= pool.length) return null;
    var rawVal = pool.splice(dieIdx, 1)[0];
    var isDialogus = !!(u && (u.name === 'Dialogus' || u.ldr === 'Dialogus') && !o.isDiscardCost);
    var effVal = isDialogus ? 6 : rawVal;

    var cherubRefund = null;
    if (u && !o.isDiscardCost && !u.cherubUsed && /^(Battle Sisters Squad|Dominion Squad|Retributor Squad)$/.test(u.name || '')) {
      u.cherubUsed = true;
      cherubRefund = r6Die();
      pool.push(cherubRefund);
    }

    pool.sort(function (a, b) { return b - a; });
    syncSide(pIdx, { mdPool: pool }, state, ctx, actions);

    if (u && !o.isDiscardCost) {
      var pk = phaseKeyOf(ctx);
      var nextAof = Object.assign({}, u.aofUsed || {});
      nextAof[pk] = (nextAof[pk] || 0) + 1;
      u.aofUsed = nextAof;
      if (actions && typeof actions.patchU === 'function') {
        actions.patchU(u.id, function (x) { return Object.assign({}, x, { aofUsed: nextAof, cherubUsed: !!u.cherubUsed }); });
      }
    }

    if (actions && typeof actions.say === 'function' && !o.silent) {
      actions.say(
        'Player ' + (pIdx ? 'B' : 'A') + (o.isDiscardCost
          ? (' discards Miracle Die [' + rawVal + ']')
          : (' performs Act of Faith on ' + (u ? u.label : 'unit') + ' using Miracle Die [' + rawVal + ']' + (isDialogus ? ' \u2192 6 (Dialogus!)' : ''))) +
        (o.note ? (' \u2014 ' + o.note) : '') +
        (cherubRefund != null ? (' (Cherub refunds [' + cherubRefund + ']!)') : '') +
        '. Pool: [' + (pool.length ? pool.join(', ') : 'empty') + '].'
      );
    }
    return { raw: rawVal, val: effVal, isDialogus: isDialogus, cherubRefund: cherubRefund, pool: pool };
  }

  function isRighteousUnit(u, ctx) {
    var side = u && ctx && ctx.arm && ctx.arm[u.p];
    return !!(side && U.hasDet(side, 'Champions of Faith') && Array.isArray(side.righteousIds) && side.righteousIds.indexOf(u.id) >= 0);
  }

  function activeVowOf(u, ctx) {
    var side = u && ctx && ctx.arm && ctx.arm[u.p];
    if (!side || !U.hasDet(side, 'Penitent Host') || !/Penitent/i.test(u.kw || '')) return '';
    var bt = (ctx && ctx.bt) || { round: 1 };
    return side.vowRound === bt.round ? (side.activeVow || '') : '';
  }

  var hooks = {
    onCommandPhaseCp: function (p, ctx) {
      return ((ctx && ctx.units) || []).some(function (z) {
        return z.p === p && z.status === 'placed' && (z.models || []).length && (z.name === 'Junith Eruita' || z.ldr === 'Junith Eruita');
      }) ? 1 : 0;
    },
    onStickyObjective: function (u) {
      return (u && u.name === 'Battle Sisters Squad') ? 'Battle Sisters Squad (Defenders of the Faith)' : '';
    },
    canEmbark: function (u, tr) {
      return !!(u && tr && /Infantry/i.test(u.kw || '') && !/Jump Pack|Mounted|Vehicle|Walker/i.test(u.kw || '') && u.name !== 'Triumph of Saint Katherine');
    },
    hasDeepStrike: function (u) { return !!(u && DEEP_STRIKE.indexOf(u.name) >= 0); },
    onTargetRangeCap: function (attacker, target) { return target && target.name === 'Daemonifuge' ? 12 : null; },
    hasFightsFirst: function (u) { return !!(u && u.name === 'Daemonifuge'); },
    onFnpMod: function (u, isMW, ctx) {
      if (!u) return null;
      var best = null, take = function (v) { if (v && (!best || v < best)) best = v; };
      if (u.ldr === 'Hospitaller' || u.name === 'Hospitaller') take(5);
      if (isMW && u.spec && u.spec['Null Rod (4+ FNP vs MW & Psychic)'] > 0) take(4);
      if (U.hasFriendlyWithin(u, 6, function (z) { return z.name === 'Triumph of Saint Katherine'; }, ctx, true)) take(6);
      return best;
    },
    onTargetOcMod: function (u, oc, ctx) { return isRighteousUnit(u, ctx) ? oc + 1 : oc; },
    onTargetLdMod: function (u, ctx) {
      var d = isRighteousUnit(u, ctx) ? -1 : 0;
      var side = u && ctx && ctx.arm && ctx.arm[u.p];
      if (side && U.hasDet(side, 'Sanctified Orators') && /Character/i.test(u.kw || '')) d -= 1;
      return d;
    },
    onMoveMod: function (u, ctx) {
      if (!u) return null;
      var out = { moveBonus: 0, advanceBonus: 0, chargeBonus: 0 };
      if (isRighteousUnit(u, ctx)) out.moveBonus += 1;
      if (activeVowOf(u, ctx) === 'path') out.moveBonus += 3;
      if (U.hasFriendlyWithin(u, 6, function (z) { return z.name === 'Triumph of Saint Katherine'; }, ctx, true)) {
        out.moveBonus += 2; out.advanceBonus += 1; out.chargeBonus += 1;
      }
      return out;
    },
    canAdvanceReroll: function (u) { return !!(u && u.name === 'Zephyrim Squad'); },
    canChargeReroll: function (u) { return !!(u && u.name === 'Zephyrim Squad'); },
    canChargeAfterAdvance: function (u) { return !!(u && u.name === 'Penitent Engines'); },
    canShootAfterAdvance: function (u, ctx) { return !!(u && ctx && ctx.arm && U.hasDet(ctx.arm[u.p], 'Bringers of Flame')); },
    onStratCost: function (p, u, cost, ctx, stratCode) {
      if (!u || u.p !== p) return 0;
      var bt = (ctx && ctx.bt) || { round: 1 };
      if (stratCode === 'hi' && u.name === 'Daemonifuge') return -1;
      if ((u.name === 'Canoness' || u.ldr === 'Canoness' || u.name === 'Canoness with Jump Pack' || u.ldr === 'Canoness with Jump Pack') &&
          u.sacredCmdRound !== bt.round) return -1;
      return 0;
    },
    onAttackMod: function (R, u, t, c, w, ctx) {
      var sideA = (ctx && ctx.arm && ctx.arm[u.p]) || {};
      var sideD = (ctx && ctx.arm && ctx.arm[t.p]) || {};
      var isShoot = c.kind === 'shoot', isMelee = c.kind === 'melee', curT = curTurnOf(ctx);

      if (sideA.f === 'sororitas') {
        if (U.hasDet(sideA, 'Hallowed Martyrs')) {
          if (U.isBelowStarting(u, ctx)) { R.hm = (R.hm || 0) + 1; R.ch.push(['ok', 'The Blood of Martyrs: +1 to Hit (below Starting Strength).']); }
          if (U.isBelowHalf(u, ctx)) { R.wm = (R.wm || 0) + 1; R.cw.push(['ok', 'The Blood of Martyrs: +1 to Wound (Below Half-strength).']); }
        }
        if (isShoot && U.hasDet(sideA, 'Bringers of Flame')) {
          if (R.kx && !/\bAssault\b/i.test(R.kx)) R.kx = (R.kx + ' Assault').trim();
          if ((ctx.edU ? ctx.edU(u, t) : 99) <= 6 + 1e-9) {
            R.S = (R.S || w.S) + 1;
            R.wn = ctx.wnf ? ctx.wnf(R.S, R.T) : R.wn;
            R.cw.push(['ok', 'Fervent Purgation (Bringers of Flame): +1 Strength within 6".']);
          }
        }
        if (isRighteousUnit(u, ctx) && (/Celestian/i.test(u.kw || '') || u.name === 'Battle Sisters Squad')) {
          R.hm = (R.hm || 0) + 1; R.ch.push(['ok', 'Righteous Purpose: +1 to Hit while Righteous.']);
        }
        if (U.hasDet(sideA, 'Sacred Champions') && /Celestian/i.test(u.kw || '')) {
          R.hm = (R.hm || 0) + 1; R.ch.push(['ok', 'Holy Quest (Sacred Champions): Celestian +1 BS/WS.']);
        }
        if (isMelee && activeVowOf(u, ctx) === 'absolution') {
          R.models = (R.models || []).map(function (e) { return Object.assign({}, e, { b: (e.b || 0) + 1 }); });
          R.S = (R.S || w.S) + 1; R.wn = ctx.wnf ? ctx.wnf(R.S, R.T) : R.wn;
          R.cw.push(['ok', 'Absolution in Battle (Penitent Host): +1A & +1S melee.']);
        }
        if (u.name === 'Morvenn Vahl' || u.ldr === 'Morvenn Vahl') {
          R.rha = true; R.wra = true; R.ch.push(['ok', 'Abbess Sanctorum (Morvenn Vahl): full Hit & Wound re-rolls.']);
          if (u.vahlRepugTurn === curT && /^(Fidelis|Lance of Illumination)/i.test(w.n || '')) {
            R.models = (R.models || []).map(function (e) { return Object.assign({}, e, { b: (e.b || 0) + 3 }); });
            R.ch.push(['ok', 'Righteous Repugnance: +3 Attacks!']);
          }
        }
        if (u.name === 'Paragon Warsuits' && /Monster|Vehicle/i.test(t.kw || '')) {
          R.hm = (R.hm || 0) + 1; R.wm = (R.wm || 0) + 1; R.ch.push(['ok', 'Righteous Paragons: +1 Hit & +1 Wound vs Monster/Vehicle.']);
        }
        if (u.name === 'Palatine' || u.ldr === 'Palatine') { R.lh = true; R.ch.push(['ok', 'Fury of the Righteous (Palatine): [LETHAL HITS].']); }
        if (u.name === 'Aestred Thurga and Agathae Dolan' || u.ldr === 'Aestred Thurga and Agathae Dolan') { R.dw = true; R.cw.push(['ok', 'Auto-Tapestry: [DEVASTATING WOUNDS].']); }
        if (u.spec && u.spec['Rod of Office (re-roll Hit 1s)'] > 0) { R.r1 = true; R.ch.push(['ok', 'Rod of Office: re-roll Hit 1s.']); }
        if (isMelee && (u.name === 'Canoness with Jump Pack' || u.ldr === 'Canoness with Jump Pack') && u.divineDelivTurn === curT) {
          R.models = (R.models || []).map(function (e) { return Object.assign({}, e, { b: (e.b || 0) + 3 }); });
          R.dw = true; R.cw.push(['ok', 'Divine Deliverance: +3A & [DEVASTATING WOUNDS]!']);
        }
        if (isMelee && (u.name === 'Ministorum Priest' || u.ldr === 'Ministorum Priest')) { R.wm = (R.wm || 0) + 1; R.cw.push(['ok', 'Holy Hatred: +1 melee Wound.']); }
        if (u.name === 'Retributor Squad') { R.wr1 = true; R.cw.push(['ok', 'Storm of Retribution: re-roll Wound 1s.']); }
        if (isMelee && u.name === 'Zephyrim Squad') { R.sh = Math.max(R.sh || 0, 1); R.ch.push(['ok', 'Embodied Prophecy: [SUSTAINED HITS 1].']); }
        if (isMelee && u.name === 'Repentia Squad' && u.chg) { R.rha = true; R.wra = true; R.ch.push(['ok', 'Overseer of Redemption: re-roll Hit & Wound on Charge.']); }
        if (u.name === 'Sisters Novitiate Squad') {
          if (typeof ctx.targetOnObjective === 'function' && ctx.targetOnObjective(t)) { R.rha = true; R.ch.push(['ok', 'Impetuous Fervour: full Hit re-rolls on Objective.']); }
          else { R.r1 = true; R.ch.push(['ok', 'Impetuous Fervour: re-roll Hit 1s.']); }
        }
        if (isShoot && t.castigatedTurn === curT) { R.ap = (R.ap || 0) + 1; R.cs.push(['bad', 'Rites of Castigation (Castigator): +1 AP!']); }
        if (isShoot && t.immolatorStripTurn === curT) { R.cv = 0; R.ignoresCover = true; R.ch.push(['ok', 'Purge and Cleanse (Immolator): Ignores Cover.']); }
      }

      if (sideD.f === 'sororitas') {
        if (t.name === 'Junith Eruita' || t.ldr === 'Junith Eruita') { R.hm = (R.hm || 0) - 1; R.ch.push(['bad', 'Junith Eruita: -1 to incoming Hit rolls.']); }
        if (t.name === 'Celestian Sacresants' && t.ldr) { R.wm = (R.wm || 0) - 1; R.cw.push(['bad', 'Sworn Protectors (Sacresants): -1 to incoming Wound rolls.']); }
        if (t.ldr === 'Imagifier') {
          R.inv = Math.min(R.inv != null ? R.inv : 9, 4);
          if (t.name === 'Battle Sisters Squad') R.sv = Math.min(R.sv || 3, 2);
          R.cs.push(['ok', 'Imagifier: 4++ Invuln' + (t.name === 'Battle Sisters Squad' ? ' & 2+ Save' : '') + '.']);
        }
        if (t.emperorsGraceKey === phaseKeyOf(ctx)) { R.inv = Math.min(R.inv != null ? R.inv : 9, 2); R.cs.push(['ok', "The Emperor's Grace: 2++ Invuln!"]); }
      }

      return R;
    }
  };

  WH.registerFaction('sororitas', {
    name: 'Adepta Sororitas',
    alliance: 'imperium',
    dets: DETS, units: UNITS, weapons: WEAPONS, INVL: INVL, FNP: FNP, fnp: FNP,
    AB: AB, DB: DB, DET: DET, DPC: DPC, EPIC: EPIC, MAXM: MAXM, SZ: SZ, ALT: ALT,
    CAP: CAP, FDECK: FDECK, V_DIM: V_DIM, ARMYRULE: ARMYRULE, radiusFn: sororitasRadius,
    deepStrike: DEEP_STRIKE, infiltrators: INFILTRATORS, roles: ROLES, aiRole: AI_ROLE, hooks: hooks
  });

  U.registerProfiles('sororitas', 'hallowed-martyrs', {
    'hallowed-martyrs': {
      label: 'Hallowed Martyrs (Morvenn Vahl, Castigators & Miracle Dice)',
      preferredDetachments: ['Hallowed Martyrs', 'Army of Faith', 'Sanctified Orators'],
      roleWeights: { hybrid: 1.45, gunline: 1.4, melee: 1.32, artillery: 1.25, transport: 1.25, screen: 1.15, aircraft: 0.9 },
      advanceBias: 1.05, stageInCover: 1.25, objectiveBias: 1.45
    },
    'bringers-of-flame': {
      label: 'Bringers of Flame (Mechanized Immolator & Flamer/Melta Blitz)',
      preferredDetachments: ['Bringers of Flame', 'Chorus of Condemnation'],
      roleWeights: { gunline: 1.48, transport: 1.45, hybrid: 1.38, melee: 1.25, artillery: 1.1, screen: 1.15, aircraft: 0.9 },
      advanceBias: 1.35, stageInCover: 1.15, objectiveBias: 1.35
    },
    'penitent-crusade': {
      label: 'Penitent Crusade (Repentia, Sacresants & Warsuit Assault)',
      preferredDetachments: ['Penitent Host', 'Champions of Faith', 'Sacred Champions'],
      roleWeights: { melee: 1.55, hybrid: 1.4, transport: 1.35, gunline: 1.18, screen: 1.25, artillery: 0.95, aircraft: 0.9 },
      advanceBias: 1.3, stageInCover: 1.1, objectiveBias: 1.35
    }
  }, true);

  /* ---- Interactive Miracle Dice UI Panel & Combat Modal Acts of Faith ---- */

  function renderMiraclePoolPanel(params, opts) {
    var o = opts || {}, React = global.React;
    if (!React || !global.htm) return null;
    var html = global.htm.bind(React.createElement);
    var state = (params && params.state) || {}, ctx = (params && params.ctx) || {}, actions = (params && params.actions) || {};
    var arm = ctx.arm || state.arm || [], units = ctx.units || state.units || [];
    var ap = state.ap != null ? state.ap : (ctx.ap || 0), phase = state.phase || ctx.phase || 'Command';
    var bt = ctx.bt || state.bt || { round: 1, idx: 0, ph: 0 }, ai = !!state.ai, curT = curTurnOf(ctx);

    var pIdx = o.playerIdx != null ? o.playerIdx
      : (arm[ap] && arm[ap].f === 'sororitas' && !(ai && ap === 1) ? ap
          : [0, 1].find(function (i) { return arm[i] && arm[i].f === 'sororitas' && !(ai && i === 1); }));
    if (pIdx == null || !arm[pIdx] || arm[pIdx].f !== 'sororitas') return null;

    var side = arm[pIdx];
    var pool = ensureMiraclePool(pIdx, state, ctx, actions);
    var aofCap = actOfFaithLimit(pIdx, state, ctx);
    var placedMine = units.filter(function (u) { return u.p === pIdx && u.status === 'placed' && (u.models || []).length; });
    var isMyTurn = ap === pIdx;

    var M = WH.mapsAPI || {}, terrain = ctx.terrain || state.terrain || { obj: [] };
    var cc = (actions.ctrl && actions.ctrl()) || (M.computeObjectiveControl ? M.computeObjectiveControl({ units: units, objectives: terrain.obj || [], terrain: terrain, sticky: ctx.stk || state.stk || [] }) : []);
    var simObjs = (phase === 'Command' && isMyTurn)
      ? (terrain.obj || []).map(function (ob, idx) {
          if (!cc[idx] || cc[idx].h !== pIdx) return null;
          var simU = placedMine.find(function (u) {
            return /^(Battle Sisters Squad|Dominion Squad|Sisters Novitiate Squad)$/.test(u.name || '') &&
              (u.models || []).some(function (m) { return m.placed !== false && M.objIn && M.objIn(m, ob, terrain); });
          });
          if (!simU) return null;
          var key = 'sim_' + curT + '_' + idx;
          return { idx: idx, u: simU, done: !!(side.simRolled && side.simRolled[key]), key: key };
        }).filter(Boolean)
      : [];

    var hospUnits = (phase === 'Command' && isMyTurn) ? placedMine.filter(function (u) {
      if (!(u.name === 'Hospitaller' || u.ldr === 'Hospitaller') || u.hospTurn === curT) return false;
      return (u.models || []).filter(function (m) { return !m.ld; }).length < ((u.n || 1) - (u.ln || 0));
    }) : [];

    var isChamp = U.hasDet(side, 'Champions of Faith');
    var righteousIds = Array.isArray(side.righteousIds) ? side.righteousIds : [];
    var isPenHost = U.hasDet(side, 'Penitent Host');
    var usedVows = Array.isArray(side.usedVows) ? side.usedVows : [];
    var vows = [
      ['path', 'The Path of the Penitent', '+3" Move for Penitent units'],
      ['absolution', 'Absolution in Battle', '+1A & +1S melee for Penitent units'],
      ['passion', 'The Passion', 'Penitent models fight on death on 2+']
    ];

    var selU = state.mu ? placedMine.find(function (z) { return z.id === state.mu; }) : null;
    var vahlCanDiscard = selU && (selU.name === 'Morvenn Vahl' || selU.ldr === 'Morvenn Vahl') && (phase === 'Shooting' || phase === 'Fight') && selU.vahlRepugTurn !== curT && pool.length > 0;
    var canonessCanGrace = selU && (selU.name === 'Canoness' || selU.ldr === 'Canoness') && !selU.emperorsGraceUsed;
    var jumpCanDeliver = selU && (selU.name === 'Canoness with Jump Pack' || selU.ldr === 'Canoness with Jump Pack') && phase === 'Fight' && !selU.divineDelivUsed;
    var refresh = function (m) { if (actions.setMsg) actions.setMsg(m || 'Miracle Dice updated.'); };

    return html`<div className="step" style=${{ borderLeft: '3px solid #d4af37', margin: '5px 0' }}>
      <div className="row" style=${{ alignItems: 'center', marginBottom: '4px' }}>
        <b>\u2726 Miracle Dice Pool (${pool.length})</b>
        <small className="mute">${aofCap}/unit/phase</small>
      </div>
      <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '4px' }}>
        ${pool.length
          ? pool.map(function (v, idx) {
              return html`<span key=${'md_' + idx} className="chip y" style=${{ padding: '2px 7px', fontWeight: 700, border: '1px solid #d4af37' }}>${v}</span>`;
            })
          : html`<small className="mute">No Miracle Dice in pool (+1 every turn &amp; +1 per unit destroyed).</small>`}
      </div>

      ${simObjs.map(function (so) {
        return so.done
          ? html`<div key=${so.key}><small className="ok">\u2714 Simulacrum rolled on Objective ${so.idx + 1}.</small></div>`
          : html`<button key=${so.key} className="u sg" style=${{ fontWeight: 700 }} onClick=${function () {
              var roll = r6Die();
              var nextSim = Object.assign({}, side.simRolled || {}); nextSim[so.key] = roll;
              syncSide(pIdx, { simRolled: nextSim }, state, ctx, actions);
              if (roll >= 4) { addMiracleDie(pIdx, roll, 'Simulacrum Obj ' + (so.idx + 1), state, ctx, actions); refresh('Simulacrum Obj ' + (so.idx + 1) + ': rolled ' + roll + ' \u2192 +1 MD [' + roll + ']!'); }
              else { refresh('Simulacrum Obj ' + (so.idx + 1) + ': rolled ' + roll + ' (needed 4+).'); }
            }}>\u2726 Simulacrum Roll (Obj ${so.idx + 1}, 4+ = MD): ${so.u.label}</button>`;
      })}

      ${hospUnits.map(function (hu) {
        return html`<button key=${'hosp_' + hu.id} className="u sg" onClick=${function () {
          hu.hospTurn = curT;
          if (actions.patchU) actions.patchU(hu.id, function (x) { return Object.assign({}, x, { hospTurn: curT }); });
          if (actions.surgRes) actions.surgRes(hu);
        }}>\u2726 Sacred Healing (${hu.label}): Return 1 Bodyguard Model</button>`;
      })}

      ${vahlCanDiscard ? html`<button className="u sg" style=${{ marginTop: '4px', fontWeight: 700 }} onClick=${function () {
        spendMiracleDie(pIdx, pool.length - 1, selU, state, ctx, actions, { isDiscardCost: true, note: 'Righteous Repugnance (+3 Attacks!)' });
        selU.vahlRepugTurn = curT;
        if (actions.patchU) actions.patchU(selU.id, function (x) { return Object.assign({}, x, { vahlRepugTurn: curT }); });
        refresh(selU.label + ': Righteous Repugnance (+3 Attacks) active!');
      }}>\u2726 Righteous Repugnance (Discard [${pool[pool.length - 1]}]): Vahl +3 Attacks!</button>` : null}

      ${canonessCanGrace ? html`<button className="u sg" style=${{ marginTop: '4px' }} onClick=${function () {
        var pk = phaseKeyOf(ctx); selU.emperorsGraceUsed = true; selU.emperorsGraceKey = pk;
        if (actions.patchU) actions.patchU(selU.id, function (x) { return Object.assign({}, x, { emperorsGraceUsed: true, emperorsGraceKey: pk }); });
        refresh(selU.label + ": The Emperor's Grace (2++ Invuln) active!");
      }}>\u2726 The Emperor's Grace (1/battle): ${selU.label} 2++ Invuln</button>` : null}

      ${jumpCanDeliver ? html`<button className="u sg" style=${{ marginTop: '4px' }} onClick=${function () {
        selU.divineDelivUsed = true; selU.divineDelivTurn = curT;
        if (actions.patchU) actions.patchU(selU.id, function (x) { return Object.assign({}, x, { divineDelivUsed: true, divineDelivTurn: curT }); });
        refresh(selU.label + ': Divine Deliverance (+3A & [DW]) active!');
      }}>\u2726 Divine Deliverance (1/battle): ${selU.label} +3A &amp; [DW]</button>` : null}

      ${isChamp && phase === 'Command' && isMyTurn ? html`<div style=${{ marginTop: '5px', paddingTop: '4px', borderTop: '1px dotted var(--line)' }}>
        <small className="sans" style=${{ fontWeight: 700 }}>Righteous Purpose (${righteousIds.length}/3):</small>
        ${placedMine.map(function (u) {
          var isR = righteousIds.indexOf(u.id) >= 0;
          return html`<button key=${'rig_' + u.id} className=${'u' + (isR ? ' act' : '')} disabled=${!isR && righteousIds.length >= 3}
            onClick=${function () {
              var next = isR ? righteousIds.filter(function (id) { return id !== u.id; }) : righteousIds.concat([u.id]).slice(0, 3);
              syncSide(pIdx, { righteousIds: next }, state, ctx, actions);
              refresh('Righteous Purpose updated (' + next.length + '/3).');
            }}>${isR ? '\u2714 Righteous: ' : '+ Make Righteous: '}${u.label}</button>`;
        })}
      </div>` : null}

      ${isPenHost && phase === 'Command' && isMyTurn ? html`<div style=${{ marginTop: '5px', paddingTop: '4px', borderTop: '1px dotted var(--line)' }}>
        <small className="sans" style=${{ fontWeight: 700 }}>Vows of Atonement (Round ${bt.round}):</small>
        ${vows.map(function (v) {
          var actNow = side.activeVow === v[0] && side.vowRound === bt.round, used = usedVows.indexOf(v[0]) >= 0;
          return html`<button key=${'vow_' + v[0]} className=${'u' + (actNow ? ' act' : '')} disabled=${used || side.vowRound === bt.round}
            onClick=${function () {
              syncSide(pIdx, { activeVow: v[0], vowRound: bt.round, usedVows: usedVows.concat([v[0]]) }, state, ctx, actions);
              refresh('Vow of Atonement active: ' + v[1]);
            }}>${actNow ? '\u2714 Active: ' : used ? '(Used) ' : ''}${v[1]} <small className="mute">\u2014 ${v[2]}</small></button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function installSororitasUiHooks() {
    var React = global.React;
    if (!React || !global.htm) return;
    var html = global.htm.bind(React.createElement);
    var R = WH.rules || {};

    if (WH.combatStrats && Array.isArray(WH.combatStrats.COMBAT_STRATS) && !WH.combatStrats._sororitasInstalled) {
      WH.combatStrats._sororitasInstalled = true;
      var isOn = WH.combatStrats.isStratOn;
      [
        { code: 'sav', name: 'Shield of Aversion', baseCost: 1, role: 'def', kinds: ['shoot', 'melee'], factions: ['sororitas'],
          eligible: function (u, opp, ctx) { return !isOn(u, 'sav', ctx); },
          badge: 'Shield of Aversion (-1 incoming AP)', desc: 'Worsen incoming Armour Penetration by 1 until end of phase.' },
        { code: 'pos', name: 'Purity of Suffering', baseCost: 1, role: 'def', kinds: ['shoot', 'melee'], factions: ['sororitas'],
          eligible: function (u, opp, ctx) { return U.hasDet(ctx.arm && ctx.arm[u.p], 'Penitent Host') && /Penitent/i.test(u.kw || '') && !isOn(u, 'pos', ctx); },
          badge: 'Purity of Suffering (4+ FNP)', desc: 'Penitent Host: Penitent models gain Feel No Pain 4+ this phase.' },
        { code: 'pop', name: 'Passion of the Penitent', baseCost: 1, role: 'atk', kinds: ['melee'], factions: ['sororitas'],
          eligible: function (u, opp, ctx) { return U.hasDet(ctx.arm && ctx.arm[u.p], 'Penitent Host') && /Penitent/i.test(u.kw || '') && !isOn(u, 'pop', ctx); },
          badge: 'Passion of the Penitent (Crit Hit 5+)', desc: 'Penitent Host: Penitent melee attacks score Critical Hits on 5+.' },
        { code: 'faf', name: 'Faith and Fury', baseCost: 1, role: 'atk', kinds: ['melee'], factions: ['sororitas'],
          eligible: function (u, opp, ctx) { return !isOn(u, 'faf', ctx); },
          badge: 'Faith and Fury ([LANCE])', desc: 'Melee weapons gain [LANCE] (+1 to Wound on Charge) this phase.' },
        { code: 'rof', name: 'Rites of Fire', baseCost: 1, role: 'atk', kinds: ['shoot'], factions: ['sororitas'],
          eligible: function (u, opp, ctx) { return !isOn(u, 'rof', ctx); },
          badge: 'Rites of Fire (+1 AP <=12")', desc: 'Improve AP by 1 on ranged attacks targeting enemies within 12".' }
      ].forEach(function (s) { WH.combatStrats.COMBAT_STRATS.push(s); });

      var prevCalc = R.calcAtk;
      R.calcAtk = function (c, ctx) {
        var res = prevCalc(c, ctx);
        if (!res || !c) return res;
        var C = R.normCtx ? R.normCtx(ctx) : (ctx || {});
        var u = (C.units || []).find(function (z) { return z.id === c.uid; });
        var t = (C.units || []).find(function (z) { return z.id === c.tid; });
        if (!u || !t) return res;
        var chg = false;
        res = Object.assign({}, res, { ch: (res.ch || []).slice(), cw: (res.cw || []).slice(), cs: (res.cs || []).slice() });
        if (isOn(t, 'sav', C)) { res.ap = Math.max(0, (res.ap || 0) - 1); res.cs.push(['ok', 'Shield of Aversion: -1 incoming AP.']); chg = true; }
        if (c.kind === 'melee' && isOn(u, 'pop', C)) { res.critHit = Math.min(res.critHit || 6, 5); res.ch.push(['ok', 'Passion of the Penitent: Crit Hits 5+.']); chg = true; }
        if (c.kind === 'melee' && isOn(u, 'faf', C) && u.chg) { res.wm = (res.wm || 0) + 1; res.cw.push(['ok', 'Faith and Fury: [LANCE] (+1 Wound).']); chg = true; }
        if (c.kind === 'shoot' && isOn(u, 'rof', C) && R.edU && R.edU(u, t, C) <= 12 + 1e-9) { res.ap = (res.ap || 0) + 1; res.cs.push(['bad', 'Rites of Fire: +1 AP within 12".']); chg = true; }
        return chg && R.clampA ? R.clampA(res, c, c.w, false, res.indMode) : res;
      };
      var prevFnp = R.fnpOf;
      R.fnpOf = function (u, isMW, ctx, opts) {
        var base = prevFnp ? prevFnp(u, isMW, ctx, opts) : null;
        return (u && ctx && isOn(u, 'pos', ctx)) ? (base != null ? Math.min(base, 4) : 4) : base;
      };
    }

    var Modals = WH.ui && WH.ui.modals;
    if (Modals && typeof Modals.combatModal === 'function' && !Modals._sororitasInstalled) {
      Modals._sororitasInstalled = true;
      var origCombatModal = Modals.combatModal;

      var applyMiracle = function (stepKind, dieIdx, c, u, a, w, state, ctx, actions) {
        var rs = c.res;
        if (!rs || !actions || !actions.setCb) return;
        var spent = spendMiracleDie(u.p, dieIdx, u, state, ctx, actions, { note: stepKind + ' roll substituted!' });
        if (!spent) return;
        var v = spent.val, nextRes = Object.assign({}, rs);
        if (stepKind === 'Hit' && Array.isArray(rs.hr)) {
          var fi = rs.hr.findIndex(function (x) { return !x.ok; }); if (fi < 0) fi = 0;
          nextRes.hr = rs.hr.map(function (x, i) { return i === fi ? Object.assign({}, x, { v: v, ok: R.hitOk(v, a, w), rr: true }) : x; });
        } else if (stepKind === 'Wound' && Array.isArray(rs.wr)) {
          var wi = rs.wr.findIndex(function (x) { return !x.ok; }); if (wi < 0) wi = 0;
          nextRes.wr = rs.wr.map(function (x, i) { return i === wi ? Object.assign({}, x, { v: v, ok: R.wndOk(v, a), rr: true }) : x; });
        } else if (stepKind === 'Save' && Array.isArray(rs.sr)) {
          var si = rs.sr.findIndex(function (x) { return !x.ok; }); if (si < 0) si = 0;
          var updSr = rs.sr.map(function (x, i) { return i === si ? Object.assign({}, x, { v: v, rr: true }) : x; });
          nextRes.sr = R.seq ? R.seq(updSr, a) : updSr;
        } else if (stepKind === 'Damage' && Array.isArray(rs.dmg) && rs.dmg.length) {
          var di = 0; rs.dmg.forEach(function (dv, idx) { if (dv < rs.dmg[di]) di = idx; });
          var failedS = (rs.sr || []).filter(function (x) { return !x.ok; });
          var flatB = /\+(\d+)/.exec(String(w.D)) ? +(/\+(\d+)/.exec(String(w.D))[1]) : 0;
          var newD = Math.max(1, v + flatB + (a.dm ? 1 : 0) + (a.dmgMod || 0) + ((failedS[di] && failedS[di].mt) || 0));
          nextRes.dmg = rs.dmg.map(function (dv, idx) { return idx === di ? newD : dv; });
        }
        actions.setCb(Object.assign({}, c, { res: nextRes }));
      };

      Modals.combatModal = function (params) {
        var el = origCombatModal(params);
        if (!el || !params || !params.state || !params.state.cb) return el;
        var state = params.state, ctx = params.ctx || {}, actions = params.actions || {}, c = state.cb, rs = c.res;
        if (!rs || rs.st < 1 || rs.st > 4) return el;
        var units = ctx.units || state.units || [];
        var attacker = units.find(function (z) { return z.id === c.uid; });
        var defender = units.find(function (z) { return z.id === c.tid; });
        if (!attacker || !defender) return el;
        var st = rs.st, stepKind = st === 1 ? 'Hit' : st === 2 ? 'Wound' : st === 3 ? 'Save' : 'Damage';
        var actUnit = st === 3 ? defender : attacker;
        if ((state.ai && actUnit.p === 1) || (st === 4 && (!/D/i.test(String(c.w.D || '')) || !(rs.dmg && rs.dmg.length)))) return el;
        if (!canUnitActOfFaith(actUnit, state, ctx)) return el;
        var pool = ensureMiraclePool(actUnit.p, state, ctx, null);
        var a = R.calcAtk ? R.calcAtk(c, ctx) : null;
        if (!a) return el;

        var bar = html`<div className="step" style=${{
          position: 'fixed', bottom: '18px', left: '50%', transform: 'translateX(-50%)',
          zIndex: 10050, background: 'var(--panel)', border: '2px solid #d4af37',
          boxShadow: '0 6px 24px rgba(0,0,0,0.55)', padding: '8px 14px', maxWidth: '520px'
        }}>
          <b>\u2726 Act of Faith (${actUnit.label} — Substitute ${stepKind} Roll):</b>
          <small className="mute"> (${actsUsedThisPhase(actUnit, ctx)}/${actOfFaithLimit(actUnit.p, state, ctx)} this phase)</small>
          <div style=${{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '5px' }}>
            ${pool.map(function (v, idx) {
              var isD = actUnit.name === 'Dialogus' || actUnit.ldr === 'Dialogus';
              return html`<button key=${'aof_' + idx} className="go" style=${{ padding: '3px 9px', fontWeight: 700 }}
                onClick=${function () { applyMiracle(stepKind, idx, c, actUnit, a, c.w, state, ctx, actions); }}>
                Use [${v}]${isD ? ' \u2192 6!' : ''}
              </button>`;
            })}
          </div>
        </div>`;
        return html`<${React.Fragment}>${el}${bar}<//>`;
      };

      var origActive = Modals.activeModal;
      Modals.activeModal = function (params) {
        var st = (params && params.state) || {};
        if (!st.ex && !st.sc && !st.stkPop && !st.cg && st.cb) return Modals.combatModal(params);
        return origActive(params);
      };
    }

    var Panels = WH.ui && WH.ui.panels;
    if (Panels && !Panels._sororitasInstalled) {
      Panels._sororitasInstalled = true;
      var origCmd = Panels.cmdPanel;
      if (typeof origCmd === 'function') {
        Panels.cmdPanel = function (params) { return html`<div>${renderMiraclePoolPanel(params, {})}${origCmd(params)}</div>`; };
      }
      var origLeftCp = Panels.leftCpPanel;
      if (typeof origLeftCp === 'function') {
        Panels.leftCpPanel = function (params) {
          var ph = (params && params.state && params.state.phase) || (params && params.ctx && params.ctx.phase) || '';
          return html`<div>${ph !== 'Command' ? renderMiraclePoolPanel(params, { compact: true }) : null}${origLeftCp(params)}</div>`;
        };
      }
    }
  }

  installSororitasUiHooks();
  setTimeout(installSororitasUiHooks, 0);
  if (global.document && typeof global.document.addEventListener === 'function') {
    global.document.addEventListener('DOMContentLoaded', installSororitasUiHooks);
  }

  WH.sororitas = {
    ensureMiraclePool: ensureMiraclePool, addMiracleDie: addMiracleDie,
    spendMiracleDie: spendMiracleDie, canUnitActOfFaith: canUnitActOfFaith,
    actOfFaithLimit: actOfFaithLimit, isRighteousUnit: isRighteousUnit,
    activeVowOf: activeVowOf, renderMiraclePoolPanel: renderMiraclePoolPanel
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);