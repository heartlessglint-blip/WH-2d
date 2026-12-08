// js/factions/demonscombined.js
// Shared Legiones Daemonica / Chaos Daemons Units, Weapons, Wargear & God Filters
// Load AFTER js/registry.js and BEFORE Chaos faction files (chaosdaemons.js,
// chaosspacemarines.js, worldeaters.js, deathguard.js, thousandsons.js, emperorschildren.js).
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.P !== 'function' || typeof WH.parseWeaponsBlock !== 'function') {
    throw new Error('js/factions/demonscombined.js requires js/registry.js to be loaded first.');
  }

  var ALLY_KEYWORDS_BY_GOD = {
    Khorne: 'Blood Legions',
    Nurgle: 'Plague Legions',
    Tzeentch: 'Scintillating Legions',
    Slaanesh: 'Legions of Excess'
  };

  var UNITS = [
    // Chaos Undivided
    "Be'lakor|325|1|Monster, Character, Epic Hero, Fly, Psyker, Chaos, Daemon, Legiones Daemonica|M12 T10 Sv4+ W18 Ld5+ OC5",
    'Soul Grinder|180|1|Vehicle, Walker, Chaos, Daemon, Legiones Daemonica|M8 T11 Sv3+ W14 Ld6+ OC5',

    // Khorne (Blood Legions)
    'Skarbrand|305|1|Monster, Character, Epic Hero, Chaos, Khorne, Daemon, Legiones Daemonica|M8 T11 Sv3+ W20 Ld6+ OC5',
    'Bloodthirster|305|1|Monster, Character, Fly, Chaos, Khorne, Daemon, Legiones Daemonica|M12 T11 Sv4+ W18 Ld6+ OC5',
    'Skulltaker|85|1|Infantry, Character, Epic Hero, Chaos, Khorne, Daemon, Legiones Daemonica|M8 T4 Sv4+ W4 Ld6+ OC1',
    'Bloodmaster|65|1|Infantry, Character, Chaos, Khorne, Daemon, Legiones Daemonica|M8 T4 Sv4+ W4 Ld6+ OC1',
    'Rendmaster on Blood Throne|150|1|Mounted, Character, Chaos, Khorne, Daemon, Legiones Daemonica|M10 T9 Sv3+ W12 Ld6+ OC4',
    'Bloodletters|110|10|Infantry, Battleline, Chaos, Khorne, Daemon, Legiones Daemonica|M8 T4 Sv7+ W1 Ld7+ OC2',
    'Flesh Hounds|75|5|Beast, Chaos, Khorne, Daemon, Legiones Daemonica|M12 T4 Sv7+ W2 Ld7+ OC1',
    'Bloodcrushers|110|3|Mounted, Chaos, Khorne, Daemon, Legiones Daemonica|M10 T7 Sv4+ W4 Ld7+ OC2',

    // Nurgle (Plague Legions)
    'Rotigus|280|1|Monster, Character, Epic Hero, Psyker, Chaos, Nurgle, Daemon, Legiones Daemonica|M7 T12 Sv5+ W22 Ld6+ OC5',
    'Great Unclean One|265|1|Monster, Character, Psyker, Chaos, Nurgle, Daemon, Legiones Daemonica|M7 T12 Sv5+ W20 Ld6+ OC5',
    'Epidemius|80|1|Infantry, Character, Epic Hero, Chaos, Nurgle, Daemon, Legiones Daemonica|M5 T5 Sv5+ W5 Ld6+ OC1',
    'Poxbringer|55|1|Infantry, Character, Psyker, Chaos, Nurgle, Daemon, Legiones Daemonica|M5 T5 Sv5+ W4 Ld6+ OC1',
    'Sloppity Bilepiper|55|1|Infantry, Character, Chaos, Nurgle, Daemon, Legiones Daemonica|M5 T5 Sv5+ W4 Ld6+ OC1',
    'Plaguebearers|115|10|Infantry, Battleline, Chaos, Nurgle, Daemon, Legiones Daemonica|M5 T5 Sv7+ W2 Ld7+ OC2',
    'Beasts of Nurgle|70|1|Beast, Chaos, Nurgle, Daemon, Legiones Daemonica|M6 T9 Sv6+ W7 Ld7+ OC2',
    'Plague Drones|110|3|Mounted, Fly, Chaos, Nurgle, Daemon, Legiones Daemonica|M10 T8 Sv6+ W5 Ld7+ OC2',
    'Nurglings|45|3|Swarm, Chaos, Nurgle, Daemon, Legiones Daemonica|M5 T3 Sv7+ W4 Ld8+ OC0',

    // Tzeentch (Scintillating Legions)
    'Kairos Fateweaver|270|1|Monster, Character, Epic Hero, Fly, Psyker, Chaos, Tzeentch, Daemon, Legiones Daemonica|M12 T10 Sv6+ W20 Ld6+ OC5',
    'Lord of Change|260|1|Monster, Character, Fly, Psyker, Chaos, Tzeentch, Daemon, Legiones Daemonica|M12 T10 Sv6+ W18 Ld6+ OC5',
    'The Changeling|90|1|Infantry, Character, Epic Hero, Psyker, Chaos, Tzeentch, Daemon, Legiones Daemonica|M6 T4 Sv6+ W4 Ld6+ OC1',
    'Fluxmaster|60|1|Mounted, Character, Fly, Psyker, Chaos, Tzeentch, Daemon, Legiones Daemonica|M10 T4 Sv6+ W4 Ld6+ OC1',
    'Pink Horrors|140|10|Infantry, Battleline, Chaos, Tzeentch, Daemon, Legiones Daemonica|M6 T3 Sv7+ W1 Ld7+ OC2',
    'Blue Horrors|125|10|Infantry, Battleline, Chaos, Tzeentch, Daemon, Legiones Daemonica|M6 T3 Sv7+ W1 Ld8+ OC1',
    'Flamers|75|3|Infantry, Fly, Chaos, Tzeentch, Daemon, Legiones Daemonica|M9 T4 Sv7+ W3 Ld7+ OC1',
    'Exalted Flamer|65|1|Infantry, Fly, Chaos, Tzeentch, Daemon, Legiones Daemonica|M9 T4 Sv7+ W4 Ld7+ OC1',
    'Screamers|80|3|Beast, Fly, Chaos, Tzeentch, Daemon, Legiones Daemonica|M14 T4 Sv6+ W3 Ld7+ OC1',

    // Slaanesh (Legions of Excess)
    'Shalaxi Helbane|380|1|Monster, Character, Epic Hero, Psyker, Chaos, Slaanesh, Daemon, Legiones Daemonica|M14 T10 Sv3+ W20 Ld6+ OC5',
    'Keeper of Secrets|280|1|Monster, Character, Psyker, Chaos, Slaanesh, Daemon, Legiones Daemonica|M14 T10 Sv5+ W18 Ld6+ OC5',
    "Syll'Esske|120|1|Monster, Character, Epic Hero, Psyker, Chaos, Slaanesh, Daemon, Legiones Daemonica|M9 T6 Sv4+ W8 Ld6+ OC2",
    'Infernal Enrapturess|60|1|Infantry, Character, Chaos, Slaanesh, Daemon, Legiones Daemonica|M9 T3 Sv7+ W3 Ld7+ OC1',
    'Daemonettes|100|10|Infantry, Battleline, Chaos, Slaanesh, Daemon, Legiones Daemonica|M9 T3 Sv7+ W1 Ld7+ OC2',
    'Fiends|105|3|Beast, Chaos, Slaanesh, Daemon, Legiones Daemonica|M12 T5 Sv7+ W4 Ld7+ OC2',
    'Seekers|85|5|Mounted, Chaos, Slaanesh, Daemon, Legiones Daemonica|M14 T4 Sv7+ W2 Ld7+ OC2'
  ];

  var WEAPONS = {
    // Undivided
    "Be'lakor": [
      { n: 'Betraying Shades', t: 'r', R: 18, A: '9', k: 2, S: 5, AP: -2, D: '1', kw: 'Ignores Cover, Psychic' },
      { n: 'The Blade of Shadows (Strike)', t: 'm', R: 0, A: '6', k: 2, S: 14, AP: -4, D: 'D6+1', kw: 'DW' },
      { n: 'The Blade of Shadows (Sweep)', t: 'm', R: 0, A: '14', k: 2, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Soul Grinder': [
      { n: 'Harvester cannon', t: 'r', R: 24, A: '6', k: 3, S: 8, AP: -1, D: '2', kw: '' },
      { n: 'Phlegm bombardment', t: 'r', R: 36, A: 'D6+3', k: 3, S: 8, AP: -1, D: '2', kw: 'BL IND' },
      { n: 'Iron claw', t: 'm', R: 0, A: '4', k: 3, S: 16, AP: -3, D: 'D6+2', kw: '' },
      { n: 'Warpsword', t: 'm', R: 0, A: '5', k: 3, S: 10, AP: -2, D: '3', kw: 'Extra Attacks' }
    ],

    // Khorne
    'Skarbrand': [
      { n: 'Bellow of endless fury', t: 'r', R: 12, A: '2D6', k: null, S: 5, AP: 0, D: '1', kw: 'Torrent, Ignores Cover' },
      { n: 'Slaughter and Carnage (Strike)', t: 'm', R: 0, A: '8', k: 2, S: 16, AP: -4, D: 'D6+2', kw: '' },
      { n: 'Slaughter and Carnage (Sweep)', t: 'm', R: 0, A: '16', k: 2, S: 8, AP: -2, D: '2', kw: '' }
    ],
    'Bloodthirster': [
      { n: 'Lash of Khorne', t: 'r', R: 12, A: '6', k: 2, S: 8, AP: 0, D: '2', kw: '' },
      { n: 'Great axe of Khorne (Strike)', t: 'm', R: 0, A: '8', k: 2, S: 16, AP: -4, D: 'D6+2', kw: '' },
      { n: 'Great axe of Khorne (Sweep)', t: 'm', R: 0, A: '16', k: 2, S: 10, AP: -2, D: '2', kw: '' }
    ],
    'Skulltaker': [
      { n: 'The Slayer Sword', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '3', kw: 'DW PREC' }
    ],
    'Bloodmaster': [
      { n: 'Blade of blood', t: 'm', R: 0, A: '5', k: 2, S: 6, AP: -2, D: '3', kw: '' }
    ],
    'Rendmaster on Blood Throne': [
      { n: 'Blade of blood', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -2, D: '3', kw: '' },
      { n: 'Attendant hellblades', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '2', kw: 'Extra Attacks' },
      { n: 'Juggernaut bladed horn', t: 'm', R: 0, A: '4', k: 4, S: 6, AP: -1, D: '1', kw: 'Extra Attacks, Lance' }
    ],
    'Bloodletters': [
      { n: 'Hellblade', t: 'm', R: 0, A: '2', k: 3, S: 5, AP: -2, D: '2', kw: '' }
    ],
    'Flesh Hounds': [
      { n: 'Burning roar', t: 'r', R: 12, A: 'D6', k: null, S: 4, AP: 0, D: '1', kw: 'Torrent, Ignores Cover' },
      { n: 'Gore-drenched fangs', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Bloodcrushers': [
      { n: 'Hellblade', t: 'm', R: 0, A: '2', k: 3, S: 5, AP: -2, D: '2', kw: '' },
      { n: 'Bladed horn', t: 'm', R: 0, A: '4', k: 4, S: 6, AP: -1, D: '1', kw: 'Extra Attacks, Lance' }
    ],

    // Nurgle
    'Rotigus': [
      { n: 'Streams of Brackish Filth', t: 'r', R: 12, A: '2D6', k: null, S: 8, AP: -2, D: '2', kw: 'Torrent, Ignores Cover, DW' },
      { n: 'Gnarlrod (Strike)', t: 'm', R: 0, A: '7', k: 2, S: 10, AP: -3, D: '3', kw: 'LH PREC' },
      { n: 'Gnarlrod (Sweep)', t: 'm', R: 0, A: '14', k: 2, S: 8, AP: -1, D: '1', kw: 'LH' }
    ],
    'Great Unclean One': [
      { n: 'Putrid vomit', t: 'r', R: 12, A: 'D6+3', k: null, S: 5, AP: -2, D: '1', kw: 'Torrent, Ignores Cover' },
      { n: 'Bilesword (Strike)', t: 'm', R: 0, A: '6', k: 2, S: 10, AP: -2, D: 'D6+1', kw: 'LH' },
      { n: 'Bilesword (Sweep)', t: 'm', R: 0, A: '12', k: 2, S: 7, AP: -1, D: '1', kw: 'LH' }
    ],
    'Epidemius': [
      { n: 'Balesword and Nurgling attendants', t: 'm', R: 0, A: '6', k: 3, S: 5, AP: -2, D: '2', kw: 'LH' }
    ],
    'Poxbringer': [
      { n: 'Foul streams', t: 'r', R: 12, A: 'D6', k: null, S: 4, AP: -1, D: '1', kw: 'Psychic, Torrent' },
      { n: 'Balesword', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -2, D: '2', kw: 'LH' }
    ],
    'Sloppity Bilepiper': [
      { n: 'Marotter', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: 'LH' }
    ],
    'Plaguebearers': [
      { n: 'Plaguesword', t: 'm', R: 0, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'LH' }
    ],
    'Beasts of Nurgle': [
      { n: 'Putrid appendages', t: 'm', R: 0, A: '6', k: 4, S: 6, AP: -1, D: '2', kw: 'DW' }
    ],
    'Plague Drones': [
      { n: "Death's heads", t: 'r', R: 12, A: 'D3', k: 4, S: 4, AP: 0, D: '1', kw: 'BL LH' },
      { n: 'Foul mouthparts', t: 'm', R: 0, A: '2', k: 4, S: 5, AP: -1, D: '2', kw: 'LH' },
      { n: 'Plaguesword', t: 'm', R: 0, A: '2', k: 3, S: 4, AP: -1, D: '1', kw: 'Extra Attacks, LH' }
    ],
    'Nurglings': [
      { n: 'Diseased claws and teeth', t: 'm', R: 0, A: '4', k: 5, S: 2, AP: 0, D: '1', kw: 'LH' }
    ],

    // Tzeentch
    'Kairos Fateweaver': [
      { n: 'Infernal Gateway (focused)', t: 'r', R: 24, A: 'D3+3', k: 2, S: 9, AP: -2, D: '3', kw: 'BL IND Psychic' },
      { n: 'Staff of Tomorrow', t: 'm', R: 0, A: '5', k: 3, S: 8, AP: -2, D: '2D3', kw: 'Psychic' }
    ],
    'Lord of Change': [
      { n: 'Bolt of Change', t: 'r', R: 18, A: '9', k: 2, S: 9, AP: -2, D: 'D3', kw: 'Psychic, SH1' },
      { n: 'Staff of Tzeentch', t: 'm', R: 0, A: '5', k: 3, S: 8, AP: -2, D: '3', kw: 'Psychic' }
    ],
    'The Changeling': [
      { n: 'Infernal Flames', t: 'r', R: 12, A: 'D6+3', k: null, S: 6, AP: -1, D: 'D3', kw: 'Ignores Cover, Psychic, Torrent' },
      { n: "The Trickster's Staff", t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Fluxmaster': [
      { n: 'Arcane Fire', t: 'r', R: 18, A: 'D6', k: null, S: 6, AP: -2, D: 'D3', kw: 'Ignores Cover, Psychic, Torrent' },
      { n: 'Staff of Change', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: -1, D: 'D3', kw: 'Psychic' }
    ],
    'Pink Horrors': [
      { n: 'Coruscating Blue Flames', t: 'r', R: 18, A: '2', k: 4, S: 3, AP: -1, D: '1', kw: 'PIS Psychic' },
      { n: 'Blue claws', t: 'm', R: 0, A: '1', k: 5, S: 3, AP: 0, D: '1', kw: '' }
    ],
    'Blue Horrors': [
      { n: 'Coruscating Yellow Flames', t: 'r', R: 18, A: '2', k: 4, S: 2, AP: 0, D: '1', kw: 'PIS Psychic' },
      { n: 'Yellow claws', t: 'm', R: 0, A: '1', k: 5, S: 2, AP: 0, D: '1', kw: '' }
    ],
    'Flamers': [
      { n: 'Flickering Flames', t: 'r', R: 12, A: 'D6', k: null, S: 4, AP: -1, D: '1', kw: 'Ignores Cover, PIS Psychic, Torrent' },
      { n: 'Flamer mouths', t: 'm', R: 0, A: '3', k: 4, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Exalted Flamer': [
      { n: 'Fire of Tzeentch (Blue)', t: 'r', R: 18, A: '3', k: 3, S: 9, AP: -3, D: '3', kw: 'Ignores Cover, Psychic' },
      { n: 'Fire of Tzeentch (Pink)', t: 'r', R: 12, A: '2D6', k: null, S: 5, AP: -1, D: '1', kw: 'Ignores Cover, Psychic, Torrent' },
      { n: 'Flamer mouths', t: 'm', R: 0, A: '4', k: 4, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Screamers': [
      { n: 'Lamprey bite', t: 'm', R: 0, A: '3', k: 3, S: 6, AP: -2, D: '2', kw: 'Anti-Monster 4+, Anti-Vehicle 4+' }
    ],

    // Slaanesh
    'Shalaxi Helbane': [
      { n: 'Pavane of Slaanesh', t: 'r', R: 18, A: 'D6', k: 2, S: 9, AP: -2, D: 'D3', kw: 'DW Psychic' },
      { n: 'Soulpiercer', t: 'm', R: 0, A: '6', k: 2, S: 12, AP: -3, D: 'D6+2', kw: 'Anti-Monster 4+, Anti-Vehicle 4+, Anti-Character 4+, DW PREC' },
      { n: 'Snapping claws', t: 'm', R: 0, A: '4', k: 2, S: 6, AP: -2, D: '2', kw: 'DW Extra Attacks' }
    ],
    'Keeper of Secrets': [
      { n: 'Phantasmagoria', t: 'r', R: 18, A: '9', k: 2, S: 6, AP: -2, D: '1', kw: 'DW Psychic' },
      { n: 'Witstealer sword', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -2, D: '3', kw: '' },
      { n: 'Snapping claws', t: 'm', R: 0, A: '4', k: 2, S: 6, AP: -2, D: '2', kw: 'DW Extra Attacks' }
    ],
    "Syll'Esske": [
      { n: 'Cacophonic Choir', t: 'r', R: 12, A: 'D6', k: null, S: 6, AP: -1, D: '1', kw: 'Psychic, Torrent' },
      { n: 'Axe of Dominion', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -2, D: '3', kw: '' },
      { n: 'Scourging whip', t: 'm', R: 0, A: '6', k: 2, S: 4, AP: -1, D: '1', kw: 'Extra Attacks' }
    ],
    'Infernal Enrapturess': [
      { n: 'Heartstring lyre (cacophony)', t: 'r', R: 24, A: '6', k: 3, S: 6, AP: -1, D: '1', kw: 'Assault' },
      { n: 'Heartstring lyre (euphony)', t: 'r', R: 24, A: '1', k: 3, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Ravaging claws', t: 'm', R: 0, A: '5', k: 3, S: 4, AP: -1, D: '1', kw: '' }
    ],
    'Daemonettes': [
      { n: 'Slashing claws', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: '1', kw: 'DW' }
    ],
    'Fiends': [
      { n: 'Dissecting claws', t: 'm', R: 0, A: '5', k: 3, S: 5, AP: -2, D: '2', kw: 'DW' }
    ],
    'Seekers': [
      { n: 'Slashing claws', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: -1, D: '1', kw: 'DW' },
      { n: 'Lashing tongues', t: 'm', R: 0, A: '2', k: 4, S: 4, AP: 0, D: '1', kw: 'Extra Attacks, LH' }
    ]
  };

  var INVL = {
    "Be'lakor": 4,
    'Soul Grinder': 5,
    'Skarbrand': 4,
    'Bloodthirster': 4,
    'Skulltaker': 4,
    'Bloodmaster': 5,
    'Rendmaster on Blood Throne': 4,
    'Bloodletters': 5,
    'Flesh Hounds': 5,
    'Bloodcrushers': 5,
    'Rotigus': 4,
    'Great Unclean One': 4,
    'Epidemius': 4,
    'Poxbringer': 5,
    'Sloppity Bilepiper': 5,
    'Plaguebearers': 5,
    'Beasts of Nurgle': 5,
    'Plague Drones': 5,
    'Nurglings': 5,
    'Kairos Fateweaver': 4,
    'Lord of Change': 4,
    'The Changeling': 4,
    'Fluxmaster': 4,
    'Pink Horrors': 4,
    'Blue Horrors': 6,
    'Flamers': 4,
    'Exalted Flamer': 4,
    'Screamers': 4,
    'Shalaxi Helbane': 4,
    'Keeper of Secrets': 4,
    "Syll'Esske": 4,
    'Infernal Enrapturess': 5,
    'Daemonettes': 5,
    'Fiends': 5,
    'Seekers': 5
  };

  var AB = {
    "Be'lakor": [
      'Deep Strike. Shadow Lord (6" Aura): friendly Legiones Daemonica units within 6" cannot be targeted from more than 18" away (Wreathed in Shades).'
    ],
    'Soul Grinder': [
      'Daemonic Walking Engine: moves horizontally through terrain features.'
    ],
    'Skarbrand': [
      'Deep Strike. Rage Embodied (6" Aura): friendly Khorne Daemon units within 6" add +1 Attack to melee weapons. Eligible to Charge after Advancing.'
    ],
    'Bloodthirster': [
      'Deep Strike. Daemon Lord of Khorne (6" Aura): friendly Khorne Daemon units within 6" add +1 to melee Hit rolls.'
    ],
    'Skulltaker': [
      'Deep Strike. Devastating Blows: attached Bloodletters gain [Devastating Wounds] in melee.'
    ],
    'Bloodmaster': [
      'Deep Strike. Blood Begets Blood: attached Bloodletters add +1 to Wound rolls in melee.'
    ],
    'Rendmaster on Blood Throne': [
      'Deep Strike. Blood Throne: nominate 1 enemy unit within 18"; friendly Khorne Daemon attacks against it gain +1 S, +1 AP and +1 Damage.'
    ],
    'Flesh Hounds': [
      'Deep Strike. Collar of Khorne: Feel No Pain 3+ against Psychic Attacks and Mortal Wounds.'
    ],
    'Bloodcrushers': [
      'Deep Strike. Brass Stampede: after finishing a Charge move, roll 1D6 per model against 1 engaged enemy (4+ = D3 Mortal Wounds).'
    ],
    'Rotigus': [
      'Deep Strike. Feel No Pain 6+. Virulent Blessing (6" Aura): friendly Nurgle Daemon units within 6" add +1 Damage in melee against Afflicted / weakened foes.'
    ],
    'Great Unclean One': [
      'Deep Strike. Feel No Pain 6+. Daemon Lord of Nurgle (6" Aura): friendly Nurgle Daemon units within 6" gain Feel No Pain 6+.'
    ],
    'Epidemius': [
      'Deep Strike. Tally of Pestilence: attached Plaguebearers gain a 4+ Invulnerable Save.'
    ],
    'Poxbringer': [
      'Deep Strike. Locus of Fecundity: attached Plaguebearers score Critical Hits on unmodified 5+ in melee.'
    ],
    'Beasts of Nurgle': [
      'Deep Strike. Grotesque Regeneration: regains all lost wounds at the end of every phase if not destroyed.'
    ],
    'Nurglings': [
      'Infiltrators, Deep Strike. Mischief Makers (6" Aura): enemy units within 6" subtract 1 from melee Hit rolls.'
    ],
    'Kairos Fateweaver': [
      'Deep Strike. One Head Looks Forward, One Head Looks Back: generates +1 CP on a 4+ in your Command phase.'
    ],
    'Lord of Change': [
      'Deep Strike. Daemon Lord of Tzeentch (6" Aura): friendly Tzeentch Daemon units within 6" add +1 Strength to ranged Psychic weapons.'
    ],
    'The Changeling': [
      'Infiltrators, Deep Strike. Formless Horror: enemy units targeting this model must pass a Battle-shock test or suffer -1 to Hit.'
    ],
    'Pink Horrors': [
      'Deep Strike. Split: when Pink Horrors are destroyed, they split into Blue Horrors.'
    ],
    'Blue Horrors': [
      'Infiltrators, Deep Strike. Smothering Tide: enemy units within 6" subtract 1 from Leadership.'
    ],
    'Shalaxi Helbane': [
      'Deep Strike. Monarch of the Hunt: re-roll Hit, Wound and Damage rolls when targeting a Character, Monster or Vehicle unit.'
    ],
    'Keeper of Secrets': [
      'Deep Strike. Daemon Lord of Slaanesh (6" Aura): friendly Slaanesh Daemon units within 6" improve melee AP by 1.'
    ],
    "Syll'Esske": [
      'Deep Strike. Regal Authority: attached Daemonettes score Critical Hits on unmodified 5+ in melee.'
    ],
    'Infernal Enrapturess': [
      'Deep Strike. Harmonic Alignment: in your Command phase, return D3 destroyed models to her attached Daemonettes unit.'
    ],
    'Seekers': [
      'Scouts 9", Deep Strike. Unholy Speed: re-roll Advance and Charge rolls.'
    ]
  };

  var EPIC = {
    'Skulltaker': ['Bloodletters'],
    'Bloodmaster': ['Bloodletters'],
    'Epidemius': ['Plaguebearers'],
    'Poxbringer': ['Plaguebearers'],
    'Sloppity Bilepiper': ['Plaguebearers'],
    'Fluxmaster': ['Pink Horrors', 'Blue Horrors'],
    "Syll'Esske": ['Daemonettes'],
    'Infernal Enrapturess': ['Daemonettes']
  };

  var MAXM = {
    'Bloodletters': 2,
    'Flesh Hounds': 2,
    'Bloodcrushers': 2,
    'Plaguebearers': 2,
    'Beasts of Nurgle': 2,
    'Plague Drones': 2,
    'Nurglings': 2,
    'Pink Horrors': 2,
    'Blue Horrors': 2,
    'Flamers': 2,
    'Screamers': 2,
    'Daemonettes': 2,
    'Fiends': 2,
    'Seekers': 2
  };

  var SZ = {
    'Bloodletters': [[10, 110], [20, 220]],
    'Flesh Hounds': [[5, 75], [10, 150]],
    'Bloodcrushers': [[3, 110], [6, 190]],
    'Plaguebearers': [[10, 115], [20, 230]],
    'Beasts of Nurgle': [[1, 70], [2, 140]],
    'Plague Drones': [[3, 110], [6, 220]],
    'Nurglings': [[3, 45], [6, 90]],
    'Pink Horrors': [[10, 140], [20, 280]],
    'Blue Horrors': [[10, 125], [20, 250]],
    'Flamers': [[3, 75], [6, 150]],
    'Screamers': [[3, 80], [6, 160]],
    'Daemonettes': [[10, 100], [20, 200]],
    'Fiends': [[3, 105], [6, 210]],
    'Seekers': [[5, 85], [10, 170]]
  };

  var ALT = {
    'Soul Grinder': {
      sq: [
        {
          n: 'Warp gaze (Anti-Vehicle / Monster beam)',
          rep: ['Phlegm bombardment'],
          w: ['Warp gaze|r|36|D3|3|12|-3|D6+1|']
        },
        {
          n: 'Torrent of burning blood (12" Torrent)',
          rep: ['Phlegm bombardment'],
          w: ['Torrent of burning blood|r|12|2D6|?|6|-1|1|Torrent, Ignores Cover']
        }
      ]
    },
    'Lord of Change': {
      md: [
        {
          g: 'Optional Ranged Weapon',
          cap: 1,
          o: [{ n: 'Rod of sorcery', slot: 'r', w: ['Rod of sorcery|r|18|6|2|8|-1|2|Psychic'] }]
        }
      ]
    },
    'Keeper of Secrets': {
      md: [
        {
          g: 'Shining aegis / Living whip',
          cap: 1,
          o: [
            { n: 'Living whip (Extra Attacks)', slot: 'rm', w: ['Living whip|m||6|2|6|-1|2|Extra Attacks'] },
            { n: 'Ritual knife (Extra Attacks)', slot: 'rm', w: ['Ritual knife|m||3|2|6|-2|2|Extra Attacks'] }
          ]
        }
      ]
    }
  };

  var DEEP_STRIKE = [
    "Be'lakor",
    'Skarbrand', 'Bloodthirster', 'Skulltaker', 'Bloodmaster', 'Rendmaster on Blood Throne', 'Bloodletters', 'Flesh Hounds', 'Bloodcrushers',
    'Rotigus', 'Great Unclean One', 'Epidemius', 'Poxbringer', 'Sloppity Bilepiper', 'Plaguebearers', 'Beasts of Nurgle', 'Plague Drones', 'Nurglings',
    'Kairos Fateweaver', 'Lord of Change', 'The Changeling', 'Fluxmaster', 'Pink Horrors', 'Blue Horrors', 'Flamers', 'Exalted Flamer', 'Screamers',
    'Shalaxi Helbane', 'Keeper of Secrets', "Syll'Esske", 'Infernal Enrapturess', 'Daemonettes', 'Fiends', 'Seekers'
  ];

  var INFILTRATORS = ['Nurglings', 'The Changeling', 'Blue Horrors'];

  var SCOUTS = {
    'Seekers': 9
  };

  var FNP = {
    'Rotigus': 6,
    'Great Unclean One': 6
  };

  var FNP_MW = {
    'Flesh Hounds': 3
  };

  var ROLES = {
    screen: ['Bloodletters', 'Flesh Hounds', 'Plaguebearers', 'Nurglings', 'Pink Horrors', 'Blue Horrors', 'Daemonettes', 'Seekers'],
    artillery: ['Kairos Fateweaver'],
    gunline: ['Soul Grinder', 'Lord of Change', 'Flamers', 'Exalted Flamer']
  };

  var AI_ROLE = {
    "Be'lakor": 'hybrid',
    'Soul Grinder': 'hybrid',
    'Skarbrand': 'melee',
    'Bloodthirster': 'melee',
    'Skulltaker': 'melee',
    'Bloodmaster': 'melee',
    'Rendmaster on Blood Throne': 'melee',
    'Bloodletters': 'melee',
    'Flesh Hounds': 'melee',
    'Bloodcrushers': 'melee',
    'Rotigus': 'hybrid',
    'Great Unclean One': 'hybrid',
    'Epidemius': 'melee',
    'Poxbringer': 'melee',
    'Sloppity Bilepiper': 'melee',
    'Plaguebearers': 'melee',
    'Beasts of Nurgle': 'melee',
    'Plague Drones': 'hybrid',
    'Nurglings': 'screen',
    'Kairos Fateweaver': 'artillery',
    'Lord of Change': 'gunline',
    'The Changeling': 'screen',
    'Fluxmaster': 'gunline',
    'Pink Horrors': 'screen',
    'Blue Horrors': 'screen',
    'Flamers': 'gunline',
    'Exalted Flamer': 'gunline',
    'Screamers': 'melee',
    'Shalaxi Helbane': 'melee',
    'Keeper of Secrets': 'melee',
    "Syll'Esske": 'melee',
    'Infernal Enrapturess': 'gunline',
    'Daemonettes': 'melee',
    'Fiends': 'melee',
    'Seekers': 'screen'
  };

  // Pre-seed global WH.weapons & WH.data tables at load time
  var D = WH.ensureDataTables ? WH.ensureDataTables() : (WH.data = WH.data || {});
  WH.parseWeaponsBlock(WEAPONS, WH.weapons);
  Object.assign(D.INVL, INVL);
  Object.assign(D.EPIC, EPIC);
  Object.assign(D.MAXM, MAXM);
  Object.assign(D.SZ, SZ);
  Object.assign(D.ALT, ALT);
  Object.assign(D.SCOUTS_11E, SCOUTS);
  DEEP_STRIKE.forEach(function (nm) { D.DEEP_STRIKE_11E.add(nm); });
  INFILTRATORS.forEach(function (nm) { D.INFILTRATORS_11E.add(nm); });
  ROLES.screen.forEach(function (nm) { D.ROLE_SCREEN_11E.add(nm); });
  ROLES.artillery.forEach(function (nm) { D.ROLE_ARTILLERY_11E.add(nm); });
  ROLES.gunline.forEach(function (nm) { D.ROLE_GUNLINE_11E.add(nm); });

  function radiusOf(kw, nm) {
    var n = String(nm || '');
    if (n === "Be'lakor" || n === 'Skarbrand' || n === 'Bloodthirster' || n === 'Rotigus' || n === 'Great Unclean One' ||
        n === 'Kairos Fateweaver' || n === 'Lord of Change' || n === 'Shalaxi Helbane' || n === 'Keeper of Secrets') {
      return 1.97; // 100mm
    }
    if (n === 'Soul Grinder') return 2.8;
    if (n === 'Rendmaster on Blood Throne') return 1.85;
    if (n === 'Beasts of Nurgle' || n === "Syll'Esske") return 1.18; // 60mm
    if (/Mounted/.test(kw || '')) return 1.35;
    if (/Beast|Swarm/.test(kw || '')) return 0.9;
    if (n === 'Daemonettes' || n === 'Blue Horrors') return 0.50; // 25mm
    return 0.63; // 32mm
  }

  var UNIT_MAP = {};
  WH.P(UNITS).forEach(function (u) { UNIT_MAP[u.name] = u; });

  function unitsForGod(god) {
    if (!god || god === 'All' || god === 'all') return Object.keys(UNIT_MAP);
    var re = new RegExp('\\b' + god + '\\b', 'i');
    return Object.keys(UNIT_MAP).filter(function (nm) { return re.test(UNIT_MAP[nm].kw || ''); });
  }

  function cloneWeaponList(list) {
    return (list || []).map(function (w) { return Object.assign({}, w); });
  }

  function applyTo(spec, opts) {
    var out = Object.assign({}, spec || {});
    var o = opts || {};
    var god = o.god || 'All';
    var aliases = o.aliases || {};
    var overrides = o.overrides || {};
    var allyKeyword = o.allyKeyword !== undefined
      ? o.allyKeyword
      : (ALLY_KEYWORDS_BY_GOD[god] || null);
    var requested = Array.isArray(o.units)
      ? o.units.slice()
      : unitsForGod(god).concat(Object.keys(aliases));

    var baseParsed = WH.P(out.units || []);
    var existingNames = new Set(baseParsed.map(function (u) { return u.name; }));
    var addedUnits = [];

    out.weapons = Object.assign({}, out.weapons || {});
    out.INVL = Object.assign({}, out.INVL || out.invulns || {});
    out.AB = Object.assign({}, out.AB || out.abilities || {});
    out.EPIC = Object.assign({}, out.EPIC || out.leaders || {});
    out.ALT = Object.assign({}, out.ALT || out.wargear || {});
    out.MAXM = Object.assign({}, out.MAXM || out.maxMult || {});
    out.SZ = Object.assign({}, out.SZ || out.squadSizes || {});
    out.SCOUTS_11E = Object.assign({}, out.SCOUTS_11E || out.scouts || {});
    out.fnp = Object.assign({}, out.fnp || {});
    out.fnpMW = Object.assign({}, out.fnpMW || {});
    out.aiRole = Object.assign({}, out.aiRole || {});
    out.deepStrike = Array.isArray(out.deepStrike) ? out.deepStrike.slice() : [];
    out.infiltrators = Array.isArray(out.infiltrators) ? out.infiltrators.slice() : [];
    out.roles = Object.assign({ screen: [], artillery: [], gunline: [] }, out.roles || {});

    requested.forEach(function (targetName) {
      var canonName = aliases[targetName] || targetName;
      var tpl = UNIT_MAP[canonName];
      if (!tpl) return;

      var ov = overrides[targetName] || overrides[canonName] || {};
      var kwList = (ov.kw != null ? ov.kw : tpl.kw).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      if (allyKeyword) {
        kwList = kwList.filter(function (k) { return k !== 'Legiones Daemonica'; });
        if (kwList.indexOf(allyKeyword) < 0) kwList.push(allyKeyword);
      }

      if (!existingNames.has(targetName)) {
        existingNames.add(targetName);
        addedUnits.push({
          name: targetName,
          cost: ov.cost != null ? ov.cost : tpl.cost,
          n: ov.n != null ? ov.n : tpl.n,
          kw: kwList.join(', '),
          stats: ov.stats != null ? ov.stats : tpl.stats
        });
      }

      if (!out.weapons[targetName] && WEAPONS[canonName]) {
        out.weapons[targetName] = cloneWeaponList(WEAPONS[canonName]);
        WH.parseWeaponsBlock((function () { var b = {}; b[targetName] = out.weapons[targetName]; return b; })(), WH.weapons);
      }
      if (out.INVL[targetName] == null && INVL[canonName] != null) out.INVL[targetName] = INVL[canonName];
      if (!out.AB[targetName] && AB[canonName]) out.AB[targetName] = AB[canonName].slice();
      if (!out.EPIC[targetName] && EPIC[canonName]) out.EPIC[targetName] = EPIC[canonName].slice();
      if (!out.ALT[targetName] && ALT[canonName]) out.ALT[targetName] = JSON.parse(JSON.stringify(ALT[canonName]));
      if (out.MAXM[targetName] == null && MAXM[canonName] != null) out.MAXM[targetName] = MAXM[canonName];
      if (!out.SZ[targetName] && SZ[canonName]) out.SZ[targetName] = SZ[canonName].map(function (r) { return r.slice(); });
      if (out.SCOUTS_11E[targetName] == null && SCOUTS[canonName] != null) out.SCOUTS_11E[targetName] = SCOUTS[canonName];
      if (out.fnp[targetName] == null && FNP[canonName] != null) out.fnp[targetName] = FNP[canonName];
      if (out.fnpMW[targetName] == null && FNP_MW[canonName] != null) out.fnpMW[targetName] = FNP_MW[canonName];
      if (!out.aiRole[targetName] && AI_ROLE[canonName]) out.aiRole[targetName] = AI_ROLE[canonName];
      if (DEEP_STRIKE.indexOf(canonName) >= 0 && out.deepStrike.indexOf(targetName) < 0) {
        out.deepStrike.push(targetName);
      }
      if (INFILTRATORS.indexOf(canonName) >= 0 && out.infiltrators.indexOf(targetName) < 0) {
        out.infiltrators.push(targetName);
      }
      if (ROLES.screen.indexOf(canonName) >= 0 && out.roles.screen.indexOf(targetName) < 0) {
        out.roles.screen.push(targetName);
      }
      if (ROLES.artillery.indexOf(canonName) >= 0 && out.roles.artillery.indexOf(targetName) < 0) {
        out.roles.artillery.push(targetName);
      }
      if (ROLES.gunline.indexOf(canonName) >= 0 && out.roles.gunline.indexOf(targetName) < 0) {
        out.roles.gunline.push(targetName);
      }
    });

    out.units = baseParsed.concat(addedUnits);
    return out;
  }

  var pack = {
    ALLY_KEYWORDS_BY_GOD: ALLY_KEYWORDS_BY_GOD,
    UNITS: UNITS,
    UNIT_MAP: UNIT_MAP,
    WEAPONS: WEAPONS,
    INVL: INVL,
    AB: AB,
    EPIC: EPIC,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    DEEP_STRIKE: DEEP_STRIKE,
    INFILTRATORS: INFILTRATORS,
    SCOUTS: SCOUTS,
    FNP: FNP,
    FNP_MW: FNP_MW,
    ROLES: ROLES,
    AI_ROLE: AI_ROLE,
    unitsForGod: unitsForGod,
    radiusOf: radiusOf,
    applyTo: applyTo
  };

  WH.demonsCombined = pack;
  WH.sharedPacks = WH.sharedPacks || {};
  WH.sharedPacks.demonscombined = pack;
})(typeof globalThis !== 'undefined' ? globalThis : window);
