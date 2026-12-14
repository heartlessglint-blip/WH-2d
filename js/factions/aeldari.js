// js/factions/aeldari.js
// Warhammer 40,000 (11th Edition) — Aeldari (Asuryani, Aspect Warriors, Wraiths, Harlequins, Corsairs & Ynnari)
// Grounded in the June 2026 11th Edition Aeldari Faction Pack (Battle Focus, Agile Manoeuvres & 15 Detachments).
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/aeldari.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var AUTARCH_RE = /^(Autarch|Autarch Wayleaper|Autarch Skyrunner)$/;

  // All 15 Official 11th Edition Aeldari Detachments (3 DP / 2 DP / 1 DP)
  var DETS = [
    'Aspect Host',
    'Warhost',
    'Windrider Host',
    'Spirit Conclave',
    'Seer Council',
    'Guardian Battlehost',
    'Ghosts of the Webway',
    "Serpent's Brood",
    'Devoted of Ynnead',
    'Corsair Coterie',
    'Eldritch Raiders',
    'Armoured Warhost',
    'Path of the Outcast',
    'Fateful Performance',
    'Twilight Flickers'
  ];

  // 11th Edition Aeldari Datasheets
  // TODO(11e-verify): Confirm latest MFM points adjustments on specialist Phoenix Lords, Corsairs, and Harlequins
  var UNITS = [
    // Epic Heroes — Asuryani, Phoenix Lords, Corsairs, Harlequins & Ynnari
    'Avatar of Khaine|300|1|Monster, Character, Epic Hero, Daemon, Aeldari, Asuryani|M10 T12 Sv2+ W14 Ld6+ OC5',
    'Eldrad Ulthran|110|1|Infantry, Character, Epic Hero, Psyker, Farseer, Aeldari, Asuryani|M7 T3 Sv6+ W5 Ld6+ OC1',
    'Asurmen|135|1|Infantry, Character, Epic Hero, Grenades, Aspect Warriors, Aeldari, Asuryani|M7 T3 Sv2+ W5 Ld6+ OC1',
    'Jain Zar|105|1|Infantry, Character, Epic Hero, Aspect Warriors, Aeldari, Asuryani|M8 T3 Sv2+ W5 Ld6+ OC1',
    'Fuegan|120|1|Infantry, Character, Epic Hero, Grenades, Aspect Warriors, Aeldari, Asuryani|M7 T3 Sv2+ W5 Ld6+ OC1',
    'Baharroth|115|1|Infantry, Character, Epic Hero, Fly, Jump Pack, Grenades, Aspect Warriors, Aeldari, Asuryani|M14 T3 Sv2+ W5 Ld6+ OC1',
    'Maugan Ra|100|1|Infantry, Character, Epic Hero, Aspect Warriors, Aeldari, Asuryani|M7 T3 Sv2+ W5 Ld6+ OC1',
    'Lhykhis|120|1|Infantry, Character, Epic Hero, Fly, Jump Pack, Aspect Warriors, Aeldari, Asuryani|M12 T3 Sv2+ W5 Ld6+ OC1',
    'Illic Nightspear|70|1|Infantry, Character, Epic Hero, Aeldari, Asuryani|M7 T3 Sv5+ W4 Ld6+ OC1',
    'Prince Yriel|100|1|Infantry, Character, Epic Hero, Anhrathe, Aeldari, Asuryani|M7 T3 Sv3+ W5 Ld6+ OC2',
    'Solitaire|95|1|Infantry, Character, Epic Hero, Harlequins, Aeldari|M12 T3 Sv6+ W4 Ld6+ OC1',
    'Yvraine|100|1|Infantry, Character, Epic Hero, Psyker, Ynnari, Aeldari|M7 T3 Sv6+ W4 Ld6+ OC1',
    'The Visarch|90|1|Infantry, Character, Epic Hero, Ynnari, Aeldari|M8 T3 Sv3+ W5 Ld6+ OC1',
    'The Yncarne|250|1|Monster, Character, Epic Hero, Fly, Psyker, Daemon, Ynnari, Aeldari|M10 T10 Sv3+ W12 Ld6+ OC3',

    // Characters
    'Autarch|85|1|Infantry, Character, Grenades, Aeldari, Asuryani|M7 T3 Sv3+ W4 Ld6+ OC1',
    'Autarch Wayleaper|90|1|Infantry, Character, Fly, Jump Pack, Grenades, Aeldari, Asuryani|M14 T3 Sv3+ W4 Ld6+ OC1',
    'Autarch Skyrunner|90|1|Mounted, Character, Fly, Grenades, Aeldari, Asuryani|M14 T4 Sv3+ W5 Ld6+ OC2',
    'Farseer|70|1|Infantry, Character, Psyker, Farseer, Aeldari, Asuryani|M7 T3 Sv6+ W4 Ld6+ OC1',
    'Farseer Skyrunner|80|1|Mounted, Character, Fly, Psyker, Farseer, Aeldari, Asuryani|M14 T4 Sv6+ W5 Ld6+ OC2',
    'Spiritseer|65|1|Infantry, Character, Psyker, Aeldari, Asuryani|M7 T3 Sv6+ W4 Ld6+ OC1',
    'Warlock|45|1|Infantry, Character, Psyker, Aeldari, Asuryani|M7 T3 Sv6+ W2 Ld6+ OC1',
    'Troupe Master|75|1|Infantry, Character, Grenades, Harlequins, Aeldari|M8 T3 Sv6+ W4 Ld6+ OC1',
    'Shadowseer|60|1|Infantry, Character, Psyker, Grenades, Harlequins, Aeldari|M8 T3 Sv6+ W4 Ld6+ OC1',
    'Death Jester|60|1|Infantry, Character, Harlequins, Aeldari|M8 T3 Sv6+ W4 Ld6+ OC1',

    // Battleline & Scouts / Corsairs
    'Guardian Defenders|100|11|Infantry, Battleline, Grenades, Guardians, Aeldari, Asuryani|M7 T3 Sv4+ W1 Ld6+ OC2',
    'Storm Guardians|100|11|Infantry, Battleline, Grenades, Guardians, Aeldari, Asuryani|M7 T3 Sv4+ W1 Ld6+ OC2',
    'Corsair Voidreavers|65|5|Infantry, Grenades, Anhrathe, Aeldari, Asuryani|M7 T3 Sv4+ W1 Ld6+ OC2',
    'Corsair Voidscarred|90|5|Infantry, Grenades, Psyker, Anhrathe, Aeldari, Asuryani|M7 T3 Sv4+ W1 Ld6+ OC1',
    'Rangers|55|5|Infantry, Aeldari, Asuryani|M7 T3 Sv5+ W1 Ld6+ OC1',

    // Aspect Warriors, Wraith Constructs, Conclaves & Harlequin Troupes
    'Dire Avengers|80|5|Infantry, Grenades, Aspect Warriors, Aeldari, Asuryani|M7 T3 Sv4+ W1 Ld6+ OC1',
    'Howling Banshees|90|5|Infantry, Aspect Warriors, Aeldari, Asuryani|M8 T3 Sv4+ W1 Ld6+ OC1',
    'Striking Scorpions|85|5|Infantry, Aspect Warriors, Aeldari, Asuryani|M7 T3 Sv3+ W1 Ld6+ OC1',
    'Fire Dragons|120|5|Infantry, Grenades, Aspect Warriors, Aeldari, Asuryani|M7 T3 Sv4+ W1 Ld6+ OC1',
    'Dark Reapers|90|5|Infantry, Aspect Warriors, Aeldari, Asuryani|M6 T3 Sv3+ W1 Ld6+ OC1',
    'Swooping Hawks|85|5|Infantry, Fly, Jump Pack, Grenades, Aspect Warriors, Aeldari, Asuryani|M14 T3 Sv4+ W1 Ld6+ OC1',
    'Warp Spiders|95|5|Infantry, Fly, Jump Pack, Aspect Warriors, Aeldari, Asuryani|M12 T3 Sv3+ W1 Ld6+ OC1',
    'Wraithguard|160|5|Infantry, Wraith Construct, Aeldari, Asuryani|M6 T6 Sv2+ W3 Ld6+ OC1',
    'Wraithblades|150|5|Infantry, Wraith Construct, Aeldari, Asuryani|M6 T6 Sv2+ W3 Ld6+ OC1',
    'Warlock Conclave|55|2|Infantry, Psyker, Aeldari, Asuryani|M7 T3 Sv6+ W2 Ld6+ OC1',
    'Troupe|75|5|Infantry, Grenades, Harlequins, Aeldari|M8 T3 Sv6+ W1 Ld6+ OC1',

    // Mounted & Jetbikes
    'Windriders|80|3|Mounted, Fly, Aeldari, Asuryani|M14 T4 Sv4+ W2 Ld6+ OC2',
    'Shining Spears|110|3|Mounted, Fly, Aspect Warriors, Aeldari, Asuryani|M14 T4 Sv3+ W2 Ld6+ OC2',
    'Shroud Runners|80|3|Mounted, Fly, Aeldari, Asuryani|M14 T4 Sv5+ W3 Ld6+ OC2',
    'Warlock Skyrunners|55|1|Mounted, Fly, Psyker, Aeldari, Asuryani|M14 T4 Sv6+ W3 Ld6+ OC2',
    'Skyweavers|80|2|Mounted, Fly, Smoke, Harlequins, Aeldari|M14 T4 Sv4+ W3 Ld6+ OC2',

    // Monsters, Walkers, Artillery, Transports, Grav-Tanks & Flyers
    'Wraithlord|130|1|Monster, Wraith Construct, Aeldari, Asuryani|M8 T10 Sv2+ W10 Ld6+ OC3',
    'War Walkers|85|1|Vehicle, Walker, Aeldari, Asuryani|M10 T7 Sv3+ W6 Ld6+ OC2',
    'Vyper|65|1|Vehicle, Fly, Aeldari, Asuryani|M14 T6 Sv3+ W6 Ld6+ OC2',
    'Support Weapons|105|1|Vehicle, Artillery, Guardians, Aeldari, Asuryani|M5 T6 Sv4+ W5 Ld6+ OC1',
    'Wave Serpent|125|1|Vehicle, Transport, Dedicated Transport, Fly, Aeldari, Asuryani|M14 T9 Sv3+ W13 Ld6+ OC2',
    'Falcon|130|1|Vehicle, Transport, Fly, Aeldari, Asuryani|M14 T9 Sv3+ W12 Ld6+ OC3',
    'Starweaver|80|1|Vehicle, Transport, Dedicated Transport, Fly, Smoke, Harlequins, Aeldari|M14 T6 Sv4+ W6 Ld6+ OC2',
    'Voidweaver|105|1|Vehicle, Fly, Harlequins, Aeldari|M14 T6 Sv4+ W6 Ld6+ OC2',
    'Fire Prism|150|1|Vehicle, Fly, Aeldari, Asuryani|M14 T9 Sv3+ W12 Ld6+ OC3',
    'Night Spinner|190|1|Vehicle, Fly, Aeldari, Asuryani|M14 T9 Sv3+ W12 Ld6+ OC3',
    'Wraithknight|420|1|Monster, Titanic, Towering, Walker, Wraith Construct, Aeldari, Asuryani|M10 T12 Sv2+ W18 Ld6+ OC10',
    'Crimson Hunter|145|1|Vehicle, Aircraft, Fly, Aspect Warriors, Aeldari, Asuryani|M20 T8 Sv3+ W11 Ld6+ OC0',
    'Hemlock Wraithfighter|140|1|Vehicle, Aircraft, Fly, Psyker, Wraith Construct, Aeldari, Asuryani|M20 T8 Sv3+ W12 Ld6+ OC0'
  ];

  var WEAPONS = {
    'Avatar of Khaine': [
      { n: 'The Wailing Doom (Ranged)', t: 'r', R: 12, A: '1', k: 2, S: 16, AP: -4, D: 'D6+2', kw: 'SH D3, Melta 4' },
      { n: 'The Wailing Doom (Strike)', t: 'm', R: 0, A: '6', k: 2, S: 16, AP: -4, D: 'D6+2', kw: '' }
    ],
    'Eldrad Ulthran': [
      { n: 'Mind War', t: 'r', R: 18, A: '1', k: 2, S: 5, AP: -2, D: 'D6', kw: 'Anti-Character 4+, DW, PREC, Psychic' },
      { n: 'Shuriken pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: -1, D: '1', kw: 'Assault, PIS' },
      { n: 'Staff of Ulthamar & witchblade', t: 'm', R: 0, A: '3', k: 2, S: 5, AP: -1, D: '2', kw: 'Anti-Infantry 2+, Psychic' }
    ],
    'Asurmen': [
      { n: 'The Bloody Twins', t: 'r', R: 24, A: '6', k: 2, S: 5, AP: -2, D: '2', kw: 'Assault, Anti-Infantry 3+, DW' },
      { n: 'The Sword of Asur', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -3, D: '3', kw: 'DW' }
    ],
    'Jain Zar': [
      { n: 'Silent Death', t: 'r', R: 12, A: '6', k: 2, S: 6, AP: -2, D: '1', kw: 'Assault' },
      { n: 'Blade of Destruction', t: 'm', R: 0, A: '8', k: 2, S: 6, AP: -3, D: '2', kw: 'AT' }
    ],
    'Fuegan': [
      { n: 'Searsong (Beam)', t: 'r', R: 18, A: '2', k: 2, S: 14, AP: -4, D: 'D6', kw: 'Assault, Melta 6' },
      { n: 'The Fire Axe', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -4, D: '3', kw: '' }
    ],
    'Baharroth': [
      { n: 'Fury of the Tempest', t: 'r', R: 24, A: '4', k: 2, S: 6, AP: -1, D: '2', kw: 'Assault, LH' },
      { n: 'The Shining Blade', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -2, D: '2', kw: 'LH' }
    ],
    'Maugan Ra': [
      { n: 'The Maugetar', t: 'r', R: 36, A: '6', k: 2, S: 7, AP: -2, D: '2', kw: 'DW, Ignores Cover' },
      { n: 'The Maugetar (Scythe)', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Lhykhis': [
      { n: 'Brood Twain', t: 'r', R: 12, A: '2D6', k: null, S: 6, AP: -2, D: '1', kw: 'Torrent, Ignores Cover, TL' },
      { n: 'Weaverender & Spider Fangs', t: 'm', R: 0, A: '7', k: 2, S: 6, AP: -2, D: '2', kw: 'LH' }
    ],
    'Illic Nightspear': [
      { n: 'Voidbringer', t: 'r', R: 48, A: '1', k: 2, S: 5, AP: -3, D: '3', kw: 'Anti-Infantry 2+, DW, HV, PREC' },
      { n: 'Shuriken pistol', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Aeldari power sword', t: 'm', R: 0, A: '4', k: 2, S: 4, AP: -2, D: '1', kw: '' }
    ],
    'Prince Yriel': [
      { n: 'The Eye of Wrath', t: 'r', R: 6, A: '2D6', k: null, S: 6, AP: -2, D: '1', kw: 'PIS, Torrent, Ignores Cover' },
      { n: 'The Spear of Twilight', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -3, D: '3', kw: 'Anti-Monster 4+, Anti-Vehicle 4+, PREC' }
    ],
    'Solitaire': [
      { n: 'Solitaire weapons', t: 'm', R: 0, A: '9', k: 2, S: 6, AP: -2, D: '2', kw: 'PREC' }
    ],
    'Yvraine': [
      { n: 'Storm of Whispers', t: 'r', R: 12, A: 'D6+3', k: 2, S: 2, AP: -2, D: '1', kw: 'AT2 DW Psychic' },
      { n: 'Kha-vir, the Sword of Sorrows', t: 'm', R: 0, A: '5', k: 2, S: 4, AP: -3, D: '2', kw: 'DW' }
    ],
    'The Visarch': [
      { n: 'Asu-var, the Sword of Silent Screams', t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -3, D: '2', kw: 'PREC, DW' }
    ],
    'The Yncarne': [
      { n: 'Swirling Soul Energy', t: 'r', R: 12, A: 'D6+3', k: null, S: 7, AP: -2, D: 'D3', kw: 'Ignores Cover, Psychic, Torrent' },
      { n: 'Vilith-zhar, the Sword of Souls (Strike)', t: 'm', R: 0, A: '5', k: 2, S: 12, AP: -4, D: 'D6+1', kw: '' }
    ],
    'Autarch': [
      { n: 'Dragon fusion gun', t: 'r', R: 12, A: '1', k: 2, S: 9, AP: -4, D: 'D6', kw: 'Assault, Melta 3' },
      { n: 'Star glaive', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -3, D: '2', kw: '' }
    ],
    'Autarch Wayleaper': [
      { n: 'Dragon fusion gun', t: 'r', R: 12, A: '1', k: 2, S: 9, AP: -4, D: 'D6', kw: 'Assault, Melta 3' },
      { n: 'Star glaive', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -3, D: '2', kw: '' }
    ],
    'Autarch Skyrunner': [
      { n: 'Twin shuriken catapult', t: 'r', R: 18, A: '2', k: 2, S: 4, AP: -1, D: '1', kw: 'Assault, TL' },
      { n: 'Laser lance (Ranged)', t: 'r', R: 6, A: '1', k: 2, S: 6, AP: -3, D: '2', kw: 'Assault' },
      { n: 'Laser lance', t: 'm', R: 0, A: '4', k: 2, S: 6, AP: -3, D: '2', kw: 'Lance' }
    ],
    'Farseer': [
      { n: 'Eldritch Storm', t: 'r', R: 24, A: 'D6', k: 3, S: 6, AP: -2, D: 'D3', kw: 'BL Psychic' },
      { n: 'Singing spear (Ranged)', t: 'r', R: 12, A: '1', k: 2, S: 9, AP: 0, D: '3', kw: 'Assault, Psychic' },
      { n: 'Singing spear', t: 'm', R: 0, A: '2', k: 2, S: 3, AP: 0, D: '3', kw: 'Anti-Infantry 2+, Psychic' }
    ],
    'Farseer Skyrunner': [
      { n: 'Eldritch Storm', t: 'r', R: 24, A: 'D6', k: 3, S: 6, AP: -2, D: 'D3', kw: 'BL Psychic' },
      { n: 'Twin shuriken catapult', t: 'r', R: 18, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, TL' },
      { n: 'Singing spear', t: 'm', R: 0, A: '2', k: 2, S: 3, AP: 0, D: '3', kw: 'Anti-Infantry 2+, Psychic' }
    ],
    'Spiritseer': [
      { n: 'Shuriken pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, PIS' },
      { n: 'Witch staff', t: 'm', R: 0, A: '2', k: 2, S: 3, AP: 0, D: '2', kw: 'Anti-Infantry 2+, Psychic' }
    ],
    'Warlock': [
      { n: 'Destructor', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Psychic, Torrent' },
      { n: 'Singing spear', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '3', kw: 'Anti-Infantry 2+, Psychic' }
    ],
    'Troupe Master': [
      { n: 'Fusion pistol', t: 'r', R: 6, A: '1', k: 2, S: 8, AP: -4, D: 'D6', kw: 'Assault, PIS, Melta 2' },
      { n: "Troupe Master's blade", t: 'm', R: 0, A: '6', k: 2, S: 5, AP: -2, D: '2', kw: 'DW' }
    ],
    'Shadowseer': [
      { n: 'Neuro disruptor', t: 'r', R: 12, A: '1', k: 2, S: 4, AP: -2, D: '1', kw: 'Anti-Infantry 2+, Assault, PIS' },
      { n: 'Miststave', t: 'm', R: 0, A: '4', k: 2, S: 5, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Death Jester': [
      { n: 'Shrieker cannon', t: 'r', R: 24, A: '3', k: 2, S: 6, AP: -2, D: '2', kw: '' },
      { n: 'Jester\u2019s blade', t: 'm', R: 0, A: '4', k: 2, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Guardian Defenders': [
      { n: 'Shuriken catapult', t: 'r', R: 18, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '1', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Storm Guardians': [
      { n: 'Shuriken pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, PIS' },
      { n: 'Storm Guardian melee weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Corsair Voidreavers': [
      { n: 'Shuriken pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, PIS' },
      { n: 'Aeldari power sword', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -2, D: '1', kw: '' }
    ],
    'Corsair Voidscarred': [
      { n: 'Shuriken pistol & rifle', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, RF' },
      { n: 'Aeldari power sword', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -2, D: '1', kw: 'PREC' }
    ],
    'Rangers': [
      { n: 'Ranger long rifle', t: 'r', R: 36, A: '1', k: 3, S: 4, AP: -1, D: '2', kw: 'HV PREC' },
      { n: 'Shuriken pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '1', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Dire Avengers': [
      { n: 'Avenger shuriken catapult', t: 'r', R: 18, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Howling Banshees': [
      { n: 'Shuriken pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, PIS' },
      { n: 'Banshee blade', t: 'm', R: 0, A: '3', k: 2, S: 4, AP: -2, D: '2', kw: 'AT' }
    ],
    'Striking Scorpions': [
      { n: 'Shuriken pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, PIS' },
      { n: 'Scorpion chainsword', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: 'SH1 DW' }
    ],
    'Fire Dragons': [
      { n: 'Dragon fusion gun', t: 'r', R: 12, A: '1', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Assault, Melta 3' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Dark Reapers': [
      { n: 'Reaper launcher (Starshot)', t: 'r', R: 48, A: '1', k: 3, S: 10, AP: -2, D: '3', kw: 'Ignores Cover' },
      { n: 'Reaper launcher (Starswarm)', t: 'r', R: 48, A: '2', k: 3, S: 5, AP: -2, D: '1', kw: 'Ignores Cover' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Swooping Hawks': [
      { n: 'Lasblaster', t: 'r', R: 24, A: '4', k: 3, S: 4, AP: 0, D: '1', kw: 'Assault, LH' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Warp Spiders': [
      { n: 'Death spinner', t: 'r', R: 12, A: 'D6', k: null, S: 4, AP: -1, D: '1', kw: 'Ignores Cover, Torrent' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Wraithguard': [
      { n: 'Wraithcannon', t: 'r', R: 18, A: '1', k: 4, S: 14, AP: -4, D: 'D6', kw: 'DW' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 4, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Wraithblades': [
      { n: 'Ghostswords', t: 'm', R: 0, A: '5', k: 3, S: 6, AP: -2, D: '1', kw: '' }
    ],
    'Warlock Conclave': [
      { n: 'Destructor', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Psychic, Torrent' },
      { n: 'Witchblade', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '2', kw: 'Anti-Infantry 2+, Psychic' }
    ],
    'Troupe': [
      { n: 'Shuriken pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, PIS' },
      { n: "Harlequin's special weapon", t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -2, D: '1', kw: '' }
    ],
    'Windriders': [
      { n: 'Shuriken cannon', t: 'r', R: 24, A: '3', k: 3, S: 6, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Shining Spears': [
      { n: 'Twin shuriken catapult', t: 'r', R: 18, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, TL' },
      { n: 'Laser lance (Ranged)', t: 'r', R: 6, A: '1', k: 3, S: 6, AP: -2, D: '3', kw: 'Assault' },
      { n: 'Laser lance', t: 'm', R: 0, A: '3', k: 3, S: 6, AP: -3, D: '3', kw: 'Anti-Monster 4+, Anti-Vehicle 4+, Lance' }
    ],
    'Shroud Runners': [
      { n: 'Ranger long rifle', t: 'r', R: 36, A: '1', k: 2, S: 4, AP: -1, D: '2', kw: 'PREC' },
      { n: 'Scatter laser', t: 'r', R: 36, A: '6', k: 3, S: 5, AP: 0, D: '1', kw: 'SH1' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Warlock Skyrunners': [
      { n: 'Destructor', t: 'r', R: 12, A: 'D6', k: null, S: 5, AP: -1, D: '1', kw: 'Psychic, Torrent' },
      { n: 'Twin shuriken catapult', t: 'r', R: 18, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, TL' },
      { n: 'Singing spear', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '3', kw: 'Anti-Infantry 2+, Psychic' }
    ],
    'Skyweavers': [
      { n: 'Skyweaver haywire cannon', t: 'r', R: 24, A: '2', k: 3, S: 3, AP: -1, D: '3', kw: 'Anti-Vehicle 4+, DW' },
      { n: 'Zephyrglaive', t: 'm', R: 0, A: '4', k: 3, S: 6, AP: -2, D: '2', kw: '' }
    ],
    'Wraithlord': [
      { n: 'Bright lance (x2)', t: 'r', R: 36, A: '2', k: 4, S: 12, AP: -3, D: 'D6+2', kw: '' },
      { n: 'Aeldari flamer (x2)', t: 'r', R: 12, A: '2D6', k: null, S: 4, AP: 0, D: '1', kw: 'Torrent, Ignores Cover' },
      { n: 'Ghostglaive (Strike)', t: 'm', R: 0, A: '4', k: 4, S: 10, AP: -3, D: 'D6+1', kw: '' }
    ],
    'War Walkers': [
      { n: 'Bright lance (x2)', t: 'r', R: 36, A: '2', k: 3, S: 12, AP: -3, D: 'D6+2', kw: '' },
      { n: 'War Walker feet', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Vyper': [
      { n: 'Bright lance', t: 'r', R: 36, A: '1', k: 3, S: 12, AP: -3, D: 'D6+2', kw: '' },
      { n: 'Twin shuriken catapult', t: 'r', R: 18, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault, TL' },
      { n: 'Wraithbone hull', t: 'm', R: 0, A: '3', k: 4, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Support Weapons': [
      { n: 'D-cannon', t: 'r', R: 24, A: 'D3', k: 3, S: 16, AP: -4, D: 'D6+2', kw: 'BL DW IND HV' },
      { n: 'Shuriken catapult', t: 'r', R: 18, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'Assault' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '2', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Wave Serpent': [
      { n: 'Twin bright lance', t: 'r', R: 36, A: '1', k: 3, S: 12, AP: -3, D: 'D6+2', kw: 'TL' },
      { n: 'Shuriken cannon', t: 'r', R: 24, A: '3', k: 3, S: 6, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Wraithbone hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Falcon': [
      { n: 'Pulse laser', t: 'r', R: 48, A: '3', k: 3, S: 9, AP: -2, D: 'D6', kw: '' },
      { n: 'Bright lance', t: 'r', R: 36, A: '1', k: 3, S: 12, AP: -3, D: 'D6+2', kw: '' },
      { n: 'Shuriken cannon', t: 'r', R: 24, A: '3', k: 3, S: 6, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Wraithbone hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Starweaver': [
      { n: 'Shuriken cannon (x2)', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Voidweaver': [
      { n: 'Voidweaver haywire cannon', t: 'r', R: 24, A: '3', k: 3, S: 3, AP: -1, D: '3', kw: 'Anti-Vehicle 4+, DW' },
      { n: 'Shuriken cannon (x2)', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Fire Prism': [
      { n: 'Prism cannon (Focused lances)', t: 'r', R: 60, A: '2', k: 3, S: 18, AP: -4, D: '6', kw: '' },
      { n: 'Shuriken cannon', t: 'r', R: 24, A: '3', k: 3, S: 6, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Wraithbone hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Night Spinner': [
      { n: 'Doomweaver', t: 'r', R: 48, A: 'D6+3', k: 3, S: 7, AP: 0, D: '2', kw: 'BL DW IND TL' },
      { n: 'Shuriken cannon', t: 'r', R: 24, A: '3', k: 3, S: 6, AP: -1, D: '2', kw: 'SH1' },
      { n: 'Wraithbone hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Wraithknight': [
      { n: 'Heavy wraithcannon (x2)', t: 'r', R: 36, A: '2D3', k: 3, S: 20, AP: -4, D: '2D6', kw: 'BL DW' },
      { n: 'Starcannon (x2)', t: 'r', R: 36, A: '4', k: 3, S: 8, AP: -3, D: '2', kw: '' },
      { n: 'Titanic feet', t: 'm', R: 0, A: '5', k: 3, S: 10, AP: -1, D: '2', kw: '' }
    ],
    'Crimson Hunter': [
      { n: 'Pulse laser', t: 'r', R: 48, A: '3', k: 3, S: 9, AP: -2, D: 'D6', kw: '' },
      { n: 'Bright lance (x2)', t: 'r', R: 36, A: '2', k: 3, S: 12, AP: -3, D: 'D6+2', kw: '' },
      { n: 'Wraithbone hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ],
    'Hemlock Wraithfighter': [
      { n: 'Heavy D-scythe (x2)', t: 'r', R: 18, A: '2D3', k: 4, S: 12, AP: -4, D: '2', kw: 'BL' },
      { n: 'Wraithbone hull', t: 'm', R: 0, A: '3', k: 4, S: 6, AP: 0, D: '1', kw: '' }
    ]
  };

  var INVL = {
    'Avatar of Khaine': 4,
    'Eldrad Ulthran': 4,
    'Asurmen': 4,
    'Jain Zar': 4,
    'Fuegan': 4,
    'Baharroth': 4,
    'Maugan Ra': 4,
    'Lhykhis': 4,
    'Illic Nightspear': 5,
    'Prince Yriel': 4,
    'Solitaire': 3,
    'Yvraine': 4,
    'The Visarch': 4,
    'The Yncarne': 4,
    'Autarch': 4,
    'Autarch Wayleaper': 4,
    'Autarch Skyrunner': 4,
    'Farseer': 4,
    'Farseer Skyrunner': 4,
    'Spiritseer': 4,
    'Warlock': 4,
    'Troupe Master': 4,
    'Shadowseer': 4,
    'Death Jester': 4,
    'Storm Guardians': 5,
    'Corsair Voidscarred': 4,
    'Rangers': 5,
    'Dire Avengers': 5,
    'Howling Banshees': 5,
    'Striking Scorpions': 5,
    'Fire Dragons': 5,
    'Dark Reapers': 5,
    'Swooping Hawks': 5,
    'Warp Spiders': 5,
    'Warlock Conclave': 4,
    'Troupe': 4,
    'Shining Spears': 5,
    'Shroud Runners': 5,
    'Warlock Skyrunners': 4,
    'Skyweavers': 4,
    'War Walkers': 4,
    'Wave Serpent': 5,
    'Starweaver': 4,
    'Voidweaver': 4,
    'Crimson Hunter': 5
  };

  var AB = {
    'Avatar of Khaine': [
      'Molten Form: resilient War God avatar (Feel No Pain 5+ / halves incoming damage).',
      'The Bloody-Handed (6" Aura): friendly Aeldari units within 6" add +1 to Advance and Charge rolls.'
    ],
    'Eldrad Ulthran': [
      'Diviner of Futures: generates +1 CP in your Command phase while on the battlefield.',
      'Doom (Psychic): select 1 visible enemy unit within 18"; friendly Aeldari attacks add +1 to Wound rolls against it this turn.'
    ],
    'Asurmen': [
      'Hand of Asuryan: once per battle, The Bloody Twins gain [Devastating Wounds] and [Anti-Infantry 3+].',
      'Tactical Acumen: attached Dire Avengers can make a Normal move of up to 6" after shooting.'
    ],
    'Jain Zar': [
      'Fights First. Whirling Death: attached unit can Charge after Advancing and reduces Heroic Intervention cost by 1 CP.'
    ],
    'Fuegan': [
      'Feel No Pain 5+. Burning Lance: attached Fire Dragons add +6" to the Range characteristic of their fusion weapons.'
    ],
    'Baharroth': [
      'Deep Strike. Cloudstrider: attached Swooping Hawks can return to Strategic Reserves at the end of your opponent\u2019s turn if unengaged.'
    ],
    'Maugan Ra': [
      'Harvester of Souls: while leading Dark Reapers, ranged attacks ignore Cover and Hit modifiers.'
    ],
    'Lhykhis': [
      'Deep Strike. Whispering Web: after this model hits an enemy unit, friendly Aeldari attacks against that enemy score Critical Hits on unmodified 5+ this phase!'
    ],
    'Illic Nightspear': [
      'Infiltrators, Lone Operative (grants untargetable >12" to attached Rangers).'
    ],
    'Prince Yriel': [
      'Prince of Corsairs: attached unit re-rolls Hit rolls of 1 and adds +1 OC.'
    ],
    'Solitaire': [
      'Fights First, Lone Operative, Stealth, 3+ Invulnerable Save.',
      'Blitz: once per battle in your Movement phase, add +2D6" to Move and +3 Attacks to Solitaire weapons until end of turn.'
    ],
    'Yvraine': [
      'Feel No Pain 5+. Word of the Phoenix: in your Command phase, return up to D3 destroyed bodyguard models to her attached unit.'
    ],
    'The Visarch': [
      'Wayward: models in attached unit gain Fights First.'
    ],
    'The Yncarne': [
      'Deep Strike. Inevitable Death: teleports across the battlefield where units fall, unleashing Psychic death.'
    ],
    'Autarch': [
      'Path of Command: once per battle round, reduce the CP cost of a Stratagem targeting this unit by 1 CP; generates +1 Battle Focus token if on the battlefield.'
    ],
    'Autarch Wayleaper': [
      'Deep Strike, Lone Operative (while unattached). Path of Command: -1 CP Stratagem once per battle round & +1 Battle Focus token.'
    ],
    'Autarch Skyrunner': [
      'Path of Command: -1 CP Stratagem once per battle round & +1 Battle Focus token.'
    ],
    'Farseer': [
      'Guide (Psychic): select 1 friendly Aeldari unit within 12"; it adds +1 to Hit rolls until your next Command phase.',
      'Protect (Psychic): while leading a unit, subtract 1 from incoming Wound rolls targeting this unit.'
    ],
    'Farseer Skyrunner': [
      'Guide (Psychic): select 1 friendly Aeldari unit within 12"; it adds +1 to Hit rolls until your next Command phase.'
    ],
    'Spiritseer': [
      'Spiritseer: Lone Operative while within 3" of a friendly Wraith Construct.',
      'Spirit Mark & Tears of Isha: friendly Wraith Construct within 12" gains [Sustained Hits 1] / +1 Hit; heal D3 W on a Wraith Construct (or return 1 destroyed Wraithguard/Wraithblade model).'
    ],
    'Troupe Master': [
      'Choreographer of War: attached Troupe gains [Devastating Wounds] in melee and can re-roll Charge rolls.'
    ],
    'Shadowseer': [
      'Fog of Dreams: models in attached unit have Stealth and enemy ranged attacks cannot target this unit from beyond 18".'
    ],
    'Death Jester': [
      'Lone Operative. Cruel Amusement: choose [Sustained Hits 3], [Ignores Cover], or [Precision] each time this model shoots.'
    ],
    'Guardian Defenders': [
      'Fleet of Foot: can perform the Fade Back Agile Manoeuvre without spending a Battle Focus token.',
      'Heavy Weapon Platform: may swap Shuriken Cannon for a Bright Lance, Missile Launcher, Scatter Laser, or Starcannon.'
    ],
    'Storm Guardians': [
      'Stormblades: sticky objectives (controlled Objectives remain secured after moving away). Serpent\u2019s Scale Platform grants 5+ Invulnerable Save.'
    ],
    'Corsair Voidreavers': [
      'Scouts 7". Reavers of the Void: re-roll Hit rolls of 1 (re-roll ALL Hit rolls if the target is within range of an Objective Marker).'
    ],
    'Rangers': [
      'Infiltrators, Stealth. Path of the Outcast: reactive D6" Normal move when an enemy ends a move within 8".'
    ],
    'Dire Avengers': [
      'Defence Tactics: Fire Overwatch hits on unmodified 5+ (or 4+ while within range of a controlled Objective).',
      'Bladestorm: ranged weapons gain [Sustained Hits 1] against targets within half range (9").'
    ],
    'Howling Banshees': [
      'Fights First. Acrobatic: eligible to declare a Charge in a turn in which this unit Advanced.'
    ],
    'Striking Scorpions': [
      'Infiltrators, Scouts 7", Stealth.'
    ],
    'Fire Dragons': [
      'Assured Destruction: re-roll Hit rolls of 1 and Wound rolls of 1 (re-roll ALL Wound rolls within half range) against Monster and Vehicle units.'
    ],
    'Dark Reapers': [
      'Inescapable Accuracy: ignore any or all modifiers to ranged Hit rolls and Ballistic Skill.'
    ],
    'Swooping Hawks': [
      'Deep Strike. Skyleap: may return to Strategic Reserves at end of opponent\u2019s turn if unengaged.'
    ],
    'Warp Spiders': [
      'Deep Strike. Flickerjump: in your Movement phase, this unit may make a 24" Flickerjump move (cannot declare a Charge that turn).'
    ],
    'Wraithguard': [
      'War Construct: devastating short-range anti-tank Wraithcannons or Torrent D-scythes.'
    ],
    'Wraithblades': [
      'MaliciousVengeance: heavy Wraithbone melee shock troops (swap Ghostswords for Ghostaxe & Forceshield 4+ Invulnerable Save).'
    ],
    'Troupe': [
      'Dance of Death: melee weapons add +1 to Wound rolls on the turn this unit makes a Charge move.'
    ],
    'Windriders': [
      'Swift Demise: ranged attacks re-roll Hit rolls of 1 (re-roll ALL Hit rolls against enemies within range of an Objective).'
    ],
    'Shining Spears': [
      'Shimmer Shield & Expert Riders: subtract 1 from incoming ranged Hit rolls; ignores terrain/vertical penalties.'
    ],
    'Shroud Runners': [
      'Scouts 9", Stealth. Target Acquisition: mark 1 visible enemy unit in your Shooting phase; it loses Benefit of Cover against friendly Aeldari attacks.'
    ],
    'War Walkers': [
      'Scouts 9", Power Field (4+ Invuln & -1 to incoming ranged Wound rolls). Scout Vehicle: enemy units hit suffer +1 AP from friendly Aeldari attacks this phase.'
    ],
    'Wave Serpent': [
      'Carries 12 Asuryani Infantry models (Wraithguard & Wraithblades take 2 slots). Wave Serpent Shield: subtract 1 from incoming Wound rolls when S > T.'
    ],
    'Falcon': [
      'Deep Strike. Carries 6 Asuryani Infantry models. Fire Support: units disembarking this turn re-roll Wound rolls!'
    ],
    'Starweaver': [
      'Carries 6 Harlequins Infantry models. Firing Deck 6.'
    ],
    'Fire Prism': [
      'Crystal Matrix: re-roll 1 Hit roll and 1 Wound roll (modeled as re-roll Hit 1s & Wound 1s) when firing its Prism Cannon; Linked Fire ignores LoS via another Fire Prism.'
    ],
    'Night Spinner': [
      'Monofilament Web: enemy Infantry units hit by the Doomweaver are Shaken (-2" Move and -2 to Charge rolls until next turn).'
    ],
    'Wraithknight': [
      'Agile Wraithbone Construct: towering Wraith colossus.'
    ],
    'Crimson Hunter': [
      'Skyhunter: +1 to Hit and +1 to Wound against targets that can Fly.'
    ]
  };

  var DB = {
    'Aspect Host': 'Path of the Warrior (3 DP): Each time an Aspect Warriors or Avatar of Khaine unit is selected to Shoot or Fight, re-roll Hit rolls of 1 or re-roll Wound rolls of 1.',
    'Warhost': 'Martial Grace (2 DP): Gain +1 Battle Focus token each Battle Round. Swift as the Wind grants an extra +1" Move (+3" total), and add +1 to D6 Agile Manoeuvre rolls.',
    'Windrider Host': 'Ride the Wind (2 DP): Asuryani Mounted and Vyper units have Deep Strike / Round 1 Reserves ingress and re-roll Hit rolls of 1 on ranged attacks.',
    'Spirit Conclave': 'Shepherds of the Dead (2 DP): Wraithguard and Wraithblades gain Battleline. Wraith Construct units within 12" of a friendly Psyker gain +1 to Hit (and +1 to Wound against Vengeful Dead marked foes).',
    'Seer Council': 'Strands of Fate & Unerring Strike (2 DP): Friendly Asuryani units within 9" of a friendly Psyker re-roll Hit rolls of 1; Psyker models add +1 to Wound rolls with Psychic weapons.',
    'Guardian Battlehost': 'Defenders of Fate (2 DP): Guardians, Dire Avengers, and Support Weapons add +1 to Hit rolls while on an Objective or targeting an enemy on an Objective.',
    'Ghosts of the Webway': 'Acrobatic Onslaught & Travelling Players (2 DP): Troupe units gain Battleline and +1 OC (OC 2); Harlequins models can move through enemy models and re-roll Charge rolls of 1.',
    "Serpent's Brood": 'Boons of the Brood & Travelling Players (2 DP): Troupe units gain Battleline and +1 OC. Harlequins Mounted/Vehicle weapons have [Sustained Hits 1], and Harlequins disembarking from a Transport gain [Sustained Hits 1] this turn.',
    'Devoted of Ynnead': 'Strength from Death (2 DP): Friendly Aeldari units add +1 to Hit if Below Starting Strength (or after a friendly unit fell this turn), and +1 to Wound if Below Half-strength.',
    'Corsair Coterie': 'Opportunistic Raiders (2 DP): Corsair Voidreavers gain Battleline; Anhrathe (Corsair) attacks improve AP by 1 against targets on Objectives.',
    'Eldritch Raiders': "Yriel's Own (2 DP): Friendly Aeldari units are eligible to declare a Charge in a turn in which they Advanced.",
    'Armoured Warhost': 'Skilled Crews (1 DP): Ranged weapons on Aeldari Vehicle models have [Assault], and Aeldari Vehicle Fly units can re-roll Advance rolls.',
    'Path of the Outcast': 'Far-Reaching Doom (1 DP): Friendly Rangers and Shroud Runners extend detection range (+6" vs Hidden), re-roll Wound rolls of 1, and improve AP by 1 beyond 12".',
    'Fateful Performance': 'Fateful Performance (1 DP, Acrobatic): Friendly Harlequins units gain [Lance] (+1 to Wound on Charge) and re-roll melee Hit rolls of 1 (cannot be taken with another Acrobatic detachment).',
    'Twilight Flickers': 'Dance of Distortion (1 DP, Acrobatic): Friendly Harlequins units have Stealth (cannot be taken with another Acrobatic detachment).'
  };

  var DET = {
    'Aspect Host': 'Path of the Warrior',
    'Warhost': 'Martial Grace',
    'Windrider Host': 'Ride the Wind',
    'Spirit Conclave': 'Shepherds of the Dead',
    'Seer Council': 'Strands of Fate',
    'Guardian Battlehost': 'Defenders of Fate',
    'Ghosts of the Webway': 'Acrobatic Onslaught',
    "Serpent's Brood": 'Boons of the Brood',
    'Devoted of Ynnead': 'Strength from Death',
    'Corsair Coterie': 'Opportunistic Raiders',
    'Eldritch Raiders': "Yriel's Own",
    'Armoured Warhost': 'Skilled Crews',
    'Path of the Outcast': 'Far-Reaching Doom',
    'Fateful Performance': 'Fateful Performance',
    'Twilight Flickers': 'Dance of Distortion'
  };

  // Verified 11th Edition Detachment Point (DP) costs (Wahapedia 11e / Aeldari Faction Pack)
  var DPC = {
    'Aspect Host': 3,
    'Warhost': 2,
    'Windrider Host': 2,
    'Spirit Conclave': 2,
    'Seer Council': 2,
    'Guardian Battlehost': 2,
    'Ghosts of the Webway': 2,
    "Serpent's Brood": 2,
    'Devoted of Ynnead': 2,
    'Corsair Coterie': 2,
    'Eldritch Raiders': 2,
    'Armoured Warhost': 1,
    'Path of the Outcast': 1,
    'Fateful Performance': 1,
    'Twilight Flickers': 1
  };

  var EPIC = {
    'Avatar of Khaine': [],
    'Eldrad Ulthran': ['Guardian Defenders', 'Storm Guardians', 'Warlock Conclave'],
    'Asurmen': ['Dire Avengers'],
    'Jain Zar': ['Howling Banshees'],
    'Fuegan': ['Fire Dragons'],
    'Baharroth': ['Swooping Hawks'],
    'Maugan Ra': ['Dark Reapers'],
    'Lhykhis': ['Warp Spiders'],
    'Illic Nightspear': ['Rangers'],
    'Prince Yriel': ['Corsair Voidreavers', 'Corsair Voidscarred', 'Guardian Defenders', 'Storm Guardians'],
    'Solitaire': [],
    'Yvraine': ['Corsair Voidreavers', 'Corsair Voidscarred', 'Guardian Defenders', 'Storm Guardians', 'Troupe'],
    'The Visarch': ['Corsair Voidreavers', 'Corsair Voidscarred', 'Guardian Defenders', 'Storm Guardians', 'Troupe'],
    'The Yncarne': [],
    'Autarch': ['Guardian Defenders', 'Storm Guardians', 'Dire Avengers', 'Howling Banshees', 'Striking Scorpions', 'Fire Dragons', 'Dark Reapers'],
    'Autarch Wayleaper': ['Swooping Hawks', 'Warp Spiders'],
    'Autarch Skyrunner': ['Windriders', 'Shining Spears'],
    'Farseer': ['Guardian Defenders', 'Storm Guardians', 'Warlock Conclave'],
    'Farseer Skyrunner': ['Windriders', 'Warlock Skyrunners'],
    'Spiritseer': ['Wraithguard', 'Wraithblades'],
    'Warlock': ['Guardian Defenders', 'Storm Guardians'],
    'Troupe Master': ['Troupe'],
    'Shadowseer': ['Troupe'],
    'Death Jester': []
  };

  var MAXM = {
    'Corsair Voidreavers': 2,
    'Corsair Voidscarred': 2,
    'Rangers': 2,
    'Dire Avengers': 2,
    'Howling Banshees': 2,
    'Striking Scorpions': 2,
    'Fire Dragons': 2,
    'Dark Reapers': 2,
    'Swooping Hawks': 2,
    'Warp Spiders': 2,
    'Wraithguard': 2,
    'Wraithblades': 2,
    'Warlock Conclave': 2,
    'Troupe': 2,
    'Windriders': 2,
    'Shining Spears': 2,
    'Shroud Runners': 2,
    'Warlock Skyrunners': 2,
    'Skyweavers': 2,
    'War Walkers': 2
  };

  var SZ = {
    'Corsair Voidreavers': [[5, 65], [10, 130]],
    'Corsair Voidscarred': [[5, 90], [10, 180]],
    'Rangers': [[5, 55], [10, 110]],
    'Dire Avengers': [[5, 80], [10, 150]],
    'Howling Banshees': [[5, 90], [10, 180]],
    'Striking Scorpions': [[5, 85], [10, 170]],
    'Fire Dragons': [[5, 120], [10, 220]],
    'Dark Reapers': [[5, 90], [10, 180]],
    'Swooping Hawks': [[5, 85], [10, 170]],
    'Warp Spiders': [[5, 95], [10, 190]],
    'Wraithguard': [[5, 160], [10, 320]],
    'Wraithblades': [[5, 150], [10, 300]],
    'Warlock Conclave': [[2, 55], [4, 110]],
    'Troupe': [[5, 75], [6, 90], [11, 175], [12, 180]],
    'Windriders': [[3, 80], [6, 160]],
    'Shining Spears': [[3, 110], [6, 220]],
    'Shroud Runners': [[3, 80], [6, 160]],
    'Warlock Skyrunners': [[1, 55], [2, 110]],
    'Skyweavers': [[2, 80], [4, 160]],
    'War Walkers': [[1, 85], [2, 170]]
  };

  var ALT = {
    'Avatar of Khaine': {
      sq: [
        {
          n: 'The Wailing Doom (Sweep melee profile)',
          rep: ['The Wailing Doom (Strike)'],
          w: ['The Wailing Doom (Sweep)|m||12|2|8|-2|2|']
        }
      ]
    },
    'Guardian Defenders': {
      md: [
        {
          g: 'Heavy Weapon Platform (1 per squad)',
          cap: 1,
          o: [
            { n: 'Bright lance', slot: 'r', w: ['Bright lance|r|36|1|3|12|-3|D6+2|'] },
            { n: 'Shuriken cannon', slot: 'r', w: ['Shuriken cannon|r|24|3|3|6|-1|2|SH1'] },
            { n: 'Starcannon', slot: 'r', w: ['Starcannon|r|36|2|3|8|-3|2|'] },
            { n: 'Scatter laser', slot: 'r', w: ['Scatter laser|r|36|6|3|5|0|1|SH1'] },
            { n: 'Aeldari missile launcher', slot: 'r', w: ['Aeldari missile launcher (Starshot)|r|48|1|3|10|-2|D6|'] }
          ]
        }
      ]
    },
    'Storm Guardians': {
      md: [
        {
          g: 'Fusion guns (up to 2 per squad)',
          cap: 2,
          o: [{ n: 'Guardian fusion gun', slot: 'r', w: ['Guardian fusion gun|r|12|1|3|8|-4|D6|Assault, Melta 2'] }]
        },
        {
          g: 'Flamers (up to 2 per squad)',
          cap: 2,
          o: [{ n: 'Aeldari flamer', slot: 'r', w: ['Aeldari flamer|r|12|D6|?|4|0|1|Assault, Torrent, Ignores Cover'] }]
        },
        {
          g: 'Power swords (up to 2 per squad)',
          cap: 2,
          o: [{ n: 'Aeldari power sword', slot: 'm', w: ['Aeldari power sword|m||2|3|4|-2|1|'] }]
        }
      ]
    },
    'Corsair Voidreavers': {
      sq: [
        {
          n: 'Shuriken rifles & Close combat weapons',
          rep: ['Shuriken pistol', 'Aeldari power sword'],
          w: ['Shuriken rifle|r|24|2|3|4|-1|1|Assault, RF', 'Close combat weapon|m||2|3|3|0|1|']
        }
      ],
      md: [
        {
          g: 'Special weapon (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Corsair blaster', slot: 'r', w: ['Corsair blaster|r|18|1|3|8|-4|D6+1|Assault'] },
            { n: 'Shredder', slot: 'r', w: ['Shredder|r|18|D6|?|6|0|1|Assault, Torrent'] }
          ]
        }
      ]
    },
    'Fire Dragons': {
      md: [
        {
          g: 'Fire Dragon Exarch weapon (1 per squad)',
          cap: 1,
          o: [
            { n: 'Firepike (18" Range, Melta 3)', slot: 'r', w: ['Firepike|r|18|1|3|12|-4|D6|Assault, Melta 3'] },
            { n: "Dragon's breath flamer", slot: 'r', w: ["Dragon's breath flamer|r|12|D6+2|?|6|-2|1|Assault, Torrent, Ignores Cover"] }
          ]
        }
      ]
    },
    'Howling Banshees': {
      md: [
        {
          g: 'Howling Banshee Exarch weapon (1 per squad)',
          cap: 1,
          o: [
            { n: 'Executioner', slot: 'm', w: ['Executioner|m||3|2|6|-3|3|AT'] },
            { n: 'Mirrorswords', slot: 'rm', w: ['Mirrorswords|m||4|2|4|-2|2|AT, SH1'] }
          ]
        }
      ]
    },
    'Striking Scorpions': {
      md: [
        {
          g: 'Striking Scorpion Exarch weapon (1 per squad)',
          cap: 1,
          o: [
            { n: 'Biting blade', slot: 'm', w: ['Biting blade|m||5|2|6|-2|2|SH1 DW'] },
            { n: "Scorpion's claw & chainsword", slot: 'rm', w: ["Scorpion's claw|m||3|2|8|-2|2|DW"] }
          ]
        }
      ]
    },
    'Wraithguard': {
      sq: [
        {
          n: 'D-scythes (12" Torrent S10 AP-4)',
          rep: ['Wraithcannon'],
          w: ['D-scythe|r|12|D6|?|7|-3|1|Torrent, DW']
        }
      ]
    },
    'Wraithblades': {
      sq: [
        {
          n: 'Ghostaxe & Forceshield (4+ Invuln)',
          rep: ['Ghostswords'],
          w: ['Ghostaxe|m||3|4|7|-2|2|']
        }
      ]
    },
    'Troupe': {
      md: [
        {
          g: 'Fusion pistols (up to 2 per 5 models)',
          cap: 2,
          o: [{ n: 'Fusion pistol', slot: 'r', w: ['Fusion pistol|r|6|1|3|8|-4|D6|Assault, PIS, Melta 2'] }]
        },
        {
          g: 'Neuro disruptors (up to 2 per 5 models)',
          cap: 2,
          o: [{ n: 'Neuro disruptor', slot: 'r', w: ['Neuro disruptor|r|12|1|3|4|-2|1|Anti-Infantry 2+, Assault, PIS'] }]
        }
      ]
    },
    'Windriders': {
      sq: [
        {
          n: 'Scatter lasers (6 shots SH1)',
          rep: ['Shuriken cannon'],
          w: ['Scatter laser|r|36|6|3|5|0|1|SH1']
        },
        {
          n: 'Twin shuriken catapults (Assault TL)',
          rep: ['Shuriken cannon'],
          w: ['Twin shuriken catapult|r|18|2|3|4|-1|1|Assault, TL']
        }
      ]
    },
    'Support Weapons': {
      sq: [
        {
          n: 'Shadow weaver (48" Indirect)',
          rep: ['D-cannon'],
          w: ['Shadow weaver|r|48|D6+2|3|6|-1|1|BL DW IND HV']
        },
        {
          n: 'Vibro cannon (48" Direct)',
          rep: ['D-cannon'],
          w: ['Vibro cannon|r|48|D3+1|3|8|-1|2|BL HV']
        }
      ]
    },
    'Wave Serpent': {
      sq: [
        {
          n: 'Twin shuriken cannon',
          rep: ['Twin bright lance'],
          w: ['Twin shuriken cannon|r|24|3|3|6|-1|2|SH1 TL']
        },
        {
          n: 'Twin starcannon',
          rep: ['Twin bright lance'],
          w: ['Twin starcannon|r|36|2|3|8|-3|2|TL']
        }
      ]
    },
    'Fire Prism': {
      sq: [
        {
          n: 'Prism cannon — Dispersed pulse (Blast anti-infantry)',
          rep: ['Prism cannon (Focused lances)'],
          w: ['Prism cannon (Dispersed pulse)|r|60|2D6|3|6|-1|2|BL']
        }
      ]
    },
    'Voidweaver': {
      sq: [
        {
          n: 'Prismatic cannon (Focused lance)',
          rep: ['Voidweaver haywire cannon'],
          w: ['Prismatic cannon (Focused)|r|36|2', 'Prismatic cannon|r|36|2|3|12|-3|4|'].slice(1)
        }
      ]
    },
    'Wraithknight': {
      sq: [
        {
          n: 'Titanic ghostglaive & Scattershield (4+ Invuln)',
          rep: ['Heavy wraithcannon (x2)'],
          w: [
            'Titanic ghostglaive (Strike)|m||5|3|16|-4|D6+2|DW',
            'Titanic ghostglaive (Sweep)|m||15|3|8|-2|2|'
          ]
        }
      ]
    }
  };

  var CAP = {
    'Wave Serpent': 12,
    'Falcon': 6,
    'Starweaver': 6
  };

  var FDECK = {
    'Starweaver': 6
  };

  var V_DIM = {
    'Wave Serpent': { l: 5.5, w: 4.0 },
    'Falcon': { l: 5.3, w: 3.8 },
    'Fire Prism': { l: 5.5, w: 3.8 },
    'Night Spinner': { l: 5.3, w: 3.8 },
    'Starweaver': { l: 4.3, w: 2.8 },
    'Voidweaver': { l: 4.3, w: 2.8 },
    'Crimson Hunter': { l: 6.2, w: 5.8 },
    'Hemlock Wraithfighter': { l: 6.2, w: 5.8 }
  };

  var DEEP_STRIKE = [
    'Baharroth',
    'Lhykhis',
    'The Yncarne',
    'Autarch Wayleaper',
    'Swooping Hawks',
    'Warp Spiders',
    'Falcon'
  ];

  var INFILTRATORS = [
    'Illic Nightspear',
    'Rangers',
    'Striking Scorpions'
  ];

  var SCOUTS = {
    'Corsair Voidreavers': 7,
    'Striking Scorpions': 7,
    'Shroud Runners': 9,
    'War Walkers': 9
  };

  var FNP = {
    'Avatar of Khaine': 5,
    'Fuegan': 5,
    'Yvraine': 5
  };

  var ROLES = {
    screen: ['Guardian Defenders', 'Storm Guardians', 'Rangers', 'Corsair Voidreavers', 'Shroud Runners'],
    artillery: ['Support Weapons', 'Night Spinner'],
    gunline: [
      'Eldrad Ulthran', 'Maugan Ra', 'Illic Nightspear', 'Farseer', 'Farseer Skyrunner', 'Spiritseer', 'Death Jester',
      'Dire Avengers', 'Fire Dragons', 'Dark Reapers', 'Swooping Hawks', 'Warp Spiders', 'Wraithguard',
      'Windriders', 'War Walkers', 'Vyper', 'Voidweaver', 'Fire Prism', 'Crimson Hunter', 'Hemlock Wraithfighter'
    ]
  };

  var AI_ROLE = {
    'Avatar of Khaine': 'melee',
    'Eldrad Ulthran': 'gunline',
    'Asurmen': 'hybrid',
    'Jain Zar': 'melee',
    'Fuegan': 'gunline',
    'Baharroth': 'gunline',
    'Maugan Ra': 'gunline',
    'Lhykhis': 'hybrid',
    'Illic Nightspear': 'gunline',
    'Prince Yriel': 'melee',
    'Solitaire': 'melee',
    'Yvraine': 'hybrid',
    'The Visarch': 'melee',
    'The Yncarne': 'melee',
    'Autarch': 'hybrid',
    'Autarch Wayleaper': 'hybrid',
    'Autarch Skyrunner': 'hybrid',
    'Farseer': 'gunline',
    'Farseer Skyrunner': 'gunline',
    'Spiritseer': 'gunline',
    'Warlock': 'gunline',
    'Troupe Master': 'melee',
    'Shadowseer': 'hybrid',
    'Death Jester': 'gunline',
    'Guardian Defenders': 'screen',
    'Storm Guardians': 'screen',
    'Corsair Voidreavers': 'screen',
    'Corsair Voidscarred': 'hybrid',
    'Rangers': 'screen',
    'Dire Avengers': 'gunline',
    'Howling Banshees': 'melee',
    'Striking Scorpions': 'melee',
    'Fire Dragons': 'gunline',
    'Dark Reapers': 'gunline',
    'Swooping Hawks': 'gunline',
    'Warp Spiders': 'gunline',
    'Wraithguard': 'gunline',
    'Wraithblades': 'melee',
    'Warlock Conclave': 'hybrid',
    'Troupe': 'melee',
    'Windriders': 'gunline',
    'Shining Spears': 'melee',
    'Shroud Runners': 'screen',
    'Warlock Skyrunners': 'gunline',
    'Skyweavers': 'hybrid',
    'Wraithlord': 'hybrid',
    'War Walkers': 'gunline',
    'Vyper': 'gunline',
    'Support Weapons': 'artillery',
    'Wave Serpent': 'transport',
    'Falcon': 'transport',
    'Starweaver': 'transport',
    'Voidweaver': 'gunline',
    'Fire Prism': 'gunline',
    'Night Spinner': 'artillery',
    'Wraithknight': 'hybrid',
    'Crimson Hunter': 'aircraft',
    'Hemlock Wraithfighter': 'aircraft'
  };

  var ARMYRULE = {
    t: 'Battle Focus & Agile Manoeuvres',
    d: 'At the start of each Battle Round, receive Battle Focus tokens (2 at 500\u20131000 pts, 4 at 2000 pts; +1 in Warhost, +1 with an Autarch on the table). Spend 1 token when triggered to perform an Agile Manoeuvre; unspent tokens expire at the end of the round.',
    l: [
      ['Swift as the Wind', '+2" Move (+3" in Warhost) when selected to make a Normal, Advance, or Fall Back move.'],
      ['Flitting Shadows', 'Enemy units cannot use Fire Overwatch against this unit until end of turn.'],
      ['Star Engines', 'Vehicle ranged weapons gain [Assault] when Advancing until end of turn.'],
      ['Sudden Strike', 'Charging unit increases Pile-in and Consolidation range from 3" to 6" until end of turn.']
    ]
  };

  /* ---- Helpers ---- */

  function aeldariRadius(kw, nm) {
    var n = String(nm || '');
    if (n === 'Wraithknight') return 2.65;
    if (n === 'Avatar of Khaine') return 1.57; // 80mm
    if (n === 'Wraithlord' || n === 'War Walkers' || n === 'Vyper' || n === 'The Yncarne') return 1.18; // 60mm
    if (n === 'Support Weapons') return 0.98; // 50mm
    if (/^(Wraithguard|Wraithblades|Asurmen|Jain Zar|Fuegan|Baharroth|Maugan Ra|Lhykhis)$/.test(n)) return 0.79; // 40mm
    if (/Mounted/i.test(kw || '')) return 1.18;
    if (/Character/i.test(kw || '') && !/Harlequins/i.test(kw || '')) return 0.63; // 32mm
    return 0.56; // 28.5mm Aeldari Infantry
  }

  function getMaxBattleFocusTokens(pIdx, ctx) {
    var pts = (ctx && ctx.cfg && +ctx.cfg.points) || 1000;
    var base = pts >= 3000 ? 6 : (pts >= 2000 ? 4 : 2);
    var side = ctx && ctx.arm && ctx.arm[pIdx];
    if (U.hasDet(side, 'Warhost')) base += 1;
    var units = (ctx && ctx.units) || [];
    var hasAutarch = units.some(function (u) {
      if (!u || u.p !== pIdx) return false;
      if (!AUTARCH_RE.test(u.name || '') && !AUTARCH_RE.test(u.ldr || '')) return false;
      if (u.status === 'placed' && (u.models || []).length) return true;
      return u.status === 'embarked' && units.some(function (tr) { return tr.id === u.inT && tr.status === 'placed'; });
    });
    if (hasAutarch) base += 1;
    return base;
  }

  function canUnitUseBattleFocus(u, ctx) {
    if (!u) return false;
    var kw = u.kw || '';
    if (/\bWraith Construct\b/i.test(kw)) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'aeldari') && U.hasDet(side, 'Spirit Conclave') &&
        U.hasFriendlyWithin(u, 12, function (z) { return /\bPsyker\b/i.test(z.kw || ''); }, ctx, true);
    }
    return /\b(Asuryani|Anhrathe)\b/i.test(kw);
  }

  function anyAutarchUsedStratThisRound(pIdx, round, ctx) {
    var su = (ctx && ctx.su) || {};
    var units = (ctx && ctx.units) || [];
    var autIds = units
      .filter(function (z) { return z && z.p === pIdx && (AUTARCH_RE.test(z.name || '') || AUTARCH_RE.test(z.ldr || '')); })
      .map(function (z) { return z.id; });
    if (!autIds.length) return false;
    var prefix = pIdx + '|' + round + '|';
    return Object.keys(su).some(function (k) {
      if (k.indexOf(prefix) !== 0) return false;
      return autIds.some(function (aid) { return k.slice(-('|U|' + aid).length) === ('|U|' + aid); });
    });
  }

  function disembarkedThisTurn(u, ctx) {
    if (!u) return false;
    var r = U.roundOf(ctx);
    var idx = (ctx && (ctx.idx != null ? ctx.idx : (ctx.bt && ctx.bt.idx))) || 0;
    var tn = r * 2 + idx;
    return !!(u.dis || (u.dt != null && u.dt === tn) || (u.mv && /Disembark/i.test(u.mv.type || '')));
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    getMaxBattleFocusTokens: getMaxBattleFocusTokens,
    canUnitUseBattleFocus: canUnitUseBattleFocus,

    hasDeepStrike: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'aeldari') && U.hasDet(side, 'Windrider Host') &&
        (/\bMounted\b/i.test(u.kw || '') || u.name === 'Vyper') && /\bAsuryani\b/i.test(u.kw || '');
    },

    onMoveMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'aeldari')) return 0;
      var bonus = 0;
      var tNo = U.tNo(ctx);
      if (u.bfSwiftTurn === tNo) {
        bonus += U.hasDet(side, 'Warhost') ? 3 : 2;
      }
      if (u.name === 'Warp Spiders' && u.flickerTurn === tNo) {
        bonus += 12; // 24" total Flickerjump
      }
      if (u.name === 'Solitaire' && u.blitzTurn === tNo) {
        bonus += (u.blitzMove || 7);
      }
      return bonus;
    },

    onAdvanceMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      if (u.name === 'Jain Zar' || u.ldr === 'Jain Zar') return 3; // Supernatural Speed
      return U.hasFriendlyWithin(u, 6, 'Avatar of Khaine', ctx, false) ? 1 : 0;
    },

    onChargeMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      return U.hasFriendlyWithin(u, 6, 'Avatar of Khaine', ctx, false) ? 1 : 0;
    },

    canAdvanceReroll: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'aeldari') && U.hasDet(side, 'Armoured Warhost') &&
        /\bVehicle\b/i.test(u.kw || '') && /\bFly\b/i.test(u.kw || '');
    },

    canShootAfterAdvance: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'aeldari')) return false;
      var tNo = U.tNo(ctx);
      if (u.bfStarTurn === tNo && /\bVehicle\b/i.test(u.kw || '')) return true;
      if (U.hasDet(side, 'Armoured Warhost') && /\bVehicle\b/i.test(u.kw || '')) return true;
      return false;
    },

    canChargeAfterAdvance: function (u, ctx) {
      if (!u) return false;
      if (u.name === 'Warp Spiders' && ctx && u.flickerTurn === U.tNo(ctx)) return false;
      if (u.name === 'Howling Banshees' || U.hasUnitOrLeader(u, 'Jain Zar')) return true;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'aeldari') && U.hasDet(side, 'Eldritch Raiders');
    },

    canChargeReroll: function (u, ctx) {
      if (!u) return false;
      if (U.hasUnitOrLeader(u, 'Troupe Master')) return true;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'aeldari') && U.hasDet(side, 'Ghosts of the Webway') && /\bHarlequins\b/i.test(u.kw || '');
    },

    canMoveThroughEnemies: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'aeldari') && U.hasDet(side, 'Ghosts of the Webway') && /\bHarlequins\b/i.test(u.kw || '');
    },

    canShockDisembark: function (transport, ctx) {
      if (!transport || !ctx) return false;
      var side = ctx.arm && ctx.arm[transport.p];
      return U.isFaction(side, 'aeldari') && U.hasDet(side, 'Armoured Warhost');
    },

    hasFightsFirst: function (u) {
      if (!u) return false;
      return u.name === 'Howling Banshees' || U.hasUnitOrLeader(u, 'Jain Zar') ||
        u.name === 'Solitaire' || U.hasUnitOrLeader(u, 'The Visarch');
    },

    // Sudden Strike Agile Manoeuvre: 6" Pile-in & Consolidation!
    onPileLimit: function (u, ctx) {
      if (!u || !ctx) return 3;
      return u.bfSuddenTurn === U.tNo(ctx) ? 6 : 3;
    },

    canEmbark: function (u, transport) {
      if (!u || !transport || !/Infantry/i.test(u.kw || '')) return false;
      if (transport.name === 'Starweaver') {
        return /\bHarlequins\b/i.test(u.kw || '') && u.name !== 'Solitaire';
      }
      if (transport.name === 'Falcon') {
        return /\b(Asuryani|Anhrathe|Ynnari)\b/i.test(u.kw || '') && !/Wraith Construct|Jump Pack/i.test(u.kw || '') && (u.models ? u.models.length <= 6 : u.n <= 6);
      }
      if (transport.name === 'Wave Serpent') {
        if (/Wraith Construct/i.test(u.kw || '')) return (u.models ? u.models.length : u.n) <= 6; // Wraiths take 2 slots
        return /\b(Asuryani|Anhrathe|Ynnari|Harlequins)\b/i.test(u.kw || '');
      }
      return false;
    },

    onTargetOcMod: function (u, oc, ctx) {
      if (!u || oc <= 0 || !ctx) return oc;
      var val = oc;
      var side = ctx.arm && ctx.arm[u.p];
      if (U.isFaction(side, 'aeldari')) {
        if (u.name === 'Troupe' && (U.hasDet(side, 'Ghosts of the Webway') || U.hasDet(side, "Serpent's Brood"))) {
          val += 1;
        }
        if (U.hasUnitOrLeader(u, 'Prince Yriel') && u.name !== 'Prince Yriel') {
          val += 1;
        }
      }
      return val;
    },

    onFnpMod: function (u) {
      if (!u) return null;
      if (u.name === 'The Yncarne') return 5;
      if (u.name === 'Wraithblades' && /Forceshield/i.test(u.loadout || '')) return null; // 4++ Invuln handled in onAttackMod
      return null;
    },

    onTargetRangeCap: function (u, t, w, ctx) {
      if (!t || !ctx) return null;
      if ((t.name === 'Solitaire' || t.name === 'Death Jester') && !t.ldr) return 12;
      if (t.name === 'Autarch Wayleaper' && !t.ldr) return 12;
      if (U.hasUnitOrLeader(t, 'Illic Nightspear')) return 12;
      if (t.name === 'Spiritseer' && !t.ldr &&
          U.hasFriendlyWithin(t, 3, function (w0) { return /\bWraith Construct\b/i.test(w0.kw || ''); }, ctx, false)) {
        return 12;
      }
      if (U.hasUnitOrLeader(t, 'Shadowseer')) return 18;
      return null;
    },

    // Flitting Shadows Agile Manoeuvre: blocks Fire Overwatch!
    canTarget: function (u, t, w, d, ctx) {
      if (!u || !t || !ctx) return true;
      var tNo = U.tNo(ctx);
      if (t.bfFlittingTurn === tNo && ctx.phase === 'Movement' && ctx.ap != null && u.p !== ctx.ap) {
        return false;
      }
      return true;
    },

    onStickyObjective: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'aeldari') && u && u.name === 'Storm Guardians' && !u.bs
        ? 'Stormblades (Storm Guardians)'
        : '';
    },

    // Autarch Path of Command (-1 CP once/round) & Jain Zar Whirling Death (-1 CP Heroic Intervention)
    onStratCost: function (u, stratId, baseCost, ctx) {
      if (!u || !ctx) return baseCost;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'aeldari')) return baseCost;
      var round = U.roundOf(ctx);
      if ((AUTARCH_RE.test(u.name || '') || AUTARCH_RE.test(u.ldr || '')) && !anyAutarchUsedStratThisRound(u.p, round, ctx)) {
        return Math.max(0, baseCost - 1);
      }
      if (stratId === 'hi' && U.hasUnitOrLeader(u, 'Jain Zar') && !u.freeStratUsed) {
        return Math.max(0, baseCost - 1);
      }
      return baseCost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uAE = U.isFaction(uSide, 'aeldari');
      var tAE = U.isFaction(tSide, 'aeldari');
      if (!uAE && !tAE && t.eldradDoomTurn == null && t.shroudStripTurn == null && t.walkerApTurn == null && t.lhykhisWebTurn == null) {
        return R;
      }

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var tNo = U.tNo(ctx);
      var dmin = U.unitDist(u, t, ctx);

      if (uAE) {
        var uKw = u.kw || '';
        var wKw = w.kw || '';
        var isAspect = /\bAspect Warriors\b/i.test(uKw) || u.name === 'Avatar of Khaine';
        var isWraith = /\bWraith Construct\b/i.test(uKw);
        var isHarl = /\bHarlequins\b/i.test(uKw);
        var isCorsair = /\bAnhrathe\b/i.test(uKw);

        // Built-in Twin-linked & Lance handling for Aeldari weapons
        if (/\bTL\b/.test(wKw)) {
          S.wra = true;
          S.cw.push(['ok', 'Twin-linked: re-roll Wound rolls.']);
        }
        if (me && u.chg && /\bLance\b/i.test(wKw)) {
          S.wm += 1;
          S.cw.push(['ok', 'Lance: +1 to Wound rolls on the charge.']);
        }

        // Dire Avengers: Defence Tactics (Fire Overwatch on 5+, or 4+ on controlled Objective) & Bladestorm (SH1 within 9")
        if (sh && u.name === 'Dire Avengers') {
          if (S.ow) {
            var onObjDA = U.unitOnObj(u, ctx);
            S.owMin = onObjDA ? 4 : 5;
            S.ch.push(['ok', 'Defence Tactics (Dire Avengers): Fire Overwatch hits on unmodified ' + S.owMin + '+.']);
          }
          if (!S.ow && dmin <= 9 + 1e-9) {
            S.sh = Math.max(S.sh || 0, 1);
            S.kx = ((S.kx || '') + ' SH1').trim();
            S.ch.push(['ok', 'Bladestorm (Dire Avengers): [Sustained Hits 1] within half range.']);
          }
        }

        // Fire Dragons: Assured Destruction (re-roll Hit 1s & Wound 1s vs Monster/Vehicle; full Wound re-rolls in half range)
        if (sh && (u.name === 'Fire Dragons' || u.ldr === 'Fuegan') && /Monster|Vehicle|Titanic/i.test(t.kw || '')) {
          S.r1 = true;
          var effHalf = u.ldr === 'Fuegan' ? 9 : 6;
          if (dmin <= effHalf + 1e-9) {
            S.wra = true;
            S.cw.push(['ok', 'Assured Destruction (Fire Dragons): re-roll Hit 1s and ALL Wound rolls vs Monster/Vehicle in half range.']);
          } else {
            S.wr1 = true;
            S.cw.push(['ok', 'Assured Destruction (Fire Dragons): re-roll Hit rolls of 1 and Wound rolls of 1 vs Monster/Vehicle.']);
          }
        }

        // Dark Reapers / Maugan Ra: Inescapable Accuracy (ignore negative Hit modifiers & Cover)
        if (sh && (u.name === 'Dark Reapers' || U.hasUnitOrLeader(u, 'Maugan Ra'))) {
          if (S.hm < 0) S.hm = 0;
          U.stripCover(S, 'Inescapable Accuracy (Dark Reapers): ignores Cover and negative Hit modifiers.');
        }

        // Corsair Voidreavers: Reavers of the Void (re-roll Hit 1s; full Hit re-rolls vs target on Objective)
        if (u.name === 'Corsair Voidreavers') {
          if (U.unitOnObj(t, ctx)) {
            S.rha = true;
            S.ch.push(['ok', 'Reavers of the Void (Corsair Voidreavers): re-roll ALL Hit rolls vs target on Objective.']);
          } else {
            S.r1 = true;
            S.ch.push(['ok', 'Reavers of the Void (Corsair Voidreavers): re-roll Hit rolls of 1.']);
          }
        }

        // Windriders: Swift Demise (ranged re-roll Hit 1s; full Hit re-rolls vs target on Objective)
        if (sh && u.name === 'Windriders') {
          if (U.unitOnObj(t, ctx)) {
            S.rha = true;
            S.ch.push(['ok', 'Swift Demise (Windriders): re-roll ALL Hit rolls vs target on Objective.']);
          } else {
            S.r1 = true;
            S.ch.push(['ok', 'Swift Demise (Windriders): re-roll Hit rolls of 1.']);
          }
        }

        // Fire Prism: Crystal Matrix (re-roll Hit 1s & Wound 1s on Prism Cannon)
        if (sh && u.name === 'Fire Prism' && /Prism cannon/i.test(w.n || '')) {
          S.r1 = true;
          S.wr1 = true;
          S.ch.push(['ok', 'Crystal Matrix (Fire Prism): re-roll Hit rolls of 1 and Wound rolls of 1.']);
        }

        // Crimson Hunter: Skyhunter (+1 Hit & +1 Wound vs Fly)
        if (sh && u.name === 'Crimson Hunter' && /Fly/i.test(t.kw || '')) {
          S.hm += 1;
          S.wm += 1;
          S.ch.push(['ok', 'Skyhunter (Crimson Hunter): +1 to Hit and +1 to Wound vs FLY target.']);
        }

        // Troupe: Dance of Death (+1 to Wound on Charge) & Troupe Master: Choreographer of War ([Devastating Wounds])
        if (me && u.name === 'Troupe') {
          if (u.chg) {
            S.wm += 1;
            S.cw.push(['ok', 'Dance of Death (Troupe): +1 to Wound rolls on the charge.']);
          }
          if (u.ldr === 'Troupe Master') {
            S.dw = true;
            S.kx = ((S.kx || '') + ' DW').trim();
            S.cw.push(['ok', 'Choreographer of War (Troupe Master): melee weapons gain [Devastating Wounds].']);
          }
        }

        // Solitaire: Blitz (+3 Attacks)
        if (me && u.name === 'Solitaire' && u.blitzTurn === tNo) {
          S.models = U.addBonusAttacks(S.models, 3);
          S.ch.push(['ok', 'Blitz (Solitaire): +3 Attacks on Solitaire weapons this turn!']);
        }

        // Death Jester: Cruel Amusement
        if (sh && u.name === 'Death Jester') {
          var djMode = u.jesterMode || 'sustained';
          if (djMode === 'sustained') {
            S.sh = Math.max(S.sh || 0, 3);
            S.ch.push(['ok', 'Cruel Amusement (Death Jester): [Sustained Hits 3].']);
          } else if (djMode === 'precision') {
            S.kx = ((S.kx || '') + ' PREC').trim();
            S.lp = !!(t.ldr && U.placedModels(t).some(function (m) { return m.ld; }));
            S.ch.push(['ok', 'Cruel Amusement (Death Jester): [Precision].']);
          } else {
            U.stripCover(S, 'Cruel Amusement (Death Jester): [Ignores Cover].');
          }
        }

        // Farseer Guide (+1 to Hit) & Spiritseer Spirit Mark (+1 to Hit & [Sustained Hits 1])
        if (u.farseerGuideTurn === tNo) {
          S.hm += 1;
          S.ch.push(['ok', 'Guide (Farseer): +1 to Hit rolls.']);
        }
        if (isWraith && (u.ldr === 'Spiritseer' || u.spiritMarkTurn === tNo)) {
          S.hm += 1;
          if (u.spiritMarkTurn === tNo) S.sh = Math.max(S.sh || 0, 1);
          S.ch.push(['ok', 'Spirit Mark (Spiritseer): +1 to Hit' + (u.spiritMarkTurn === tNo ? ' and [Sustained Hits 1]' : '') + '.']);
        }

        // Falcon: Fire Support (re-roll Wound rolls after disembarking from Falcon)
        if (u.falconSupportTurn === tNo || (disembarkedThisTurn(u, ctx) && U.hasFriendlyWithin(u, 6, 'Falcon', ctx, false))) {
          S.wra = true;
          S.cw.push(['ok', 'Fire Support (Falcon): disembarked unit re-rolls Wound rolls!']);
        }

        // Prince Yriel: Prince of Corsairs (re-roll Hit 1s)
        if (u.ldr === 'Prince Yriel') {
          S.r1 = true;
          S.ch.push(['ok', 'Prince of Corsairs (Prince Yriel): re-roll Hit rolls of 1.']);
        }

        // ---- DETACHMENT OFFENSIVE RULES ----
        // Aspect Host: Path of the Warrior (re-roll Hit 1s or Wound 1s)
        if (isAspect && U.hasDet(uSide, 'Aspect Host')) {
          var wantWound = S.tor || S.rha || S.r1 || u.aspectFocus === 'wound';
          if (wantWound) {
            S.wr1 = true;
            S.cw.push(['ok', 'Path of the Warrior (Aspect Host): re-roll Wound rolls of 1.']);
          } else {
            S.r1 = true;
            S.ch.push(['ok', 'Path of the Warrior (Aspect Host): re-roll Hit rolls of 1.']);
          }
        }

        // Windrider Host: Ride the Wind (Mounted & Vyper ranged re-roll Hit 1s; full Wound re-rolls on arrival)
        if (sh && U.hasDet(uSide, 'Windrider Host') && (/\bMounted\b/i.test(uKw) || u.name === 'Vyper') && /\bAsuryani\b/i.test(uKw)) {
          S.r1 = true;
          S.ch.push(['ok', 'Ride the Wind (Windrider Host): re-roll Hit rolls of 1.']);
          if (u.arrivedThisTurn) {
            S.wr1 = true;
            S.cw.push(['ok', 'Ride the Wind (Arrived from Reserves): re-roll Wound rolls of 1.']);
          }
        }

        // Spirit Conclave: Shepherds of the Dead (+1 Hit within 12" of Psyker; +1 Hit & +1 Wound vs Vengeful Dead target)
        if (isWraith && U.hasDet(uSide, 'Spirit Conclave')) {
          if (t.vengefulDead) {
            S.hm += 1;
            S.wm += 1;
            S.ch.push(['ok', 'Shepherds of the Dead (Vengeful Dead): +1 to Hit and +1 to Wound!']);
          } else if (U.hasFriendlyWithin(u, 12, function (z) { return /\bPsyker\b/i.test(z.kw || ''); }, ctx, true)) {
            S.hm += 1;
            S.ch.push(['ok', 'Shepherds of the Dead (Spirit Conclave): +1 to Hit within 12" of a Psyker.']);
          }
        }

        // Seer Council: Strands of Fate / Unerring Strike (re-roll Hit 1s within 9" of Psyker; +1 Wound on Psychic weapons)
        if (U.hasDet(uSide, 'Seer Council')) {
          if (/\bAsuryani\b/i.test(uKw) && U.hasFriendlyWithin(u, 9, function (z) { return /\bPsyker\b/i.test(z.kw || ''); }, ctx, true)) {
            S.r1 = true;
            S.ch.push(['ok', 'Unerring Strike (Seer Council): re-roll Hit rolls of 1 within 9" of a Psyker.']);
          }
          if (/\bPsychic\b/i.test(wKw)) {
            S.wm += 1;
            S.cw.push(['ok', 'Seer Council: +1 to Wound rolls for Psychic weapons.']);
          }
        }

        // Guardian Battlehost: Defenders of Fate (+1 Hit on/against Objective)
        if (U.hasDet(uSide, 'Guardian Battlehost') && (/\bGuardians\b/i.test(uKw) || u.name === 'Dire Avengers')) {
          if (U.unitOnObj(u, ctx) || U.unitOnObj(t, ctx)) {
            S.hm += 1;
            S.ch.push(['ok', 'Defenders of Fate (Guardian Battlehost): +1 to Hit contesting an Objective.']);
          }
        }

        // Serpent's Brood: Boons of the Brood ([Sustained Hits 1] for Harlequins Mounted/Vehicle or disembarked Harlequins)
        if (isHarl && U.hasDet(uSide, "Serpent's Brood") && (/\b(Mounted|Vehicle)\b/i.test(uKw) || disembarkedThisTurn(u, ctx))) {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', "Boons of the Brood (Serpent's Brood): weapons gain [Sustained Hits 1]."]);
        }

        // Devoted of Ynnead: Strength from Death (+1 Hit below Starting; +1 Wound at/below Half)
        if (U.hasDet(uSide, 'Devoted of Ynnead') && (U.isBelowStarting(u, ctx) || uSide.ynneadMartyrTurn === tNo)) {
          S.hm += 1;
          S.ch.push(['ok', 'Strength from Death (Devoted of Ynnead): +1 to Hit rolls.']);
          if (U.isHalfOrBelow(u, ctx)) {
            S.wm += 1;
            S.cw.push(['ok', 'Strength from Death (Below Half-strength): +1 to Wound rolls.']);
          }
        }

        // Corsair Coterie: Opportunistic Raiders (+1 AP vs target on Objective)
        if (isCorsair && U.hasDet(uSide, 'Corsair Coterie') && U.unitOnObj(t, ctx)) {
          S.ap += 1;
          S.cs.push(['ok', 'Opportunistic Raiders (Corsair Coterie): +1 AP vs target on Objective.']);
        }

        // Path of the Outcast: Far-Reaching Doom (Rangers & Shroud Runners re-roll Wound 1s & +1 AP beyond 12")
        if (sh && U.hasDet(uSide, 'Path of the Outcast') && /^(Rangers|Shroud Runners)$/.test(u.name || '')) {
          S.wr1 = true;
          if (dmin > 12 + 1e-9) {
            S.ap += 1;
            S.cs.push(['ok', 'Far-Reaching Doom (Path of the Outcast): +1 AP beyond 12" and re-roll Wound 1s.']);
          }
        }

        // Fateful Performance: Harlequins melee re-roll Hit 1s & Lance on Charge
        if (me && isHarl && U.hasDet(uSide, 'Fateful Performance')) {
          S.r1 = true;
          if (u.chg) S.wm += 1;
          S.ch.push(['ok', 'Fateful Performance: re-roll melee Hit rolls of 1' + (u.chg ? ' and +1 to Wound on Charge' : '') + '.']);
        }
      }

      // Target Debuffs from Aeldari abilities (Doom, Whispering Web, Target Acquisition, Scout Vehicle)
      if (t.eldradDoomTurn === tNo && uAE) {
        S.wm += 1;
        S.cw.push(['ok', 'Doom (Eldrad Ulthran): +1 to Wound rolls against doomed target!']);
      }
      if (t.lhykhisWebTurn === tNo && uAE) {
        S.critHit = S.critHit ? Math.min(S.critHit, 5) : 5;
        S.ch.push(['ok', 'Whispering Web (Lhykhis): Critical Hits on unmodified 5+!']);
      }
      if (sh && t.shroudStripTurn === tNo && uAE) {
        U.stripCover(S, 'Target Acquisition (Shroud Runners): target loses Benefit of Cover.');
      }
      if (t.walkerApTurn === tNo && uAE) {
        S.ap += 1;
        S.cs.push(['ok', 'Scout Vehicle (War Walkers): +1 AP against marked target.']);
      }

      // ---- DEFENSIVE MODIFIERS ----
      if (tAE) {
        var tKw = t.kw || '';

        // Wraithblades Forceshield & Wraithknight Scattershield 4+ Invulnerable Save loadouts
        if ((t.name === 'Wraithblades' && /Forceshield/i.test(t.loadout || '')) ||
            (t.name === 'Wraithknight' && /Scattershield/i.test(t.loadout || ''))) {
          if (S.inv > 4) {
            S.inv = 4;
            S.cs.push(['ok', 'Scattershield / Forceshield: 4+ Invulnerable Save.']);
          }
        }

        // Shining Spears: Shimmer Shield (4+ Invuln against ranged & -1 to ranged Hit)
        if (sh && t.name === 'Shining Spears') {
          S.hm -= 1;
          if (S.inv > 4) S.inv = 4;
          S.ch.push(['bad', 'Expert Riders & Shimmer Shield (Shining Spears): -1 to ranged Hit rolls and 4+ Invuln.']);
        }

        // Stealth units (Rangers, Striking Scorpions, Shroud Runners, Solitaire, Voidweaver, Shadowseer, Twilight Flickers Harlequins)
        if (sh && !S.ignoresCover) {
          var hasNativeStealth = /^(Rangers|Striking Scorpions|Shroud Runners|Solitaire|Voidweaver)$/.test(t.name || '') ||
            U.hasUnitOrLeader(t, 'Shadowseer') ||
            (U.hasDet(tSide, 'Twilight Flickers') && /\bHarlequins\b/i.test(tKw));
          if (hasNativeStealth) {
            S.cv = 1;
            S.ch.push(['bad', 'Stealth / Holofields: grants Benefit of Cover.']);
          }
        }

        // Farseer Protect (-1 to incoming Wound rolls)
        if (t.ldr === 'Farseer' || t.ldr === 'Eldrad Ulthran') {
          S.wm -= 1;
          S.cw.push(['bad', 'Protect (Farseer): -1 to incoming Wound rolls.']);
        }

        // Wave Serpent Shield (-1 to Wound when S > T) & War Walkers Power Field (-1 to ranged Wound rolls)
        if (t.name === 'Wave Serpent' && (S.S || w.S) > (S.T || R.T)) {
          S.wm -= 1;
          S.cw.push(['bad', 'Wave Serpent Shield: -1 to Wound rolls when S > T.']);
        }
        if (sh && t.name === 'War Walkers') {
          S.wm -= 1;
          S.cw.push(['bad', 'Power Field (War Walkers): -1 to incoming ranged Wound rolls.']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  WH.registerFaction('aeldari', {
    name: 'Aeldari',
    alliance: 'xenos',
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
    radiusFn: aeldariRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: SCOUTS,
    fnp: FNP,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  // Fallback AI profiles (upgraded when js/ai/aeldari.js loads)
  U.registerProfiles('aeldari', 'warhost-combined', {
    'warhost-combined': {
      label: 'Craftworld Warhost (Battle Focus Combined Arms & Grav-Tanks)',
      preferredDetachments: ['Warhost', 'Armoured Warhost', 'Path of the Outcast'],
      roleWeights: { gunline: 1.48, hybrid: 1.4, transport: 1.32, screen: 1.25, melee: 1.22, artillery: 1.15, aircraft: 0.9 },
      advanceBias: 1.15,
      stageInCover: 1.35,
      objectiveBias: 1.32
    },
    'aspect-host': {
      label: 'Aspect Host (Phoenix Lords, Fire Dragons & Shrine Warriors)',
      preferredDetachments: ['Aspect Host', 'Warhost', 'Armoured Warhost'],
      roleWeights: { gunline: 1.5, melee: 1.48, transport: 1.38, hybrid: 1.35, screen: 1.18, artillery: 0.95 },
      advanceBias: 1.25,
      stageInCover: 1.32,
      objectiveBias: 1.3
    },
    'spirit-conclave': {
      label: 'Spirit Conclave (Iyanden Wraithguard, Wraithlords & Spiritseers)',
      preferredDetachments: ['Spirit Conclave', 'Armoured Warhost', 'Seer Council'],
      roleWeights: { hybrid: 1.55, gunline: 1.45, melee: 1.42, transport: 1.25, screen: 1.15, artillery: 0.95 },
      advanceBias: 1.05,
      stageInCover: 1.18,
      objectiveBias: 1.45
    },
    'windrider-armoured': {
      label: 'Windrider & Armoured Host (Jetbikes, Fire Prisms & Falcons)',
      preferredDetachments: ['Windrider Host', 'Armoured Warhost', 'Path of the Outcast'],
      roleWeights: { gunline: 1.6, hybrid: 1.35, transport: 1.3, screen: 1.28, melee: 1.2, artillery: 1.1 },
      advanceBias: 1.35,
      stageInCover: 1.2,
      objectiveBias: 1.3
    },
    'harlequin-masque': {
      label: 'Ghosts of the Webway & Masque (Harlequin Troupes, Solitaire & Starweavers)',
      preferredDetachments: ['Ghosts of the Webway', 'Twilight Flickers', "Serpent's Brood"],
      roleWeights: { melee: 1.62, transport: 1.45, hybrid: 1.4, gunline: 1.2, screen: 1.22, artillery: 0.8 },
      advanceBias: 1.42,
      stageInCover: 1.28,
      objectiveBias: 1.38
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);
