// js/factions/sm/mounted_jump.js
// Warhammer 40,000 (11th Edition) — Shared Adeptus Astartes Jump Packs, Mounted Bikes & Storm Speeders
// Load AFTER js/factions/sm/sm_core.js and BEFORE Chapter files.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (!WH.smCombined || typeof WH.smCombined.addPack !== 'function') {
    throw new Error('js/factions/sm/mounted_jump.js requires js/factions/sm/sm_core.js to be loaded first.');
  }

  var UNITS = [
    'Assault Intercessors with Jump Packs|100|5|Infantry, Jump Pack, Fly, Grenades, Tacticus|M12 T5 Sv3+ W2 Ld6+ OC1',
    'Inceptor Squad|120|3|Infantry, Jump Pack, Fly, Smoke, Gravis|M10 T6 Sv3+ W3 Ld6+ OC1',
    'Suppressor Squad|85|3|Infantry, Jump Pack, Fly, Smoke, Tacticus|M12 T5 Sv3+ W2 Ld6+ OC1',
    'Outrider Squad|85|3|Mounted, Grenades|M12 T6 Sv3+ W4 Ld6+ OC2',
    'Invader ATV|60|1|Mounted, Grenades|M12 T6 Sv3+ W8 Ld6+ OC2',
    'Land Speeder|75|1|Vehicle, Fly|M14 T7 Sv3+ W6 Ld6+ OC2',
    'Storm Speeder Hailstrike|115|1|Vehicle, Fly|M14 T9 Sv3+ W11 Ld6+ OC3',
    'Storm Speeder Hammerstrike|125|1|Vehicle, Fly|M14 T9 Sv3+ W11 Ld6+ OC3',
    'Storm Speeder Thunderstrike|135|1|Vehicle, Fly|M14 T9 Sv3+ W11 Ld6+ OC3'
  ];

  var WEAPONS = {
    'Assault Intercessors with Jump Packs': [
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Inceptor Squad': [
      { n: 'Assault bolters', t: 'r', R: 18, A: '3', k: 3, S: 5, AP: -1, D: '2', kw: 'Assault, PIS, SH 2, TL' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Suppressor Squad': [
      { n: 'Accelerator autocannon', t: 'r', R: 48, A: '3', k: 4, S: 8, AP: -1, D: '2', kw: 'HV' },
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 5, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Outrider Squad': [
      { n: 'Twin bolt rifle', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'TL' },
      { n: 'Heavy bolt pistol', t: 'r', R: 18, A: '1', k: 3, S: 5, AP: -1, D: '1', kw: 'PIS' },
      { n: 'Astartes chainsword', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: -1, D: '1', kw: '' }
    ],
    'Invader ATV': [
      { n: 'Multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Twin bolt rifle', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: 'TL' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '5', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Land Speeder': [
      { n: 'Multi-melta', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Typhoon missile launcher (Krak)', t: 'r', R: 48, A: '2', k: 3, S: 9, AP: -2, D: 'D6', kw: '' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Storm Speeder Hailstrike': [
      { n: 'Fragstorm grenade launcher (x2)', t: 'r', R: 18, A: '2D6', k: 3, S: 4, AP: 0, D: '1', kw: 'BL' },
      { n: 'Onslaught gatling cannon', t: 'r', R: 24, A: '8', k: 3, S: 5, AP: 0, D: '1', kw: 'DW' },
      { n: 'Twin ironhail heavy stubber', t: 'r', R: 36, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: 'RF 3, TL' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Storm Speeder Hammerstrike': [
      { n: 'Hammerstrike missile launcher', t: 'r', R: 36, A: '2', k: 3, S: 9, AP: -3, D: 'D6', kw: '' },
      { n: 'Krakstorm grenade launcher (x2)', t: 'r', R: 18, A: '2', k: 3, S: 9, AP: -1, D: 'D3', kw: '' },
      { n: 'Melta destroyer', t: 'r', R: 18, A: '3', k: 3, S: 9, AP: -4, D: 'D6', kw: 'Melta 2' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ],
    'Storm Speeder Thunderstrike': [
      { n: 'Stormfury missiles', t: 'r', R: 48, A: '2', k: 2, S: 12, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Thunderstrike las-talon', t: 'r', R: 36, A: '2', k: 2, S: 9, AP: -3, D: 'D6+1', kw: '' },
      { n: 'Twin Icarus rocket pod', t: 'r', R: 24, A: 'D3', k: 2, S: 8, AP: -1, D: '2', kw: 'Anti-Fly 2+, TL' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '4', k: 3, S: 5, AP: 0, D: '1', kw: '' }
    ]
  };

  var MAXM = {
    'Assault Intercessors with Jump Packs': 2,
    'Inceptor Squad': 2,
    'Outrider Squad': 2
  };

  var SZ = {
    'Assault Intercessors with Jump Packs': [[5, 100], [10, 190]],
    'Inceptor Squad': [[3, 120], [6, 240]],
    'Outrider Squad': [[3, 85], [6, 160]]
  };

  var ALT = {
    'Assault Intercessors with Jump Packs': {
      md: [
        { g: 'Plasma pistol (1 per 5)', cap: 1, o: [{ n: 'Plasma pistol', slot: 'r', w: ['Plasma pistol|r|12|1|3|8|-3|2|PIS HZ'] }] },
        { g: 'Sergeant melee weapon', cap: 1, o: [{ n: 'Power fist', slot: 'm', w: ['Power fist|m||3|3|8|-2|2|'] }] }
      ]
    },
    'Inceptor Squad': {
      sq: [
        { n: 'Plasma Exterminators (Supercharge)', rep: ['Assault bolters'], w: ['Plasma exterminators|r|18|2|3|8|-3|3|Assault, HZ, PIS, TL'] }
      ]
    },
    'Outrider Squad': {
      md: [
        { g: 'Sergeant Thunder Hammer (11e)', cap: 1, o: [{ n: 'Thunder hammer', slot: 'm', w: ['Thunder hammer|m||3|4|8|-2|3|DW'] }] }
      ]
    },
    'Invader ATV': {
      sq: [
        { n: 'Onslaught Gatling Cannon', rep: ['Multi-melta'], w: ['Onslaught gatling cannon|r|24|8|3|5|0|1|DW'] }
      ]
    }
  };

  var AB = {
    'Assault Intercessors with Jump Packs': [
      'Deep Strike',
      'Hammer of Wrath: Roll 1D6 per model on the charge; each 4+ inflicts 1 Mortal Wound.'
    ],
    'Inceptor Squad': [
      'Deep Strike',
      'Meteoric Descent: Can set up via Deep Strike more than 6" horizontally from all enemy models (cannot charge that turn if <=8").'
    ],
    'Suppressor Squad': [
      'Deep Strike & Suppressing Fire (-1 to Hit on enemy unit hit).'
    ],
    'Outrider Squad': [
      'Thunderous Impact (11e): Melee weapons gain [Sustained Hits 1] and +1 Damage when charging (+1 to Hit on Thunder hammer).'
    ],
    'Invader ATV': [
      'Outrider Escort: Reactive fire support for friendly Mounted units.'
    ],
    'Land Speeder': [
      'Deep Strike & Target Sighted: Fast multi-melta & missile reconnaissance.'
    ],
    'Storm Speeder Hailstrike': [
      'Deep Strike',
      'Hailstrike: Mark 1 enemy non-Monster/Vehicle target hit for +1 AP from friendly Adeptus Astartes ranged attacks this phase.'
    ],
    'Storm Speeder Hammerstrike': [
      'Deep Strike',
      'Hammerstrike: Strip Benefit of Cover from 1 enemy target hit this phase.'
    ],
    'Storm Speeder Thunderstrike': [
      'Deep Strike',
      'Thunderstrike (11e): +1 to Wound for self vs Monster/Vehicle, and marks 1 Monster/Vehicle target for +1 AP from friendly ranged attacks.'
    ]
  };

  var DEEP_STRIKE = [
    'Assault Intercessors with Jump Packs',
    'Inceptor Squad',
    'Suppressor Squad',
    'Land Speeder',
    'Storm Speeder Hailstrike',
    'Storm Speeder Hammerstrike',
    'Storm Speeder Thunderstrike'
  ];

  var ROLES = {
    gunline: ['Inceptor Squad', 'Suppressor Squad', 'Invader ATV', 'Land Speeder', 'Storm Speeder Hailstrike', 'Storm Speeder Hammerstrike', 'Storm Speeder Thunderstrike']
  };

  var AI_ROLE = {
    'Assault Intercessors with Jump Packs': 'melee',
    'Inceptor Squad': 'gunline',
    'Suppressor Squad': 'gunline',
    'Outrider Squad': 'melee',
    'Invader ATV': 'gunline',
    'Land Speeder': 'gunline',
    'Storm Speeder Hailstrike': 'gunline',
    'Storm Speeder Hammerstrike': 'gunline',
    'Storm Speeder Thunderstrike': 'gunline'
  };

  WH.smCombined.addPack({
    UNITS: UNITS,
    WEAPONS: WEAPONS,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    AB: AB,
    DEEP_STRIKE: DEEP_STRIKE,
    ROLES: ROLES,
    AI_ROLE: AI_ROLE
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
